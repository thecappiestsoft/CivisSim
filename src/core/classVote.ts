/**
 * classVote.ts – przeliczanie głosów uczniów na głosy posłów.
 * Uczeń reprezentuje część swojego klubu: mandaty klubu dzielimy proporcjonalnie do głosów jego uczniów
 * (największe reszty). Kto nie zagłosował, liczy się jako nieobecny.
 */
import { seededUnit } from './random';
import type { VoteTally } from './types';

export type Choice = keyof VoteTally;
export type ClubFill = Choice | 'absent';
export interface ClubCounts extends VoteTally { absent: number }

const ORDER = ['za', 'przeciw', 'wstrz', 'absent'] as const;

/** Dzieli mandaty jednego klubu; remis reszt rozstrzyga powtarzalne losowanie z ziarna. */
export function splitClubSeats(seats: number, counts: ClubCounts, seed: string): VoteTally {
  const n = ORDER.reduce((s, k) => s + counts[k], 0);
  if (n === 0 || seats <= 0) return { za: 0, przeciw: 0, wstrz: 0 };
  const rows = ORDER.map((k) => ({ k, base: Math.floor((seats * counts[k]) / n), rest: (seats * counts[k]) % n }));
  let left = seats - rows.reduce((s, r) => s + r.base, 0);
  for (const r of [...rows].sort((a, b) => b.rest - a.rest || seededUnit(seed, b.k) - seededUnit(seed, a.k))) {
    if (left-- > 0) r.base++;
  }
  return { za: rows[0].base, przeciw: rows[1].base, wstrz: rows[2].base };
}

export interface Voter { club: string | null; choice: Choice | null }

/** Wynik wszystkich klubów. Klub bez uczniów głosuje tak, jak ustawi osoba prowadząca (`fill`, domyślnie nieobecny). */
export function classTally(
  clubs: { id: string; seats: number }[],
  voters: Voter[],
  fill: Record<string, ClubFill>,
  seed: string,
): Record<string, VoteTally> {
  return Object.fromEntries(clubs.map((c) => {
    const counts: ClubCounts = { za: 0, przeciw: 0, wstrz: 0, absent: 0 };
    const mine = voters.filter((v) => v.club === c.id);
    if (mine.length === 0) counts[fill[c.id] ?? 'absent'] = 1;
    for (const v of mine) counts[v.choice ?? 'absent']++;
    return [c.id, splitClubSeats(c.seats, counts, `${seed}:${c.id}`)];
  }));
}
