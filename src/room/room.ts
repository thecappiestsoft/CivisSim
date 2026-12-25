/**
 * room.ts – pokój klasy (dodatek): uczniowie głosują z telefonów w wyborach i w Sejmie.
 * Jedyne miejsce, które rozmawia z modułem CappyRoom (src/vendor, kopia, nie zmieniać tutaj).
 * Bez pokoju aplikacja niczego nie wysyła i działa jak dotąd.
 */
import { useSyncExternalStore } from 'react';
import { classTally, type Choice, type ClubFill } from '../core/classVote';
import type { Committee, VoteTally } from '../core/types';
import { actions, computeElection, seatsOf, simStore } from '../store/simStore';
import type { SessionState } from '../store/sessionTypes';
import CappyRoom, { type KrGuest, type KrHost, type KrRound } from '../vendor/kapi-room.js';

/** Mniej głosów w tajnych wyborach = wynik ukryty, żeby nikogo nie dało się rozpoznać. */
export const MIN_VOTES = 5;
/** Jeden głos z klasy to tyle głosów w tabeli. Mnożenie nie zmienia podziału mandatów. */
export const VOTE_WEIGHT = 10_000;

export interface RoundMeta { k: 'election' | 'sejm'; key: string; title?: string; hint?: string; subject?: string }
export interface SharedState { lang: string; seats: Record<string, number>; last: { title: string; passed: boolean; tally: VoteTally } | null }
export type Notice = { kind: 'error' | 'success' | 'warning'; key?: string; text?: string; params?: Record<string, number> };
type Host = KrHost<RoundMeta>;
type Guest = KrGuest<RoundMeta>;

interface RoomView { host: Host | null; guest: Guest | null; dialog: 'code' | 'join' | null; busy: boolean; notice: Notice | null; last: SharedState['last'] }
let view: RoomView = { host: null, guest: null, dialog: null, busy: false, notice: null, last: null };
let lang = 'pl';
const listeners = new Set<() => void>();
/** Nowy obiekt przy każdej zmianie (także wewnątrz pokoju), żeby React odświeżył widok. */
const set = (p: Partial<RoomView> = {}) => { view = { ...view, ...p }; listeners.forEach((l) => l()); };

export const useRoom = (): RoomView =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => view);

export function roomOptions(): object {
  const q = new URLSearchParams(location.search);
  const o: Record<string, unknown> = { app: 'civissim', lang, nicks: 'generated', minResults: MIN_VOTES };
  if (!/^https?:$/.test(location.protocol)) o.joinUrl = 'https://app.cappysoft.pl/CivisSim/';
  const port = q.get('broker') ?? '';
  if (/^\d+$/.test(port)) { o.brokers = [`ws://127.0.0.1:${port}`]; o.rtc = false; } // testy: scripts/room-test.cjs
  if (q.has('local')) o.local = true; // karty jednej przeglądarki, bez internetu
  return o;
}

const fail = (e: unknown) => set({ busy: false, notice: { kind: 'error', text: CappyRoom.errorText(e, lang) } });
export const clearNotice = () => set({ notice: null });
export const showDialog = (dialog: RoomView['dialog']) => {
  const problem = dialog && CappyRoom.support();
  if (problem) fail(problem); else set({ dialog });
};
export const setRoomLang = (l: string) => { lang = l; sync(); };

// ───────────────────────── Prowadzący ─────────────────────────

export const voters = (h: Host) => h.people.filter((p) => !p.pilot && (p.online || h.round?.votes?.[p.id]));

/** Klucz sprawy: głosowanie nad czymś, co już się zmieniło, zostaje przerwane. */
const electionKey = (s: SessionState) => s.committees.map((c) => c.id).join();
const sejmKey = (s: SessionState) => {
  const l = s.legislativeSession;
  return JSON.stringify([l.currentStage, l.log.length, l.billPresetId ?? l.billTitle]);
};

export function openRoundOf(h: Host | null, k: RoundMeta['k']): KrRound<RoundMeta> | null {
  const r = h?.round;
  return r?.open && r.meta.k === k ? r : null;
}

