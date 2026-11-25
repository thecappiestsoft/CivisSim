import { useI18n } from '../../i18n/I18nContext';
import { useTheme, type Theme } from '../../theme/ThemeContext';
import { MoonIcon, SunIcon } from '../common/icons';
import { Segmented } from '../common/Segmented';

/** Przełącznik jasno | ciemno – same ikony (etykiety tylko dla czytników ekranu). */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();
  return (
    <Segmented<Theme>
      ariaLabel={t('toolbar.themeSwitch')}
      value={theme}
      onChange={setTheme}
      size="sm"
      className="segmented--icons"
      options={[
        { value: 'light', label: <SunIcon />, ariaLabel: t('toolbar.themeLight') },
        { value: 'dark', label: <MoonIcon />, ariaLabel: t('toolbar.themeDark') },
      ]}
    />
  );
}
