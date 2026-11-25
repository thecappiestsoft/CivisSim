import { useState } from 'react';
import { checkCoalition, coalitionThresholds } from '../../core/coalitionCalc';
import type { Committee } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { Card } from '../common/Card';
import { partyStyle } from '../common/cssVars';

interface Props {
  committees: Committee[];
  seats: Record<string, number>;
  totalSeats: number;
}

/** Kalkulator koalicji: większość zwykła (ustawowy skład), 3/5 i 2/3. */
export function CoalitionCalculator({ committees, seats, totalSeats }: Props) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<string[]>([]);
  const clubs = committees.filter((c) => (seats[c.id] ?? 0) > 0).sort((a, b) => (seats[b.id] ?? 0) - (seats[a.id] ?? 0));
  const members = clubs.filter((c) => selected.includes(c.id));
  const check = checkCoalition(members.map((c) => seats[c.id]), totalSeats);
  const th = coalitionThresholds(totalSeats);
  const pct = (n: number) => `${(n / totalSeats) * 100}%`;

  if (clubs.length === 0) return null;

  return (
    <Card title={t('parliament.clubsTitle')} className="clubs-card">
      <p className="muted small">{t('parliament.coalitionHint')}</p>
      <div className="coalition-clubs">
        {clubs.map((c) => (
          <label key={c.id} className={`coalition-club ${selected.includes(c.id) ? 'is-active' : ''}`} style={partyStyle(c.colorHex)}>
            <input
              type="checkbox"
              checked={selected.includes(c.id)}
              onChange={(e) => setSelected((s) => (e.target.checked ? [...s, c.id] : s.filter((x) => x !== c.id)))}
            />
            <span className="swatch" style={{ background: c.colorHex }} />
            <span className="coalition-club__name">{c.name}</span>
            <b>{seats[c.id]}</b>
          </label>
        ))}
      </div>

      <div className="coalition-meter" aria-hidden>
        <div className="coalition-meter__track">
          {members.map((c) => (
            <div key={c.id} className="coalition-meter__seg" style={{ width: pct(seats[c.id]), background: c.colorHex }} />
          ))}
        </div>
        {[
          { n: th.majority, label: t('parliament.majority') },
          { n: th.threeFifths, label: t('parliament.threeFifths') },
          { n: th.twoThirds, label: t('parliament.twoThirds') },
        ].map((m) => (
          <div key={m.label} className="coalition-meter__mark" style={{ left: pct(m.n) }}>
            <span>
              {m.label} {m.n}
            </span>
          </div>
        ))}
      </div>

      <p className="coalition-summary">
        <strong>{t('parliament.coalitionSeats', { n: check.seats, m: totalSeats })}</strong>{' '}
        {check.hasMajority ? (
          <span className="ok-text">{t('parliament.hasMajority')}</span>
        ) : (
          <span className="muted">{t('parliament.missing', { n: check.missingForMajority })}</span>
        )}
      </p>
      <div className="coalition-flags">
        <span className={`badge ${check.hasMajority ? 'badge--ok' : 'badge--muted'}`}>{t('parliament.majority')} ≥ {th.majority}</span>
        <span className={`badge ${check.hasThreeFifths ? 'badge--ok' : 'badge--muted'}`}>{t('parliament.threeFifths')} ≥ {th.threeFifths}</span>
        <span className={`badge ${check.hasTwoThirds ? 'badge--ok' : 'badge--muted'}`}>{t('parliament.twoThirds')} ≥ {th.twoThirds}</span>
      </div>
    </Card>
  );
}
