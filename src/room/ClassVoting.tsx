/** Głosowanie klasy na wspólnym ekranie: wybory (zakładka I) i głosowanie posłów (zakładka II). */
import { useState } from 'react';
import type { ClubFill } from '../core/classVote';
import type { VoteTally } from '../core/types';
import { useI18n } from '../i18n/I18nContext';
import { BILL_PRESETS, useSim } from '../store/simStore';
import { HandIcon } from '../ui/common/icons';
import type { HotSeatClub } from '../ui/hotseat/HotSeatVoting';
import { cancelRound, finishElection, finishSejmVote, MIN_VOTES, openRoundOf, startElection, startSejmVote, useRoom, voters, VOTE_WEIGHT } from './room';
import { OpenRoomButton } from './RoomDialogs';

function Progress({ count, of }: { count: number; of: number }) {
  const { t } = useI18n();
  return (
    <p className="room-progress" role="status">
      <strong>{count} / {Math.max(count, of)}</strong> <span>{t('room.votesCast')}</span>
    </p>
  );
}

export function ElectionVote() {
  const { host } = useRoom();
  const { t, fmt } = useI18n();
  const enough = useSim((s) => s.committees.length >= 2);
  const round = openRoundOf(host, 'election');
  const n = host ? voters(host).length : 0;
  return (
    <section className="room-box" aria-label={t('room.electionTitle')}>
      <h2>{t('room.electionTitle')}</h2>
      {round ? (
        <>
          <Progress count={round.count} of={n} />
          <div className="room-box__row">
            <button className="btn btn--console" onClick={finishElection}><HandIcon /> {t('room.electionClose')}</button>
            <button className="btn" onClick={cancelRound}>{t('room.cancel')}</button>
          </div>
        </>
      ) : (
        <>
          <p>{t('room.electionInfo', { w: fmt.int(VOTE_WEIGHT), n: MIN_VOTES })}</p>
          <div className="room-box__row">
            {host && (
              <button className="btn btn--console" disabled={n === 0 || !enough} onClick={() => startElection(t('room.electionQuestion'))}>
                <HandIcon /> {t('room.electionStart')}
              </button>
            )}
            <OpenRoomButton />
          </div>
        </>
      )}
    </section>
  );
}

const FILLS: ClubFill[] = ['absent', 'za', 'przeciw', 'wstrz'];

interface SejmProps {
  clubs: HotSeatClub[];
  title: string;
  hint?: string;
  subject?: string;
  disabled?: boolean;
  onComplete: (byClub: Record<string, VoteTally>) => void;
}

export function SejmClassVote({ clubs, title, hint, subject, disabled, onComplete }: SejmProps) {
  const { host } = useRoom();
  const { t, lang } = useI18n();
  const bill = useSim((s) => s.legislativeSession);
  const [fill, setFill] = useState<Record<string, ClubFill>>({});
  if (!host) return <div className="room-inline"><p className="muted">{t('room.sejmInfo')}</p><OpenRoomButton /></div>;

  const round = openRoundOf(host, 'sejm');
  const people = voters(host);
  const inClub = (id: string) => people.filter((p) => p.team === id).length;
  const label = (f: ClubFill) => t(f === 'absent' ? 'room.absent' : `vote.${f}`);
  const start = () => startSejmVote({
    title, hint, subject,
    bill: BILL_PRESETS.find((b) => b.id === bill.billPresetId)?.title[lang] ?? bill.billTitle,
    labels: { za: t('vote.za'), przeciw: t('vote.przeciw'), wstrz: t('room.abstain') },
  });
  const finish = () => { const r = finishSejmVote(clubs, fill); if (r) onComplete(r); };

  return (
    <div className="room-inline">
      <p className="muted">{t('room.sejmHow')}</p>
      <ul className="room-clubs">
        {clubs.map((c) => (
          <li key={c.id}>
            <span className="swatch" style={{ background: c.colorHex }} />
            <span className="room-clubs__name">{c.name} <b>{c.seats}</b></span>
            {inClub(c.id) > 0 ? <span className="room-clubs__n">{t('room.pupils', { n: inClub(c.id) })}</span> : (
              <select className="input" aria-label={t('room.fillLabel', { name: c.name })} value={fill[c.id] ?? 'absent'}
                onChange={(e) => setFill({ ...fill, [c.id]: e.target.value as ClubFill })}>
                {FILLS.map((f) => <option key={f} value={f}>{label(f)}</option>)}
              </select>
            )}
          </li>
        ))}
      </ul>
      {round ? (
        <>
          <Progress count={round.count} of={people.length} />
          <button className="btn btn--console" onClick={finish}><HandIcon /> {t('vote.submit')}</button>
          <button className="btn" onClick={cancelRound}>{t('room.cancel')}</button>
        </>
      ) : (
        <>
          <button className="btn btn--console" disabled={disabled || people.length === 0} onClick={start}><HandIcon /> {t('room.sejmStart')}</button>
          <OpenRoomButton />
        </>
      )}
    </div>
  );
}
