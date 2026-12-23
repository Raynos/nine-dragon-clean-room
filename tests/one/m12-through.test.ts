// Mission 12 in one go, from the bell to the foot of the cable, on the page's own runner and with every beat's real code: whoever plays walks where he is
// led, presses what is offered, holds what is to be held and fights Captain Yip with the keys. No beat is skipped. How it looks, this doesn't say.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue, Game, Playing } from '../../pages/one/types';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rng } from '../../src/core/rng';
import type { Nav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m12';
import { M12 } from '../../src/one/m12/beats';
import type { YipFight } from '../../src/one/m12/yip';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { player, WHO, type Plays } from './m12-player';

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
async function open(id: string) {
  const is = mission.places[id]; if (!('build' in is)) throw new Error(id); const p = await is.build({ gone: 0, speed: 0, to: 0 }), phys = await Physics.create(), { start } = p.marks;
  const place = new Place(phys, { solids: p.ground.solids, anchors: [], updrafts: [], labels: [], spawn: start.at }), hero = new Carrier(place, { ...start.at }, start.facing), ways = new Ways(phys); hero.umbrella = false; ways.look(p.box);
  const fight = new Fight({ place, hero, level: 12, seed: `m12 through ${id}`, nav: ways as Nav }); hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee';
  const game = { id, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), extras: new Set<{ tick?(dt: number): void; draw?(dt: number): void }>(), marks: p.marks, hero, fight, ways, hand: new Hand(), line: null, saying: null, armed: true, cam: { yaw: 0, pitch: 0, cut() {}, shake() {}, shot: {} }, him: { group: new THREE.Group(), sword: null }, gone: p.gone ?? -50,
    put(m: string | { at: Vec; facing: number }) { const to = typeof m === 'string' ? p.marks[m] : m; if (!to) throw new Error(`no mark ${String(m)}`); if (hero.dead || fight.fighter.down) { hero.revive(to.at, to.facing, fight.fighter.maxHp); fight.fighter.revive(); } hero.teleport(to.at, to.facing); },
    talk: (): Playing => { let t = 0; return { hands: 'none', tick: (dt) => ((t += dt) > 0.5 ? 'done' : 'on'), stop() {} }; }, says: () => () => {}, said: () => true, stop() {}, cue() {}, sound() {}, show: () => false, wears() {}, chose: () => null, mark: () => true, enter() {}, count: () => 0, click: () => 0, light: { blackout() {}, back() {}, dusk() {}, reset() {} } };
  await mission.opened?.(game as unknown as Game); return game;
}
type Bare = Awaited<ReturnType<typeof open>>;
const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };

it('goes from the bell to the foot of the cable in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), order: string[] = [], took: Record<string, number> = {}; let on: { id: string; g: Bare; p: Playing; t: number; think: (() => void) | null; path: Vec[]; looked: number; pressed: number } | null = null, tries = 0;
  const starts = Object.fromEntries(M12.map((b) => [b.id, async (c: { place: Bare; tries: number }) => {
    const p = await (mission.starts[b.id] as Beat)({ ...c, game: c.place } as unknown as Cue), g = c.place, now = { id: b.id as string, g, p, t: 0, think: null as (() => void) | null, path: [] as Vec[], looked: -9, pressed: -9 }; if (order.at(-1) !== b.id) order.push(b.id); if (b.id === 'yip') tries = c.tries + 1;
    const w = (p as { fight?: YipFight }).fight; if (w) now.think = player({ rng: new Rng(20 + c.tries), w, hand: g.hand, hero: g.hero, look: g.cam, fight: g.fight, get t() { return now.t; } } as Plays, WHO.knows); on = now; return p;
  }]));
  const run = new Run('m12', M12, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let made: Promise<Bare> | null = null; return [id, () => (made ??= open(id)) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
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
