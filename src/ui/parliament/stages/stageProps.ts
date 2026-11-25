import type { LegislativeEvent, LegislativeSession } from '../../../core/types';

/** Wspólne propsy paneli etapów legislacyjnych. */
export interface StageProps {
  session: LegislativeSession;
  /** Wysyła zdarzenie do maszyny stanów (obsługa błędów po stronie rodzica). */
  fire: (event: LegislativeEvent) => void;
}
