/** Typy tylko tych części modułu CappyRoom, których używa CivisSim. */
export interface KrPerson { id: string; nick: string; team: string | null; pilot: boolean; online: boolean }
export interface KrTeam { id: string; name: string; color: string }
export interface KrOption { id: string; text: string; color?: string }
export interface KrRound<M = unknown> {
  id: string; question: string; options: KrOption[]; open: boolean; meta: M; count: number;
  /** prowadzący */ tally: Record<string, number> | null; tooFew: boolean; votes: Record<string, string> | null;
  /** uczestnik */ voted: boolean; mine: string | null;
}
interface KrBase { status: string; on(events: string, fn: (...a: never[]) => void): () => void }
export interface KrHost<M = unknown> extends KrBase {
  displayCode: string; joinUrl: string; people: KrPerson[]; round: KrRound<M> | null; state: unknown;
  setState(v: unknown): void; setTeams(t: KrTeam[], mode: 'auto' | 'choose' | 'host'): void;
  openRound(o: { question: string; options: KrOption[]; anonymous?: boolean; allowChange?: boolean; meta?: M }): void;
  closeRound(): KrRound<M>; clearRound(): void; end(): void;
}
export interface KrGuest<M = unknown> extends KrBase {
  me: KrPerson | null; state: unknown; teams: KrTeam[]; round: KrRound<M> | null; vote(id: string): Promise<void>; leave(): void;
}
interface KrWidget { destroy(): void }
declare const CappyRoom: {
  version: string;
  support(): string;
  errorText(e: unknown, lang: string): string;
  parseJoin(s: string): unknown;
  create(o: object): Promise<KrHost<never>>;
  resumeHost(o: object): Promise<KrHost<never> | null>;
  resumeJoin(o: object): Promise<KrGuest<never> | null>;
  ui: {
    host(el: Element, r: KrHost<never>, o: object): KrWidget;
    join(el: Element, cfg: object, o: { lang: string; onJoin: (r: KrGuest<never>) => void }): KrWidget;
    people(el: Element, r: KrHost<never>, o: object): KrWidget;
  };
};
export default CappyRoom;
