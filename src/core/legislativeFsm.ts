/**
 * legislativeFsm.ts – deterministyczna maszyna stanów ścieżki legislacyjnej
 * (Konstytucja RP, art. 118–122). Funkcje są czyste: zwracają NOWY obiekt sesji.
 */
import {
  absoluteMajority,
  isQuorumMet,
  isValidTally,
  qualifiedThreeFifths,
  simpleMajority,
} from './coalitionCalc';
import {
  DomainError,
  type Amendment,
  type LegislativeEvent,
  type LegislativeSession,
  type LegislativeStage,
  type VoteKind,
  type VoteRecord,
  type VoteTally,
} from './types';
import { makeId } from './random';

export type EventType = LegislativeEvent['type'];

/** Dozwolone zdarzenia w każdym stanie. */
export const ALLOWED_EVENTS: Record<LegislativeStage, EventType[]> = {
  SEJM_READING_1_2: ['SUBMIT_AMENDMENT', 'PROCEED_TO_READING_3'],
  SEJM_READING_3: ['VOTE_FINAL_BILL'],
  SENATE_REVIEW: ['SENATE_ACCEPT', 'SENATE_AMEND', 'SENATE_REJECT', 'SENATE_TIMEOUT'],
  SEJM_SENATE_VOTE: ['VOTE_SENATE_DECISION'],
  PRESIDENT_DESK: ['SIGN_BILL', 'VETO_BILL', 'REFER_TO_TK'],
  SEJM_VETO_OVERRIDE: ['VOTE_OVERRIDE_VETO'],
  TK_REVIEW: ['TK_CONSTITUTIONAL', 'TK_UNCONSTITUTIONAL'],
  ENACTED: [],
  REJECTED_SEJM: [],
  REJECTED_FINAL: [],
  REJECTED_VETO: [],
  REJECTED_TK: [],
};

export const TERMINAL_STAGES: LegislativeStage[] = [
  'ENACTED', 'REJECTED_SEJM', 'REJECTED_FINAL', 'REJECTED_VETO', 'REJECTED_TK',
];

export const isTerminal = (s: LegislativeStage): boolean => TERMINAL_STAGES.includes(s);
export const canFire = (s: LegislativeStage, e: EventType): boolean => ALLOWED_EVENTS[s].includes(e);

export interface FsmContext {
  totalSeats: number;
  quorumRequired: number;
  now?: () => string;
}

export function createLegislativeSession(billTitle: string, billPresetId: string | null = null): LegislativeSession {
  return {
    billTitle,
    billPresetId,
    currentStage: 'SEJM_READING_1_2',
    sejmAmendments: [],
    sejmVotesHistory: [],
    senateAmendments: [],
    senateDecision: null,
    presidentialAction: null,
    presidentName: '',
    log: [],
  };
}

/** Wynik przejścia – nowa sesja + ewentualny rekord głosowania (do pokazania w UI). */
export interface TransitionResult {
  session: LegislativeSession;
  vote?: VoteRecord;
}

