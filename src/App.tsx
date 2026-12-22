import { useEffect, useState } from 'react';
import { useI18n } from './i18n/I18nContext';
import { GuestApp } from './room/GuestApp';
import { useRoom } from './room/room';
import { RoomDialogs } from './room/RoomDialogs';
import { actions } from './store/simStore';
import { useAutosave } from './store/useAutosave';
import { useToast } from './ui/common/Toast';
import { ElectoralView } from './ui/electoral/ElectoralView';
import { Footer } from './ui/layout/Footer';
import { Header, TABS, type TabId } from './ui/layout/Header';
import { ParliamentView } from './ui/parliament/ParliamentView';
import { SessionView } from './ui/session/SessionView';
import { AboutView } from './ui/about/AboutView';

const isTypingTarget = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

/** Telefon ucznia w pokoju pokazuje tylko swój ekran i niczego nie zapisuje w autozapisie. */
export default function App({ restoredAt }: { restoredAt: string | null }) {
  return useRoom().guest ? <GuestApp /> : <HostApp restoredAt={restoredAt} />;
}

function HostApp({ restoredAt }: { restoredAt: string | null }) {
  const [tab, setTab] = useState<TabId>('electoral');
  const { t, fmt } = useI18n();
  const toast = useToast();
  useAutosave();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  useEffect(() => {
    if (restoredAt) toast(t('session.autosaveRestored', { date: fmt.dateTime(restoredAt) }), 'info');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Skróty klawiszowe: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z oraz Alt+1..3.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && /^[1-3]$/.test(e.key)) {
        setTab(TABS[Number(e.key) - 1]);
        e.preventDefault();
        return;
      }
      if (!(e.ctrlKey || e.metaKey) || isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        actions.undo();
        e.preventDefault();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        actions.redo();
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app">
      <Header tab={tab} onTab={setTab} />
      <main className="app-main" id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'electoral' && <ElectoralView />}
        {tab === 'parliament' && <ParliamentView />}
        {tab === 'session' && <SessionView />}
        {tab === 'about' && <AboutView />}
      </main>
      <Footer />
      <RoomDialogs />
    </div>
  );
}
