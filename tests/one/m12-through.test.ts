// Mission 12 in one go, from the bell to the foot of the cable, on the page's own runner and with every beat's real code: whoever plays walks where he is
// led, presses what is offered, holds what is to be held and fights Captain Yip with the keys. No beat is skipped. How it looks, this doesn't say.
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m12';
import { M12 } from '../../src/one/m12/beats';
import type { YipFight } from '../../src/one/m12/yip';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { type Bare, open } from './m12-bare';
import { player, WHO, type Plays } from './m12-player';

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };

it('goes from the bell to the foot of the cable in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), order: string[] = [], took: Record<string, number> = {}; let on: { id: string; g: Bare; p: Playing; t: number; think: (() => void) | null; path: Vec[]; looked: number; pressed: number } | null = null, tries = 0;
  const starts = Object.fromEntries(M12.map((b) => [b.id, async (c: { place: Bare; tries: number }) => {
    const p = await (mission.starts[b.id] as Beat)({ ...c, game: c.place } as unknown as Cue), g = c.place, now = { id: b.id as string, g, p, t: 0, think: null as (() => void) | null, path: [] as Vec[], looked: -9, pressed: -9 }; if (order.at(-1) !== b.id) order.push(b.id); if (b.id === 'yip') tries = c.tries + 1;
    const w = (p as { fight?: YipFight }).fight; if (w) now.think = player({ rng: new Rng(20 + c.tries), w, hand: g.hand, hero: g.hero, look: g.cam, fight: g.fight, get t() { return now.t; } } as Plays, WHO.knows); on = now; return p;
  }]));
  const run = new Run('m12', M12, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let made: Promise<Bare> | null = null; return [id, () => (made ??= open(mission, id)) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
  for (let k = 0; k < 60 * 900 && !run.over; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const now = on!, { g, p } = now, { hero, hand, cam } = g; hand.now += M.tick; hand.move.x = hand.move.y = 0; now.t += M.tick; took[now.id] = +now.t.toFixed(1);
    const hands = p.hands ?? 'all', use = p.use?.(), prompt = p.prompt, to = (p as { to?: Vec | null }).to;
    // (a hold is a key that stays down; a prompt is one press)
    if (prompt?.hold) { if (!hand.isHeld('interact')) hand.press('interact'); } else if (hand.isHeld('interact')) hand.release('interact'); if (prompt?.press === 'jump' && !now.think) { if (!hand.isHeld('jump')) hand.press('jump'); } else if (hand.isHeld('jump')) hand.release('jump');
    if (now.think) now.think();
    else if (hands !== 'none') {
      if (use && now.t - now.pressed > 0.6) { now.pressed = now.t; use.press(); }
      else if (to) { if (now.t - now.looked > 1) { now.looked = now.t; now.path = [...(g.ways.path(hero.pos, to) ?? [to])]; } while (now.path.length > 1 && flat(hero.pos, now.path[0]) < 0.45) now.path.shift(); const a = now.path[0] ?? to; if (flat(hero.pos, a) > 0.15) { cam.yaw = Math.atan2(hero.pos.x - a.x, hero.pos.z - a.z); hand.move.y = 1; } }
      else hand.move.y = 0.6;
    }
    g.fight.tick(hands === 'none' ? (NOBODY as never) : hand, cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); run.tick(M.tick);
    if (hero.pos.y < g.gone) throw new Error(`${now.id}: he fell at ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}`); if (now.t > 200) throw new Error(`${now.id}: still at ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}, on his way to ${JSON.stringify(to)}`);
  }
  console.log(`THROUGH ${JSON.stringify(took)} Yip at try ${tries}`); expect(run.over).toBe(true); expect(order).toEqual(M12.map((b) => b.id)); expect(visit.quests.done('m12')).toBe(true);
});
