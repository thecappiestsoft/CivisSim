import { useI18n } from '../../i18n/I18nContext';

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="app-footer">
      <div className="app-footer__inner">
        <a className="app-footer__copy" href="https://cappysoft.pl" target="_blank" rel="noopener" style={{ color: 'inherit', textDecoration: 'none' }}>{t('app.footer')}</a>
        <span className="app-footer__note">{t('app.offline')}</span>
      </div>
    </footer>
  );
}