export function transition(
  session: LegislativeSession,
  event: LegislativeEvent,
  ctx: FsmContext,
): TransitionResult {
  const from = session.currentStage;
  if (!canFire(from, event.type)) throw new DomainError('ERR_EVENT_NOT_ALLOWED', `${event.type} @ ${from}`);
  const at = ctx.now?.() ?? new Date().toISOString();

  let s: LegislativeSession = { ...session };
  let vote: VoteRecord | undefined;

  const recordVote = (kind: VoteKind, tally: VoteTally, passed: boolean, byClub?: Record<string, VoteTally>, subject?: string) => {
    if (!isValidTally(tally, ctx.totalSeats)) throw new DomainError('ERR_INVALID_TALLY');
    vote = {
      id: makeId('vote'), kind, stage: from, tally, quorumMet: isQuorumMet(tally, ctx.quorumRequired),
      passed, byClub, subject, at,
    };
    s.sejmVotesHistory = [...s.sejmVotesHistory, vote];
  };
  const quorum = (t: VoteTally) => isQuorumMet(t, ctx.quorumRequired);

  switch (event.type) {
    case 'SUBMIT_AMENDMENT': {
      const passed = quorum(event.tally) && simpleMajority(event.tally);
      recordVote('AMENDMENT', event.tally, passed, event.byClub, event.title);
      const amendment: Amendment = { id: makeId('pop'), title: event.title, status: passed ? 'ACCEPTED' : 'REJECTED' };
      s.sejmAmendments = [...s.sejmAmendments, amendment];
      break; // pozostajemy w SEJM_READING_1_2
    }
    case 'PROCEED_TO_READING_3':
      s.currentStage = 'SEJM_READING_3';
      break;

    case 'VOTE_FINAL_BILL': {
      const passed = quorum(event.tally) && simpleMajority(event.tally);
      recordVote('FINAL_BILL', event.tally, passed, event.byClub);
      s.currentStage = passed ? 'SENATE_REVIEW' : 'REJECTED_SEJM';
      break;
    }

    case 'SENATE_ACCEPT':
      s.senateDecision = 'ACCEPT';
      s.currentStage = 'PRESIDENT_DESK';
      break;
    case 'SENATE_TIMEOUT': // brak uchwały w 30 dni = przyjęcie w brzmieniu Sejmu
      s.senateDecision = 'TIMEOUT';
      s.currentStage = 'PRESIDENT_DESK';
      break;
    case 'SENATE_AMEND': {
      const titles = event.amendments.map((t) => t.trim()).filter(Boolean);
      if (titles.length === 0) throw new DomainError('ERR_NO_AMENDMENTS');
      s.senateDecision = 'AMEND';
      s.senateAmendments = titles.map((title) => ({ id: makeId('pop'), title, status: 'PENDING' }));
      s.currentStage = 'SEJM_SENATE_VOTE';
      break;
    }
    case 'SENATE_REJECT':
      s.senateDecision = 'REJECT';
      s.currentStage = 'SEJM_SENATE_VOTE';
      break;

    case 'VOTE_SENATE_DECISION': {
      // Sejm odrzuca stanowisko Senatu większością bezwzględną przy kworum.
      const senateOverruled = quorum(event.tally) && absoluteMajority(event.tally);
      recordVote('SENATE_DECISION', event.tally, senateOverruled, event.byClub);
      if (s.senateDecision === 'REJECT') {
        s.currentStage = senateOverruled ? 'PRESIDENT_DESK' : 'REJECTED_FINAL';
      } else {
        s.senateAmendments = s.senateAmendments.map((a) => ({
          ...a, status: senateOverruled ? 'REJECTED' : 'ACCEPTED',
        }));
        s.currentStage = 'PRESIDENT_DESK';
      }
      break;
    }

    case 'SIGN_BILL':
      s.presidentialAction = 'SIGN';
      s.currentStage = 'ENACTED';
      break;
    case 'VETO_BILL':
      s.presidentialAction = 'VETO';
      s.currentStage = 'SEJM_VETO_OVERRIDE';
      break;
    case 'REFER_TO_TK':
      s.presidentialAction = 'REFER_TO_TK';
      s.currentStage = 'TK_REVIEW';
      break;
    case 'TK_CONSTITUTIONAL': // art. 122 ust. 3 – Prezydent nie może odmówić podpisu
      s.currentStage = 'ENACTED';
      break;
    case 'TK_UNCONSTITUTIONAL':
      s.currentStage = 'REJECTED_TK';
      break;

    case 'VOTE_OVERRIDE_VETO': {
      const passed = quorum(event.tally) && qualifiedThreeFifths(event.tally);
      recordVote('VETO_OVERRIDE', event.tally, passed, event.byClub);
      s.currentStage = passed ? 'ENACTED' : 'REJECTED_VETO';
      break;
    }
  }

  s = { ...s, log: [...s.log, { at, from, to: s.currentStage, event: event.type }] };
  return { session: s, vote };
}

/** Główna ścieżka – do wizualizacji „gdzie jesteśmy” w UI. */
export const MAIN_PATH: LegislativeStage[] = [
  'SEJM_READING_1_2',
  'SEJM_READING_3',
  'SENATE_REVIEW',
  'SEJM_SENATE_VOTE',
  'PRESIDENT_DESK',
  'SEJM_VETO_OVERRIDE',
  'TK_REVIEW',
];
