import { useState } from 'react';
import { useI18n } from '../../../i18n/I18nContext';
import { openRoundOf, useRoom } from '../../../room/room';
import { BILL_PRESETS } from '../../../store/simStore';
import { ChevronRight } from '../../common/icons';
import { VotePanel } from '../VotePanel';
import type { StageProps } from './stageProps';

/** I i II czytanie: zgłaszanie i głosowanie poprawek, przejście do III czytania. */
export function SejmReadingStage({ session, fire }: StageProps) {
  const { t, lang } = useI18n();
  const [typed, setTitle] = useState('');
  // W trakcie głosowania klasy treść poprawki jest zablokowana: uczniowie głosują nad tym, co widzą na telefonach.
  const voted = openRoundOf(useRoom().host, 'sejm')?.meta.subject;
  const title = voted ?? typed;
  const preset = BILL_PRESETS.find((b) => b.id === session.billPresetId);
  const suggestions = (preset?.suggestedAmendments ?? []).map((a) => a[lang]);

  return (
    <div className="stack">
      <div className="amendments">
        <h3>{t('parliament.amendmentsTitle')}</h3>
        {session.sejmAmendments.length === 0 ? (
          <p className="muted">{t('parliament.noAmendments')}</p>
        ) : (
          <ul className="amendment-list">
            {session.sejmAmendments.map((a) => (
              <li key={a.id}>
                <span>{a.title}</span>
                <span className={`badge ${a.status === 'ACCEPTED' ? 'badge--ok' : a.status === 'REJECTED' ? 'badge--bad' : ''}`}>
                  {t(`parliament.amendmentStatus.${a.status}`)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className="field">
        <span className="field__label">{t('parliament.amendmentTitle')}</span>
        <input className="input" value={title} disabled={voted !== undefined} placeholder={t('parliament.amendmentPlaceholder')} onChange={(e) => setTitle(e.target.value)} />
      </label>
      {suggestions.length > 0 && (
        <div className="suggestions">
          <span className="muted small">{t('parliament.suggested')}</span>
          {suggestions.map((s) => (
            <button key={s} className="chip" disabled={voted !== undefined} onClick={() => setTitle(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <VotePanel
        title={t('parliament.voteOnAmendment')}
        rule="SIMPLE"
        hint={title.trim() ? `„${title.trim()}”` : t('parliament.amendmentNeedsTitle')}
        subject={title.trim()}
        disabled={!title.trim()}
        onSubmit={(tally, byClub) => {
          fire({ type: 'SUBMIT_AMENDMENT', title: title.trim(), tally, byClub });
          setTitle('');
        }}
      />

      <button className="btn btn--lg" onClick={() => fire({ type: 'PROCEED_TO_READING_3' })}>
        {t('parliament.proceedTo3')} <ChevronRight />
      </button>
    </div>
  );
}
