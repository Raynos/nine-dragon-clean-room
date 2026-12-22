// Told apart at 20 m by the outline alone: no colour, no sound. Each body is drawn as a black shape at the size it has on a
// 720 line screen from 20 m (about 37 lines to the metre), from the front, from three quarters and from the side, and every
// two of them are laid over each other. It is a floor under the pictures, not instead of them: pages/foes/?line=1&ink=1.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Body, type Doing, type Dress } from '../../src/foes/plain/body';
import { figure, type Figure } from '../../src/foes/plain/figure';
import { MACHINES } from '../../src/foes/plain/machines';
import { DRESS } from '../../src/foes/plain/dress';
import type { Pool, Shape } from '../../src/foes/plain/pool';
import { OWN, OWN_IDS } from '../../src/foes/kinds';

const CELL = 0.054, W = 80, H = 64; // two lines of the screen to a cell
/** enough points on each shape, one metre big, to leave no holes at that size */
const points = (s: Shape): THREE.Vector3[] => {
  const out: THREE.Vector3[] = [], n = 22;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const u = i / n - 0.5, v = j / n - 0.5, a = u * 2 * Math.PI;
    if (s === 'box') for (const k of [-0.5, 0.5]) out.push(new THREE.Vector3(u, v, k), new THREE.Vector3(u, k, v), new THREE.Vector3(k, u, v));
    else if (s === 'ball') out.push(new THREE.Vector3(Math.cos(a) * Math.cos(v * Math.PI), Math.sin(v * Math.PI), Math.sin(a) * Math.cos(v * Math.PI)).multiplyScalar(0.5));
    else if (s === 'rod') out.push(new THREE.Vector3(Math.cos(a) * 0.47, Math.sin(a) * 0.47, v));
    else { const r = 0.39 - v * 0.22; out.push(new THREE.Vector3(Math.cos(a) * r, v, Math.sin(a) * r)); }
  }
  return out;
};
const SHAPE: Record<Shape, THREE.Vector3[]> = { rod: points('rod'), ball: points('ball'), box: points('box'), cone: points('cone') };

function outline(body: Figure, stance: string, turn: number): Uint8Array {
  const mask = new Uint8Array(W * H), p = new THREE.Vector3();
  const pool = { add: (s: Shape, m: THREE.Matrix4) => { for (const q of SHAPE[s]) { p.copy(q).applyMatrix4(m); const x = Math.floor(p.x / CELL + W / 2), y = Math.floor(p.y / CELL + 4); if (x >= 0 && x < W && y >= 0 && y < H) mask[y * W + x] = 1; } } };
  const d: Doing = { x: 0, y: 0, z: 0, facing: turn, ahead: 0, aside: 0, grounded: true, stance, blow: null, reel: 0, lie: 0, spent: false };
  body.draw(d, 0, pool as unknown as Pool);
  return mask;
}
/** how much of the two together is not the same, 0 to 1, at the best place to lay one over the other */
function apart(a: Uint8Array, b: Uint8Array): number {
  let best = 1;
  for (let sx = -3; sx <= 3; sx++) {
    let both = 0, any = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = a[y * W + x], x2 = x + sx, v = x2 >= 0 && x2 < W ? b[y * W + x2] : 0; both += u & v; any += u | v; }
    best = Math.min(best, 1 - both / any);
  }
  return best;
}
const TURNS = [0, 0.8, 1.5];
/** the mean of the three sides */
const sides = (body: () => Figure, stance: string): Uint8Array[] => TURNS.map((t) => outline(body(), stance, t));
const differ = (a: Uint8Array[], b: Uint8Array[]): number => a.reduce((s, x, i) => s + apart(x, b[i]), 0) / a.length;
const stanceOf = (id: string): string => (OWN[id].mind as (f: never, b: never) => { look?: { stance?: string } })({ fight: { foes: [] } } as never, {} as never).look?.stance ?? 'ready';
/** the least two may differ */
const LEAST = 0.22;

it('every kind has a body and a stance of its own', () => {
  for (const id of OWN_IDS) { if (id in MACHINES) continue; expect(DRESS[id], id).toBeDefined(); expect(Object.keys(DRESS[id].stances), id).toContain(stanceOf(id)); for (const a of OWN[id].attacks) expect(Object.keys(DRESS[id].swings), `${id}: ${a.id}`).toContain(a.id); }
});
it('no two have nearly the same outline at 20 m', () => {
  const near: { pair: string; by: number }[] = [], all = Object.fromEntries(OWN_IDS.map((id) => [id, sides(() => figure(id), stanceOf(id))]));
  OWN_IDS.forEach((a, i) => OWN_IDS.slice(i + 1).forEach((b) => near.push({ pair: `${a} and ${b}`, by: differ(all[a], all[b]) })));
  near.sort((x, y) => x.by - y.by);
  console.info(`the most alike of ${near.length} pairs: ${near.slice(0, 8).map((n) => `${n.pair} ${(n.by * 100).toFixed(0)}%`).join(', ')}`);
  expect(near.filter((n) => n.by < LEAST)).toEqual([]);
}, 60_000);
it('and it says so when two are the same man in other colours, or with another hat', () => {
  const guard = DRESS.baton, other: Dress = { ...guard, top: 0xff0000, legs: 0x00ff00 }, hat: Dress = { ...guard, gear: guard.gear.slice(2) };
  const [a, b, c] = [guard, other, hat].map((x) => sides(() => new Body(x), 'guard'));
  expect(differ(a, b)).toBe(0);
  expect(differ(a, c)).toBeLessThan(LEAST);
});
