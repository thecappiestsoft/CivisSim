import type { AllocationMethod, DistrictMode } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { actions, useSim } from '../../store/simStore';
import { Card } from '../common/Card';
import { NumberInput } from '../common/NumberInput';

const METHODS: AllocationMethod[] = ['DHONDT', 'SAINTE_LAGUE', 'SAINTE_LAGUE_MOD', 'HARE_NIEMEYER'];
const DISTRICT_MODES: DistrictMode[] = ['SINGLE', 'PL41'];

/** Pole wyboru w kształcie owalu – jak na urzędowym formularzu. */
function OvalOption({ active, name, sub, onClick }: { active: boolean; name: string; sub?: string; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={active} className={`oval-option ${active ? 'is-active' : ''}`} onClick={onClick}>
      <span className="oval" aria-hidden="true" />
      <span className="oval-option__text">
        <span className="oval-option__name">{name}</span>
        {sub && <span className="oval-option__seq">{sub}</span>}
      </span>
    </button>
  );
}

/** Ordynacja: metoda, okręgi, liczba mandatów, progi. */
export function ConfigPanel() {
  const { t } = useI18n();
  const config = useSim((s) => s.config);
  const isPl41 = config.districtMode === 'PL41';

  return (
    <Card title={t('electoral.configTitle')} className="config-panel">
      <p className="muted small">{t('electoral.ordinanceHint')}</p>
      <div className="field">
        <span className="field__label" id="method-label">{t('electoral.method')}</span>
        <div className="oval-grid" role="radiogroup" aria-labelledby="method-label">
          {METHODS.map((m) => (
            <OvalOption
              key={m}
              active={config.allocationMethod === m}
              name={t(`methods.${m}`)}
              sub={t(`electoral.methodSeq.${m}`)}
              onClick={() => actions.setMethod(m)}
            />
          ))}
        </div>
        <p className="field__hint">{t(`methodHints.${config.allocationMethod}`)}</p>
      </div>

      <div className="field">
        <span className="field__label" id="districts-label">{t('electoral.districts')}</span>
        <div className="oval-grid" role="radiogroup" aria-labelledby="districts-label">
          {DISTRICT_MODES.map((m) => (
            <OvalOption
              key={m}
              active={config.districtMode === m}
              name={t(m === 'PL41' ? 'electoral.districtPl41' : 'electoral.districtSingle')}
              onClick={() => actions.setDistrictMode(m)}
            />
          ))}
        </div>
        {isPl41 && <p className="field__hint">{t('electoral.pl41Hint')}</p>}
      </div>

      <div className="field-row">
        <label className="line-field">
          <span className="field__label">{t('electoral.totalSeats')}</span>
          <span className="line-field__row">
            <NumberInput
              className="input--line"
              value={config.totalSeats}
              min={1}
              max={1000}
              disabled={isPl41}
              onChange={(n) => actions.setConfig({ totalSeats: Math.max(1, n) }, 'totalSeats')}
            />
          </span>
          <span className="field__hint">{t('electoral.quorum', { n: config.quorumRequired })}</span>
        </label>
        <label className="line-field">
          <span className="field__label">
            {t('electoral.thresholds')} · {t('electoral.thresholdSingle')}
          </span>
          <span className="line-field__row">
            <NumberInput
              className="input--line"
              value={Math.round(config.singlePartyThreshold * 1000) / 10}
              decimals={1}
              min={0}
              max={100}
              onChange={(n) => actions.setConfig({ singlePartyThreshold: n / 100 }, 'thrSingle')}
            />
            <span className="line-field__unit">%</span>
          </span>
        </label>
        <label className="line-field">
          <span className="field__label">
            {t('electoral.thresholds')} · {t('electoral.thresholdCoalition')}
          </span>
          <span className="line-field__row">
            <NumberInput
              className="input--line"
              value={Math.round(config.coalitionThreshold * 1000) / 10}
              decimals={1}
              min={0}
              max={100}
              onChange={(n) => actions.setConfig({ coalitionThreshold: n / 100 }, 'thrCoalition')}
            />
            <span className="line-field__unit">%</span>
          </span>
        </label>
      </div>

      <details className="advanced" style={{ marginTop: '1.2rem' }}>
        <summary>{t('electoral.advanced')}</summary>
        <label className="field">
          <span className="field__label">{t('electoral.seed')}</span>
          <input className="input" value={config.seed} onChange={(e) => actions.setConfig({ seed: e.target.value }, 'seed')} />
          <span className="field__hint">{t('electoral.seedHint')}</span>
        </label>
      </details>
    </Card>
  );
}
