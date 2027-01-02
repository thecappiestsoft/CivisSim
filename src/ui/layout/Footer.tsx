import { useI18n } from '../../i18n/I18nContext';

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="app-footer">
      <div className="app-footer__inner">
        <a className="app-footer__copy" href="https://cappysoft.pl" target="_blank" rel="noopener" style={{ color: 'inherit', textDecoration: 'none' }}>{t('app.footer')}</a><a className="cs-o" href="https://cappysoft.pl/2026/11/17/civissim/" target="_blank" rel="noopener"><span lang="pl">O aplikacji na CappySoft.pl</span><span lang="en">About this app on CappySoft.pl</span></a>
        <span className="app-footer__note">{t('app.offline')}</span>
      </div>
    </footer>
  );
}
