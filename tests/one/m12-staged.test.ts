// Every beat of missions 12 and 13 as it is really staged, begun in the middle as ?at= does, without a picture: it starts, runs for three seconds with nobody at
// the keys, says where the lens stands, can be skipped or not, and leaves no foe behind. (m12-beats and m13-beats only look at the order.) How it looks, this doesn't say.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue, Game, Mission, Playing } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { Nav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { KitPad } from '../../src/kit/pad';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { mission as m12 } from '../../src/one/m12';
import { mission as m13 } from '../../src/one/m13';

async function open(mission: Mission, id: string) {
  const is = mission.places[id]; if (!('build' in is)) throw new Error(id); const p = await is.build({ gone: 0, speed: 0, to: 0 }), phys = await Physics.create(), { start } = p.marks, said: string[] = [];
  const place = new Place(phys, { solids: p.ground.solids, anchors: [], updrafts: [], labels: [], spawn: start.at }), hero = new Carrier(place, { ...start.at }, start.facing), ways = new Ways(phys); hero.umbrella = false; ways.look(p.box);
  const fight = new Fight({ place, hero, level: 12, seed: `${mission.id} ${id}`, nav: ways as Nav }); hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee';
  const game = { id, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), extras: new Set<{ tick?(dt: number): void; draw?(dt: number): void }>(), marks: p.marks, hero, fight, ways, hand: new KitPad(), line: null, saying: null, armed: true, cam: { yaw: 0, pitch: 0, cut() {}, shake() {}, shot: {} }, him: { group: new THREE.Group(), sword: null },
    put(m: string | { at: Vec; facing: number }) { const to = typeof m === 'string' ? p.marks[m] : m; if (!to) throw new Error(`no mark ${String(m)}`); hero.teleport(to.at, to.facing); },
    talk: (): Playing => { let t = 0; return { hands: 'none', tick: (dt) => ((t += dt) > 0.5 ? 'done' : 'on'), stop() {} }; }, says(l: string) { said.push(l); return () => {}; }, said: () => true, stop() {}, cue() {}, sound() {}, show: () => false, wears() {}, chose: () => null, mark: () => true, enter() {}, count: () => 0, click: () => 0, light: { blackout() {}, back() {}, dusk() {}, reset() {} } };
  await mission.opened?.(game as unknown as Game); return { game, said };
}
/** (each place is built once: the hall alone takes many seconds) */
const built = new Map<string, ReturnType<typeof open>>(), once = (m: Mission, id: string): ReturnType<typeof open> => { let g = built.get(m.id + id); if (!g) built.set(m.id + id, (g = open(m, id))); return g; };
// (mission 13's other places are the borrowed street, with a talk or one black line)
const all = [m12, m13].flatMap((m) => m.beats.filter((b) => m.id === 'm12' || b.place === 'bridge').map((b) => [m.id, b.id, b.place, m] as const));
it.each(all)('%s %s plays', { timeout: 60_000 }, async (_m, id, where, mission) => {
  const { game, said } = await once(mission, where), look = { yaw: 0, pitch: -0.1 }, NONE = new KitPad(), p = await (mission.starts[id] as Beat)({ game, place: game, fresh: true, tries: 0, other: () => null } as unknown as Cue); let is = 'on'; said.length = 0;
  for (let t = 0; t < 3 && is === 'on'; t += M.tick) {
    game.hand.now += M.tick; game.fight.tick((p.hands ?? 'all') === 'none' ? NONE : game.hand, look); for (const e of [...game.extras]) e.tick?.(M.tick); is = p.tick(M.tick);
    p.draw?.(M.tick, 0); for (const e of [...game.extras]) e.draw?.(M.tick); const eye = p.lens?.(M.tick)?.eye; if (eye) expect(Number.isFinite(eye.x + eye.y + eye.z), 'where the lens stands').toBe(true);
    const h = game.hero.pos; expect(Number.isFinite(h.x + h.y + h.z)).toBe(true);
  }
  expect(['on', 'done', 'lost']).toContain(is); if (is === 'on' && p.skip) { p.skip(); let k = 0; while (p.tick(M.tick) === 'on' && k++ < 60 * 5); } p.stop(); expect(game.fight.foes, 'nobody is left behind').toHaveLength(0);
  for (const l of said) expect(l.startsWith(`${mission.id}/`), l).toBe(true);
});
