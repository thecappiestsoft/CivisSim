/**
 * electoralEngine.ts – czysta logika przeliczania głosów na mandaty.
 *
 * Zasady:
 *  • zero zależności od UI / store,
 *  • wszystkie porównania na liczbach całkowitych (BigInt) – brak błędów zaokrągleń,
 *  • dzielniki trzymamy pomnożone przez 10 (1.4 → 14), więc metoda zmodyfikowana
 *    Sainte-Laguë także liczy się na ułamkach zwykłych (licznik/mianownik).
 */
import {
  type AllocationMethod,
  type Committee,
  type District,
  type DistrictResult,
  DomainError,
  type ElectionResult,
  type ElectoralConfig,
  type EligibilityRow,
  type HareRow,
  type QuotientStep,
  type TieBreakCriterion,
} from './types';
import { seededUnit } from './random';

// ───────────────────────── Etap 1: progi ─────────────────────────

/** Próg (np. 0.05) zamieniony na punkty bazowe (500), by porównywać liczby całkowite. */
const toBasisPoints = (fraction: number): bigint => BigInt(Math.round(fraction * 10_000));

export function checkThresholds(
  committees: Committee[],
  config: Pick<ElectoralConfig, 'singlePartyThreshold' | 'coalitionThreshold'>,
): { totalVotes: number; rows: EligibilityRow[] } {
  const totalVotes = committees.reduce((s, c) => s + Math.max(0, Math.trunc(c.votes)), 0);
  if (totalVotes <= 0) throw new DomainError('ERR_NO_VOTES');

  const total = BigInt(totalVotes);
  const rows: EligibilityRow[] = committees.map((c) => {
    const votes = Math.max(0, Math.trunc(c.votes));
    const share = votes / totalVotes;
    const v = BigInt(votes) * 10_000n;

    if (votes === 0) {
      return { committeeId: c.id, votes, share, thresholdApplied: null, eligible: false, reason: 'NO_VOTES' };
    }
    if (c.isNationalMinority) {
      return { committeeId: c.id, votes, share, thresholdApplied: null, eligible: true, reason: 'MINORITY' };
    }
    const threshold = c.type === 'COALITION' ? config.coalitionThreshold : config.singlePartyThreshold;
    const passed = v >= toBasisPoints(threshold) * total;
    return {
      committeeId: c.id,
      votes,
      share,
      thresholdApplied: threshold,
      eligible: passed,
      reason: passed ? (c.type === 'COALITION' ? 'COALITION_OK' : 'SINGLE_OK') : 'BELOW_THRESHOLD',
    };
  });

  if (!rows.some((r) => r.eligible)) throw new DomainError('ERR_NO_COMMITTEE_PASSED_THRESHOLD');
  return { totalVotes, rows };
}

// ───────────────────────── Etap 2: dzielniki ─────────────────────────

/** Dzielnik d_k pomnożony przez 10. */
export function divisorX10(method: AllocationMethod, k: number): number {
  switch (method) {
    case 'DHONDT':
      return k * 10;
    case 'SAINTE_LAGUE':
      return (2 * k - 1) * 10;
    case 'SAINTE_LAGUE_MOD':
      return k === 1 ? 14 : (2 * k - 1) * 10;
    case 'HARE_NIEMEYER':
      throw new Error('Hare-Niemeyer nie jest metodą dzielnikową');
  }
}

export interface TieContext {
  districtId: string;
  seed: string;
  nationalVotes: Record<string, number>;
}

/**
 * Rozstrzyganie remisu (identyczna hierarchia dla wszystkich metod):
 * 1. więcej głosów w okręgu, 2. więcej głosów w kraju, 3. losowanie deterministyczne.
 * Zwraca liczbę ujemną, gdy `a` wygrywa.
 */
function breakTie(
  a: { committeeId: string; votes: number },
  b: { committeeId: string; votes: number },
  ctx: TieContext,
): { order: number; criterion: TieBreakCriterion } {
  if (a.votes !== b.votes) return { order: b.votes - a.votes, criterion: 'DISTRICT_VOTES' };
  const na = ctx.nationalVotes[a.committeeId] ?? 0;
  const nb = ctx.nationalVotes[b.committeeId] ?? 0;
  if (na !== nb) return { order: nb - na, criterion: 'NATIONAL_VOTES' };
  const la = seededUnit(ctx.seed, `${ctx.districtId}:${a.committeeId}`);
  const lb = seededUnit(ctx.seed, `${ctx.districtId}:${b.committeeId}`);
  return { order: lb - la || a.committeeId.localeCompare(b.committeeId), criterion: 'LOT' };
}

