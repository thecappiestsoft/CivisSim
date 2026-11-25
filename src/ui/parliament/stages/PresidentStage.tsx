import { useI18n } from '../../../i18n/I18nContext';
import { actions, useSim } from '../../../store/simStore';
import { HandIcon, PenIcon, ScaleIcon, ShuffleIcon } from '../../common/icons';
import type { StageProps } from './stageProps';

/** Biurko Prezydenta: wybór osoby pełniącej rolę + podpis / weto / Trybunał. */
export function PresidentStage({ session, fire }: StageProps) {
  const { t } = useI18n();
  const allStudents = useSim((s) => s.students);
  const students = allStudents.map((s) => s.trim()).filter(Boolean);

  const draw = () => {
    if (students.length === 0) return;
    const pick = students[Math.floor(Math.random() * students.length)];
    actions.setPresidentName(pick);
  };

  return (
    <div className="stack">
      <div className="field">
        <span className="field__label">{t('parliament.presidentRole')}</span>
        <div className="input-row">
          <input
            className="input"
            value={session.presidentName}
            placeholder={t('parliament.presidentPlaceholder')}
            onChange={(e) => actions.setPresidentName(e.target.value)}
          />
          <button className="btn" onClick={draw} disabled={students.length === 0}>
            <ShuffleIcon /> {t('parliament.drawStudent')}
          </button>
        </div>
        {students.length === 0 && <span className="field__hint">{t('parliament.noStudents')}</span>}
      </div>

      {session.presidentName && <p className="president-name">{session.presidentName}</p>}

      <div className="choice-grid choice-grid--3">
        <button className="btn btn--ok" onClick={() => fire({ type: 'SIGN_BILL' })}>
          <PenIcon /> {t('parliament.sign')}
        </button>
        <button className="btn btn--bad" onClick={() => fire({ type: 'VETO_BILL' })}>
          <HandIcon /> {t('parliament.veto')}
        </button>
        <button className="btn btn--neutral" onClick={() => fire({ type: 'REFER_TO_TK' })}>
          <ScaleIcon /> {t('parliament.referTk')}
        </button>
      </div>
    </div>
  );
}
