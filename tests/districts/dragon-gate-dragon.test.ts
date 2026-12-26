// The dragon that goes round Dragon Gate Square (src/districts/dragon-gate/dragon.ts): through nothing and nobody, over his head, in one piece, home again, and cheap.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { Solid } from '../../src/core/place';
import { ALL, CLEAR, Dragon, high, LONG, Moves, onRing, PACE, RISE, rises, stage } from '../../src/districts/dragon-gate/dragon';
import { PIECE, RIB, RIBS } from '../../src/districts/dragon-gate/dragon-look';
import { people } from '../../src/districts/dragon-gate/people';
import { FLOOR, HOUSES, KIOSKS, STAIR, TEMPLE, WELL } from '../../src/districts/dragon-gate/plan';
import { propStops } from '../../src/districts/dragon-gate/props';
import { southStops } from '../../src/districts/dragon-gate/south';

const hard: readonly Solid[] = [...propStops(), ...southStops().filter((b) => b.tone !== 'floor')];
const into = (x: number, z: number, r: number): string | undefined => {
  for (const [id, [x0, x1, z0, z1]] of Object.entries(HOUSES)) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return id;
  for (const [name, [x0, x1, z0, z1]] of [['opening', WELL], ['stair', STAIR], ['temple', [TEMPLE.x - TEMPLE.hall[0], TEMPLE.x + TEMPLE.hall[0], TEMPLE.z - TEMPLE.hall[1], TEMPLE.z + TEMPLE.hall[1]]]] as const) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return name;
  for (const [i, [kx, kz, turn]] of KIOSKS.entries()) { const side = Math.abs(turn) === 90, hx = side ? 1 : 1.5, hz = side ? 1.5 : 1; if (Math.abs(x - kx) < hx + r && Math.abs(z - kz) < hz + r) return `stall ${i}`; }
  const b = hard.find((q) => { const a = q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0, dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < q.hx + r && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < q.hz + r && q.y + q.hy > FLOOR + .3 && q.y - q.hy < FLOOR + 3; }); return b && `a solid at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`;
};
it('leads its people through nothing solid and past everybody who stands', () => {
  const wrong = new Set<string>(); for (let s = 0; s < LONG; s += .2) { const p = onRing(s), w = into(p.x, p.z, .35); if (w) wrong.add(`${w} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); for (const q of people.stands) if (Math.abs(q.at.y - FLOOR) < 1 && Math.hypot(q.at.x - p.x, q.at.z - p.z) < .6) wrong.add(q.id); } expect([...wrong]).toEqual([]);
});
it('hangs over his head, whatever it does', () => { for (let t = 0; t < 12; t += .1) for (let back = 0; back < RIBS * RIB; back += .3) for (const up of [0, .5, 1]) { const y = high(back, t, up); expect(y - .42).toBeGreaterThan(1.76); expect(y).toBeLessThan(3.5); } });
it('leaves 3.2 m free over the terrace behind the temple, where the way from the south comes in, and there its poles still reach the hands', () => {
  const m = new Moves(), to = new THREE.Matrix4(); let low = 9, seen = 0;
  for (let t = 0; t < ALL; t += .25) { m.puts(t, .25, 0); for (let i = 0; i < RIBS; i++) { m.movers[PIECE.ribs + i]!.at(0, to); const [y, z] = [to.elements[13]!, to.elements[14]!]; if (z > 143) { seen++; low = Math.min(low, y - .46 - FLOOR); } }
    for (let i = PIECE.ribs + RIBS; i < m.movers.length; i++) { m.movers[i]!.at(0, to); const foot = to.elements[13]! - 1.9 * to.elements[5]! - FLOOR; expect(foot).toBeGreaterThan(-.1); /* (the lower hand holds it at 1.32 at most) */ expect(foot).toBeLessThan(1.1); } }
  console.log(`free under its body: ${low.toFixed(2)} m`); expect(seen).toBeGreaterThan(1000); expect(low).toBeGreaterThan(3.2);
  // (and out on the square it is as low as ever)
  expect(rises(130)).toBe(0); expect(rises(146.6)).toBe(RISE);
});
it('stays in one piece, goes no faster than people walk, and comes home where it set off', () => {
  const m = new Moves(), v = new THREE.Vector3(), to = new THREE.Matrix4(), at = (i: number): THREE.Vector3 => { m.movers[i]!.at(0, to); return new THREE.Vector3().setFromMatrixPosition(to); };
  for (let t = 0; t < ALL; t += 1 / 30) { m.puts(t, 1 / 30, 0); if (Math.round(t * 30) % 9) continue; for (let i = 1; i < RIBS; i++) { const d = at(PIECE.ribs + i).distanceTo(at(PIECE.ribs + i - 1)); expect(d).toBeLessThan(RIB * 1.25); expect(d).toBeGreaterThan(RIB * .8); } for (const { a } of m.all) { expect(Math.hypot(a.vel.x, a.vel.z)).toBeLessThan(1.7); expect(Number.isFinite(a.pos.x + a.facing)).toBe(true); } }
  expect(stage(0).s).toBe(0); expect(stage(ALL - .01).s).toBe(LONG); v.set(onRing(0).x - onRing(LONG).x, 0, onRing(0).z - onRing(LONG).z); expect(v.length()).toBeLessThan(.01);
});
it('goes round the lens, not through it: no piece is drawn that near, and all the others are', () => {
  const m = new Moves(), to = new THREE.Matrix4(), big = (i: number): number => { m.movers[i]!.at(0, to); return to.getMaxScaleOnAxis(); }, where = (i: number): THREE.Vector3 => { m.movers[i]!.at(0, to); return new THREE.Vector3().setFromMatrixPosition(to); };
  m.puts(100, 1 / 60, 0); const eye = where(PIECE.ribs + 9), spots = m.movers.map((_, i) => where(i)); m.puts(100, 0, 0, false, null, eye); for (const [i, p] of spots.entries()) if (p.distanceTo(eye) < CLEAR - .1) expect(big(i)).toBeLessThan(.001); else if (/* (its body reaches up to 1.1 m from its middle, and over .4 m it comes back) */ p.distanceTo(eye) > CLEAR + 1.5) expect(big(i)).toBeGreaterThan(.99);
  m.puts(100, 0, 0); expect(big(PIECE.ribs + 9)).toBeGreaterThan(.99);
});
it('bows to him by lowering its head and nothing else', () => { const m = new Moves(), to = new THREE.Matrix4(), y = (i: number): number => { m.movers[i]!.at(0, to); return to.elements[13]!; }; m.puts(100, 0, 0); const head = y(PIECE.head), back = y(PIECE.ribs + 12); for (let i = 0; i < 90; i++) m.puts(100, 1 / 60, 1, true); expect(head - y(PIECE.head)).toBeGreaterThan(.2); expect(Math.abs(back - y(PIECE.ribs + 12))).toBeLessThan(.7); expect(m.all.every(({ a }) => a.doing === 'stand')).toBe(true); });
it('waits behind the temple for films, talks and fights, and comes to whoever is new within half a minute', () => {
  const foes: unknown[] = [], light = { film: true as boolean }, game = { scene: {}, light, line: null as string | null, hero: { roams: true, pos: { x: -9, y: FLOOR, z: 84 } }, fight: { foes } }, m = new Moves(), d = new Dragon(game as unknown as Game, m), head = (): number => m.all[1]!.a.pos.z, goes = (secs: number): void => { for (let i = 0; i < secs * 60; i++) d.tick(1 / 60); };
  goes(40); expect(head()).toBeGreaterThan(144); light.film = false; game.line = 'a'; goes(20); expect(head()).toBeGreaterThan(144); game.line = null;
  let t = 0; while (head() > 101 && t < 60) { goes(.5); t += .5; } expect(t).toBeLessThan(30); expect(t).toBeGreaterThan(18);
  // (a fight begins while it is on its way: it stands, and goes on afterwards)
  foes.push({ alive: true, awake: true, yielded: false, pos: { x: -2, y: FLOOR, z: 94 } }); goes(1); const was = head(); goes(10); expect(head()).toBeCloseTo(was, 5); foes.length = 0; goes(5); expect(Math.hypot(head() - was, 0)).toBeGreaterThan(.2);
  // (a mission's beat: it stands; and its film finds it at home)
  game.hero.roams = false; goes(1); const there = head(); goes(5); expect(head()).toBeCloseTo(there, 5); light.film = true; goes(.1); expect(head()).toBeGreaterThan(144); goes(90); expect(head()).toBeGreaterThan(144); d.stop();
});
it('steps round whoever stays in its way', () => {
  const m = new Moves(), hero = { ...onRing(60), y: FLOOR }, from = PACE.rests + PACE.lifts + 54 / PACE.goes; let near = 9; for (let t = 0; t < 34; t += 1 / 60) { m.puts(from + t, 1 / 60, 0, false, hero); if (t > 1) for (const { a } of m.all) near = Math.min(near, Math.hypot(a.pos.x - hero.x, a.pos.z - hero.z)); } expect(near).toBeGreaterThan(.55);
  for (let t = 0; t < 34; t += 1 / 60) m.puts(from + 34 + t, 1 / 60, 0, false, null); expect(m.all.every((o) => Math.abs(o.step) < .01)).toBe(true);
});
it('costs little, and less on a phone', () => { const count = (few: boolean): number => new Moves(few).movers.reduce((n, { shape }) => n + shape.triangles, 0); console.log('triangles', count(false), count(true)); expect(count(false)).toBeLessThan(30_000); expect(new Moves(true).all.length).toBeLessThan(8); });