/** Porównanie ilorazów a.votes/a.div vs b.votes/b.div przez mnożenie na krzyż (BigInt). */
function compareQuotients(a: QuotientStep, b: QuotientStep): number {
  const left = BigInt(a.votes) * BigInt(b.divisorX10);
  const right = BigInt(b.votes) * BigInt(a.divisorX10);
  return left === right ? 0 : left > right ? -1 : 1;
}

export interface DistrictInput {
  districtId: string;
  seats: number;
  method: AllocationMethod;
  /** Głosy w okręgu – tylko komitety, które przekroczyły próg. */
  votes: Record<string, number>;
  nationalVotes: Record<string, number>;
  seed: string;
}

/**
 * Podział mandatów w jednym okręgu.
 * Dla metod dzielnikowych zwraca pełną macierz ilorazów `QuotientStep[]`
 * (ranking + flaga isWinningSeat), dla Hare-Niemeyera – tabelę `HareRow[]`.
 */
export function calculateDistrictSeats(input: DistrictInput): DistrictResult {
  const { districtId, seats: M, method, seed, nationalVotes } = input;
  if (!Number.isInteger(M) || M < 0) throw new DomainError('ERR_INVALID_SEATS');

  const entries = Object.entries(input.votes)
    .map(([committeeId, v]) => ({ committeeId, votes: Math.max(0, Math.trunc(v)) }))
    .filter((e) => e.votes > 0);
  const totalVotes = entries.reduce((s, e) => s + e.votes, 0);
  const seats: Record<string, number> = Object.fromEntries(Object.keys(input.votes).map((id) => [id, 0]));
  const ctx: TieContext = { districtId, seed, nationalVotes };

  const empty: DistrictResult = {
    districtId, seatsAvailable: M, method, totalVotes, steps: [], hareRows: [], seats, usedLot: false,
  };
  if (M === 0 || totalVotes === 0) return empty;

  if (method === 'HARE_NIEMEYER') return hareNiemeyer(entries, totalVotes, M, ctx, empty);

  // Metody dzielnikowe – generujemy wszystkie ilorazy k = 1..M dla każdego komitetu.
  const steps: QuotientStep[] = [];
  for (const e of entries) {
    for (let k = 1; k <= M; k++) {
      const d = divisorX10(method, k);
      steps.push({
        committeeId: e.committeeId, k, divisorX10: d, votes: e.votes,
        displayValue: (e.votes * 10) / d, rank: 0, isWinningSeat: false,
      });
    }
  }

  steps.sort((a, b) => {
    const c = compareQuotients(a, b);
    return c !== 0 ? c : breakTie(a, b, ctx).order;
  });

  let usedLot = false;
  steps.forEach((s, i) => {
    s.rank = i + 1;
    s.isWinningSeat = i < M;
    if (s.isWinningSeat) seats[s.committeeId] += 1;
  });

  // Oznaczenie remisów (do wyświetlenia w UI) i wykrycie, czy losowanie było rozstrzygające.
  for (let i = 0; i < steps.length - 1; i++) {
    const a = steps[i];
    const b = steps[i + 1];
    if (compareQuotients(a, b) === 0) {
      const { criterion } = breakTie(a, b, ctx);
      a.tieBreak ??= criterion;
      b.tieBreak = criterion;
      if (criterion === 'LOT' && i === M - 1) usedLot = true;
    }
  }

  return { ...empty, steps, seats, usedLot };
}

function hareNiemeyer(
  entries: { committeeId: string; votes: number }[],
  V: number,
  M: number,
  ctx: TieContext,
  base: DistrictResult,
): DistrictResult {
  const seats = { ...base.seats };
  const rows: HareRow[] = entries.map((e) => {
    const product = BigInt(e.votes) * BigInt(M);
    const baseSeats = Number(product / BigInt(V));
    return {
      committeeId: e.committeeId, votes: e.votes, quotaDisplay: (e.votes * M) / V,
      baseSeats, remainderNumerator: Number(product % BigInt(V)),
      remainderRank: 0, bonusSeat: false, totalSeats: baseSeats,
    };
  });

  const remaining = M - rows.reduce((s, r) => s + r.baseSeats, 0);
  const ranked = [...rows].sort((a, b) =>
    a.remainderNumerator !== b.remainderNumerator
      ? b.remainderNumerator - a.remainderNumerator
      : breakTie(a, b, ctx).order,
  );

  let usedLot = false;
  ranked.forEach((r, i) => {
    r.remainderRank = i + 1;
    r.bonusSeat = i < remaining;
    if (r.bonusSeat) r.totalSeats += 1;
    const next = ranked[i + 1];
    if (next && next.remainderNumerator === r.remainderNumerator) {
      const { criterion } = breakTie(r, next, ctx);
      r.tieBreak ??= criterion;
      next.tieBreak = criterion;
      if (criterion === 'LOT' && i === remaining - 1) usedLot = true;
    }
  });

  rows.forEach((r) => (seats[r.committeeId] = r.totalSeats));
  return { ...base, hareRows: rows, seats, usedLot };
}

