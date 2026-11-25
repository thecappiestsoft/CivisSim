import { useEffect, useMemo, useState } from 'react';
import type { Committee, DistrictResult, QuotientStep } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '../common/icons';
import { partyStyle } from '../common/cssVars';

const MAX_COLS = 24;

interface Props {
  district: DistrictResult;
  committees: Committee[];
}

export const formatDivisor = (x10: number, dec: (n: number, d?: number) => string) =>
  x10 % 10 === 0 ? String(x10 / 10) : dec(x10 / 10, 1);

/**
 * Macierz ilorazów (metody dzielnikowe) z trybem krok-po-kroku:
 * każde kliknięcie „Następny krok” przydziela kolejny mandat najwyższemu ilorazowi.
 */
export function QuotientMatrix({ district, committees }: Props) {
  const { t, fmt } = useI18n();
  const M = district.seatsAvailable;
  const [revealed, setRevealed] = useState(0);

  useEffect(() => setRevealed(0), [district]);

  const byId = useMemo(() => Object.fromEntries(committees.map((c) => [c.id, c])), [committees]);
  const cells = useMemo(() => {
    const map = new Map<string, QuotientStep>();
    district.steps.forEach((s) => map.set(`${s.committeeId}:${s.k}`, s));
    return map;
  }, [district]);

  const rowIds = useMemo(() => {
    const votes = new Map<string, number>();
    district.steps.forEach((s) => votes.set(s.committeeId, s.votes));
    return [...votes.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [district]);

  if (district.steps.length === 0) return <p className="muted">{t('electoral.noEligibleInDistrict')}</p>;

  const cols = Math.min(M, MAX_COLS);
  const current = revealed > 0 ? district.steps[revealed - 1] : null;
  const firstLoser = district.steps[M];
  const seatsSoFar: Record<string, number> = {};
  district.steps.slice(0, revealed).forEach((s) => (seatsSoFar[s.committeeId] = (seatsSoFar[s.committeeId] ?? 0) + 1));
  const name = (id: string) => byId[id]?.name ?? id;
  const value = (s: QuotientStep) => fmt.dec(s.displayValue, 2);

  return (
    <div className="stepper">
      <div className="stepper__controls">
        <button className="icon-btn" onClick={() => setRevealed(0)} disabled={revealed === 0} aria-label={t('common.first')} title={t('common.first')}>
          <ChevronsLeft />
        </button>
        <button className="icon-btn" onClick={() => setRevealed((r) => Math.max(0, r - 1))} disabled={revealed === 0} aria-label={t('common.prev')} title={t('common.prev')}>
          <ChevronLeft />
        </button>
        <div className="stepper__counter" aria-live="polite">
          {t('electoral.seatOf', { n: revealed, m: M })}
        </div>
        <button className="btn btn--primary" onClick={() => setRevealed((r) => Math.min(M, r + 1))} disabled={revealed >= M}>
          {t('common.next')} <ChevronRight />
        </button>
        <button className="icon-btn" onClick={() => setRevealed(M)} disabled={revealed >= M} aria-label={t('common.last')} title={t('common.last')}>
          <ChevronsRight />
        </button>
      </div>

      <div className="stepper__explain" aria-live="polite">
        {current ? (
          <>
            <span className="swatch" style={{ background: byId[current.committeeId]?.colorHex }} />
            {t('electoral.stepExplain', {
              n: revealed,
              name: name(current.committeeId),
              votes: fmt.int(current.votes),
              div: formatDivisor(current.divisorX10, fmt.dec),
              value: value(current),
            })}
            {current.tieBreak && <em className="tie-note"> — {t(`electoral.tie.${current.tieBreak}`)}</em>}
          </>
        ) : (
          t('electoral.stepStart')
        )}
        {revealed === M && (
          <div className="muted">
            {t('electoral.stepDone')}
            {firstLoser && ` ${t('electoral.nextQuotient', { name: name(firstLoser.committeeId), value: value(firstLoser) })}`}
          </div>
        )}
      </div>

      <div className="table-scroll matrix-scroll">
        <table className="table matrix">
          <thead>
            <tr>
              <th className="matrix__corner">
                {t('electoral.matrixDivisor')} →
              </th>
              {Array.from({ length: cols }, (_, i) => {
                const anyStep = cells.get(`${rowIds[0]}:${i + 1}`);
                return (
                  <th key={i} className="num">
                    {anyStep ? formatDivisor(anyStep.divisorX10, fmt.dec) : i + 1}
                  </th>
                );
              })}
              <th className="num">{t('common.seats')}</th>
            </tr>
          </thead>
          <tbody>
            {rowIds.map((id) => (
              <tr key={id}>
                <th scope="row" className="matrix__party">
                  <span className="swatch" style={{ background: byId[id]?.colorHex }} />
                  {name(id)}
                </th>
                {Array.from({ length: cols }, (_, i) => {
                  const s = cells.get(`${id}:${i + 1}`)!;
                  const won = s.rank <= revealed;
                  const isCurrent = s.rank === revealed;
                  const isNext = revealed === M && s.rank === M + 1;
                  return (
                    <td
                      key={i}
                      className={`num matrix__cell ${won ? 'is-won' : ''} ${isCurrent ? 'is-current' : ''} ${isNext ? 'is-next' : ''}`}
                      style={won ? partyStyle(byId[id]?.colorHex) : undefined}
                      title={s.tieBreak ? t(`electoral.tie.${s.tieBreak}`) : undefined}
                    >
                      {won && <sup className="matrix__seatno">{s.rank}</sup>}
                      {value(s)}
                      {s.tieBreak && <span className="tie-mark" aria-hidden>⚖</span>}
                    </td>
                  );
                })}
                <td className="num seats-cell">{seatsSoFar[id] ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {M > MAX_COLS && <p className="muted small">{t('electoral.matrixTruncated', { n: MAX_COLS, m: M })}</p>}
    </div>
  );
}
