import { ElectionVote } from '../../room/ClassVoting';
import { CommitteesEditor } from './CommitteesEditor';
import { ConfigPanel } from './ConfigPanel';
import { ResultsPanel } from './ResultsPanel';
import { StepByStepPanel } from './StepByStepPanel';

/** Zakładka „Wybory”: ordynacja, komitety, wyniki i podział krok-po-kroku. */
export function ElectoralView() {
  return (
    <div className="view view--electoral">
      <div className="grid grid--ballot">
        <CommitteesEditor />
        <ConfigPanel />
      </div>
      <ElectionVote />
      <ResultsPanel />
      <StepByStepPanel />
    </div>
  );
}
