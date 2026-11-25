/**
 * Minimalny store z jednokierunkowym przepływem danych i historią Undo/Redo.
 * (Odpowiednik Zustand bez zależności – ~80 linii, w pełni serializowalny stan.)
 */
import { useSyncExternalStore } from 'react';

export interface SetOptions {
  /**
   * Kolejne zmiany z tym samym kluczem w krótkim odstępie czasu łączą się w jeden krok historii
   * (np. wpisywanie tekstu w pole – nie chcemy 20 kroków Undo dla jednego słowa).
   */
  coalesceKey?: string;
  /** Nie zapisuj w historii (np. zmiany techniczne). */
  skipHistory?: boolean;
}

export interface HistoryStore<T> {
  getState: () => T;
  setState: (updater: (prev: T) => T, opts?: SetOptions) => void;
  /** Zastępuje cały stan (np. wczytanie pliku). */
  replace: (next: T, clearHistory?: boolean) => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  subscribe: (listener: () => void) => () => void;
}

const HISTORY_LIMIT = 100;
const COALESCE_MS = 800;

export function createHistoryStore<T>(initial: T): HistoryStore<T> {
  let state = initial;
  let past: T[] = [];
  let future: T[] = [];
  let lastKey: string | undefined;
  let lastAt = 0;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  return {
    getState: () => state,
    setState(updater, opts = {}) {
      const next = updater(state);
      if (next === state) return;
      const now = Date.now();
      const coalesce = opts.coalesceKey !== undefined && opts.coalesceKey === lastKey && now - lastAt < COALESCE_MS;
      if (!opts.skipHistory && !coalesce) {
        past = [...past, state].slice(-HISTORY_LIMIT);
        future = [];
      }
      lastKey = opts.coalesceKey;
      lastAt = now;
      state = next;
      emit();
    },
    replace(next, clearHistory = true) {
      if (clearHistory) { past = []; future = []; } else { past = [...past, state].slice(-HISTORY_LIMIT); future = []; }
      lastKey = undefined;
      state = next;
      emit();
    },
    undo() {
      const prev = past[past.length - 1];
      if (prev === undefined) return;
      past = past.slice(0, -1);
      future = [state, ...future];
      lastKey = undefined;
      state = prev;
      emit();
    },
    redo() {
      const [next, ...rest] = future;
      if (next === undefined) return;
      future = rest;
      past = [...past, state];
      lastKey = undefined;
      state = next;
      emit();
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Hook React: subskrypcja wycinka stanu (selektor musi zwracać stabilne referencje). */
export function useStore<T, S>(store: HistoryStore<T>, selector: (s: T) => S): S {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()), () => selector(store.getState()));
}
