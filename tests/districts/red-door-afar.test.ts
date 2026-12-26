import * as THREE from 'three/webgpu';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crown, SIGN, theatreAfar, walls } from '../../src/districts/red-door/afar';
import { COVERS } from '../../src/districts/red-door/afar-where';
import { read } from '../../src/districts/red-door/afar-read';
import afar from '../../src/districts/red-door/afar.json';
import { spot } from '../../src/look/street/where';
import type { Shape } from '../../src/look/parts/shape';
import { cityIs } from '../../src/zone/city/now';
import { cabins } from '../../src/zone/city/line-cabins';
import { skylineOf } from '../../src/zone/city/skyline';

const triangles = (s: Shape): number => { let n = 0; s.each(() => { n++; }); return n; };
const drawn = (at: (s: number, m: THREE.Matrix4) => void): boolean => { const m = new THREE.Matrix4(); at(0, m); return m.determinant() !== 0; };

describe('the theatre at Red Door from across the gorge', () => {
  // (he is far away: of no district does its own look stand)
  let near = false; beforeAll(() => { cityIs({} as never, { stands: (id: string) => near && id === 'red-door' } as never); }); afterAll(() => { cityIs(null); });
  it('leaves its walls to the terrace as soon as all of that stands, and keeps its name', () => { const t = theatreAfar(); near = true; expect(t.movers.map((m) => drawn(m.at))).toEqual([false, true]); near = false; expect(t.movers.map((m) => drawn(m.at))).toEqual([true, true]); });
  it('has the windows and balconies it has near by (else: node tools/zone/theatre-afar.mjs)', () => { expect(read()).toEqual(afar); });
  it('is a small thing, and on a phone at most 3,000 triangles', () => {
    /* (the two cabins of the old line come with it) */ expect(triangles(walls(true)) + triangles(crown(true)) + triangles(cabins(true))).toBeLessThanOrEqual(3000); expect(triangles(walls()) + triangles(crown())).toBeLessThanOrEqual(4000);
  });
  it('is gone from afar too as soon as it has fallen in mission 6', () => {
    const over = new Set<string>(), t = theatreAfar({ done: (m) => over.has(m) }); t.draw(); expect(t.movers.map((m) => drawn(m.at))).toEqual([true, true]); expect(t.things[0]!.visible).toBe(true);
    over.add('m5'); t.draw(); expect(t.movers.every((m) => drawn(m.at))).toBe(true);
    over.add('m6'); t.draw(); expect(t.movers.map((m) => drawn(m.at))).toEqual([false, false]); expect(t.things[0]!.visible).toBe(false);
  });
  it('is gone in a game that is loaded after mission 6', async () => {
    const had = (await skylineOf({ phone: false, done: () => false })).look!.movers!.filter((m) => drawn(m.at)).length, now = await skylineOf({ phone: false, done: (m) => m === 'm6' }); now.draw!(0, new THREE.Vector3());
    expect(had - now.look!.movers!.filter((m) => drawn(m.at)).length).toBe(2); expect(now.things!.find((o) => o.name === 'the theatre\'s name')!.visible).toBe(false);
  });
  it('has nothing solid, and its sign hangs far over everybody who walks there', () => { expect(Object.keys(theatreAfar())).toEqual(['movers', 'things', 'draw']); expect(SIGN.from).toBeGreaterThan(192 + 25); });
  it('takes what the plain city hangs on its two walls, and none of the walls', () => {
    // (a box takes a piece that lies in it with half its diagonal, however it is turned)
    const takes = (s: number, q: number, y: number, long: number, deep: number): boolean => { const [x, , z] = spot(s, q), r = Math.hypot(long, deep) / 2; return COVERS.some(({ min, max }) => x - r >= min.x && x + r <= max.x && z - r >= min.z && z + r <= max.z && y > min.y + .2 && y < max.y - .2); };
    for (let y = 197; y < 241; y += 3) { for (let s = .2; s <= 22; s += .3) expect(takes(s, .6, y, 3, 1.3), `front ${s}`).toBe(true); for (const [s, q, long] of [[11, -.5, 24], [-.8, -7, 13], [3.5, -7, 13]] as const) expect(takes(s, q, y, long, .2)).toBe(false); }
  });
});
