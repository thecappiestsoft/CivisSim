import { useEffect } from 'react';
import { saveAutosave } from './persistence';
import { simStore } from './simStore';

/** Zapisuje stan do localStorage (z opóźnieniem), aby przetrwał przypadkowe zamknięcie karty. */
export function useAutosave(delayMs = 800): void {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = simStore.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => saveAutosave(simStore.getState()), delayMs);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [delayMs]);
}
