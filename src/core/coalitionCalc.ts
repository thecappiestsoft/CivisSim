/**
 * coalitionCalc.ts – weryfikacja większości (zwykłej, bezwzględnej, kwalifikowanej 3/5)
 * oraz kalkulator koalicji. Wyłącznie arytmetyka całkowitoliczbowa.
 */
import type { VoteTally } from './types';

export const sumTally = (t: VoteTally): number => t.za + t.przeciw + t.wstrz;

/** Kworum: liczba obecnych (głosujących) >= wymaganego minimum (domyślnie N/2). */
export const isQuorumMet = (t: VoteTally, quorumRequired: number): boolean => sumTally(t) >= quorumRequired;

/** Kworum wymagane przy ustawowym składzie N (połowa ustawowej liczby posłów). */
export const quorumFor = (totalSeats: number): number => Math.ceil(totalSeats / 2);

/** Większość zwykła: ZA > PRZECIW (wstrzymujące się nie liczą). */
export const simpleMajority = (t: VoteTally): boolean => t.za > t.przeciw;

/** Większość bezwzględna: ZA > (PRZECIW + WSTRZ). */
export const absoluteMajority = (t: VoteTally): boolean => t.za > t.przeciw + t.wstrz;

/** Liczba głosów ZA wymagana do większości 3/5 – ceil(0.6 * obecnych) liczone całkowitoliczbowo. */
export const qualifiedThreeFifthsRequired = (t: VoteTally): number => Math.ceil((3 * sumTally(t)) / 5);

/** Większość kwalifikowana 3/5: ZA >= ceil(0.6 * (ZA + PRZECIW + WSTRZ)). */
export const qualifiedThreeFifths = (t: VoteTally): boolean => sumTally(t) > 0 && t.za >= qualifiedThreeFifthsRequired(t);

/** Walidacja wyniku głosowania względem liczby mandatów. */
export function isValidTally(t: VoteTally, totalSeats: number): boolean {
  const ok = (n: number) => Number.isInteger(n) && n >= 0;
  return ok(t.za) && ok(t.przeciw) && ok(t.wstrz) && sumTally(t) <= totalSeats;
}

// ───────────────────────── Kalkulator koalicji ─────────────────────────

export interface CoalitionThresholds {
  /** Większość ustawowego składu (np. 231 z 460). */
  majority: number;
  /** 3/5 ustawowego składu (np. 276 z 460) – odrzucenie weta przy pełnej obecności. */
  threeFifths: number;
  /** 2/3 ustawowego składu (np. 307 z 460) – zmiana Konstytucji. */
  twoThirds: number;
}

export function coalitionThresholds(totalSeats: number): CoalitionThresholds {
  return {
    majority: Math.floor(totalSeats / 2) + 1,
    threeFifths: Math.ceil((3 * totalSeats) / 5),
    twoThirds: Math.ceil((2 * totalSeats) / 3),
  };
}

export interface CoalitionCheck {
  seats: number;
  hasMajority: boolean;
  hasThreeFifths: boolean;
  hasTwoThirds: boolean;
  missingForMajority: number;
}

export function checkCoalition(memberSeats: number[], totalSeats: number): CoalitionCheck {
  const seats = memberSeats.reduce((s, n) => s + n, 0);
  const th = coalitionThresholds(totalSeats);
  return {
    seats,
    hasMajority: seats >= th.majority,
    hasThreeFifths: seats >= th.threeFifths,
    hasTwoThirds: seats >= th.twoThirds,
    missingForMajority: Math.max(0, th.majority - seats),
  };
}
