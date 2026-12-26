// What hangs and stands about in the city: forms that reach the ground, a store that gives back what it lent, and nothing reckoned while nobody moves.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { Cloth } from '../../src/things/cloth';
import { laysOut, NAMES } from '../../src/things/goods';
import { sellsAt, shinesThrough, signLamps, stallLamps, stallSellers } from '../../src/things/lamps';
import { Near } from '../../src/things/near';
import { RINGS, ringThings } from '../../src/things/ring';
import { saysAt } from '../../src/things/signs';
import { booth, stall } from '../../src/things/stall';
import type { Packed } from '../../src/page/city-file';
import { drawnOf } from '../../src/page/drawn';
import type { Card } from '../../src/zone/city/district';
import { paints, Painted, type Part, type Site } from '../../src/zone/city/painted';
import { Signs } from '../../src/zone/city/painters/signs';
import { Things } from '../../src/zone/city/painters/things';
import { undress } from '../../src/zone/city/undress';

const plain = (): THREE.Material => new THREE.MeshBasicMaterial(), site = (): Pick<Site, 'scene' | 'phone'> => ({ scene: new THREE.Scene(), phone: false });
const lowest = (g: THREE.BufferGeometry): number => { g.computeBoundingBox(); return g.boundingBox!.min.y; };

describe('the forms', () => {
  it('stand on the street, though the city has its stalls a little over it', () => {
    const f = stall({ l: 1.77, w: .72, h: .9, foot: -.625, hem: .14, roof: [2.27, 1.35, 1.58], fringe: .22, back: true }, 3, 0, 'fruit'); expect(lowest(f.frame!.build())).toBeCloseTo(-.625, 2);
  });
  it('are whole for every trade, near and from farther off', () => {
    for (const t of NAMES) for (const level of [0, 1, 2] as const) { const f = booth(3.2, 2.6, 2.4, 5, level, t); for (const g of [f.cloth!.build(), f.goods!.build()]) { expect(g.index!.count).toBeGreaterThan(0); expect(Array.from(g.getAttribute('position').array).every(Number.isFinite)).toBe(true); } }
  });
});

it('through the canvas of about every third open tent one sees its lamp, and of nothing else', () => {
  const open = Array.from({ length: 900 }, (_, no) => no).filter((no) => sellsAt(no, 'tent')), some = open.filter((no) => shinesThrough(no, 'tent')); expect(some.length / open.length).toBeGreaterThan(.28); expect(some.length / open.length).toBeLessThan(.44);
  for (let no = 0; no < 900; no++) { expect(shinesThrough(no, 'market stall')).toBe(false); if (!sellsAt(no, 'tent')) expect(shinesThrough(no, 'tent')).toBe(false); }
});

it('what is laid out stays on its counter, however it is turned', () => {
  for (const t of ['fruit', 'meat'] as const) for (const level of [0, 1] as const) { const g = new Cloth(); laysOut(g, t, { l: 2.4, w: 1.42, table: 0, high: .05 }, 5, level); const b = g.build(); b.computeBoundingBox(); const { min, max } = b.boundingBox!; expect(max.x - min.x).toBeLessThan(2.6); expect(max.z - min.z).toBeLessThan(1.62); }
});

describe('the ring streets', () => {
  const all = ringThings();
  it('have the same things every time, none with a body', () => { expect(ringThings()).toEqual(all); expect(all.every((p) => p.boxes.length === 0)).toBe(true); });
  it('keep the stack of crates beside the shutter, on which a cat lies', () => { expect(all.some((p) => p.own === 'crate stack' && Math.hypot(p.x - 34.32, p.y + p.h / 2 - 196.84, p.z + 16.89) < .02)).toBe(true); });
});

it('whoever sells stands behind the counter, one for each lamp', () => {
  const parts = Array.from({ length: 40 }, (_, no) => ({ no, kind: 'street stall', x: no * 9, y: 60, z: 0, l: 1.77, h: .55, w: .72, yaw: 0 }) as unknown as Part), sellers = stallSellers(parts);
  expect(sellers.length).toBeGreaterThan(20); expect(sellers.length).toBe(stallLamps(parts).length); for (const s of sellers) { expect(s.at[2]).toBeGreaterThan(.36); expect(s.facing).toBeCloseTo(180); }
});

it('the store of near forms says when it is full, and has all its room again when they are gone', () => {
  const box = new THREE.BoxGeometry(), near = new Near(plain(), { vertices: 60, indices: 100 }, box, () => { /* no colours */ }), at = new THREE.Matrix4();
  for (let round = 0; round < 3; round++) { expect([1, 2].map((id) => near.puts(id, box, at, []))).toEqual([true, true]); expect(near.puts(3, box, at, [])).toBe(false); expect(near.triangles).toBe(24); near.drops(1); near.drops(2); expect(near.triangles).toBe(0); }
});

