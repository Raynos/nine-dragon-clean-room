// The ballroom without its tower, as mission 17 loads it: the wood is free to dance on, one stands on a floor, and the way to the red bridge is open.
import { afterEach, expect, test } from 'vitest';
import { Ball, TONIGHT } from '../../src/districts/four-towers/guests';
import { A, OUT } from '../../src/districts/four-towers/plan';
import { ballroomAlone } from '../../src/districts/four-towers/shapes';

const { shape, solids } = ballroomAlone();
/** how far the nearest thing at breast height is from there (m) */
const clear = (x: number, z: number): number => Math.min(...solids.filter((b) => b.y + b.hy > A.ball + .3 && b.y - b.hy < A.ball + 1.6).map((b) => { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), dx = x - b.x, dz = z - b.z, c = Math.cos(yaw), s = Math.sin(yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); }));
test('there is a floor, light, and room to dance from the lifts to the columns', () => {
  expect(solids.some((b) => Math.abs(b.y + b.hy - A.ball) < .01 && b.hx > 17 && b.hz > 17)).toBe(true); expect(shape.lamps.length).toBeGreaterThan(4);
  for (let i = 0; i < 72; i++) for (const r of [5, 6.3, 8.7]) { const t = i / 36 * Math.PI; expect(clear(A.x + Math.sin(t) * r, A.z + Math.cos(t) * r), `at ${i * 5}, ${r} m`).toBeGreaterThan(.8); }
});
test('the door to the red bridge is open', () => { for (let x = 160.5; x < OUT.x + 1; x += .25) expect(clear(x, A.z), `x ${x}`).toBeGreaterThan(.5); });
/** an evening on which a mission dances there */
const tonight = (without: readonly string[] = []): Ball => { Object.assign(TONIGHT, { on: true, without }); return new Ball(); };
afterEach(() => { Object.assign(TONIGHT, { on: false, without: [] }); });
test('with the inner ring free nobody dances there, and whoever is left out is not there', () => {
  const ball = tonight(['stands-4']); expect(ball.all.length - ball.here.length).toBe(9); expect(ball.here.some((g) => g.who.id.endsWith('ball-stands-4'))).toBe(false);
  for (let i = 0; i < 1200; i++) ball.now(.05, null);
  const near = ball.here.filter((g) => /ball-(he|she)-/.test(g.who.id)).map((g) => Math.hypot(g.pos.x - A.x, g.pos.z - A.z)); expect(near.length).toBe(16); expect(Math.min(...near)).toBeGreaterThan(7.6);
});
// (nearer than 1.05 m counts against the two in mission 17: RING.brush in src/one/m17/ballroom.ts)
test('the couples go round as he does, and swing out of the way of whoever dances in the free ring', () => {
  const ball = tonight(), who = ball.here.filter((g) => /ball-(he|she)-/.test(g.who.id)), turned = (g: { pos: { x: number; z: number } }): number => Math.atan2(g.pos.x - A.x, g.pos.z - A.z), was = who.map(turned); for (let i = 0; i < 100; i++) ball.now(.05, null);
  expect(who.every((g, i) => Math.sin(turned(g) - was[i]!) > 0)).toBe(true);
  for (const [r, goes] of [[6.5, .55], [6.5, 1.7], [5.7, .55]] as const) { let deg = 236, nearest = 9; for (let i = 0; i < 2400; i++) { deg += goes * .05 / r * 180 / Math.PI; const t = deg * Math.PI / 180, him = { x: A.x + Math.sin(t) * r, y: A.ball, z: A.z + Math.cos(t) * r }; ball.now(.05, him); nearest = Math.min(nearest, ...who.map((g) => Math.hypot(g.pos.x - him.x, g.pos.z - him.z))); } expect(nearest, `at ${r} m, ${goes} m/s`).toBeGreaterThan(1.15); }
});
