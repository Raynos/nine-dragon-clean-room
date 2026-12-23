// A place of mission 12 or 13 as a game without a picture (pages/one/game.ts), for the tests that play it. No test is in here.
import * as THREE from 'three/webgpu';
import type { Game, Mission, Playing } from '../../pages/one/types';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { Nav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';

export async function open(mission: Mission, id: string, level = 12) {
  const is = mission.places[id]; if (!is || !('build' in is)) throw new Error(id); const p = await is.build({ gone: 0, speed: 0, to: 0 }), phys = await Physics.create(), { start } = p.marks;
  const place = new Place(phys, { solids: p.ground.solids, anchors: p.ground.anchors ?? [], updrafts: [], labels: [], spawn: start.at }), hero = new Carrier(place, { ...start.at }, start.facing), ways = new Ways(phys); hero.umbrella = false; ways.look(p.box);
  const fight = new Fight({ place, hero, level, seed: `${mission.id} through ${id}`, nav: ways as Nav }); hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee';
  const game = { id, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), extras: new Set<{ tick?(dt: number): void; draw?(dt: number): void }>(), marks: p.marks, hero, fight, ways, hand: new Hand(), line: null, saying: null, armed: true, cam: { yaw: 0, pitch: 0, cut() {}, shake() {}, shot: {} }, him: { group: new THREE.Group(), sword: null }, gone: p.gone ?? -50,
    put(m: string | { at: Vec; facing: number }) { const to = typeof m === 'string' ? p.marks[m] : m; if (!to) throw new Error(`no mark ${String(m)}`); if (hero.dead || fight.fighter.down) { hero.revive(to.at, to.facing, fight.fighter.maxHp); fight.fighter.revive(); } hero.teleport(to.at, to.facing); },
    talk: (): Playing => { let t = 0; return { hands: 'none', tick: (dt) => ((t += dt) > 0.5 ? 'done' : 'on'), stop() {} }; }, says: () => () => {}, said: () => true, stop() {}, cue() {}, sound() {}, show: () => false, wears() {}, chose: () => null, mark: () => true, enter() {}, count: () => 0, click: () => 0, light: { blackout() {}, back() {}, dusk() {}, reset() {} } };
  await mission.opened?.(game as unknown as Game); return game;
}
export type Bare = Awaited<ReturnType<typeof open>>;
