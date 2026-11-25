import type { AllocationMethod, Committee, DistrictMode, ElectoralConfig, LegislativeSession } from '../core/types';

/** Migawka wyniku do trybu „Co jeśli?” (kolumna Delta). */
export interface SeatSnapshot {
  method: AllocationMethod;
  districtMode: DistrictMode;
  seats: Record<string, number>;
}

/** Cały serializowalny stan lekcji (to, co trafia do pliku .civis). */
export interface SessionState {
  classLabel: string;
  createdAt: string;
  config: ElectoralConfig;
  committees: Committee[];
  snapshot: SeatSnapshot | null;
  legislativeSession: LegislativeSession;
  /** Lista uczniów do losowania roli Prezydenta. */
  students: string[];
}
