import { useI18n } from '../../i18n/I18nContext';

/** Dydaktyczny komunikat błędu domenowego (tytuł + wyjaśnienie dla klasy). */
export function DomainErrorCallout({ code }: { code: string }) {
  const { t } = useI18n();
  return (
    <div className="callout callout--warning" role="alert">
      <strong className="callout__title">{t(`errors.${code}`)}</strong>
      <p className="callout__body">{t(`errors.${code}_hint`)}</p>
    </div>
  );
}
