import { useI18n } from '../../i18n/I18nContext';
import { actions, simStore, useSim } from '../../store/simStore';
import { RoomChip } from '../../room/RoomDialogs';
import { LogoMark, RedoIcon, UndoIcon } from '../common/icons';
import { LangToggle } from './LangToggle';
import { ThemeToggle } from './ThemeToggle';

export type TabId = 'electoral' | 'parliament' | 'session' | 'about';
/** Zakładki lekcji (numerowane) + „O programie” (bez numeru, na końcu). */
export const TABS: TabId[] = ['electoral', 'parliament', 'session', 'about'];
const ROMAN = ['I', 'II', 'III'];

interface HeaderProps {
  tab: TabId;
  onTab: (t: TabId) => void;
}

export function Header({ tab, onTab }: HeaderProps) {
  const { t } = useI18n();
  // Subskrypcja całego stanu, aby przyciski Cofnij/Ponów odświeżały się po każdej zmianie.
  useSim((s) => s);
  const classLabel = useSim((s) => s.classLabel);

  return (
    <header className="app-header">
      <div className="app-header__inner">
      <div className="app-header__brand">
        <LogoMark className="app-header__logo" />
        <div>
          <div className="app-header__eyebrow" title={classLabel || undefined}>
            {classLabel || t(tab === 'parliament' ? 'app.eyebrowChamber' : 'app.eyebrowDocument')}
          </div>
          <div className="app-header__name">{t('app.name')}</div>
        </div>
      </div>

      <nav className="app-tabs" role="tablist" aria-label="CivisSim">
        {TABS.map((id, i) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            className={`app-tabs__tab ${tab === id ? 'is-active' : ''}`}
            onClick={() => onTab(id)}
            title={ROMAN[i] ? `Alt+${i + 1}` : undefined}
          >
            {ROMAN[i] && <span className="app-tabs__no">{ROMAN[i]}.</span>} {t(`nav.${id}`)}
          </button>
        ))}
      </nav>

      <div className="app-header__tools">
        <RoomChip />
        <div className="btn-group">
          <button className="icon-btn icon-btn--boxed" onClick={actions.undo} disabled={!simStore.canUndo()} aria-label={t('toolbar.undo')} title={t('toolbar.undo')}>
            <UndoIcon />
          </button>
          <button className="icon-btn icon-btn--boxed" onClick={actions.redo} disabled={!simStore.canRedo()} aria-label={t('toolbar.redo')} title={t('toolbar.redo')}>
            <RedoIcon />
          </button>
        </div>
        <LangToggle />
        <ThemeToggle />
      </div>
      </div>
    </header>
  );
}
