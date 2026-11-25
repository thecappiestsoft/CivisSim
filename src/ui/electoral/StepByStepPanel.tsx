import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import { DISTRICTS_PL, useElection, useSim } from '../../store/simStore';
import { Card } from '../common/Card';
import { HareTable } from './HareTable';
import { QuotientMatrix } from './QuotientMatrix';

/** Widok krok-po-kroku dla wybranego okręgu + (w trybie 41 okręgów) siatka okręgów. */
export function StepByStepPanel() {
  const { t } = useI18n();
  const outcome = useElection();
  const committees = useSim((s) => s.committees);
  const config = useSim((s) => s.config);
  const isPl41 = config.districtMode === 'PL41';
  const [districtId, setDistrictId] = useState('okr_1');

  useEffect(() => {
    if (isPl41 && !DISTRICTS_PL.some((d) => d.id === districtId)) setDistrictId('okr_1');
  }, [isPl41, districtId]);

  if (!outcome.ok) return null;
  const results = outcome.result.districts;
  const district = isPl41 ? results.find((d) => d.districtId === districtId) ?? results[0] : results[0];
  const colorOf = Object.fromEntries(committees.map((c) => [c.id, c.colorHex]));
  const ordered = [...committees].sort((a, b) => a.spectrum - b.spectrum);

  return (
    <>
      {isPl41 && (
        <Card title={t('electoral.districtsMapTitle')} actions={<span className="muted small">{t('electoral.districtsHint')}</span>}>
          <div className="district-grid">
            {DISTRICTS_PL.map((d) => {
              const r = results.find((x) => x.districtId === d.id);
              return (
                <button
                  key={d.id}
                  className={`district-tile ${d.id === district.districtId ? 'is-active' : ''}`}
                  onClick={() => setDistrictId(d.id)}
                  title={t('electoral.districtOption', { no: d.no, name: d.name, seats: d.seats })}
                >
                  <span className="district-tile__name">
                    <b>{d.no}</b> {d.name}
                  </span>
                  <span className="district-tile__bar">
                    {ordered.map((c) =>
                      (r?.seats[c.id] ?? 0) > 0 ? (
                        <span key={c.id} style={{ flex: r!.seats[c.id], background: colorOf[c.id] }} />
                      ) : null,
                    )}
                  </span>
                  <span className="district-tile__seats">{d.seats}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <Card
        title={t('electoral.stepTitle')}
        actions={
          isPl41 ? (
            <select className="input" value={district.districtId} onChange={(e) => setDistrictId(e.target.value)} aria-label={t('electoral.district')}>
              {DISTRICTS_PL.map((d) => (
                <option key={d.id} value={d.id}>
                  {t('electoral.districtOption', { no: d.no, name: d.name, seats: d.seats })}
                </option>
              ))}
            </select>
          ) : (
            <span className="badge">{t(`methods.${config.allocationMethod}`)}</span>
          )
        }
      >
        {config.allocationMethod === 'HARE_NIEMEYER' ? (
          <HareTable district={district} committees={committees} />
        ) : (
          <QuotientMatrix district={district} committees={committees} />
        )}
      </Card>
    </>
  );
}
