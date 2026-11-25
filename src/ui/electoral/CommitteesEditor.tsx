import type { CommitteeType } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { actions, useSim } from '../../store/simStore';
import { PlusIcon, TrashIcon } from '../common/icons';
import { NumberInput } from '../common/NumberInput';

/**
 * Komitety jako wiersze karty do głosowania (styl A).
 * Każdy wiersz: numer listy, kolor (klikalny pasek), nazwa, rodzaj, położenie na scenie,
 * kratka „mniejszość” i liczba głosów wpisywana „na kreskę”.
 */
export function CommitteesEditor() {
  const { t, fmt } = useI18n();
  const committees = useSim((s) => s.committees);
  const config = useSim((s) => s.config);
  const createdAt = useSim((s) => s.createdAt);
  const total = committees.reduce((s, c) => s + c.votes, 0);
  const eyebrow =
    config.districtMode === 'PL41'
      ? t('electoral.ballotEyebrowPl41', { seats: config.totalSeats })
      : t('electoral.ballotEyebrowSingle', { seats: config.totalSeats });

  return (
    <section className="ballot" aria-label={t('electoral.ballotTitle')}>
      <div className="ballot__head">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h1 className="ballot__title">{t('electoral.ballotTitle')}</h1>
        </div>
        <div className="seal" aria-hidden="true">
          {t('electoral.seal1')}
          <br />
          {t('electoral.seal2')}
          <br />
          {new Date(createdAt).getFullYear()}
        </div>
      </div>

      {committees.map((c, i) => (
        <div className="ballot-row" key={c.id}>
          <div className="ballot-row__no">
            {t('electoral.listNo')}
            <b>{i + 1}</b>
          </div>

          <label className="ballot-row__color" style={{ background: c.colorHex }} title={t('electoral.colColor')}>
            <input
              type="color"
              value={c.colorHex}
              aria-label={`${t('electoral.colColor')}: ${c.name}`}
              onChange={(e) => actions.updateCommittee(c.id, { colorHex: e.target.value.toUpperCase() })}
            />
          </label>

          <div className="ballot-row__main">
            <input
              className="ballot-row__name"
              value={c.name}
              aria-label={`${t('electoral.colName')} (${t('electoral.listNo')} ${i + 1})`}
              onChange={(e) => actions.updateCommittee(c.id, { name: e.target.value })}
            />
            <div className="ballot-row__meta">
              <select
                className="input ballot-row__type"
                value={c.type}
                aria-label={t('electoral.colType')}
                onChange={(e) => actions.updateCommittee(c.id, { type: e.target.value as CommitteeType })}
              >
                <option value="SINGLE">{t('electoral.typeSINGLE')}</option>
                <option value="COALITION">{t('electoral.typeCOALITION')}</option>
              </select>
              <label className="ballot-row__minority" title={t('electoral.minorityHint')}>
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={c.isNationalMinority}
                  onChange={(e) => actions.updateCommittee(c.id, { isNationalMinority: e.target.checked })}
                />
                <span>{t('electoral.minorityShort')}</span>
              </label>
              <label className="ballot-row__spectrum" title={t('electoral.spectrumHint')}>
                <span>{t('electoral.spectrumLeft')}</span>
                <input
                  type="range"
                  className="range"
                  min={0}
                  max={100}
                  value={c.spectrum}
                  aria-label={`${t('electoral.spectrumHint')}: ${c.name}`}
                  style={{ accentColor: c.colorHex }}
                  onChange={(e) => actions.updateCommittee(c.id, { spectrum: Number(e.target.value) })}
                />
                <span>{t('electoral.spectrumRight')}</span>
              </label>
            </div>
          </div>

          <label className="ballot-row__votes">
            <span>{t('electoral.votesShort')}</span>
            <NumberInput
              className="input--line"
              value={c.votes}
              min={0}
              max={1_000_000_000}
              aria-label={`${t('electoral.colVotes')}: ${c.name}`}
              onChange={(n) => actions.updateCommittee(c.id, { votes: n })}
            />
          </label>

          <button
            className="icon-btn icon-btn--danger"
            aria-label={`${t('electoral.removeCommittee')}: ${c.name}`}
            title={t('electoral.removeCommittee')}
            onClick={() => actions.removeCommittee(c.id)}
          >
            <TrashIcon />
          </button>
        </div>
      ))}

      <button
        className="btn btn--dashed ballot__add"
        onClick={() => actions.addCommittee(t('electoral.newCommitteeName', { n: committees.length + 1 }))}
      >
        <PlusIcon /> {t('electoral.addCommittee')}
      </button>

      <div className="ballot__footer">
        <span>
          {t('electoral.totalVotes', { n: '' })}
          <strong>{fmt.int(total)}</strong>
        </span>
      </div>
    </section>
  );
}
