import { useI18n } from '../../i18n/I18nContext';
import { actions, useElection, useSim } from '../../store/simStore';
import { Card } from '../common/Card';
import { DomainErrorCallout } from '../common/DomainErrorCallout';
import { CameraIcon, XIcon } from '../common/icons';
import { SeatBar } from './SeatBar';

/** Tabela wyników + tryb „Co jeśli?” (kolumna Delta względem migawki). */
export function ResultsPanel() {
  const { t, fmt } = useI18n();
  const outcome = useElection();
  const committees = useSim((s) => s.committees);
  const config = useSim((s) => s.config);
  const snapshot = useSim((s) => s.snapshot);

  if (!outcome.ok) {
    return (
      <Card title={t('electoral.resultsTitle')}>
        <DomainErrorCallout code={outcome.error.code} />
      </Card>
    );
  }

  const { result } = outcome;
  const elig = Object.fromEntries(result.eligibility.map((r) => [r.committeeId, r]));
  const rows = [...committees].sort((a, b) => (result.seats[b.id] ?? 0) - (result.seats[a.id] ?? 0) || b.votes - a.votes);

  return (
    <Card
      title={t('electoral.resultsTitle')}
      className="protocol"
      actions={
        <>
          <span className="eyebrow">{t('electoral.methodUsed', { method: t(`methods.${config.allocationMethod}`) })}</span>
          <button className="btn" onClick={actions.takeSnapshot}>
            <CameraIcon /> {t('electoral.takeSnapshot')}
          </button>
          {snapshot && (
            <button className="btn btn--ghost" onClick={actions.clearSnapshot}>
              <XIcon /> {t('electoral.clearSnapshot')}
            </button>
          )}
        </>
      }
    >
      <SeatBar committees={committees} seats={result.seats} totalSeats={config.totalSeats} />

      <div className="table-scroll">
        <table className="table results-table">
          <thead>
            <tr>
              <th className="lp">{t('electoral.colLp')}</th>
              <th>{t('electoral.colName')}</th>
              <th className="num">{t('common.votes')}</th>
              <th className="num">{t('electoral.colShare')}</th>
              <th>{t('electoral.colThreshold')}</th>
              <th className="num">{t('common.seats')}</th>
              {snapshot && <th className="num">{t('electoral.colDelta')}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((c, i) => {
              const e = elig[c.id];
              const seats = result.seats[c.id] ?? 0;
              const delta = snapshot ? seats - (snapshot.seats[c.id] ?? 0) : 0;
              const pct = e?.thresholdApplied != null ? fmt.pct(e.thresholdApplied, 0) : '';
              return (
                <tr key={c.id} className={e?.eligible ? '' : 'is-dimmed'}>
                  <td className="lp">{i + 1}.</td>
                  <td>
                    <span className="swatch" style={{ background: c.colorHex }} /> {c.name}
                  </td>
                  <td className="num">{fmt.int(c.votes)}</td>
                  <td className="num">{fmt.pct(e?.share ?? 0)}</td>
                  <td>
                    <span className={`stamp ${e?.eligible ? 'stamp--ok' : e?.reason === 'NO_VOTES' ? 'stamp--muted' : 'stamp--bad'}`}>
                      {t(`electoral.eligibility.${e?.reason ?? 'NO_VOTES'}`, { pct })}
                    </span>
                  </td>
                  <td className="num seats-cell">{seats}</td>
                  {snapshot && (
                    <td className={`num delta ${delta > 0 ? 'delta--up' : delta < 0 ? 'delta--down' : ''}`}>
                      {delta > 0 ? `+${delta}` : delta === 0 ? '0' : `−${Math.abs(delta)}`}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {snapshot ? (
        <p className="muted protocol-note">
          {t('electoral.compareWith', {
            method: t(`methods.${snapshot.method}`),
            districts: t(snapshot.districtMode === 'PL41' ? 'electoral.districtPl41' : 'electoral.districtSingle'),
          })}
        </p>
      ) : (
        <p className="muted protocol-note">{t('electoral.snapshotHint')}</p>
      )}
      {result.usedLot && <p className="callout callout--info">{t('electoral.usedLot')}</p>}
    </Card>
  );
}
