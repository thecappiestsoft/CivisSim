import { useI18n } from '../../i18n/I18nContext';
import type { Lang } from '../../i18n/types';
import { actions } from '../../store/simStore';
import { Segmented } from '../common/Segmented';

/** Przełącznik języka PL | EN. */
export function LangToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <Segmented<Lang>
      ariaLabel={t('toolbar.langSwitch')}
      value={lang}
      onChange={(l) => {
        setLang(l);
        actions.relocalizePresets(l);
      }}
      size="sm"
      options={[
        { value: 'pl', label: 'PL', ariaLabel: 'Polski' },
        { value: 'en', label: 'EN', ariaLabel: 'English' },
      ]}
    />
  );
}
