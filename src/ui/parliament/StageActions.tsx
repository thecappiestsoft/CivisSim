import { isTerminal } from '../../core/legislativeFsm';
import { useI18n } from '../../i18n/I18nContext';
import { actions } from '../../store/simStore';
import { CheckIcon, RefreshIcon, XIcon } from '../common/icons';
import { PresidentStage } from './stages/PresidentStage';
import { SejmReadingStage } from './stages/SejmReadingStage';
import { SenateStage } from './stages/SenateStage';
import { SenateVoteStage } from './stages/SenateVoteStage';
import type { StageProps } from './stages/stageProps';
import { VotePanel } from './VotePanel';

/** „Pulpit marszałka” – czynności dostępne na bieżącym etapie ścieżki legislacyjnej. */
export function StageActions({ session, fire }: StageProps) {
  const { t } = useI18n();
  const stage = session.currentStage;
  const terminal = isTerminal(stage);

  return (
    <section
      className={`console ${terminal ? `console--${stage === 'ENACTED' ? 'enacted' : 'rejected'}` : ''}`}
      aria-label={t('parliament.consoleTitle')}
    >
      <header className="console__head">
        <h2 className="console__title">{t('parliament.consoleTitle')}</h2>
        <div className="console__stage">{t(`stages.${stage}`)}</div>
        <p className="console__desc">{t(`stageDesc.${stage}`)}</p>
      </header>

      {stage === 'SEJM_READING_1_2' && <SejmReadingStage session={session} fire={fire} />}

      {stage === 'SEJM_READING_3' && (
        <VotePanel title={t('parliament.finalVote')} rule="SIMPLE" onSubmit={(tally, byClub) => fire({ type: 'VOTE_FINAL_BILL', tally, byClub })} />
      )}

      {stage === 'SENATE_REVIEW' && <SenateStage session={session} fire={fire} />}

      {stage === 'SEJM_SENATE_VOTE' && <SenateVoteStage session={session} fire={fire} />}

      {stage === 'PRESIDENT_DESK' && <PresidentStage session={session} fire={fire} />}

      {stage === 'SEJM_VETO_OVERRIDE' && (
        <VotePanel title={t('parliament.vetoVote')} rule="QUALIFIED_3_5" onSubmit={(tally, byClub) => fire({ type: 'VOTE_OVERRIDE_VETO', tally, byClub })} />
      )}

      {stage === 'TK_REVIEW' && (
        <div className="choice-grid">
          <button className="btn btn--ok" onClick={() => fire({ type: 'TK_CONSTITUTIONAL' })}>
            <CheckIcon /> {t('parliament.tkOk')}
          </button>
          <button className="btn btn--bad" onClick={() => fire({ type: 'TK_UNCONSTITUTIONAL' })}>
            <XIcon /> {t('parliament.tkNotOk')}
          </button>
        </div>
      )}

      {terminal && (
        <div className="finished">
          <div className="finished__seal">{stage === 'ENACTED' ? <CheckIcon /> : <XIcon />}</div>
          <p className="finished__title">{t('parliament.finished')}</p>
          <button className="btn btn--console" onClick={actions.restartBill}>
            <RefreshIcon /> {t('parliament.newBill')}
          </button>
        </div>
      )}
    </section>
  );
}
