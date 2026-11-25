/**
 * Wspólne typy domenowe CivisSim.
 * Ten plik NIE może importować niczego z warstwy UI ani store.
 */

export type AllocationMethod = 'DHONDT' | 'SAINTE_LAGUE' | 'SAINTE_LAGUE_MOD' | 'HARE_NIEMEYER';

export type CommitteeType = 'SINGLE' | 'COALITION';

/** SINGLE = jeden okręg (np. szkolny), PL41 = 41 okręgów sejmowych. */
export type DistrictMode = 'SINGLE' | 'PL41';

export interface Committee {
  id: string;
  name: string;
  colorHex: string;
  type: CommitteeType;
  isNationalMinority: boolean;
  /** Głosy w skali kraju / symulacji (liczba całkowita >= 0). */
  votes: number;
  /** Wynik ostatniego przeliczenia (uzupełniany przy eksporcie). */
  seatsWon: number;
  /** Pozycja na osi lewica (0) – prawica (100); służy do układania sali. */
  spectrum: number;
}

export interface District {
  id: string;
  no: number;
  name: string;
  seats: number;
}

export interface ElectoralConfig {
  totalSeats: number;
  quorumRequired: number;
  singlePartyThreshold: number;
  coalitionThreshold: number;
  allocationMethod: AllocationMethod;
  districtMode: DistrictMode;
  /** Ziarno losowania deterministycznego (remisy, rozkład głosów w okręgach). */
  seed: string;
}

/** Jeden iloraz w macierzy podziału (metody dzielnikowe). */
export interface QuotientStep {
  committeeId: string;
  /** Numer dzielnika k = 1..M */
  k: number;
  /** Dzielnik pomnożony przez 10 (np. 1.4 -> 14, 3 -> 30) – operujemy na liczbach całkowitych. */
  divisorX10: number;
  votes: number;
  /** Wartość wyłącznie do wyświetlania (nie do porównań!). */
  displayValue: number;
  /** Pozycja w rankingu ilorazów (1 = najwyższy). */
  rank: number;
  isWinningSeat: boolean;
  /** Kryterium, które rozstrzygnęło remis z sąsiednim ilorazem (jeśli był remis). */
  tieBreak?: TieBreakCriterion;
}

export type TieBreakCriterion = 'DISTRICT_VOTES' | 'NATIONAL_VOTES' | 'LOT';

/** Wiersz tabeli metody Hare-Niemeyera (największych reszt). */
export interface HareRow {
  committeeId: string;
  votes: number;
  /** Kwota = votes * M / V (wartość do wyświetlenia). */
  quotaDisplay: number;
  baseSeats: number;
  /** Reszta jako licznik ułamka o mianowniku totalVotes. */
  remainderNumerator: number;
  remainderRank: number;
  bonusSeat: boolean;
  totalSeats: number;
  tieBreak?: TieBreakCriterion;
}

export interface DistrictResult {
  districtId: string;
  seatsAvailable: number;
  method: AllocationMethod;
  totalVotes: number;
  steps: QuotientStep[];
  hareRows: HareRow[];
  seats: Record<string, number>;
  /** Czy w podziale zadecydowało losowanie (do oznaczenia w UI). */
  usedLot: boolean;
}

export interface EligibilityRow {
  committeeId: string;
  votes: number;
  /** Udział 0..1 – wyłącznie do wyświetlania. Kwalifikacja liczona jest na liczbach całkowitych. */
  share: number;
  thresholdApplied: number | null;
  eligible: boolean;
  reason: 'MINORITY' | 'SINGLE_OK' | 'COALITION_OK' | 'BELOW_THRESHOLD' | 'NO_VOTES';
}

export interface ElectionResult {
  totalVotes: number;
  eligibility: EligibilityRow[];
  districts: DistrictResult[];
  seats: Record<string, number>;
  usedLot: boolean;
}

// ───────────────────────── Legislacja ─────────────────────────

export type LegislativeStage =
  | 'SEJM_READING_1_2'
  | 'SEJM_READING_3'
  | 'SENATE_REVIEW'
  | 'SEJM_SENATE_VOTE'
  | 'PRESIDENT_DESK'
  | 'SEJM_VETO_OVERRIDE'
  | 'TK_REVIEW'
  | 'ENACTED'
  | 'REJECTED_SEJM'
  | 'REJECTED_FINAL'
  | 'REJECTED_VETO'
  | 'REJECTED_TK';

export interface VoteTally {
  za: number;
  przeciw: number;
  wstrz: number;
}

export type AmendmentStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface Amendment {
  id: string;
  title: string;
  status: AmendmentStatus;
}

export type VoteKind =
  | 'AMENDMENT'
  | 'FINAL_BILL'
  | 'SENATE_DECISION'
  | 'VETO_OVERRIDE';

export interface VoteRecord {
  id: string;
  kind: VoteKind;
  stage: LegislativeStage;
  tally: VoteTally;
  quorumMet: boolean;
  passed: boolean;
  /** Opcjonalny rozkład głosów klubów (tryb Hot-Seat). */
  byClub?: Record<string, VoteTally>;
  subject?: string;
  at: string;
}

export type SenateDecision = 'ACCEPT' | 'AMEND' | 'REJECT' | 'TIMEOUT';
export type PresidentialAction = 'SIGN' | 'VETO' | 'REFER_TO_TK';

export interface LegislativeLogEntry {
  at: string;
  from: LegislativeStage;
  to: LegislativeStage;
  event: LegislativeEvent['type'];
}

export interface LegislativeSession {
  billTitle: string;
  /** Jeśli ustawiony – tytuł jest brany z presetu w bieżącym języku. */
  billPresetId: string | null;
  currentStage: LegislativeStage;
  sejmAmendments: Amendment[];
  sejmVotesHistory: VoteRecord[];
  senateAmendments: Amendment[];
  senateDecision: SenateDecision | null;
  presidentialAction: PresidentialAction | null;
  presidentName: string;
  log: LegislativeLogEntry[];
}

export type LegislativeEvent =
  | { type: 'SUBMIT_AMENDMENT'; title: string; tally: VoteTally; byClub?: Record<string, VoteTally> }
  | { type: 'PROCEED_TO_READING_3' }
  | { type: 'VOTE_FINAL_BILL'; tally: VoteTally; byClub?: Record<string, VoteTally> }
  | { type: 'SENATE_ACCEPT' }
  | { type: 'SENATE_AMEND'; amendments: string[] }
  | { type: 'SENATE_REJECT' }
  | { type: 'SENATE_TIMEOUT' }
  | { type: 'VOTE_SENATE_DECISION'; tally: VoteTally; byClub?: Record<string, VoteTally> }
  | { type: 'SIGN_BILL' }
  | { type: 'VETO_BILL' }
  | { type: 'REFER_TO_TK' }
  | { type: 'TK_CONSTITUTIONAL' }
  | { type: 'TK_UNCONSTITUTIONAL' }
  | { type: 'VOTE_OVERRIDE_VETO'; tally: VoteTally; byClub?: Record<string, VoteTally> };

/** Błąd domenowy – UI tłumaczy go po kodzie na komunikat dydaktyczny. */
export class DomainError extends Error {
  constructor(
    public readonly code:
      | 'ERR_NO_COMMITTEE_PASSED_THRESHOLD'
      | 'ERR_NO_VOTES'
      | 'ERR_INVALID_SEATS'
      | 'ERR_EVENT_NOT_ALLOWED'
      | 'ERR_INVALID_TALLY'
      | 'ERR_NO_AMENDMENTS',
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'DomainError';
  }
}
