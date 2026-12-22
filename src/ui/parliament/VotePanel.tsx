import { useState } from 'react';
import {
  absoluteMajority,
  isQuorumMet,
  isValidTally,
  qualifiedThreeFifths,
  qualifiedThreeFifthsRequired,
  simpleMajority,
  sumTally,
} from '../../core/coalitionCalc';
import type { VoteTally } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { SejmClassVote } from '../../room/ClassVoting';
import { announce, openRoundOf, useRoom } from '../../room/room';
import { seatsOf, useElection, useSim } from '../../store/simStore';
import { CheckIcon, EyeOffIcon, HandIcon, MinusIcon, PlusIcon, XIcon } from '../common/icons';
import { Segmented } from '../common/Segmented';
import { NumberInput } from '../common/NumberInput';
import { HotSeatVoting, type HotSeatClub } from '../hotseat/HotSeatVoting';

export type MajorityRule = 'SIMPLE' | 'ABSOLUTE' | 'QUALIFIED_3_5';

interface Props {
  title: string;
  rule: MajorityRule;
  hint?: string;
  /** Treść poprawki – wraca do pola po odświeżeniu strony w trakcie głosowania klasy. */
  subject?: string;
  disabled?: boolean;
  onSubmit: (tally: VoteTally, byClub?: Record<string, VoteTally>) => void;
}

const EMPTY: VoteTally = { za: 0, przeciw: 0, wstrz: 0 };

export function evaluateRule(rule: MajorityRule, t: VoteTally): boolean {
  if (rule === 'SIMPLE') return simpleMajority(t);
  if (rule === 'ABSOLUTE') return absoluteMajority(t);
  return qualifiedThreeFifths(t);
}

/** Panel głosowania: jawne (sumy) lub tajne klubowe (Hot-Seat) + podgląd reguły większości. */
export function VotePanel({ title, rule, hint, subject, disabled, onSubmit }: Props) {
  const { t } = useI18n();
  const config = useSim((s) => s.config);
  const committees = useSim((s) => s.committees);
  const seats = seatsOf(useElection());
  const [mode, setMode] = useState<'open' | 'hotseat' | 'room'>('open');
  const roomVote = openRoundOf(useRoom().host, 'sejm') !== null;
  const shown = roomVote ? 'room' : mode;
  const [tally, setTally] = useState<VoteTally>(EMPTY);
  const [hotseatOpen, setHotseatOpen] = useState(false);

  const clubs: HotSeatClub[] = committees
    .filter((c) => (seats[c.id] ?? 0) > 0)
    .sort((a, b) => a.spectrum - b.spectrum)
    .map((c) => ({ id: c.id, name: c.name, colorHex: c.colorHex, seats: seats[c.id] }));

  const valid = isValidTally(tally, config.totalSeats);
  const quorum = isQuorumMet(tally, config.quorumRequired);
  const passes = quorum && evaluateRule(rule, tally);

  const ruleText =
    rule === 'SIMPLE'
      ? t('vote.ruleSimple')
      : rule === 'ABSOLUTE'
        ? t('vote.ruleAbsolute')
        : t('vote.ruleQualified', { n: qualifiedThreeFifthsRequired(tally) });

  const submit = (finalTally: VoteTally, byClub?: Record<string, VoteTally>) => {
    announce({ title, passed: isQuorumMet(finalTally, config.quorumRequired) && evaluateRule(rule, finalTally), tally: finalTally });
    onSubmit(finalTally, byClub);
    setTally(EMPTY);
  };

  const finishHotseat = (byClub: Record<string, VoteTally>) => {
    setHotseatOpen(false);
    const total = Object.values(byClub).reduce<VoteTally>(
      (acc, v) => ({ za: acc.za + v.za, przeciw: acc.przeciw + v.przeciw, wstrz: acc.wstrz + v.wstrz }),
      EMPTY,
    );
    submit(total, byClub);
  };

  return (
    <div className="vote-panel">
      <div className="vote-panel__head">
        <h3>{title}</h3>
        <Segmented
          ariaLabel={title}
          size="sm"
          className="segmented--three"
          value={shown}
          onChange={setMode}
          options={[
            { value: 'open', label: t('vote.modeOpen') },
            { value: 'hotseat', label: <><EyeOffIcon /> {t('vote.modeHotseat')}</> },
            { value: 'room', label: t('room.mode') },
          ]}
        />
      </div>
      {hint && <p className="muted">{hint}</p>}
      <p className="rule-pill">{ruleText}</p>

      {shown === 'open' ? (
        <>
          <div className="counters">
            {(['za', 'przeciw', 'wstrz'] as const).map((k) => {
              const label = t(`vote.${k}`);
              const set = (n: number) => setTally({ ...tally, [k]: Math.max(0, Math.min(config.totalSeats, n)) });
              const Icon = k === 'za' ? CheckIcon : k === 'przeciw' ? XIcon : MinusIcon;
              return (
                <div key={k} className={`counter counter--${k}`}>
                  <label className="counter__label" htmlFor={`tally-${k}`}>
                    <Icon /> {label}
                  </label>
                  <div className="counter__row">
                    <button type="button" className="counter__btn" aria-label={t('vote.decrease', { label })} onClick={() => set(tally[k] - 1)}>
                      <MinusIcon />
                    </button>
                    <NumberInput id={`tally-${k}`} className="counter__input" value={tally[k]} min={0} max={config.totalSeats} onChange={set} />
                    <button type="button" className="counter__btn" aria-label={t('vote.increase', { label })} onClick={() => set(tally[k] + 1)}>
                      <PlusIcon />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="vote-preview">
            <span>{t('vote.present', { n: sumTally(tally) })}</span>
            <span className={quorum ? 'ok-text' : 'error-text'}>
              {t(quorum ? 'vote.quorumOk' : 'vote.quorumMissing', { n: config.quorumRequired })}
            </span>
            {!valid ? (
              <strong className="error-text">{t('vote.tooMany', { n: config.totalSeats })}</strong>
            ) : (
              <strong className={passes ? 'ok-text' : 'error-text'}>{t(passes ? 'vote.willPass' : 'vote.willFail')}</strong>
            )}
          </div>
          <button className="btn btn--console" disabled={disabled || !valid} onClick={() => submit(tally)}>
            <HandIcon /> {t('vote.submit')}
          </button>
        </>
      ) : clubs.length === 0 ? (
        <p className="callout callout--info">{t('vote.hotseatNeedsSeats')}</p>
      ) : shown === 'room' ? (
        <SejmClassVote clubs={clubs} title={title} hint={hint} subject={subject} disabled={disabled} onComplete={finishHotseat} />
      ) : (
        <>
          <p className="muted">{t('vote.hotseatInfo')}</p>
          <ul className="club-chips">
            {clubs.map((c) => (
              <li key={c.id}>
                <span className="swatch" style={{ background: c.colorHex }} /> {c.name} <b>{c.seats}</b>
              </li>
            ))}
          </ul>
          <button className="btn btn--console" disabled={disabled} onClick={() => setHotseatOpen(true)}>
            <EyeOffIcon /> {t('vote.hotseatStart')}
          </button>
          {hotseatOpen && (
            <HotSeatVoting clubs={clubs} title={title} onComplete={finishHotseat} onCancel={() => setHotseatOpen(false)} />
          )}
        </>
      )}
    </div>
  );
}
