// The gap beside Kang (M3): who stops them at the right moment wins it in about a minute, who does nothing does not; and Kang alone does not win it for him.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Cue, Game } from '../../pages/one/types';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Rng } from '../../src/core/rng';
import { GridNav } from '../../src/foes/nav';
import { block, steps } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { MAT, mat, matAt } from '../../src/one/m3/mat';
import { AtDoor, Doorway, onTerrace } from '../../src/one/m3/where';
import { yard } from '../move/hands';
import { FRONT, RED, turned } from './kang-stair';

// (the hall, the gap with a wall on either side of it, and the stair going down from it)
const PLACE = [block(-3.8, 3.8, -0.4, 0, -8, 3.2, 'floor'), block(-3.8, -1.15, 0, 3, -0.3, 0), block(1.15, 3.8, 0, 3, -0.3, 0), ...steps(0, -5.1, 3.2 + 30 * 0.34, '-z', 30, 0.17, 0.34, 3.8), block(-3.8, 3.8, -5.5, -5.1, 13.4, 20.4, 'floor'), block(-4.2, -3.8, -6, 6, -8, 20.4), block(3.8, 4.2, -6, 6, -8, 20.4)];
/** as the city has them: 1.07 m over the terrace, on both sides of the five steps */ const RAILS = [block(1.61, 1.92, -1, 0.37, 0.1, 2.9), block(-1.87, -1.58, -1, 0.37, 0.1, 2.9)];
/** how often he stops a blow, and how early he lifts his blade (s) */
export async function plays(o: { stops: number; early?: [number, number]; cuts?: boolean; /** stands where he is thrown */ idle?: boolean; seed?: number; cap?: number; /** the gap in the city, instead of the old stair's */ door?: Doorway; /** the rails beside the city's steps */ rails?: boolean; each?: (f: Fight, h: Climber, t: number) => void }) {
  const door = o.door ?? new Doorway(), on = (x: number, y: number, z: number) => door.to(x, y, z), away = 14, { at: d } = door;
  const place = await yard(o.door ? turned([...FRONT.filter((b) => b.z > 0 || b.x), ...(o.rails ? RAILS : []), block(-3.8, 3.8, -0.4, 0, -8, 0.02, 'floor')], door) : PLACE), hero = new Climber(place, on(MAT.his, 0.05, 0.1), door.out), fight = new Fight({ level: 3, seed: o.seed ?? 3, hero, place, nav: new GridNav(place.phys, o.door ? { min: { x: d.x - away, y: d.y - 2, z: d.z - away }, max: { x: d.x + away, y: d.y + 3, z: d.z + away } } : { min: { x: -4, y: -6, z: -8 }, max: { x: 4, y: 3, z: 21 } }) });
  const sounds: string[] = [], cues: string[] = [], hand = new Hand(), look = { yaw: Math.PI + door.out, pitch: -0.12 }, rng = new Rng(o.seed ?? 3);
  const city = { id: 'stair', scene: new THREE.Scene(), hero, fight, extras: new Set(), cam: { shake() {} }, light: {}, camera: new THREE.PerspectiveCamera(), wears: () => {}, sound: (s: string) => sounds.push(s), cue: (s: string) => cues.push(s), put: (m: string | { at: { x: number; y: number; z: number } }) => hero.teleport(typeof m === 'string' ? on(MAT.his, 0.05, 0.1) : m.at, door.out) } as unknown as Game;
  const its = o.door && new AtDoor(city, door, { mat: { at: { x: MAT.his, y: 0.05, z: 0.1 }, facing: 0 } }), game = its?.game ?? city;
  const p = await (its ? matAt(door, onTerrace, 6.6) : mat)({ game, place: game, fresh: true, tries: 0 } as unknown as Cue) as { tick(dt: number): string; stop(): void; count: string }; let up = -1, hurt = 0, far = 0, most = 0; const seen = new Map<object, number>(); fight.on((e) => { if (e.type === 'hurt') hurt++; });
  let is = 'on', t = 0;
  for (; t < (o.cap ?? 200) && is === 'on'; t += M.tick) {
    hand.now += M.tick; hand.move.x = hand.move.y = 0; look.yaw = Math.PI + door.out; const him = door.from(hero.pos);
    const tell = fight.director.tells.find((x) => !x.struck && !x.cancelled);
    if (tell && !seen.has(tell)) seen.set(tell, rng.next() < o.stops ? rng.range(...(o.early ?? [0.12, 0.35])) : -1);
    if (tell && up < 0 && seen.get(tell)! > 0 && tell.strikeAt - fight.time < seen.get(tell)!) { up = t; hand.press('parry'); }
    if (up >= 0 && t - up > 0.55) { hand.release('parry'); up = -1; }
    // (a blow throws him back into the hall: he walks to his mat again, as anybody would)
    if (!o.idle && up < 0 && him.z < -0.4) hand.move.y = 1;
    if (o.cuts && up < 0 && !tell && rng.next() < 0.05) hand.tap('attack');
    fight.tick(hand, look); far = Math.max(far, Math.abs(him.x), Math.abs(him.z)); most = Math.max(most, fight.foes.filter((f) => f.alive).length); is = p.tick(M.tick); o.each?.(fight, hero, t);
  }
  const { count } = p; p.stop();
  return { is, t: Math.round(t), count, hurt, far, most, hp: fight.fighter.hp / fight.fighter.maxHp, clicks: sounds.filter((s) => s === 'table_tap').length, pushes: sounds.filter((s) => s === 'land_heavy').length, cues, left: fight.foes.filter((f) => f.alive && !f.gone).length };
}
it('who stops them wins in about a minute, most of it by the push, and stays on the mat', async () => {
  for (const [seed, cuts] of [[1, false], [2, true], [3, true]] as const) {
    const r = await plays({ stops: 0.85, cuts, seed }), say = JSON.stringify(r);
    expect(r.is, say).toBe('done'); expect(Number(r.count.split(' ')[0]), say).toBeGreaterThan(14 - MAT.most); expect(r.t, say).toBeGreaterThan(35); expect(r.t, say).toBeLessThan(110); expect(r.pushes, say).toBeGreaterThan(cuts ? 0 : 4); expect(r.clicks, say).toBeGreaterThan(r.pushes); expect(r.far, say).toBeLessThan(3.6); expect(r.most).toBeLessThanOrEqual(MAT.up); expect(r.cues).toEqual(['beside-kang']); expect(r.left).toBe(0);
  }
}, 50_000);
it('a middling one gets through more often than not, and is hurt', async () => { let won = 0; const all: string[] = []; for (const seed of [4, 5, 6, 7]) { const r = await plays({ stops: 0.6, cuts: true, seed }); all.push(JSON.stringify(r)); expect(r.hurt, all.at(-1)).toBeGreaterThan(0); if (r.is === 'done') won++; } expect(won, all.join('\n')).toBeGreaterThan(2); }, 50_000);
it('who only cuts does not win it on the stair: he stays on the mat', async () => { for (const seed of [7, 8]) { const r = await plays({ stops: 0, cuts: true, seed }), say = JSON.stringify(r); expect(r.is, say).toBe('lost'); expect(r.far, say).toBeLessThan(3.6); } }, 50_000);
it('who does nothing loses, and nobody is left over', async () => { const r = await plays({ stops: 0, idle: true }), say = JSON.stringify(r); expect(r.is, say).toBe('lost'); expect(r.left).toBe(0); }, 40_000);
it('in the city too, before a door that looks another way and with a terrace instead of a stair', async () => {
  for (const seed of [1, 2, 3]) {
    const r = await plays({ stops: 0.85, cuts: seed > 1, seed, door: RED }), say = JSON.stringify(r); console.log('RED', say);
    expect(r.is, say).toBe('done'); expect(r.t, say).toBeGreaterThan(35); expect(r.t, say).toBeLessThan(110); expect(r.pushes, say).toBeGreaterThan(0); expect(r.far, say).toBeLessThan(3.6); expect(r.cues).toEqual(['beside-kang']); expect(r.left).toBe(0);
  }
  const no = await plays({ stops: 0, idle: true, door: RED }); expect(no.is, JSON.stringify(no)).toBe('lost');
}, 60_000);
it('the city\'s own gangs stand near by: none of them is counted, and none is sent away with the fourteen', async () => {
  const gang: object[] = []; let still = 0;
  const r = await plays({ stops: 0, idle: true, door: RED, seed: 2, each: (f, _h, t) => { still = f.foes.filter((x) => gang.includes(x)).length; if (t) return; for (let i = 0; i < 10; i++) { const at = RED.to(-3.2 + i * 0.7, 0.1, -7.2); gang.push(f.spawn('cleaver_boy', 3, at, { facing: 0 })); } } });
  const say = JSON.stringify(r);
  expect(r.is, say).toBe('lost'); expect(Number(r.count.split(' ')[0]), say).toBeGreaterThanOrEqual(0); expect(still, say).toBe(10); expect(r.left, say).toBeGreaterThan(0);
}, 40_000);
it('a man on the rail comes down again, and nobody waits for him', async () => {
  // (shoved up there he held the place before Tao and dared not come down: no sign came for 370 s in the city, 25 December 2026. Each is put there twice, a moment after the other)
  for (const [side, out, seed] of [[1.75, 1.51, 1], [-1.75, 1.2, 2], [1.4, 1.51, 2], [-1.6, 2.1, 1]] as const) {
    let puts = 0, at = 14, sign = 0, longest = 0, up = 0, above = 0; const signs = new Set<object>();
    const r = await plays({ stops: 1, early: [0.25, 0.26], seed, door: RED, rails: true, cap: 120, each: (f, _h, t) => {
      const men = f.foes.filter((x) => x.alive), man = men.find((x) => x.st === 'fight' && !x.act);
      if (puts < 2 && t > at && man) { puts++; at = t + 12; (man as unknown as { stays(at: object): void }).stays(RED.to(side, 0.4, out)); }
      if (f.director.tells.some((x) => !signs.has(x) && signs.add(x))) sign = t; longest = Math.max(longest, men.length ? t - sign : 0);
      const there = men.filter((x) => (x.st === 'fight' || x.act) && x.pos.y - RED.at.y > 0.25); up = there.length ? up + M.tick : 0; above = Math.max(above, up);
    } }), say = JSON.stringify({ side, seed, puts, longest, above, ...r });
    expect(puts, say).toBe(2); expect(r.is, say).toBe('done'); expect(r.count, say).toMatch(/^14 /); expect(above, say).toBeLessThan(2); expect(longest, say).toBeLessThan(8); expect(r.left, say).toBe(0);
  }
}, 90_000);
