import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { XIcon } from '../ui/common/icons';
import { useToast } from '../ui/common/Toast';
import CappyRoom, { type KrGuest, type KrHost } from '../vendor/kapi-room.js';
import { attachGuest, clearNotice, openRoom, roomOptions, setRoomLang, showDialog, useRoom } from './room';

/** Miejsce na gotowy ekran CappyRoom (kod, dołączanie, lista osób). */
function KrBox({ mount, deps }: { mount: (el: HTMLElement) => { destroy(): void }; deps: unknown[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = mount(ref.current!);
    return () => w.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return <div ref={ref} className="kr-box" />;
}

function Dialog({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className="room-dialog" aria-label={title} onCancel={(e) => { e.preventDefault(); showDialog(null); }}>
      <header className="room-dialog__head">
        <h2>{title}</h2>
        <button className="icon-btn" aria-label={t('room.close')} onClick={() => showDialog(null)}><XIcon /></button>
      </header>
      {children}
    </dialog>
  );
}

/** Okna pokoju, powiadomienia i język telefonów. Montowane raz, w App. */
export function RoomDialogs() {
  const { host, dialog, notice } = useRoom();
  const { t, lang } = useI18n();
  const toast = useToast();

  useEffect(() => setRoomLang(lang), [lang]);
  useEffect(() => {
    if (!notice) return;
    toast(notice.key ? t(notice.key, notice.params) : notice.text ?? '', notice.kind);
    clearNotice();
  }, [notice, t, toast]);

  if (dialog === 'code' && host) {
    const h = host as unknown as KrHost<never>;
    return (
      <Dialog title={t('room.codeTitle')}>
        <KrBox deps={[host, lang]} mount={(el) => CappyRoom.ui.host(el, h, { lang })} />
        <details className="room-people">
          <summary>{t('room.people')}</summary>
          <p className="muted small">{t('room.peopleHint')}</p>
          <KrBox deps={[host, lang]} mount={(el) => CappyRoom.ui.people(el, h, { lang })} />
        </details>
      </Dialog>
    );
  }
  if (dialog === 'join') {
    return (
      <Dialog title={t('room.haveCode')}>
        <KrBox deps={[lang]} mount={(el) => CappyRoom.ui.join(el, roomOptions(), { lang, onJoin: (g) => attachGuest(g as unknown as KrGuest<never>) })} />
      </Dialog>
    );
  }
  return null;
}

/** Kod pokoju w winiecie. */
export function RoomChip() {
  const { host } = useRoom();
  const { t } = useI18n();
  if (!host) return null;
  const n = host.people.filter((p) => p.online && !p.pilot).length;
  return (
    <button className="room-chip" onClick={() => showDialog('code')} aria-label={t('room.chip', { code: host.displayCode, n })}>
      {host.displayCode} <b>{n}</b>
    </button>
  );
}

export function OpenRoomButton() {
  const { host, busy } = useRoom();
  const { t } = useI18n();
  return <button className="btn" disabled={busy} onClick={openRoom}>{t(host ? 'room.showCode' : 'room.open')}</button>;
}
