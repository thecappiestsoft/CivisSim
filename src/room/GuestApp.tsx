/** Ekran telefonu ucznia: karta do głosowania albo miejsce w Sejmie. */
import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { partyStyle } from '../ui/common/cssVars';
import { LogoMark } from '../ui/common/icons';
import CappyRoom from '../vendor/kapi-room.js';
import { leaveRoom, useRoom, type SharedState } from './room';

const OVER = ['ended', 'kicked', 'left', 'replaced'];

export function GuestApp() {
  const { t, lang, setLang } = useI18n();
  const g = useRoom().guest!;
  const s = g.state as SharedState | null;
  const [error, setError] = useState('');
  const [edit, setEdit] = useState(false);
  const [sending, setSending] = useState(false);
  const r = g.round?.open ? g.round : null;
  const over = OVER.includes(g.status);
  const club = g.teams.find((c) => c.id === g.me?.team);

  useEffect(() => { if (s && (s.lang === 'pl' || s.lang === 'en') && s.lang !== lang) setLang(s.lang); }, [s, lang, setLang]);
  useEffect(() => { setError(''); setEdit(false); window.scrollTo({ top: 0 }); }, [r?.id]);

  const vote = async (id: string) => {
    setSending(true); setError('');
    try { await g.vote(id); setEdit(false); } catch (e) { setError(CappyRoom.errorText(e, lang)); }
    setSending(false);
  };

  const clubCard = club && (
    <div className="guest-club" style={partyStyle(club.color)}>
      <span>{t('room.yourClub')}</span>
      <strong>{club.name}</strong>
      <span>{t('room.clubSeats', { n: s?.seats[club.id] ?? 0 })}</span>
    </div>
  );

  let body;
  if (over) body = <h1>{g.status === 'replaced' ? CappyRoom.errorText('replaced', lang) : t('room.closed')}</h1>;
  else if (r?.meta.k === 'election' && !r.voted) body = (
    <>
      <p className="eyebrow">{t('room.ballot')}</p>
      <h1>{r.question}</h1>
      <div className="guest-list">
        {r.options.map((o, i) => (
          <button key={o.id} className="guest-option" style={partyStyle(o.color)} data-v={o.id} disabled={sending} onClick={() => vote(o.id)}>
            <b>{i + 1}</b> {o.text}
          </button>
        ))}
      </div>
      <p className="muted small">{t('room.secret')}</p>
    </>
  );
  else if (r?.meta.k === 'sejm' && (!r.voted || edit)) body = (
    <>
      {clubCard}
      <p className="eyebrow">{r.meta.title}</p>
      <h1>{r.question}</h1>
      {r.meta.hint && <p>{r.meta.hint}</p>}
      <div className="guest-list">
        {r.options.map((o) => (
          <button key={o.id} className={`guest-option guest-option--${o.id}`} data-v={o.id} disabled={sending} aria-pressed={r.mine === o.id} onClick={() => vote(o.id)}>{o.text}</button>
        ))}
      </div>
    </>
  );
  else if (r) body = (
    <>
      <h1>{t('room.voted')}</h1>
      {r.meta.k === 'sejm' ? (
        <>
          <p>{t('room.yourVote')}: <strong>{r.options.find((o) => o.id === r.mine)?.text}</strong></p>
          <button className="btn" onClick={() => setEdit(true)}>{t('room.change')}</button>
        </>
      ) : <p>{t('room.votedInfo')}</p>}
    </>
  );
  else body = (
    <>
      {s?.last && (
        <div className={`guest-result guest-result--${s.last.passed ? 'ok' : 'bad'}`}>
          <span>{s.last.title}</span>
          <strong>{t(s.last.passed ? 'vote.resultPassed' : 'vote.resultFailed')}</strong>
          <span>{t('vote.za')} {s.last.tally.za} · {t('vote.przeciw')} {s.last.tally.przeciw} · {t('vote.wstrz')} {s.last.tally.wstrz}</span>
        </div>
      )}
      {clubCard}
      <h1>{t('room.wait')}</h1>
      <p>{t('room.waitInfo')}</p>
    </>
  );

  return (
    <div className="guest">
      <header className="guest__head"><LogoMark /> <b>{t('app.name')}</b> <span>{g.me?.nick}</span></header>
      <main>
        {g.status === 'reconnecting' && <p className="callout callout--info" role="status">{t('room.reconnecting')}</p>}
        {error && <p className="error-text" role="alert">{error}</p>}
        {body}
      </main>
      <footer>
        <button className="btn" onClick={leaveRoom}>{t(over ? 'room.back' : 'room.leave')}</button>
        <a href="https://cappysoft.pl" target="_blank" rel="noopener">© 2026 CappySoft.pl</a>
      </footer>
    </div>
  );
}
