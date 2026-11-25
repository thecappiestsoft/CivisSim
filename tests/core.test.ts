/**
 * Testy jednostkowe warstwy /core (node:test + tsx).
 * Uruchomienie: npm test
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateDistrictSeats,
  checkThresholds,
  distributeVotesToDistricts,
  runElection,
} from '../src/core/electoralEngine';
import {
  absoluteMajority,
  checkCoalition,
  qualifiedThreeFifths,
  simpleMajority,
} from '../src/core/coalitionCalc';
import { createLegislativeSession, transition } from '../src/core/legislativeFsm';
import { canonicalJson, computeIntegrity, verifyIntegrity } from '../src/core/checksum';
import { assignSeats, layoutHemicycle } from '../src/core/hemicycle';
import { DomainError, type Committee, type ElectoralConfig, type LegislativeSession } from '../src/core/types';
import districts from '../src/data/districts_pl.json' with { type: 'json' };

const votes = { A: 100_000, B: 80_000, C: 30_000, D: 20_000 };
const base = { districtId: 'x', seats: 8, votes, nationalVotes: votes, seed: 's' };

const mk = (id: string, v: number, extra: Partial<Committee> = {}): Committee => ({
  id, name: id, colorHex: '#000', type: 'SINGLE', isNationalMinority: false, votes: v, seatsWon: 0, spectrum: 50, ...extra,
});

const cfg: ElectoralConfig = {
  totalSeats: 8, quorumRequired: 4, singlePartyThreshold: 0.05, coalitionThreshold: 0.08,
  allocationMethod: 'DHONDT', districtMode: 'SINGLE', seed: 'test',
};

describe('electoralEngine – metody podziału', () => {
  it("D'Hondt: 4/3/1/0", () => {
    const r = calculateDistrictSeats({ ...base, method: 'DHONDT' });
    assert.deepEqual(r.seats, { A: 4, B: 3, C: 1, D: 0 });
    assert.equal(r.steps.filter((s) => s.isWinningSeat).length, 8);
    assert.equal(r.steps[0].rank, 1);
  });

  it('Sainte-Laguë: 3/3/1/1', () => {
    const r = calculateDistrictSeats({ ...base, method: 'SAINTE_LAGUE' });
    assert.deepEqual(r.seats, { A: 3, B: 3, C: 1, D: 1 });
  });

  it('Zmodyfikowana Sainte-Laguë używa dzielnika 1.4 jako pierwszego', () => {
    const r = calculateDistrictSeats({ ...base, method: 'SAINTE_LAGUE_MOD' });
    const firstA = r.steps.find((s) => s.committeeId === 'A' && s.k === 1)!;
    assert.equal(firstA.divisorX10, 14);
    assert.equal(Object.values(r.seats).reduce((a, b) => a + b, 0), 8);
  });

  it('Hare-Niemeyer: 3/3/1/1', () => {
    const r = calculateDistrictSeats({ ...base, method: 'HARE_NIEMEYER' });
    assert.deepEqual(r.seats, { A: 3, B: 3, C: 1, D: 1 });
    assert.equal(r.hareRows.filter((h) => h.bonusSeat).length, 2);
  });

  it('remis rozstrzygany losowaniem deterministycznym', () => {
    const v = { A: 500, B: 500 };
    const a = calculateDistrictSeats({ districtId: 'x', seats: 1, votes: v, nationalVotes: v, seed: 'z', method: 'DHONDT' });
    const b = calculateDistrictSeats({ districtId: 'x', seats: 1, votes: v, nationalVotes: v, seed: 'z', method: 'DHONDT' });
    assert.equal(a.usedLot, true);
    assert.deepEqual(a.seats, b.seats);
  });

  it('remis rozstrzygany głosami krajowymi', () => {
    const v = { A: 500, B: 500 };
    const r = calculateDistrictSeats({ districtId: 'x', seats: 1, votes: v, nationalVotes: { A: 10, B: 99 }, seed: 'z', method: 'DHONDT' });
    assert.deepEqual(r.seats, { A: 0, B: 1 });
    assert.equal(r.steps[0].tieBreak, 'NATIONAL_VOTES');
  });
});

describe('electoralEngine – progi', () => {
  it('mniejszość zwolniona z progu, koalicja 8%', () => {
    const { rows } = checkThresholds(
      [mk('big', 880), mk('min', 10, { isNationalMinority: true }), mk('coal', 70, { type: 'COALITION' }), mk('small', 40)],
      cfg,
    );
    const by = Object.fromEntries(rows.map((r) => [r.committeeId, r.eligible]));
    assert.deepEqual(by, { big: true, min: true, coal: false, small: false });
  });

  it('próg dokładnie 5% – kwalifikuje', () => {
    const { rows } = checkThresholds([mk('a', 95), mk('b', 5)], cfg);
    assert.equal(rows[1].eligible, true);
  });

  it('ERR_NO_COMMITTEE_PASSED_THRESHOLD', () => {
    const many = Array.from({ length: 25 }, (_, i) => mk(`c${i}`, 100));
    assert.throws(() => checkThresholds(many, cfg), (e: unknown) => e instanceof DomainError && e.code === 'ERR_NO_COMMITTEE_PASSED_THRESHOLD');
  });

  it('41 okręgów = 460 mandatów, suma głosów zachowana', () => {
    const cs = [mk('a', 1_000_003), mk('b', 777_777), mk('m', 50_001, { isNationalMinority: true })];
    const dv = distributeVotesToDistricts(cs, districts, 'seed');
    for (const c of cs) {
      const sum = Object.values(dv).reduce((s, d) => s + d[c.id], 0);
      assert.equal(sum, c.votes);
    }
    const r = runElection(cs, { ...cfg, totalSeats: 460, districtMode: 'PL41' }, districts);
    assert.equal(Object.values(r.seats).reduce((a, b) => a + b, 0), 460);
    assert.ok(r.seats.m > 0, 'mniejszość powinna zdobyć mandat w okręgu opolskim');
  });
});

describe('coalitionCalc', () => {
  it('większości', () => {
    assert.equal(simpleMajority({ za: 10, przeciw: 9, wstrz: 100 }), true);
    assert.equal(absoluteMajority({ za: 10, przeciw: 5, wstrz: 5 }), false);
    assert.equal(absoluteMajority({ za: 11, przeciw: 5, wstrz: 5 }), true);
    assert.equal(qualifiedThreeFifths({ za: 276, przeciw: 184, wstrz: 0 }), true);
    assert.equal(qualifiedThreeFifths({ za: 275, przeciw: 185, wstrz: 0 }), false);
  });
  it('koalicja 231/460', () => {
    assert.equal(checkCoalition([200, 31], 460).hasMajority, true);
    assert.equal(checkCoalition([200, 30], 460).missingForMajority, 1);
  });
});

describe('legislativeFsm', () => {
  const ctx = { totalSeats: 460, quorumRequired: 230, now: () => '2026-01-01T00:00:00Z' };

  it('pełna ścieżka do ENACTED', () => {
    let s = createLegislativeSession('Test');
    s = transition(s, { type: 'SUBMIT_AMENDMENT', title: 'P1', tally: { za: 200, przeciw: 100, wstrz: 10 } }, ctx).session;
    assert.equal(s.sejmAmendments[0].status, 'ACCEPTED');
    s = transition(s, { type: 'PROCEED_TO_READING_3' }, ctx).session;
    s = transition(s, { type: 'VOTE_FINAL_BILL', tally: { za: 240, przeciw: 200, wstrz: 10 } }, ctx).session;
    assert.equal(s.currentStage, 'SENATE_REVIEW');
    s = transition(s, { type: 'SENATE_AMEND', amendments: ['S1'] }, ctx).session;
    assert.equal(s.currentStage, 'SEJM_SENATE_VOTE');
    s = transition(s, { type: 'VOTE_SENATE_DECISION', tally: { za: 200, przeciw: 200, wstrz: 50 } }, ctx).session;
    assert.equal(s.senateAmendments[0].status, 'ACCEPTED');
    s = transition(s, { type: 'VETO_BILL' }, ctx).session;
    s = transition(s, { type: 'VOTE_OVERRIDE_VETO', tally: { za: 276, przeciw: 184, wstrz: 0 } }, ctx).session;
    assert.equal(s.currentStage, 'ENACTED');
    assert.equal(s.log.length, 7);
  });

  it('brak kworum = odrzucenie w III czytaniu', () => {
    let s = createLegislativeSession('Test');
    s = transition(s, { type: 'PROCEED_TO_READING_3' }, ctx).session;
    s = transition(s, { type: 'VOTE_FINAL_BILL', tally: { za: 200, przeciw: 10, wstrz: 0 } }, ctx).session;
    assert.equal(s.currentStage, 'REJECTED_SEJM');
  });

  it('odrzucenie przez Senat podtrzymane = REJECTED_FINAL', () => {
    let s: LegislativeSession = { ...createLegislativeSession('T'), currentStage: 'SENATE_REVIEW' };
    s = transition(s, { type: 'SENATE_REJECT' }, ctx).session;
    s = transition(s, { type: 'VOTE_SENATE_DECISION', tally: { za: 230, przeciw: 200, wstrz: 30 } }, ctx).session;
    assert.equal(s.currentStage, 'REJECTED_FINAL');
  });

  it('niedozwolone zdarzenie rzuca błąd', () => {
    const s = createLegislativeSession('T');
    assert.throws(() => transition(s, { type: 'SIGN_BILL' }, ctx));
  });
});

describe('checksum & hemicycle', () => {
  it('kanoniczny JSON i weryfikacja', async () => {
    assert.equal(canonicalJson({ b: 1, a: [2, { d: 1, c: 2 }] }), '{"a":[2,{"c":2,"d":1}],"b":1}');
    const doc = { meta: { app: 'CivisSim', integritySha256: '' }, config: { x: 1 } };
    doc.meta.integritySha256 = await computeIntegrity(doc);
    assert.equal(await verifyIntegrity(doc), true);
    doc.config.x = 2;
    assert.equal(await verifyIntegrity(doc), false);
  });

  it('sala ma dokładnie N miejsc', () => {
    for (const n of [1, 7, 30, 100, 460]) assert.equal(layoutHemicycle(n).points.length, n);
    assert.deepEqual(assignSeats([{ id: 'r', seats: 1, spectrum: 90 }, { id: 'l', seats: 2, spectrum: 10 }], 4), ['l', 'l', 'r', null]);
  });
});
