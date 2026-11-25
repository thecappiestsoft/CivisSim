import { useI18n } from '../../i18n/I18nContext';

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="app-footer">
      <div className="app-footer__inner">
        <span className="app-footer__copy">{t('app.footer')}</span>
        <span className="app-footer__note">{t('app.offline')}</span>
      </div>
    </footer>
  );
}
