import type { LegislativeSession } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { actions, BILL_PRESETS } from '../../store/simStore';
import { RefreshIcon } from '../common/icons';
import { StageTracker } from './StageTracker';

/** Pasek „Porządek obrad”: wybór projektu ustawy + ścieżka legislacyjna. */
export function BillHeader({ session }: { session: LegislativeSession }) {
  const { t, lang } = useI18n();
  const preset = BILL_PRESETS.find((b) => b.id === session.billPresetId);
  const title = preset ? preset.title[lang] : session.billTitle;

  const onPreset = (id: string) => {
    if (id === '') {
      actions.setBillTitle(title);
      return;
    }
    const p = BILL_PRESETS.find((b) => b.id === id)!;
    actions.selectBillPreset(p.id, p.title[lang]);
  };

  const restart = () => {
    if (session.log.length === 0 || window.confirm(t('parliament.restartConfirm'))) actions.restartBill();
  };

  return (
    <section className="agenda" aria-label={t('parliament.agendaEyebrow')}>
      <div className="agenda__bill">
        <div className="eyebrow">{t('parliament.agendaEyebrow')}</div>
        <textarea
          className="agenda__title"
          rows={2}
          value={title}
          aria-label={t('parliament.customTitle')}
          onChange={(e) => actions.setBillTitle(e.target.value)}
        />
        {preset && <p className="agenda__summary">{preset.summary[lang]}</p>}
        <div className="agenda__controls">
          <select
            className="input agenda__select"
            value={session.billPresetId ?? ''}
            aria-label={t('parliament.choosePreset')}
            onChange={(e) => onPreset(e.target.value)}
          >
            {BILL_PRESETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title[lang]}
              </option>
            ))}
            <option value="">{t('parliament.customOption')}</option>
          </select>
          <button className="btn btn--ghost" onClick={restart}>
            <RefreshIcon /> {t('parliament.restart')}
          </button>
        </div>
      </div>
      <StageTracker session={session} />
    </section>
  );
}
