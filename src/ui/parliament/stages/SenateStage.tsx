import { useState } from 'react';
import { useI18n } from '../../../i18n/I18nContext';
import { BILL_PRESETS } from '../../../store/simStore';
import { CheckIcon, ClockIcon, PenIcon, XIcon } from '../../common/icons';
import type { StageProps } from './stageProps';

/** Senat: przyjęcie bez poprawek, poprawki, odrzucenie lub upływ 30 dni. */
export function SenateStage({ session, fire }: StageProps) {
  const { t, lang } = useI18n();
  const [text, setText] = useState('');
  const preset = BILL_PRESETS.find((b) => b.id === session.billPresetId);
  const amendments = text.split('\n').map((s) => s.trim()).filter(Boolean);

  return (
    <div className="stack">
      <div className="choice-grid">
        <button className="btn btn--ok" onClick={() => fire({ type: 'SENATE_ACCEPT' })}>
          <CheckIcon /> {t('parliament.senateAccept')}
        </button>
        <button className="btn btn--bad" onClick={() => fire({ type: 'SENATE_REJECT' })}>
          <XIcon /> {t('parliament.senateReject')}
        </button>
      </div>

      <label className="field">
        <span className="field__label">{t('parliament.senateAmendmentsLabel')}</span>
        <textarea className="input textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {preset && (
        <div className="suggestions">
          <span className="muted small">{t('parliament.suggested')}</span>
          {preset.suggestedAmendments.map((a) => (
            <button key={a[lang]} className="chip" onClick={() => setText((v) => (v.trim() ? `${v.trim()}\n${a[lang]}` : a[lang]))}>
              {a[lang]}
            </button>
          ))}
        </div>
      )}
      <button className="btn btn--neutral" disabled={amendments.length === 0} onClick={() => fire({ type: 'SENATE_AMEND', amendments })}>
        <PenIcon /> {t('parliament.senateAmend')} ({amendments.length})
      </button>

      <button className="btn btn--ghost" onClick={() => fire({ type: 'SENATE_TIMEOUT' })}>
        <ClockIcon /> {t('parliament.senateTimeout')}
      </button>
    </div>
  );
}
