// A mission's beats one after the other, as one thing that is played in the open city (Zone.plays): talks, fights, films and set pieces, each as src/one
// brings it. Nobody else has his hands or the lens between two of them, and nothing is loaded. Whoever is beaten, or leaves, begins again at `at`.
//
//   const all = new Beats(parts, { at: 'five', on: (id) => kept(id), done: (step) => t.done() });   t.o.plays(all.playing, (how) => ...);
import type { Vec } from '../../core/hook';
import { mayFall } from '../../../pages/one/rules';
import type { Playing } from '../../../pages/one/types';

/** What a beat waits for besides the words of its step, for the goal line: `have` of `of` are done. A door that waits for men says so with it (Playing `still`), and its `to` leads to the next of them */
export interface Still { readonly text: string; readonly have: number; readonly of: number }
export type Waits = Playing & { readonly still: Still | null }
/** `left` men of `of`: the goal's words for several and for the last one. Null: nobody is waited for */
export const stillMen = (left: number, of: number, many: string, last: string): Still | null => (left > 0 ? { text: left > 1 ? many : last, have: of - left, of } : null);
/** what the beat that is on waits for */
export const stillOf = (b: { readonly playing: Playing } | null): Still | null => (b?.playing as Partial<Waits> | undefined)?.still ?? null;
/** Where the nearest of them stands, for `to`; `local` when the beat tells its places in other metres than the city's. Whoever runs has a new place only every three metres, for the arrow asks for the way to each */
export function nearestOf(up: () => readonly { readonly pos: Vec }[], from: () => Vec, local: (p: Vec) => Vec = (p) => p): () => Vec | null {
  let aim: Vec | null = null; const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  return () => { const h = from(); let best: Vec | null = null; for (const { pos } of up()) { const p = local(pos); if (!best || far(p, h) < far(best, h)) best = p; } if (!best) return (aim = null); if (!aim || far(aim, best) > 3) aim = { ...best }; return aim; };
}
export interface BeatPart { id: string; /** this step of the quest is done with it */ step?: string; /** come back to, it begins at that earlier one */ back?: string; /** nothing is to be seen until it is there: he is put to another place, or people are made */ dark?: true; /** Keep the preceding lens while this part loads, for a continuous shot. */ holdLens?: true; /** `fresh`: he comes in here and not from the one before */ start(fresh: boolean): Playing | Promise<Playing> }
export interface BeatsOf { /** the beat to begin with; left out or unknown: the first */ at?: string; on?(id: string): void; done?(step: string): void; /** he has fallen to his death, and is not beaten: that loses no beat, unless it says so itself (`fallLoses`) */ fell?(): boolean; /** he has walked away from it: it ends as if lost, and whoever plays it says how he comes back */ left?(): boolean }

/** what the page asks of what is played, always of the one that is on; and `fight`, `leg`, `steam`: the rules of a duel, how far he has climbed and what blows there, for whoever plays it in a test */
const ASKED = ['to', 'still', 'film', 'speaks', 'count', 'prompt', 'fallLoses', 'shot', 'draw', 'lens', 'body', 'black', 'asks', 'use', 'duel', 'offer', 'skip', 'scenes', 'fight', 'leg', 'steam'] as const;
/** s: a beat that doesn't come breaks then, and he may go on with it, rather than sit in the dark for ever */ const DARK = 40;
export class Beats {
  /** how many are played now: more than none, and a mission has the ground (Quests.beat) */ static on = 0; private counted = true; private leaves(): void { if (this.counted) { this.counted = false; Beats.on--; } }
  private i: number; private now: Playing | null = null; private over = false; /** s that the next one is not there yet: nothing is to be seen meanwhile */ private waits = 0; private broke: unknown = null; /** what lay over the picture as the last one ended: it stays until the next is there */ private held: Playing['black']; /** the last look of the one before, while it gets dark for the next */ private seen: ReturnType<NonNullable<Playing['lens']>> = null; readonly playing: Playing;
  constructor(private readonly parts: readonly BeatPart[], private readonly o: BeatsOf = {}) {
    Beats.on++;
    const k = Math.max(0, parts.findIndex((p) => p.id === o.at)), back = parts[k]!.back; this.i = back === undefined ? k : Math.max(0, parts.findIndex((p) => p.id === back));
    const own = { tick: (dt: number) => this.tick(dt), stop: () => this.stop() } as Playing; Object.defineProperty(own, 'hands', { get: () => (this.now ? this.now.hands ?? 'all' : 'none') });
    for (const k of ASKED) Object.defineProperty(own, k, { get: () => { if (k === 'black' && !this.now) return this.held; if (k === 'lens') return this.now?.lens || this.seen ? (dt: number) => (this.now ? (this.seen = this.now.lens?.(dt) ?? null) : this.held === true || this.parts[this.i]?.holdLens ? this.seen : null) : undefined; const v = (this.now as unknown as Record<string, unknown> | null)?.[k]; return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(this.now) : v; } });
    Object.defineProperty(own, 'comesBack', { get: () => this.backs }); /* (for whoever plays it by keys, on the public page too: that one gives no module out, only what is played) */ Object.defineProperty(own, 'now', { get: () => this.now }); Object.defineProperty(own, 'beat', { get: () => this.beat }); /* (the page shows its loading screen as long as this one is only on its way, and gives it up after a while: pages/one/until-there.ts) */ Object.defineProperty(own, 'coming', { get: () => !this.now && !this.over && !this.broke }); /* (nobody is left to fight in it: alone.ts) */ Object.defineProperty(own, 'anew', { value: () => this.anew() }); Object.defineProperty(own, 'breaks', { value: (why: Error) => { if (!this.now) this.broke ??= why; } }); this.playing = own; this.begins(true);
  }
  private get backs(): boolean { return !!this.o.fell && !this.now?.fallLoses && mayFall(this.now); }
  get beat(): string { return this.parts[this.i]!.id; }
  private begins(fresh: boolean): void {
    const part = this.parts[this.i]!; this.now = null; if (part.dark) this.held = true; this.o.on?.(part.id);
    const is = (p: Playing): void => { if (this.over || this.parts[this.i] !== part) p.stop(); else this.now = p; };
    try { const p = part.start(fresh); if (p instanceof Promise) p.then(is, (e: unknown) => { this.broke = e ?? new Error(part.id); }); else is(p); } catch (e) { this.broke = e; }
  }
  private tick(dt: number): 'on' | 'done' | 'lost' {
    if (this.broke) { this.leaves(); throw this.broke; } if (!this.now) { if ((this.waits += dt) > DARK) throw new Error(`${this.beat} isn't there after ${DARK} s`); return 'on'; } this.waits = 0; if (mayFall(this.now) && this.o.left?.()) return 'lost'; const is = this.now.tick(dt); if (is === 'lost' && this.backs && this.o.fell!()) return 'on'; if (is !== 'done') return is;
    const { step } = this.parts[this.i]!; this.held = this.now.black; this.now.stop(); this.now = null; if (step) this.o.done?.(step); if (this.i === this.parts.length - 1) { this.over = true; this.leaves(); return 'done'; }
    this.i++; this.begins(false); return 'on';
  }
  /** the beat that is on, from its beginning, with all it brings. False: none is on */
  private anew(): boolean { if (!this.now || this.over) return false; const { back } = this.parts[this.i]!; this.now.stop(); this.now = null; if (back !== undefined) this.i = Math.max(0, this.parts.findIndex((p) => p.id === back)); this.begins(true); return true; }
  private stop(): void { this.over = true; this.leaves(); this.now?.stop(); this.now = null; }
}
