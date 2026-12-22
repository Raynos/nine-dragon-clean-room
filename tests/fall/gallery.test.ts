// The recording of the Red Door's second fall (src/fall/red-door): it plays from beginning to end, everything in it is known, nothing stays standing over
// the heap, and what hangs on the house hangs on a block that is there.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import type { Loose } from '../../src/fall/collapse';
import { top } from '../../src/fall/mound';
import type { Baked } from '../../src/fall/red-door/gallery';
import { drawHeap, heapTop } from '../../src/fall/red-door/heap';
import H from '../../src/fall/red-door/heap.json';
import { homes, PANE } from '../../src/fall/red-door/homes';
import { Replay } from '../../src/fall/replay';
import { Shape } from '../../src/look/parts/shape';

const { take, mound, packs, land } = JSON.parse(gunzipSync(readFileSync('src/fall/red-door/second-fall.bin')).toString()) as Baked, HOUSE = { x: 172.6662, z: 38.8649 }, TURN = (132.8125 * Math.PI) / 180;

it('plays the second fall to its end: only a heap is left, and no piece jumps', () => {
  const r = new Replay('block', take, { mound, way: [] }), here = new Map<number, Loose>(), gone = new Set<number>(), was = new Map<number, number[]>(); let grown = 0, strange = 0, fastest = 0;
  r.onBody = (l, comes) => { if (comes) here.set(l.id, l); else if (!here.delete(l.id)) strange++; }; r.onGone = (_, ids) => { for (const i of ids) gone.add(i); }; r.onMound = (_, k) => { grown = k; };
  r.begin(); expect(gone.size).toBeGreaterThan(700); expect(here.size).toBeGreaterThan(0);
  while (!r.over) { r.tick(); for (const l of here.values()) { const { x, y, z } = l.body.translation(), a = was.get(l.id); if (a) fastest = Math.max(fastest, Math.hypot(x - a[0]!, y - a[1]!, z - a[2]!) * 60); was.set(l.id, [x, y, z]); } for (const id of was.keys()) if (!here.has(id)) was.delete(id); }
  expect(strange).toBe(0); expect(grown).toBe(1); expect(fastest).toBeLessThan(45); // (a fall of 50 m ends at 31 m/s)
  const left = take.solid.flatMap((s, i) => { const [x, y, z] = take.blocks[i]!; return s && !gone.has(i) && y! > (top(mound, x!, z!) ?? mound.base) + 1 ? [take.pieces[take.pc[i]!]] : []; }); expect(left).toEqual([]);
});

it('hangs the same things on the same blocks each time', () => {
  const stood = new Replay('block', take).stood, all = homes(take, stood, HOUSE, TURN), again = homes(take, stood, HOUSE, TURN); expect(again).toEqual(all);
  expect(all.skins).toHaveLength(stood.blocks.length); expect(all.hung.length).toBeGreaterThan(2000); expect(all.hung.every((h) => stood.solid[h.on] && Math.min(h.hx, h.hy, h.hz) > 0)).toBe(true);
  expect(packs.reduce((n, p) => n + p.n, 0)).toBeLessThan(12000); expect(Buffer.from(land.h, 'base64')).toHaveLength(land.nx * land.nz * 2);
});

it('leaves the heap of the recording for the street, light and facing up', () => {
  expect(H.h).toEqual(mound.h); expect(heapTop(0, 6.7)).toBeGreaterThan(5); expect(heapTop(0, 30)).toBeNull();
  const s = new Shape(), p = { scan: 'concrete-dark' } as const; drawHeap(s, { dark: p, old: p, brick: p, iron: p }, 0); let down = 0, all = 0; s.each((a, b, c) => { all++; if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < -1e-6) down++; }); expect(down).toBe(0);
  const middle = (x: number, z: number, open: boolean): number => { const o = new Shape(); drawHeap(o, { dark: p, old: p, brick: p, iron: p }, 320, open); let n = 0; o.each((a, b, c) => { const X = (a[0] + b[0] + c[0]) / 3, Z = (a[2] + b[2] + c[2]) / 3; if (Math.abs(X - x) < 1 && Math.abs(Z - z) < 1) n++; }); return n; }; expect(middle(7.75, 7.75, true)).toBe(0); expect(middle(7.75, 7.75, false)).toBeGreaterThan(7); expect(middle(7.75, 10.5, true)).toBeGreaterThan(3);
  const whole = new Shape(); drawHeap(whole, { dark: p, old: p, brick: p, iron: p }); let n = 0; whole.each(() => { n++; }); expect(n).toBeLessThan(20000); expect(all).toBeGreaterThan(1000);
});

it('has windows to burst on three sides of floors 7 and 8, and a city with the New Tower lit past the gap', () => {
  const stood = new Replay('block', take).stood, { hung } = homes(take, stood, HOUSE, TURN), c = Math.cos(TURN), s = Math.sin(TURN);
  for (const floor of [7, 8]) {
    const from = -38.13 + (floor - 7) * 2.74 - 0.6, on = hung.filter((h) => { const y = stood.blocks[h.on]!.y + h.y; return h.kind === PANE && y >= from && y < from + 2.74; }).map((h) => { const b = stood.blocks[h.on]!, x = b.x - HOUSE.x, z = b.z - HOUSE.z; return { u: x * c - z * s, v: x * s + z * c }; });
    expect(on.some((w) => w.v < -5)).toBe(true); expect(on.some((w) => w.v > 5)).toBe(true); expect(on.some((w) => w.u < -10)).toBe(true); // (the low house stands at the fourth side)
  }
  const gap = JSON.parse(gunzipSync(readFileSync('src/fall/red-door/over-gap.bin')).toString()) as Pick<Baked, 'packs' | 'land'>; expect(gap.packs.reduce((n, p) => n + p.n, 0)).toBeGreaterThan(3000); expect(Buffer.from(gap.land.h, 'base64')).toHaveLength(gap.land.nx * gap.land.nz * 2);
});
