/**
 * simStore.ts – stan sesji lekcyjnej + akcje (jedyne miejsce, w którym stan jest modyfikowany).
 * Komponenty UI czytają stan przez `useSim(selector)` i wywołują akcje z obiektu `actions`.
 */
import { useMemo } from 'react';
import { quorumFor } from '../core/coalitionCalc';
import { runElection } from '../core/electoralEngine';
import { createLegislativeSession, transition } from '../core/legislativeFsm';
import { makeId } from '../core/random';
import {
  DomainError,
  type AllocationMethod,
  type Committee,
  type DistrictMode,
  type ElectionResult,
  type ElectoralConfig,
  type LegislativeEvent,
  type VoteRecord,
} from '../core/types';
import billPresets from '../data/bills_presets.json';
import committeePresets from '../data/committees_preset.json';
import districtsPl from '../data/districts_pl.json';
import type { Lang } from '../i18n/types';
import { createHistoryStore, useStore } from './createHistoryStore';
import type { SessionState } from './sessionTypes';

export const DISTRICTS_PL = districtsPl;
export const BILL_PRESETS = billPresets;
export const PL41_TOTAL_SEATS = districtsPl.reduce((s, d) => s + d.seats, 0);

const PALETTE = ['#2563EB', '#DC2626', '#16A34A', '#B45309', '#7C3AED', '#0D9488', '#DB2777', '#4B5563', '#CA8A04', '#0891B2'];

export function defaultConfig(): ElectoralConfig {
  return {
    totalSeats: 460,
    quorumRequired: quorumFor(460),
    singlePartyThreshold: 0.05,
    coalitionThreshold: 0.08,
    allocationMethod: 'DHONDT',
    districtMode: 'SINGLE',
    seed: 'civis-2026',
  };
}

export function createInitialState(lang: Lang): SessionState {
  const preset = billPresets[0];
  return {
    classLabel: '',
    createdAt: new Date().toISOString(),
    config: defaultConfig(),
    committees: committeePresets.map((c) => ({
      ...c,
      name: c.name[lang],
      type: c.type as Committee['type'],
      seatsWon: 0,
    })),
    snapshot: null,
    legislativeSession: createLegislativeSession(preset.title[lang], preset.id),
    students: [],
  };
}

export const simStore = createHistoryStore<SessionState>(createInitialState('pl'));

export const useSim = <S,>(selector: (s: SessionState) => S): S => useStore(simStore, selector);

// ───────────────────────── Wynik wyborów (pochodny) ─────────────────────────

export type ElectionOutcome = { ok: true; result: ElectionResult } | { ok: false; error: DomainError };

export function computeElection(state: Pick<SessionState, 'committees' | 'config'>): ElectionOutcome {
  try {
    return { ok: true, result: runElection(state.committees, state.config, DISTRICTS_PL) };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, error: e };
    throw e;
  }
}

/** Hook: wynik wyborów przeliczany tylko, gdy zmienią się komitety lub konfiguracja. */
export function useElection(): ElectionOutcome {
  const committees = useSim((s) => s.committees);
  const config = useSim((s) => s.config);
  return useMemo(() => computeElection({ committees, config }), [committees, config]);
}

/** Mandaty klubów do sali sejmowej (0, gdy wyniki są błędne). */
export function seatsOf(outcome: ElectionOutcome): Record<string, number> {
  return outcome.ok ? outcome.result.seats : {};
}

// ───────────────────────── Akcje ─────────────────────────

const set = simStore.setState;

const snapshotOf = (s: SessionState) => {
  const o = computeElection(s);
  return o.ok ? { method: s.config.allocationMethod, districtMode: s.config.districtMode, seats: o.result.seats } : null;
};

