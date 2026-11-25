import { useI18n } from '../../../i18n/I18nContext';
import { VotePanel } from '../VotePanel';
import type { StageProps } from './stageProps';

/** Sejm rozpatruje stanowisko Senatu (odrzucenie wymaga większości bezwzględnej). */
export function SenateVoteStage({ session, fire }: StageProps) {
  const { t } = useI18n();
  const rejected = session.senateDecision === 'REJECT';

  return (
    <div className="stack">
      <p className="callout callout--info">{t(rejected ? 'parliament.senateVoteIntroReject' : 'parliament.senateVoteIntroAmend')}</p>
      {!rejected && session.senateAmendments.length > 0 && (
        <div>
          <h3>{t('parliament.senateAmendmentsTitle')}</h3>
          <ul className="amendment-list">
            {session.senateAmendments.map((a) => (
              <li key={a.id}>
                <span>{a.title}</span>
                <span className="badge">{t(`parliament.amendmentStatus.${a.status}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <VotePanel
        title={t('parliament.senateVoteTitle')}
        rule="ABSOLUTE"
        hint={t('parliament.senateVoteHint')}
        onSubmit={(tally, byClub) => fire({ type: 'VOTE_SENATE_DECISION', tally, byClub })}
      />
    </div>
  );
}