// ───────────────────────── Okręgi ─────────────────────────

/**
 * Rozkłada krajowe głosy komitetów na okręgi (deterministycznie, z „regionalnym” zróżnicowaniem).
 * Suma głosów w okręgach zawsze równa się dokładnie liczbie głosów krajowych (metoda największych reszt).
 * Komitety mniejszości narodowej koncentrują poparcie w okręgu `minorityStrongholdId`.
 */
export function distributeVotesToDistricts(
  committees: Committee[],
  districts: District[],
  seed: string,
  minorityStrongholdId = 'okr_21',
): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = Object.fromEntries(districts.map((d) => [d.id, {}]));

  for (const c of committees) {
    const votes = Math.max(0, Math.trunc(c.votes));
    const weights = districts.map((d) => {
      const regional = 70 + Math.floor(60 * seededUnit(seed, `${c.id}@${d.id}`));
      const boost = c.isNationalMinority && d.id === minorityStrongholdId ? 40 : 1;
      return BigInt(d.seats * regional * boost);
    });
    const W = weights.reduce((s, w) => s + w, 0n);
    const parts = weights.map((w, i) => {
      const p = BigInt(votes) * w;
      return { i, floor: Number(p / W), rem: p % W };
    });
    let left = votes - parts.reduce((s, p) => s + p.floor, 0);
    [...parts]
      .sort((a, b) => (a.rem === b.rem ? a.i - b.i : a.rem > b.rem ? -1 : 1))
      .forEach((p) => {
        if (left > 0) { p.floor += 1; left -= 1; }
      });
    parts.forEach((p) => (out[districts[p.i].id][c.id] = p.floor));
  }
  return out;
}

/** Okręg „szkolny” – jeden okręg obejmujący wszystkie mandaty. */
export const singleDistrict = (seats: number): District => ({ id: 'okr_school', no: 1, name: '—', seats });

// ───────────────────────── Całe wybory ─────────────────────────

export function runElection(
  committees: Committee[],
  config: ElectoralConfig,
  districtsPl: District[],
): ElectionResult {
  const { totalVotes, rows } = checkThresholds(committees, config);
  const eligibleIds = new Set(rows.filter((r) => r.eligible).map((r) => r.committeeId));
  const nationalVotes = Object.fromEntries(committees.map((c) => [c.id, c.votes]));

  const districts = config.districtMode === 'PL41' ? districtsPl : [singleDistrict(config.totalSeats)];
  const districtVotes =
    config.districtMode === 'PL41'
      ? distributeVotesToDistricts(committees, districts, config.seed)
      : { [districts[0].id]: nationalVotes };

  const results = districts.map((d) => {
    const votes: Record<string, number> = {};
    for (const id of eligibleIds) votes[id] = districtVotes[d.id]?.[id] ?? 0;
    return calculateDistrictSeats({
      districtId: d.id, seats: d.seats, method: config.allocationMethod, votes, nationalVotes, seed: config.seed,
    });
  });

  const seats: Record<string, number> = Object.fromEntries(committees.map((c) => [c.id, 0]));
  for (const r of results) for (const [id, s] of Object.entries(r.seats)) seats[id] += s;

  return { totalVotes, eligibility: rows, districts: results, seats, usedLot: results.some((r) => r.usedLot) };
}

/** Głosy komitetów w danym okręgu (do widoku krok-po-kroku). */
export function districtVotesFor(
  committees: Committee[],
  config: ElectoralConfig,
  districtsPl: District[],
): Record<string, Record<string, number>> {
  if (config.districtMode === 'PL41') return distributeVotesToDistricts(committees, districtsPl, config.seed);
  return { okr_school: Object.fromEntries(committees.map((c) => [c.id, c.votes])) };
}