it('a sign keeps its colour and a stall its goods when one more district hides what stands before them in the file', async () => {
  const rows = Array.from({ length: 60 }, (_, i) => [i * 8 - 236, 60, 0, .7, 2.6, .12, 0, i % 5, 4, 1]), shine = async (from: number, to: number): Promise<Map<number, string>> => {
    const drawn = { city: 'a', counts: { rows: rows.length, bars: 0 }, rows: [...rows], bars: [], tints: true as const }, all: Part[] = []; undress({ city: { pieces: [], land: {}, counts: { pieces: 0 } }, drawn } as unknown as Packed, [{ unpainted: [{ min: { x: from, y: 50, z: -5 }, max: { x: to, y: 70, z: 5 } }] } as unknown as Card]);
    const p = new Painted({ drawn, palette: [0xff2211, 0x22ff66, 0x2266ff, 0xffaa22, 0xffffff] }, drawnOf(drawn).solids, { there: () => () => true, again() { /* */ } }, [paints({ kinds: ['sign'], opens: () => ({ stands: (_, l) => { all.push(...l); }, near() { /* */ } }) })]); await p.opens({} as Site);
    return new Map(all.map((q) => [q.x, JSON.stringify([q.no, signLamps([q]), saysAt(q.no, q.l, q.h), sellsAt(q.no, 'market stall'), sellsAt(q.no, 'street stall')])]));
  };
  const whole = await shine(-300, -290), less = await shine(-240, -100); expect(whole.size).toBe(60); expect(less.size).toBeLessThan(45); expect(less.size).toBeGreaterThan(30); for (const [x, is] of less) expect(is).toBe(whole.get(x));
});

it('the store tells of every stretch it changed, for only those are sent to the chip', () => {
  const box = new THREE.BoxGeometry(), near = new Near(plain(), { vertices: 100, indices: 150 }, box, () => { /* no colours */ }), at = new THREE.Matrix4().makeTranslation(3, 4, 5), g = near.geometry;
  const lists = [...Object.values(g.attributes), g.index!] as THREE.BufferAttribute[], chip = lists.map((b) => b.array.slice());
  for (const change of [() => near.puts(1, box, at, []), () => near.puts(2, box, at, []), () => { near.drops(1); }, () => near.puts(3, box, at, []), () => { near.drops(2); near.drops(3); }]) {
    change(); lists.forEach((b, k) => { expect(b.usage).toBe(THREE.StaticDrawUsage); for (const r of b.updateRanges) chip[k]!.set(b.array.subarray(r.start, r.start + r.count), r.start); b.clearUpdateRanges(); expect(chip[k]).toEqual(b.array); });
  }
});

describe('nothing is chosen anew', () => {
  const eye = new THREE.Vector3(34, 198, -8), all = ringThings();
  it('for the signs, while he stands still or a cell is told the same again', () => {
    const s = new Signs(site(), plain), mine = all.filter((p) => p.kind === 'sign'); s.stands(RINGS, mine); s.draw(eye); const n = s.stats; expect(n.near + n.far).toBeGreaterThan(20);
    const hypot = vi.spyOn(Math, 'hypot'); s.draw(eye); s.stands(RINGS, [...mine]); s.draw(eye); expect(hypot).not.toHaveBeenCalled(); hypot.mockRestore(); expect(s.stats).toEqual(n);
    s.stands(RINGS, []); s.draw(eye); expect(s.stats.near + s.stats.far).toBe(0);
  });
  it('for the things', async () => {
    const t = new Things(site(), { cloth: plain(), solid: plain(), nearCloth: plain(), nearSolid: plain(), papers: plain() }), mine = all.filter((p) => p.kind !== 'sign'); t.stands(RINGS, mine);
    const goes = vi.spyOn(t as unknown as { choosing(e: THREE.Vector3): Generator }, 'choosing'); await vi.waitFor(() => { t.draw(eye); expect(t.stats.near).toBeGreaterThan(0); expect(t.stats.things).toBe(mine.length); });
    let before = -1; await vi.waitFor(() => { const now = goes.mock.calls.length, still = now === before; before = now; t.draw(eye); expect(still).toBe(true); }, { interval: 60 });
    const n = goes.mock.calls.length; t.stands(RINGS, [...mine]); for (let i = 0; i < 5; i++) { t.draw(eye); await new Promise((r) => { setTimeout(r, 5); }); } expect(goes.mock.calls.length).toBe(n); t.end();
  });
});