export const actions = {
  undo: simStore.undo,
  redo: simStore.redo,

  // — Konfiguracja wyborcza —
  setConfig(patch: Partial<ElectoralConfig>, coalesceKey?: string) {
    set((s) => {
      const config = { ...s.config, ...patch };
      if (patch.totalSeats !== undefined) config.quorumRequired = quorumFor(config.totalSeats);
      return { ...s, config };
    }, { coalesceKey });
  },

  /** Tryb „Co jeśli?”: przed zmianą metody zapamiętujemy poprzedni wynik (kolumna Delta). */
  setMethod(method: AllocationMethod) {
    set((s) => {
      if (s.config.allocationMethod === method) return s;
      return { ...s, snapshot: snapshotOf(s) ?? s.snapshot, config: { ...s.config, allocationMethod: method } };
    });
  },

  setDistrictMode(mode: DistrictMode) {
    set((s) => {
      if (s.config.districtMode === mode) return s;
      const totalSeats = mode === 'PL41' ? PL41_TOTAL_SEATS : s.config.totalSeats;
      return {
        ...s,
        snapshot: snapshotOf(s) ?? s.snapshot,
        config: { ...s.config, districtMode: mode, totalSeats, quorumRequired: quorumFor(totalSeats) },
      };
    });
  },

  takeSnapshot() {
    set((s) => ({ ...s, snapshot: snapshotOf(s) }));
  },
  clearSnapshot() {
    set((s) => ({ ...s, snapshot: null }));
  },

  // — Komitety —
  addCommittee(name: string) {
    set((s) => {
      const color = PALETTE[s.committees.length % PALETTE.length];
      const c: Committee = {
        id: makeId('kom'), name, colorHex: color, type: 'SINGLE', isNationalMinority: false,
        votes: 0, seatsWon: 0, spectrum: 50,
      };
      return { ...s, committees: [...s.committees, c] };
    });
  },
  updateCommittee(id: string, patch: Partial<Committee>) {
    set(
      (s) => ({ ...s, committees: s.committees.map((c) => (c.id === id ? { ...c, ...patch } : c)) }),
      { coalesceKey: `committee:${id}:${Object.keys(patch).join(',')}` },
    );
  },
  /** Wszystkie głosy naraz, np. z głosowania klasy; poprzedni podział zostaje w kolumnie Delta. */
  setAllVotes(votes: Record<string, number>) {
    set((s) => ({ ...s, snapshot: snapshotOf(s) ?? s.snapshot, committees: s.committees.map((c) => ({ ...c, votes: votes[c.id] ?? c.votes })) }));
  },
  removeCommittee(id: string) {
    set((s) => ({ ...s, committees: s.committees.filter((c) => c.id !== id) }));
  },

  // — Legislacja —
  /** Uruchamia zdarzenie FSM. Rzuca DomainError, gdy zdarzenie jest niedozwolone. */
  dispatchLegislative(event: LegislativeEvent): VoteRecord | undefined {
    let vote: VoteRecord | undefined;
    set((s) => {
      const r = transition(s.legislativeSession, event, {
        totalSeats: s.config.totalSeats,
        quorumRequired: s.config.quorumRequired,
      });
      vote = r.vote;
      return { ...s, legislativeSession: r.session };
    });
    return vote;
  },
  selectBillPreset(presetId: string, title: string) {
    set((s) => ({ ...s, legislativeSession: createLegislativeSession(title, presetId) }));
  },
  setBillTitle(title: string) {
    set(
      (s) => ({ ...s, legislativeSession: { ...s.legislativeSession, billTitle: title, billPresetId: null } }),
      { coalesceKey: 'billTitle' },
    );
  },
  restartBill() {
    set((s) => ({
      ...s,
      legislativeSession: createLegislativeSession(s.legislativeSession.billTitle, s.legislativeSession.billPresetId),
    }));
  },
  setPresidentName(name: string) {
    set(
      (s) => ({ ...s, legislativeSession: { ...s.legislativeSession, presidentName: name } }),
      { coalesceKey: 'presidentName' },
    );
  },

  /**
   * Po zmianie języka tłumaczy nazwy komitetów z zestawu demonstracyjnego,
   * o ile użytkownik ich nie zmienił (nazwy własne użytkownika pozostają bez zmian).
   */
  relocalizePresets(lang: Lang) {
    set((s) => {
      let changed = false;
      const committees = s.committees.map((c) => {
        const preset = committeePresets.find((p) => p.id === c.id);
        if (!preset || c.name === preset.name[lang] || !Object.values(preset.name).includes(c.name)) return c;
        changed = true;
        return { ...c, name: preset.name[lang] };
      });
      return changed ? { ...s, committees } : s;
    }, { skipHistory: true });
  },

  // — Sesja —
  setClassLabel(classLabel: string) {
    set((s) => ({ ...s, classLabel }), { coalesceKey: 'classLabel' });
  },
  setStudents(students: string[]) {
    set((s) => ({ ...s, students }), { coalesceKey: 'students' });
  },
  newSession(lang: Lang) {
    simStore.replace(createInitialState(lang), false);
  },
  loadSession(state: SessionState) {
    simStore.replace(state, false);
  },
};
