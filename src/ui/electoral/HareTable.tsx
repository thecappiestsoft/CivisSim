import type { Committee, DistrictResult } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';

/** Tabela metody Hare-Niemeyera (kwota, część całkowita, reszta, mandat z reszty). */
export function HareTable({ district, committees }: { district: DistrictResult; committees: Committee[] }) {
  const { t, fmt } = useI18n();
  const byId = Object.fromEntries(committees.map((c) => [c.id, c]));
  if (district.hareRows.length === 0) return <p className="muted">{t('electoral.noEligibleInDistrict')}</p>;

  const remainingSeats = district.hareRows.filter((r) => r.bonusSeat).length;
  const rows = [...district.hareRows].sort((a, b) => b.votes - a.votes);

  return (
    <div>
      <p className="stepper__explain">
        {t('electoral.hare.explain', { m: district.seatsAvailable, v: fmt.int(district.totalVotes), r: remainingSeats })}
      </p>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>{t('electoral.colName')}</th>
              <th className="num">{t('common.votes')}</th>
              <th className="num">{t('electoral.hare.quota')}</th>
              <th className="num">{t('electoral.hare.base')}</th>
              <th className="num">{t('electoral.hare.remainder')}</th>
              <th className="center">{t('electoral.hare.bonus')}</th>
              <th className="num">{t('electoral.hare.total')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.committeeId}>
                <td>
                  <span className="swatch" style={{ background: byId[r.committeeId]?.colorHex }} /> {byId[r.committeeId]?.name}
                </td>
                <td className="num">{fmt.int(r.votes)}</td>
                <td className="num">{fmt.dec(r.quotaDisplay, 3)}</td>
                <td className="num">{r.baseSeats}</td>
                <td className="num">
                  {fmt.dec(r.quotaDisplay - r.baseSeats, 3)}
                  <span className="muted small"> (#{r.remainderRank})</span>
                  {r.tieBreak && <span className="tie-mark" title={t(`electoral.tie.${r.tieBreak}`)}>⚖</span>}
                </td>
                <td className="center">{r.bonusSeat ? '+1' : '—'}</td>
                <td className="num seats-cell">{r.totalSeats}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
