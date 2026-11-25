/**
 * persistence.ts – plik sesji .civis (JSON UTF-8 + SHA-256) oraz autozapis awaryjny w localStorage.
 *
 * Uwaga dla integracji z Tauri: funkcje `saveTextFile` / `openTextFile` są jedynym miejscem
 * dotykającym systemu plików. W wersji desktopowej wystarczy podmienić je na
 * @tauri-apps/plugin-dialog + @tauri-apps/plugin-fs.
 */
import { computeIntegrity, verifyIntegrity } from '../core/checksum';
import { quorumFor } from '../core/coalitionCalc';
import { createLegislativeSession } from '../core/legislativeFsm';
import type { Committee, LegislativeSession } from '../core/types';
import type { SessionState } from './sessionTypes';
import { computeElection, defaultConfig } from './simStore';

export const SCHEMA_VERSION = '1.0.0';
export const FILE_EXTENSION = '.civis';
const AUTOSAVE_KEY = 'civis-sim:autosave';

export interface CivisDocument {
  meta: {
    app: 'CivisSim';
    schemaVersion: string;
    createdAt: string;
    savedAt: string;
    classLabel: string;
    integritySha256: string;
  };
  config: SessionState['config'];
  committees: Committee[];
  legislativeSession: LegislativeSession;
  electoral: { snapshot: SessionState['snapshot'] };
  students: string[];
}

export async function buildCivisDocument(state: SessionState): Promise<CivisDocument> {
  const outcome = computeElection(state);
  const seats = outcome.ok ? outcome.result.seats : {};
  const doc: CivisDocument = {
    meta: {
      app: 'CivisSim',
      schemaVersion: SCHEMA_VERSION,
      createdAt: state.createdAt,
      savedAt: new Date().toISOString(),
      classLabel: state.classLabel,
      integritySha256: '',
    },
    config: state.config,
    committees: state.committees.map((c) => ({ ...c, seatsWon: seats[c.id] ?? 0 })),
    legislativeSession: state.legislativeSession,
    electoral: { snapshot: state.snapshot },
    students: state.students,
  };
  doc.meta.integritySha256 = await computeIntegrity(doc as unknown as { meta: Record<string, unknown> });
  return doc;
}

export class CivisParseError extends Error {
  constructor(public readonly code: 'ERR_FILE_NOT_JSON' | 'ERR_FILE_NOT_CIVIS') {
    super(code);
  }
}

/** Parsuje i normalizuje dokument (akceptuje też minimalny przykład ze specyfikacji). */
export async function parseCivisDocument(text: string): Promise<{ state: SessionState; integrityOk: boolean }> {
  let raw: any;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new CivisParseError('ERR_FILE_NOT_JSON');
  }
  if (!raw || typeof raw !== 'object' || raw.meta?.app !== 'CivisSim') throw new CivisParseError('ERR_FILE_NOT_CIVIS');

  const integrityOk = await verifyIntegrity(raw);
  const config = { ...defaultConfig(), ...(raw.config ?? {}) };
  if (!raw.config?.quorumRequired) config.quorumRequired = quorumFor(config.totalSeats);

  const committees: Committee[] = (Array.isArray(raw.committees) ? raw.committees : []).map((c: any, i: number) => ({
    id: String(c.id ?? `kom_${i + 1}`),
    name: String(c.name ?? `#${i + 1}`),
    colorHex: /^#[0-9a-f]{6}$/i.test(c.colorHex) ? c.colorHex : '#64748B',
    type: c.type === 'COALITION' ? 'COALITION' : 'SINGLE',
    isNationalMinority: Boolean(c.isNationalMinority),
    votes: Math.max(0, Math.trunc(Number(c.votes) || 0)),
    seatsWon: Math.max(0, Math.trunc(Number(c.seatsWon) || 0)),
    spectrum: Number.isFinite(c.spectrum) ? Number(c.spectrum) : 50,
  }));

  const ls = raw.legislativeSession ?? {};
  const legislativeSession: LegislativeSession = {
    ...createLegislativeSession(String(ls.billTitle ?? ''), ls.billPresetId ?? null),
    ...ls,
    sejmAmendments: ls.sejmAmendments ?? [],
    sejmVotesHistory: ls.sejmVotesHistory ?? [],
    senateAmendments: ls.senateAmendments ?? [],
    log: ls.log ?? [],
    presidentName: ls.presidentName ?? '',
    senateDecision: ls.senateDecision ?? (ls.senateAmendments?.length ? 'AMEND' : null),
  };

  return {
    integrityOk,
    state: {
      classLabel: String(raw.meta.classLabel ?? ''),
      createdAt: String(raw.meta.createdAt ?? new Date().toISOString()),
      config,
      committees,
      snapshot: raw.electoral?.snapshot ?? null,
      legislativeSession,
      students: Array.isArray(raw.students) ? raw.students.map(String) : [],
    },
  };
}

export function suggestedFileName(state: SessionState): string {
  const base = (state.classLabel || 'lekcja')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')
    .replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
  return `civis-${base || 'lekcja'}-${new Date().toISOString().slice(0, 10)}${FILE_EXTENSION}`;
}

// ───────────────────────── Operacje na plikach (przeglądarka) ─────────────────────────

type SavePicker = (o: unknown) => Promise<{ createWritable: () => Promise<{ write: (d: Blob) => Promise<void>; close: () => Promise<void> }> }>;

/** Zapis przez natywne okno dialogowe (File System Access API) lub zwykłe pobranie pliku. */
export async function saveTextFile(text: string, fileName: string): Promise<boolean> {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const picker = (window as unknown as { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  if (picker) {
    try {
      const handle = await picker({
        suggestedName: fileName,
        types: [{ description: 'CivisSim', accept: { 'application/json': [FILE_EXTENSION] } }],
      });
      const w = await handle.createWritable();
      await w.write(blob);
      await w.close();
      return true;
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return false;
      // inne błędy – spróbuj klasycznego pobrania
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Otwiera natywne okno wyboru pliku .civis i zwraca jego treść (null = anulowano). */
export function openTextFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: `${FILE_EXTENSION},application/json` });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      resolve(file ? await file.text() : null);
    });
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

// ───────────────────────── Autozapis ─────────────────────────

export function saveAutosave(state: SessionState): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state }));
  } catch {
    /* brak miejsca lub tryb prywatny – autozapis jest opcjonalny */
  }
}

export function loadAutosave(): { savedAt: string; state: SessionState } | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.config && parsed?.state?.legislativeSession ? parsed : null;
  } catch {
    return null;
  }
}

export function clearAutosave(): void {
  try {
    localStorage.removeItem(AUTOSAVE_KEY);
  } catch {
    /* ignoruj */
  }
}
