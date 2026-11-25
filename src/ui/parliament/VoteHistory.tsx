import type { VoteRecord } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { Card } from '../common/Card';

/** Tabela historii głosowań nad bieżącą ustawą. */
export function VoteHistory({ votes }: { votes: VoteRecord[] }) {
  const { t } = useI18n();
  return (
    <Card title={t('parliament.historyTitle')}>
      {votes.length === 0 ? (
        <p className="muted">{t('parliament.noVotes')}</p>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('parliament.colStage')}</th>
                <th>{t('parliament.colSubject')}</th>
                <th className="num">{t('vote.za')}</th>
                <th className="num">{t('vote.przeciw')}</th>
                <th className="num">{t('vote.wstrz')}</th>
                <th>{t('parliament.colResult')}</th>
              </tr>
            </thead>
            <tbody>
              {votes.map((v, i) => (
                <tr key={v.id}>
                  <td>{i + 1}</td>
                  <td>{t(`stages.${v.stage}`)}</td>
                  <td>
                    {t(`parliament.voteKinds.${v.kind}`)}
                    {v.subject && <span className="muted"> — {v.subject}</span>}
                    {v.byClub && <span className="badge badge--small">Hot-Seat</span>}
                  </td>
                  <td className="num">{v.tally.za}</td>
                  <td className="num">{v.tally.przeciw}</td>
                  <td className="num">{v.tally.wstrz}</td>
                  <td>
                    <span className={`badge ${v.passed ? 'badge--ok' : 'badge--bad'}`}>
                      {t(v.passed ? 'parliament.passed' : 'parliament.failed')}
                    </span>
                    {!v.quorumMet && <span className="badge badge--muted">{t('parliament.noQuorum')}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
