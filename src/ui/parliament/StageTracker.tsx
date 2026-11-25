import { isTerminal, MAIN_PATH } from '../../core/legislativeFsm';
import type { LegislativeSession, LegislativeStage } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';

/** Wizualizacja ścieżki legislacyjnej: odwiedzone etapy, etap bieżący i wynik końcowy. */
export function StageTracker({ session }: { session: LegislativeSession }) {
  const { t } = useI18n();
  const visited = new Set<LegislativeStage>([...session.log.map((l) => l.from), session.currentStage]);
  const current = session.currentStage;
  const terminal = isTerminal(current);

  // Etapy opcjonalne pokazujemy tylko, gdy ścieżka faktycznie przez nie przeszła.
  const optional: LegislativeStage[] = ['SEJM_SENATE_VOTE', 'SEJM_VETO_OVERRIDE', 'TK_REVIEW'];
  const stages = MAIN_PATH.filter((s) => !optional.includes(s) || visited.has(s));

  return (
    <ol className="stage-tracker">
      {stages.map((s) => {
        const state = s === current ? 'current' : visited.has(s) ? 'done' : 'todo';
        return (
          <li key={s} className={`stage-tracker__step is-${state}`}>
            <span className="stage-tracker__dot" />
            <span className="stage-tracker__label">{t(`stages.${s}`)}</span>
          </li>
        );
      })}
      <li className={`stage-tracker__step stage-tracker__final ${terminal ? (current === 'ENACTED' ? 'is-enacted' : 'is-rejected') : 'is-todo'}`}>
        <span className="stage-tracker__dot" />
        <span className="stage-tracker__label">{terminal ? t(`stages.${current}`) : t('stages.ENACTED')}</span>
      </li>
    </ol>
  );
}
