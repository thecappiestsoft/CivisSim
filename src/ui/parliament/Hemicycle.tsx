import { useMemo, useState } from 'react';
import { assignSeats, layoutHemicycle } from '../../core/hemicycle';
import type { Committee, VoteRecord } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { useSim } from '../../store/simStore';
import { Card } from '../common/Card';
import { Segmented } from '../common/Segmented';

interface Props {
  committees: Committee[];
  seats: Record<string, number>;
  totalSeats: number;
  /** Ostatnie głosowanie (dowolne) – na tablicę wyników. */
  lastVote?: VoteRecord;
  /** Liczba przeprowadzonych głosowań – numer na tablicy. */
  voteCount: number;
  /** Ostatnie głosowanie klubowe (Hot-Seat) – do kolorowania sali. */
  clubVote?: VoteRecord;
}

const VOTE_COLORS = { za: 'var(--vote-za)', przeciw: 'var(--vote-przeciw)', wstrz: 'var(--vote-wstrz)', absent: 'var(--vote-absent)' };

/** Sala posiedzeń (łuki SVG) + tablica wyników ostatniego głosowania (styl B). */
export function Hemicycle({ committees, seats, totalSeats, lastVote, voteCount, clubVote }: Props) {
  const { t } = useI18n();
  const quorum = useSim((s) => s.config.quorumRequired);
  const [mode, setMode] = useState<'club' | 'vote'>('club');
  const layout = useMemo(() => layoutHemicycle(totalSeats), [totalSeats]);
  const owners = useMemo(
    () => assignSeats(committees.map((c) => ({ id: c.id, seats: seats[c.id] ?? 0, spectrum: c.spectrum })), totalSeats),
    [committees, seats, totalSeats],
  );
  const colorOf = Object.fromEntries(committees.map((c) => [c.id, c.colorHex]));
  const filled = owners.filter(Boolean).length;
  const byClub = clubVote?.byClub;

  const fills = useMemo(() => {
    if (mode === 'club' || !byClub) return owners.map((o) => (o ? colorOf[o] : 'var(--seat-empty)'));
    const counters: Record<string, number> = {};
    return owners.map((o) => {
      if (!o) return 'var(--seat-empty)';
      const i = (counters[o] = (counters[o] ?? -1) + 1);
      const v = byClub[o] ?? { za: 0, przeciw: 0, wstrz: 0 };
      if (i < v.za) return VOTE_COLORS.za;
      if (i < v.za + v.przeciw) return VOTE_COLORS.przeciw;
      if (i < v.za + v.przeciw + v.wstrz) return VOTE_COLORS.wstrz;
      return VOTE_COLORS.absent;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, byClub, owners, committees]);

  const legend = committees.filter((c) => (seats[c.id] ?? 0) > 0).sort((a, b) => a.spectrum - b.spectrum);
  const tally = lastVote?.tally;
  const absent = tally ? Math.max(0, totalSeats - tally.za - tally.przeciw - tally.wstrz) : null;
  const cell = (n: number | null | undefined) => (n == null ? '—' : String(n));

  return (
    <Card
      className="chamber-card"
      title={t('parliament.hemicycleTitle')}
      actions={
        <>
          <span className="muted small">{t('parliament.seatsInfo', { n: totalSeats, q: quorum })}</span>
          <Segmented
            ariaLabel={t('parliament.hemicycleTitle')}
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'club', label: t('parliament.colorByClub') },
              { value: 'vote', label: t('parliament.colorByVote') },
            ]}
          />
        </>
      }
    >
      <div className="hemicycle-wrap">
        <svg className="hemicycle" viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label={t('parliament.hemicycleTitle')}>
          {layout.points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={layout.dotRadius} style={{ fill: fills[i] }}>
              <title>{owners[i] ? committees.find((c) => c.id === owners[i])?.name : '—'}</title>
            </circle>
          ))}
        </svg>
        <div className="hemicycle__caption" aria-live="polite">
          <div className="eyebrow">{lastVote ? t('parliament.voteNo', { n: voteCount }) : t('parliament.noVoteBoard')}</div>
          <div className="hemicycle__caption-main">
            {lastVote ? t(`parliament.voteKinds.${lastVote.kind}`) : `${filled}/${totalSeats}`}
          </div>
        </div>
      </div>

      {filled === 0 && <p className="callout callout--info">{t('parliament.noSeats')}</p>}
      {mode === 'vote' && !byClub && filled > 0 && <p className="muted center">{t('parliament.noVoteYet')}</p>}

      <ul className="legend">
        {legend.map((c) => (
          <li key={c.id}>
            <span className="swatch" style={{ background: c.colorHex }} />
            {c.name} <b>{seats[c.id]}</b>
          </li>
        ))}
        {filled > 0 && filled < totalSeats && <li className="muted">{t('parliament.emptySeats', { n: totalSeats - filled })}</li>}
      </ul>

      <div className="scoreboard" role="group" aria-label={t('parliament.historyTitle')}>
        <div className="scoreboard__cell scoreboard__cell--za">
          <span>{t('vote.za')}</span>
          <b>{cell(tally?.za)}</b>
        </div>
        <div className="scoreboard__cell scoreboard__cell--przeciw">
          <span>{t('vote.przeciw')}</span>
          <b>{cell(tally?.przeciw)}</b>
        </div>
        <div className="scoreboard__cell scoreboard__cell--wstrz">
          <span>{t('vote.wstrz')}</span>
          <b>{cell(tally?.wstrz)}</b>
        </div>
        <div className="scoreboard__cell scoreboard__cell--absent">
          <span>{t('parliament.absentPlural')}</span>
          <b>{cell(absent)}</b>
        </div>
        {lastVote && (
          <div className={`scoreboard__verdict ${lastVote.passed ? 'is-ok' : 'is-bad'}`}>
            {t(lastVote.passed ? 'vote.resultPassed' : 'vote.resultFailed')}
            {!lastVote.quorumMet && <small> · {t('parliament.noQuorum')}</small>}
          </div>
        )}
      </div>
    </Card>
  );
}
