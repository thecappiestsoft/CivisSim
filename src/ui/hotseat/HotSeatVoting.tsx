/**
 * Tryb Hot-Seat: tajne głosowanie klubowe przy jednym komputerze.
 * Każda grupa widzi najpierw pełnoekranową „kurtynę prywatności”, a dopiero po kliknięciu – formularz.
 * Po zatwierdzeniu formularz znika, a kurtyna zasłania wpisy przed kolejną grupą.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { sumTally } from '../../core/coalitionCalc';
import type { VoteTally } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { CheckIcon, EyeIcon, EyeOffIcon, XIcon } from '../common/icons';
import { NumberInput } from '../common/NumberInput';
import { partyStyle } from '../common/cssVars';

export interface HotSeatClub {
  id: string;
  name: string;
  colorHex: string;
  seats: number;
}

interface Props {
  clubs: HotSeatClub[];
  title: string;
  onComplete: (byClub: Record<string, VoteTally>) => void;
  onCancel: () => void;
}

type Phase = 'curtain' | 'form' | 'done';
const EMPTY: VoteTally = { za: 0, przeciw: 0, wstrz: 0 };

export function HotSeatVoting({ clubs, title, onComplete, onCancel }: Props) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('curtain');
  const [byClub, setByClub] = useState<Record<string, VoteTally>>({});
  const [form, setForm] = useState<VoteTally>(EMPTY);

  const club = clubs[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [onCancel]);

  const submitClub = () => {
    const next = { ...byClub, [club.id]: form };
    setByClub(next);
    setForm(EMPTY);
    if (index + 1 < clubs.length) {
      setIndex(index + 1);
      setPhase('curtain');
    } else {
      setPhase('done');
    }
  };

  const used = sumTally(form);
  const over = club ? used > club.seats : false;

  const content = (
    <div className="hotseat" role="dialog" aria-modal="true" aria-label={title}>
      <button className="hotseat__cancel btn btn--ghost" onClick={onCancel}>
        <XIcon /> {t('hotseat.cancel')}
      </button>

      {phase === 'curtain' && club && (
        <button
          className="hotseat__curtain"
          style={partyStyle(club.colorHex)}
          onClick={() => setPhase('form')}
          autoFocus
        >
          <span className="hotseat__progress">{t('hotseat.progress', { i: index + 1, n: clubs.length })}</span>
          <EyeOffIcon className="hotseat__icon" />
          <span className="hotseat__turn">{t('hotseat.turn', { name: club.name })}</span>
          <span className="hotseat__reveal">
            <EyeIcon /> {t('hotseat.reveal')}
          </span>
          <span className="hotseat__privacy">{t('hotseat.privacy')}</span>
        </button>
      )}

      {phase === 'form' && club && (
        <div className="hotseat__panel" style={partyStyle(club.colorHex)}>
          <div className="hotseat__panel-head">
            <span className="hotseat__progress">{t('hotseat.progress', { i: index + 1, n: clubs.length })}</span>
            <h2>{club.name}</h2>
            <p className="muted">{title}</p>
            <p>{t('hotseat.clubSeats', { n: club.seats })}</p>
          </div>
          <div className="tally-inputs tally-inputs--big">
            {(['za', 'przeciw', 'wstrz'] as const).map((k) => (
              <label key={k} className={`tally-field tally-field--${k}`}>
                <span>{t(`vote.${k}`)}</span>
                <NumberInput value={form[k]} min={0} max={club.seats} onChange={(n) => setForm({ ...form, [k]: n })} />
              </label>
            ))}
          </div>
          <div className="hotseat__quick">
            <button className="btn" onClick={() => setForm({ za: club.seats, przeciw: 0, wstrz: 0 })}>
              {t('hotseat.allIn')}: {t('vote.za')}
            </button>
            <button className="btn" onClick={() => setForm({ za: 0, przeciw: club.seats, wstrz: 0 })}>
              {t('hotseat.allIn')}: {t('vote.przeciw')}
            </button>
          </div>
          <p className={over ? 'error-text' : 'muted'}>
            {over ? t('hotseat.tooMany', { n: club.seats }) : t('hotseat.absent', { n: club.seats - used })}
          </p>
          <button className="btn btn--primary btn--lg" disabled={over} onClick={submitClub}>
            <EyeOffIcon /> {t('hotseat.submitAndHide')}
          </button>
        </div>
      )}

      {phase === 'done' && (
        <div className="hotseat__panel">
          <CheckIcon className="hotseat__icon hotseat__icon--ok" />
          <h2>{t('hotseat.allDone')}</h2>
          <p className="muted">{t('hotseat.secretNote')}</p>
          <button className="btn btn--primary btn--lg" onClick={() => onComplete(byClub)} autoFocus>
            {t('hotseat.announce')}
          </button>
        </div>
      )}
    </div>
  );

  return createPortal(content, document.body);
}
