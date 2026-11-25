import { useI18n } from '../../i18n/I18nContext';
import { clearAutosave } from '../../store/persistence';
import { Card } from '../common/Card';
import { TrashIcon } from '../common/icons';
import { useToast } from '../common/Toast';

/** Zakładka „O programie” (bez numeru): opis programu, autozapis awaryjny, skróty klawiszowe. */
export function AboutView() {
  const { t } = useI18n();
  const toast = useToast();

  return (
    <div className="view view--about">
      <Card title={t('session.aboutTitle')}>
        <p>{t('session.about')}</p>
        <p className="muted small">{t('app.footer')}</p>
      </Card>

      <div className="grid grid--2">
        <Card title={t('session.autosaveTitle')}>
          <p className="muted">{t('session.autosaveInfo')}</p>
          <button
            className="btn"
            onClick={() => {
              clearAutosave();
              toast(t('session.autosaveCleared'), 'info');
            }}
          >
            <TrashIcon /> {t('session.clearAutosave')}
          </button>
        </Card>

        <Card title={t('session.shortcutsTitle')}>
          <ul className="shortcuts">
            <li>
              <kbd>Ctrl</kbd>+<kbd>Z</kbd> {t('session.shortcutUndo')}
            </li>
            <li>
              <kbd>Ctrl</kbd>+<kbd>Y</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> {t('session.shortcutRedo')}
            </li>
            <li>
              <kbd>Alt</kbd>+<kbd>1</kbd>…<kbd>3</kbd> {t('session.shortcutTabs')}
            </li>
            <li>
              <kbd>Esc</kbd> {t('session.shortcutEsc')}
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
