// The places of the city he has just left stay standing: their walls, their light, their written shaders, their people and their fighters' bodies. When he
// comes back, only he himself is made again, and what he can do there (src/zone/open.ts).
//
//   kept.puts(key, game)      he leaves it. Instead of game.stop()
//   kept.takes(key)           he comes back. Null: it is not there any more
//   kept.frees()              the one he left longest ago goes off the graphics card, for it is full
//
// Nothing of it runs meanwhile: whoever stands there has his step and his picture from the game that is being played, and that is another one.
import { OneGame, type Solid } from './game';
import type { Scenery } from './stage';
import type { Drift, Extra, Mark, PlaceParts } from './types';

/** The people of a place hold on to its game (src/night/people.ts, src/one/m3/folk.ts). This one stands for whichever is played there now, and passes everything on to it */
export interface StandIn { readonly game: OneGame; turns(to: OneGame): void }
export function standIn(first: OneGame): StandIn {
  let now = first; const game = new Proxy(Object.create(OneGame.prototype) as OneGame, {
    get: (_, k) => Reflect.get(now, k, now), set: (_, k, v) => Reflect.set(now, k, v, now), has: (_, k) => Reflect.has(now, k),
  });
  return { game, turns(to) { now = to; } };
}

export interface Kept { readonly key: string; readonly id: string; readonly start: Mark; readonly parts: PlaceParts; readonly drift: Drift; readonly view: Scenery; readonly stand: StandIn; readonly people: readonly Extra[]; readonly armed: boolean; readonly solid: Solid }
/** the street and the market: a third one is too much for the graphics card of a small laptop */
const MOST = 2;
/** none where there is little memory: on a phone, and where the browser says that the computer is small (it says nothing on a Mac with Safari) */
export const most = (phone: boolean, memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8): number => (phone || memory < 8 ? 0 : MOST);
/** ms. So long one waits for him: whoever only looked round the corner is back within a second, and for longer it is not worth a good 1 GB of the computer's memory; and so long until it is asked again whether he is fighting: giving a place up stops the picture for a moment */
const WAITS = 9e4, AGAIN = 5e3;
const goes = (k: Kept): void => { for (const p of k.people) p.stop(); k.view.stop(); };

const ALONE = 'one.alone';
/** the graphics card gave up in this session: from then on one place at a time */
export const single = (): boolean => { try { return sessionStorage.getItem(ALONE) === 'yes'; } catch { return false; } };
/** It says when it is full, and when it is gone. `full`: something could not be made, `lost`: nothing is drawn any more until the page opens again; `again`: that has happened before */
export function watches(r: { onDeviceLost: (i: { reason?: string | null }) => void; backend: unknown }, o: { full(): void; lost(again: boolean): void }): void {
  const says = r.onDeviceLost.bind(r) as (i: unknown) => void, sets = (): void => { try { sessionStorage.setItem(ALONE, 'yes'); } catch { /* then without */ } };
  r.onDeviceLost = (i) => { says(i); /* (the page itself let it go) */ if (i.reason === 'destroyed') return; const was = single(); sets(); o.lost(was); };
  (r.backend as { device?: EventTarget }).device?.addEventListener('uncapturederror', (e) => { if ((e as unknown as { error?: object }).error?.constructor.name !== 'GPUOutOfMemoryError') return; sets(); o.full(); });
}

export class KeptPlaces {
  private all: Kept[] = [];
  /** `most`: so many stay. `calm`: he would not notice now if the picture stood for a moment */
  constructor(private readonly most = MOST, private readonly calm: () => boolean = () => true) {}
  /** a place whose ground comes in as he goes has a picture of its own, and does not stay */
  static may(g: unknown): g is OneGame { return g instanceof OneGame && !g.comesIn; }
  puts(key: string, stand: StandIn): void {
    const { game: g } = stand, k: Kept = { key, id: g.id, start: g.start, parts: g.parts, drift: g.drift, view: g.view, stand, ...g.rests() }; this.all = this.all.filter((x) => x.key !== key || (goes(x), false)); this.all.push(k); while (this.all.length > this.most) goes(this.all.shift()!); this.later(k, WAITS);
  }
  takes(key: string): Kept | null {
    const i = this.all.findIndex((k) => k.key === key); if (i < 0) return null; const [k] = this.all.splice(i, 1); k.view.wakes?.(); Object.assign(k.drift, { gone: 0, speed: 2.5, to: 2.5 }); return k;
  }
  /** he does not come back for a long time */ private later(k: Kept, ms: number): void { if (!this.all.includes(k)) return; setTimeout(() => { if (!this.all.includes(k)) return; if (!this.calm()) { this.later(k, AGAIN); return; } this.all = this.all.filter((x) => x !== k); goes(k); }, ms); }
  has(place: string): boolean { return this.all.some((k) => k.key.startsWith(`${place}/`)); }
  frees(): void { const k = this.all.shift(); if (k) goes(k); }
  get size(): number { return this.all.length; }
}
