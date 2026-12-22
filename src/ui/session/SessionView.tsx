import { useI18n } from '../../i18n/I18nContext';
import {
  buildCivisDocument,
  CivisParseError,
  openTextFile,
  parseCivisDocument,
  saveTextFile,
  suggestedFileName,
} from '../../store/persistence';
import { showDialog } from '../../room/room';
import { OpenRoomButton } from '../../room/RoomDialogs';
import { actions, BILL_PRESETS, simStore, useSim } from '../../store/simStore';
import { Card } from '../common/Card';
import { DownloadIcon, PlusIcon, UploadIcon } from '../common/icons';
import { useToast } from '../common/Toast';

/** Zakładka „Protokół sesji”: opis lekcji, uczniowie, plik .civis, podsumowanie. */
export function SessionView() {
  const { t, lang, fmt } = useI18n();
  const toast = useToast();
  const state = useSim((s) => s);

  const exportFile = async () => {
    const doc = await buildCivisDocument(simStore.getState());
    const ok = await saveTextFile(JSON.stringify(doc, null, 2), suggestedFileName(simStore.getState()));
    if (ok) toast(t('session.exported'), 'success');
  };

  const importFile = async () => {
    const text = await openTextFile();
    if (text === null) return;
    try {
      const { state: loaded, integrityOk } = await parseCivisDocument(text);
      if (!integrityOk && !window.confirm(t('session.integrityWarning'))) return;
      actions.loadSession(loaded);
      toast(`${t('session.imported')}${integrityOk ? ` ${t('session.integrityOk')}` : ''}`, integrityOk ? 'success' : 'warning');
    } catch (e) {
      if (e instanceof CivisParseError) toast(t(`errors.${e.code}`), 'error');
      else throw e;
    }
  };

  const newSession = () => {
    if (window.confirm(t('session.newSessionConfirm'))) actions.newSession(lang);
  };

  const preset = BILL_PRESETS.find((b) => b.id === state.legislativeSession.billPresetId);
  const totalVotes = state.committees.reduce((s, c) => s + c.votes, 0);

  return (
    <div className="view view--session">
      <div className="grid grid--2">
        <Card title={t('session.title')}>
          <label className="field">
            <span className="field__label">{t('session.classLabel')}</span>
            <input
              className="input"
              value={state.classLabel}
              placeholder={t('session.classPlaceholder')}
              onChange={(e) => actions.setClassLabel(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field__label">{t('session.students')}</span>
            <textarea
              className="input textarea"
              rows={6}
              value={state.students.join('\n')}
              onChange={(e) => actions.setStudents(e.target.value.split('\n'))}
              onBlur={(e) => actions.setStudents(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))}
            />
            <span className="field__hint">{t('session.studentsHint')}</span>
          </label>
        </Card>

        <Card title={t('session.fileTitle')}>
          <p className="muted">{t('session.fileHint')}</p>
          <div className="button-column">
            <button className="btn btn--primary btn--lg" onClick={exportFile}>
              <DownloadIcon /> {t('session.export')}
            </button>
            <button className="btn btn--lg" onClick={importFile}>
              <UploadIcon /> {t('session.import')}
            </button>
            <button className="btn btn--ghost" onClick={newSession}>
              <PlusIcon /> {t('session.newSession')}
            </button>
          </div>
        </Card>

        <Card title={t('room.title')}>
          <p className="muted">{t('room.info')}</p>
          <div className="button-column">
            <OpenRoomButton />
            <button className="btn btn--ghost" onClick={() => showDialog('join')}>{t('room.haveCode')}</button>
          </div>
        </Card>

        <Card title={t('session.summaryTitle')}>
          <dl className="summary">
            <dt>{t('session.summaryCommittees')}</dt>
            <dd>{state.committees.length}</dd>
            <dt>{t('session.summaryVotes')}</dt>
            <dd>{fmt.int(totalVotes)}</dd>
            <dt>{t('session.summaryMethod')}</dt>
            <dd>{t(`methods.${state.config.allocationMethod}`)}</dd>
            <dt>{t('session.summaryBill')}</dt>
            <dd>{preset ? preset.title[lang] : state.legislativeSession.billTitle}</dd>
            <dt>{t('session.summaryStage')}</dt>
            <dd>{t(`stages.${state.legislativeSession.currentStage}`)}</dd>
          </dl>
        </Card>

      </div>
    </div>
  );
}
