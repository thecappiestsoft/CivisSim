import { DomainError, type LegislativeEvent } from '../../core/types';
import { useI18n } from '../../i18n/I18nContext';
import { actions, seatsOf, useElection, useSim } from '../../store/simStore';
import { useToast } from '../common/Toast';
import { BillHeader } from './BillHeader';
import { CoalitionCalculator } from './CoalitionCalculator';
import { Hemicycle } from './Hemicycle';
import { StageActions } from './StageActions';
import { VoteHistory } from './VoteHistory';

/**
 * Zakładka „Sejm i ustawa” (styl B · sala plenarna):
 * porządek obrad → sala z tablicą wyników + pulpit marszałka → kluby i koalicja → historia.
 */
export function ParliamentView() {
  const { t } = useI18n();
  const toast = useToast();
  const session = useSim((s) => s.legislativeSession);
  const committees = useSim((s) => s.committees);
  const totalSeats = useSim((s) => s.config.totalSeats);
  const seats = seatsOf(useElection());

  const fire = (event: LegislativeEvent) => {
    try {
      actions.dispatchLegislative(event);
    } catch (e) {
      if (e instanceof DomainError) toast(`${t(`errors.${e.code}`)} — ${t(`errors.${e.code}_hint`)}`, 'error');
      else throw e;
    }
  };

  const votes = session.sejmVotesHistory;
  const lastVote = votes[votes.length - 1];
  const lastClubVote = [...votes].reverse().find((v) => v.byClub);

  return (
    <div className="view view--parliament">
      <BillHeader session={session} />

      <div className="grid grid--chamber">
        <Hemicycle
          committees={committees}
          seats={seats}
          totalSeats={totalSeats}
          lastVote={lastVote}
          voteCount={votes.length}
          clubVote={lastClubVote}
        />
        <StageActions session={session} fire={fire} />
      </div>

      <CoalitionCalculator committees={committees} seats={seats} totalSeats={totalSeats} />
      <VoteHistory votes={votes} />
    </div>
  );
}
