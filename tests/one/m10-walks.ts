// Whoever plays mission 10 or 11 from its first beat to its last, on the page's own runner and with every beat's real code, in the places without a picture.
// The two tests (m10-through, m11-through) say how he walks and fights. No test is in here.
import type { Beat, Cue, Mission, Playing } from '../../pages/one/types';
import type { Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import type { Action } from '../../src/core/input';
import type { Physics } from '../../src/core/physics';
import { create } from '../../src/hero/hero';
import { COURIER_OUTFIT } from '../../src/hero/garments';
import { M } from '../../src/metrics';
import { Catches, type CatchGeo } from '../../src/move/catches';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { type Bare, open } from './m12-bare';

export const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** one beat while it is played. `think`: his own hands for it; without them he goes where he is led, and presses what is offered */
export interface Now { id: string; g: Bare; p: Playing; t: number; tries: number; think: (() => void) | null; pressed: number; path: Vec[]; looked: number }

/** the place as the page makes it: with its rungs and water too */
function whole(m: Mission, id: string, level: number): Promise<Bare> {
  const is = m.places[id]; if (!is || !('build' in is)) throw new Error(id); let catches: CatchGeo | undefined, things: readonly unknown[] = [];
  return open({ ...m, places: { ...m.places, [id]: { ...is, build: async (d) => { const p = await is.build(d); catches = (p.ground as { catches?: CatchGeo }).catches; things = p.things ?? []; return p; } } }, async opened(g) { g.scene.add(...(things as never[])); /* his own body, for what is worn on it and held in its hand */ (g as { him: unknown }).him = create({}, 1, 'npc', { outfit: COURIER_OUTFIT }); if (catches) Object.assign(g.hero, { catches: new Catches((g as unknown as { fight: { place: { phys: Physics } } }).fight.place.phys, catches) }); await m.opened?.(g); } }, id, level);
}
/** he goes there by the ways feet can go */
export function walks(n: Now, to: Vec, near = 0.15): void {
  const { hero, hand, cam, ways } = n.g; if (n.t - n.looked > 1) { n.looked = n.t; n.path = [...(ways.path(hero.pos, to) ?? [to])]; } while (n.path.length > 1 && flat(hero.pos, n.path[0]) < 0.45) n.path.shift();
  const a = n.path[0] ?? to; if (flat(hero.pos, a) > near) { cam.yaw = Math.atan2(hero.pos.x - a.x, hero.pos.z - a.z); hand.move.y = 1; }
}
/** the nearest of the eight ways that four keys can go */
export function eight(m: { x: number; y: number }): { x: number; y: number } { const l = Math.hypot(m.x, m.y); if (l < 0.3) return { x: 0, y: 0 }; const s = (v: number): number => (Math.abs(v) / l > 0.3827 ? Math.sign(v) : 0), x = s(m.x), y = s(m.y), n = Math.hypot(x, y); return { x: x / n, y: y / n }; }
/** goes where he is led, and presses or holds what is offered */
export function plain(now: Now): void {
  const { p, g: { hand } } = now, { prompt } = p, use = p.use?.(), to = (p as { to?: Vec | null }).to;
  const press = prompt?.press as Action; if (prompt?.hold) { if (!hand.isHeld(press)) hand.press(press); } else { for (const a of ['interact'] as const) if (hand.isHeld(a)) hand.release(a); if (prompt && now.t - now.pressed > 0.4) { now.pressed = now.t; hand.tap(press); } }
  if ((p.hands ?? 'all') !== 'none') { if (use && now.t - now.pressed > 0.6) { now.pressed = now.t; use.press(); } else if (to) walks(now, to); }
}
export async function through(m: Mission, level: number, o: { thinks: Partial<Record<string, (n: Now) => () => void>>; /** s a beat may take */ most?: number; /** he walks with four keys */ keys?: boolean }) {
  const visit = new Visit(new City(null), null), order: string[] = [], took: Record<string, number> = {}, tries: Record<string, number> = {}; let on: Now | null = null, broke: unknown = null; const hands = new WeakMap<Bare, Hand>();
  const starts = Object.fromEntries(m.beats.map((b) => [b.id, async (c: { place: Bare; tries: number }) => {
    /* (a beat may have been played with another pad: his own hands again) */ c.place.hand = hands.get(c.place) ?? c.place.hand; hands.set(c.place, c.place.hand); let p: Playing; try { p = await (m.starts[b.id] as Beat)({ ...c, game: c.place } as unknown as Cue); } catch (e) { broke = e; throw e; } const now: Now = { id: b.id, g: c.place, p, t: 0, tries: c.tries, think: null, pressed: -9, path: [], looked: -9 }; if (order.at(-1) !== b.id) order.push(b.id); tries[b.id] = c.tries + 1; now.think = o.thinks[b.id]?.(now) ?? null; on = now; return p;
  }]));
  const run = new Run(m.id, m.beats, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(m.places).map((id) => { let made: Promise<Bare> | null = null; return [id, () => (made ??= whole(m, id, level)) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
  for (let k = 0; k < 60 * 1200 && !run.over; k++) {
    if (broke) throw broke;
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const now = on! as Now, { g, p } = now, { hero, cam } = g, hand: Hand = g.hand, h = hero.pos; hand.now += M.tick; hand.move.x = hand.move.y = 0; now.t += M.tick; took[now.id] = +now.t.toFixed(1); const hands = p.hands ?? 'all', { prompt } = p, to = (p as { to?: Vec | null }).to;
    if (now.think) now.think();
    else plain(now);
    /* (as on a keyboard: eight ways, and no half pace) */ if (o.keys) Object.assign(g.hand.move, eight(g.hand.move));
    g.fight.tick(hands === 'none' ? (NOBODY as never) : hand, cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); run.tick(M.tick);
    const at = `${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; if (h.y < g.gone) throw new Error(`${now.id}: he fell at ${at}`); if (now.t > (o.most ?? 200) || (tries[now.id] ?? 0) > 6) throw new Error(`${now.id}: still at ${at}, on his way to ${JSON.stringify(to)}, try ${tries[now.id]}, prompt ${JSON.stringify(prompt)}, took ${JSON.stringify(took)}`);
  }
  return { over: run.over, order, took, tries, done: visit.quests.done(m.id) };
}