let shared = '';
let clubs = '';
/** Wysyła telefonom kluby, język i ostatni ogłoszony wynik; kończy nieaktualne głosowanie. */
function sync() {
  const h = view.host;
  if (!h) return;
  const s = simStore.getState();
  const seats = seatsOf(computeElection(s));
  const teams = s.committees.filter((c) => seats[c.id] > 0).sort((a, b) => seats[b.id] - seats[a.id])
    .map((c) => ({ id: c.id, name: c.name, color: c.colorHex }));
  if (clubs !== JSON.stringify(teams)) { clubs = JSON.stringify(teams); h.setTeams(teams, 'auto'); }
  const state: SharedState = { lang, seats, last: view.last };
  if (shared !== JSON.stringify(state)) { shared = JSON.stringify(state); h.setState(state); }
  const m = h.round?.meta;
  if (m && m.key !== (m.k === 'election' ? electionKey(s) : sejmKey(s))) h.clearRound();
}
simStore.subscribe(sync);

function attachHost(h: Host) {
  shared = ''; clubs = '';
  h.on('people vote status round', () => set());
  h.on('end', () => set({ host: null, dialog: null, last: null }));
  set({ host: h, busy: false, last: (h.state as SharedState | null)?.last ?? null });
  sync();
}

export async function openRoom() {
  if (view.host) return showDialog('code');
  if (view.busy) return;
  const problem = CappyRoom.support();
  if (problem) return fail(problem);
  set({ busy: true });
  try { attachHost(await CappyRoom.create(roomOptions()) as unknown as Host); showDialog('code'); } catch (e) { fail(e); }
}

export function startElection(question: string) {
  const s = simStore.getState();
  view.host?.openRound({
    question, anonymous: true, meta: { k: 'election', key: electionKey(s) },
    options: s.committees.map((c: Committee) => ({ id: c.id, text: c.name, color: c.colorHex })),
  });
}

/** Kończy tajne wybory i wpisuje głosy do tabeli (jeden krok Cofnij). */
export function finishElection() {
  const h = view.host;
  if (!h || !openRoundOf(h, 'election')) return;
  const r = h.closeRound();
  h.clearRound();
  if (r.tooFew || !r.tally) return set({ notice: { kind: 'warning', key: 'room.tooFew', params: { n: MIN_VOTES } } });
  const tally = r.tally;
  actions.setAllVotes(Object.fromEntries(simStore.getState().committees.map((c) => [c.id, (tally[c.id] ?? 0) * VOTE_WEIGHT])));
  set({ notice: { kind: 'success', key: 'room.electionDone', params: { n: r.count } } });
}

export function startSejmVote(o: { title: string; hint?: string; subject?: string; bill: string; labels: Record<Choice, string> }) {
  view.host?.openRound({
    question: o.bill, allowChange: true,
    meta: { k: 'sejm', key: sejmKey(simStore.getState()), title: o.title, hint: o.hint, subject: o.subject },
    options: (['za', 'przeciw', 'wstrz'] as const).map((id) => ({ id, text: o.labels[id] })),
  });
}

/** Zamyka głosowanie i zwraca głosy klubów przeliczone na posłów. */
export function finishSejmVote(list: { id: string; seats: number }[], fill: Record<string, ClubFill>): Record<string, VoteTally> | null {
  const h = view.host;
  if (!h || !openRoundOf(h, 'sejm')) return null;
  const present = voters(h);
  const votes = h.closeRound().votes ?? {};
  h.clearRound();
  return classTally(list, present.map((p) => ({ club: p.team, choice: (votes[p.id] as Choice | undefined) ?? null })), fill, simStore.getState().config.seed);
}

/** Ogłoszony wynik pokazujemy też na telefonach. */
export function announce(last: SharedState['last']) { set({ last }); sync(); }
export const cancelRound = () => view.host?.clearRound();

// ───────────────────────── Telefon ucznia ─────────────────────────

export function attachGuest(g: Guest) {
  g.on('state round status end people', () => set());
  set({ guest: g, dialog: null });
}

export function leaveRoom() {
  try { view.guest?.leave(); } catch { /* pokój już zamknięty */ }
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();
}

/** Po odświeżeniu strony wraca pokój prowadzącego albo miejsce ucznia; link z kodem otwiera dołączanie. */
export async function bootRoom(initialLang: string) {
  lang = initialLang;
  if (CappyRoom.support()) return;
  try {
    const h = await CappyRoom.resumeHost(roomOptions());
    if (h) return attachHost(h as unknown as Host);
    const g = await CappyRoom.resumeJoin(roomOptions());
    if (g) return attachGuest(g as unknown as Guest);
  } catch (e) { fail(e); }
  if (CappyRoom.parseJoin(location.hash)) showDialog('join');
}
