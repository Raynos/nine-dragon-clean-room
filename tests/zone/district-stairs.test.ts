import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { OneMesh } from '../../src/draw/one-mesh';
import { whole } from '../../src/look/far/cells';
import { side, sidesOf, treads, type Piece, type Tread } from '../../src/look/near/stairs';
import { Shape } from '../../src/look/parts/shape';
import stairs, { cubesOf, drawnAt, wants } from '../../src/zone/city/painters/district-stairs';
import { Reach } from '../../src/draw/reach';
import type { Painter, Site } from '../../src/zone/city/painted';

const box = (x: number, n = 1): THREE.BufferGeometry => { const s = new Shape(); for (let i = 0; i < n; i++) s.box([x + i, 0, 0], [x + i + .5, 1, 1], { scan: 'plain' }); return whole(s.build()); };
/** the middles of all triangles that are really there */
const there = (m: OneMesh): number[] => { const g = m.mesh.geometry, p = g.attributes.position!, i = g.index!.array, out: number[] = []; for (let k = 0; k < g.drawRange.count; k += 3) if (i[k] !== i[k + 1]) out.push(Math.floor(p.getX(i[k]!))); return out; };

describe('one mesh of many pieces', () => {
  it('draws what stands, and nothing of what has gone or was changed', () => {
    const m = new OneMesh(new THREE.MeshBasicMaterial(), { vertices: 400, indices: 600, name: 'x' }); m.put('a', box(0)); m.put('b', box(10)); m.put('c', box(20));
    expect(there(m)).toHaveLength(36); m.drop('b'); expect(new Set(there(m))).toEqual(new Set([0, 20])); m.put('a', box(30)); expect(new Set(there(m))).toEqual(new Set([20, 30])); expect(m.triangles).toBe(24);
  });
  it('moves all together when its end is reached, and says no when there is no room', () => {
    const m = new OneMesh(new THREE.MeshBasicMaterial(), { vertices: 100, indices: 150, name: 'x' }); for (let k = 0; k < 40; k++) { expect(m.put(k % 2 ? 'a' : 'b', box(k))).toBe(true); } expect(m.moved).toBeGreaterThan(3); expect(new Set(there(m))).toEqual(new Set([38, 39]));
    expect(m.put('big', box(0, 9))).toBe(false); expect(new Set(there(m))).toEqual(new Set([38, 39]));
  });
});
describe('the stringers', () => {
  // twelve steps up, each turned by so many degrees against the last, round a middle 2.2 m to their side
  const flight = (turns: number): Tread[] => { const out: Piece[] = []; let x = 0, z = 0, a = 0; for (let i = 0; i < 12; i++) { out.push({ no: i, x, y: i * .17, z, l: .28, h: .2, w: 1.6, yaw: a, tint: 0x99907e, surface: 0 }); const m = a + turns * Math.PI / 360; x += Math.cos(m) * .26; z -= Math.sin(m) * .26; a += turns * Math.PI / 180; } return treads(out); };
  const key = (p: readonly number[], right: boolean): string => `${p.map((v) => v.toFixed(4)).join()} ${right}`;
  it('run unbroken from the lowest step to the highest, on a stair that turns too', () => {
    for (const turns of [0, 6, -6]) { const all = sidesOf(flight(turns)); for (const right of [true, false]) { const l = all.filter((q) => q.right === right).sort((p, q) => p.a[1] - q.a[1]); expect(l).toHaveLength(11); for (let i = 1; i < l.length; i++) expect(key(l[i]!.a, right)).toBe(key(l[i - 1]!.b, right)); } }
  });
  it('begin and end at the corner of a step, never free in the air', () => {
    for (const turns of [0, 6, -6]) { const steps = flight(turns), corners = steps.flatMap((t) => [-1, 1].map((e) => { const c = Math.cos(t.yaw) * t.down, n = -Math.sin(t.yaw) * t.down; return [t.x + c * t.l / 2 + n * e * t.w / 2, t.y + t.h / 2, t.z + n * t.l / 2 - c * e * t.w / 2] as const; })); for (const q of sidesOf(steps)) for (const p of [q.a, q.b]) expect(Math.min(...corners.map((c) => Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2])))).toBeLessThan(.07); }
  });
  it('are left out where the steps meet in a point, and are cheaper from afar', () => { const s = [new Shape(), new Shape()], q = sidesOf(flight(0))[0]!; side(s[0]!, q, false); side(s[1]!, q, true); expect(s[1]!.triangles).toBe(4); expect(s[0]!.triangles).toBeGreaterThan(8); expect(sidesOf(flight(18)).filter((e) => Math.hypot(e.a[0] - e.b[0], e.a[2] - e.b[2]) < .12)).toEqual([]); });
});
describe('the districts\' stairs', () => {
  const root = 'src/districts', all = readdirSync(root).filter((d) => existsSync(`${root}/${d}/stair.json`)).map((d) => [d, JSON.parse(readFileSync(`${root}/${d}/stair.json`, 'utf8')) as { boxes: number[][] }] as const);
  it('keep a form a little longer than they take to get it', () => { const o = { fine: [8, 10], less: [25, 28] } as const; expect([wants(0, 7, o), wants(2, 9, o), wants(1, 9, o), wants(1, 27, o), wants(0, 27, o), wants(1, 29, o)]).toEqual([2, 2, 1, 1, 0, 0]); });
  it('are asked only near him: the same as if all were gone through', () => {
    const r = new Reach<{ at: { x: number; y: number; z: number } }>(), l = Array.from({ length: 4000 }, (_, i) => ({ at: { x: (i % 64) * 8 - 250, y: 0, z: Math.floor(i / 64) * 8 - 250 } })); for (const t of l) r.add(t);
    for (const eye of [{ x: 3, z: -8 }, { x: -96, z: 64 }, { x: 249, z: 250 }]) { const far = 30, got = new Set<unknown>(); let asked = 0; r.near(eye, far, (t) => { asked++; if (Math.hypot(t.at.x - eye.x, t.at.z - eye.z) < far) got.add(t); }); expect(got.size).toBe(l.filter((t) => Math.hypot(t.at.x - eye.x, t.at.z - eye.z) < far).length); expect(got.size).toBeGreaterThan(0); expect(asked).toBeLessThan(500); }
  });
  it('cost nothing while he stands still, and one that does not fit is not made again and again', async () => {
    const was = Object.getOwnPropertyDescriptor(globalThis, 'location'); Object.defineProperty(globalThis, 'location', { value: { search: '' }, configurable: true });
    const p = stairs.opens({ skin: new THREE.MeshBasicMaterial(), scene: new THREE.Scene(), phone: false } as unknown as Site) as Painter, told = (globalThis as unknown as { districtStairs: { looks: number; made: number; fine: number; less: number; triangles: number } }).districtStairs; if (was) Object.defineProperty(globalThis, 'location', was); else delete (globalThis as { location?: unknown }).location;
    const settles = (at: THREE.Vector3): void => { for (let i = 0; i < 400; i++) p.draw!(at, 1 / 60); }, eye = new THREE.Vector3(138.8, 186.5, 19.7); p.draw!(eye, 1 / 60); await expect.poll(() => { settles(eye); return told.fine; }, { timeout: 20_000 }).toBeGreaterThan(0); settles(eye);
    const { looks, made } = told; settles(eye); expect([told.looks, told.made]).toEqual([looks, made]);
    settles(eye.clone().add(new THREE.Vector3(1, 0, 0))); expect(told.looks).toBeGreaterThan(looks); expect(told.triangles).toBeLessThanOrEqual(80_000); settles(new THREE.Vector3(0, 400, 0)); expect([told.fine, told.less, told.triangles]).toEqual([0, 0, 0]); p.end!();
  }, 40_000);
  it('stay under their share from anywhere on them', () => {
    let worst = [0, 0, 0, '']; for (const [id, list] of all) {
      const cubes = cubesOf(id, list.boxes), cost = cubes.map((c) => { const s = [drawnAt(c, 1), drawnAt(c, 2)]; return s.map((q) => [q.triangles, q.points]); });
      for (const at of cubes) { let t = 0, p = 0; cubes.forEach((c, i) => { const d = Math.hypot(...['x', 'y', 'z'].map((k) => Math.max(0, Math.abs(c.at[k as 'x'] - at.at[k as 'x']) - 2.25))), l = wants(0, d, { fine: [8, 10], less: [25, 28] }); if (l) { t += cost[i]![l - 1]![0]!; p += cost[i]![l - 1]![1]!; } }); if (t > (worst[0] as number)) worst = [t, p, cubes.length, id]; }
    }
    console.log('the most round one place: triangles, corners, cubes, where', worst); expect(worst[0]).toBeLessThan(80_000); expect(worst[1]).toBeLessThan(160_000);
  });
});
