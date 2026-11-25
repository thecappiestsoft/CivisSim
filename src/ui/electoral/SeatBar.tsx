import { coalitionThresholds } from '../../core/coalitionCalc';
import type { Committee } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';

interface SeatBarProps {
  committees: Committee[];
  seats: Record<string, number>;
  totalSeats: number;
}

/** Poziomy pasek podziału mandatów z linią większości. */
export function SeatBar({ committees, seats, totalSeats }: SeatBarProps) {
  const { t } = useI18n();
  const majority = coalitionThresholds(totalSeats).majority;
  const ordered = [...committees].filter((c) => (seats[c.id] ?? 0) > 0).sort((a, b) => a.spectrum - b.spectrum);

  return (
    <div className="seat-bar" role="img" aria-label={ordered.map((c) => `${c.name}: ${seats[c.id]}`).join(', ')}>
      <div className="seat-bar__track">
        {ordered.map((c) => (
          <div
            key={c.id}
            className="seat-bar__segment"
            style={{ width: `${(seats[c.id] / totalSeats) * 100}%`, background: c.colorHex }}
            title={`${c.name}: ${seats[c.id]}`}
          >
            {seats[c.id] / totalSeats > 0.045 && <span>{seats[c.id]}</span>}
          </div>
        ))}
        <div className="seat-bar__majority" style={{ left: `${(majority / totalSeats) * 100}%` }}>
          <span>{t('electoral.majorityLine', { n: majority })}</span>
        </div>
      </div>
    </div>
  );
}
