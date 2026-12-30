// Each part of the city has a kind, and who has signed for a kind draws it in place of its boxes; what one bumps into stays the same.
import { describe, expect, it, vi } from 'vitest';
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../src/core/place';
import { cellOf } from '../../src/core/space';
import { joinMesh } from '../../src/page/cells';
import { drawnOf, type DrawnFile } from '../../src/page/drawn';
import { kindAt, sortCity, sortDrawn } from '../../src/page/kinds';
import type { Packed } from '../../src/page/city-file';
import { INDOORS } from '../../src/page/pieces';
import type { Card } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';
import { both, paints, Painted, type Part, type Signed, type Site } from '../../src/zone/city/painted';

const file = (rows: number[][], bars: number[][] = []): DrawnFile => ({ city: 'a', counts: { rows: rows.length, bars: bars.length }, rows, bars, tints: true });
// (a stall on the street, an awning with its fringe, two steps, a box of an air cooler; an arm, a parked bicycle)
const ROWS = [[0, 60.5, 0, 1.2, .55, .72, 0, 1, 3, 1], [0, 60.8, 0, 1.2, .05, .72, 0, 1, 3, 1], [0, 61, .3, 1.2, .22, .05, 0, 1, 14, 1], [0, 61, -.3, 1.2, .22, .05, 0, 1, 14, 1], [0, 62, 0, 1.5, .05, 1.35, 0, 1, 14, 1], [9, 62.4, 0, 3, .05, 1.2, 90, 2, 14, 1], [9, 62.3, .6, 3, .22, .02, 90, 2, 14, 1], [5, 60.1, 0, .3, .2, 2, 0, 0, 0, 1], [5.3, 60.3, 0, .3, .2, 2, 0, 0, 0, 1], [3, 63, 0, .8, .56, .45, 0, 0, 3, 1]];
const BARS = [[0, 61.4, 0, .3, 61, .3, .09, 0, 0], [2, 60, 2, 2, 60.5, 2.35, .04, 3, 3], [2, 60, 2.5, 2, 60.5, 2.9, .04, 3, 3], [2, 60.5, 2.35, 2, 60.5, 2.9, .04, 3, 3], [2, 60.5, 2.9, 2, 60, 3, .04, 3, 3], [1.7, 60.7, 2.9, 2.3, 60.7, 2.9, .03, 4, 3]];

describe('the kinds', () => {
  it('knows a thing by its size and by what stands beside it, and which rows are one thing', () => {
    const s = sortDrawn(file(ROWS, BARS)); expect(Array.from(s.kind, (_, i) => kindAt(s, i))).toEqual([...Array(5).fill('street stall'), 'awning', 'awning', 'step', 'step', 'air box', 'arm', ...Array(5).fill('bicycle')]);
    expect([...s.head]).toEqual([0, 0, 0, 0, 0, 5, 5, 7, 8, 9, 10, 11, 11, 11, 11, 11]);
  });
  it('tells a lift car from the other things that shine', () => {
    const s = sortDrawn(file([[0, 60, 0, 1.9, 3, 1.9, 0, 0, 13, 1], [9, 60, 0, .5, .75, .5, 0, 0, 13, 1], [18, 60, 0, 2, .06, .2, 0, 0, 13, 1], [27, 60, 0, 1.9, 2, .2, 0, 0, 13, 1]])); expect(Array.from(s.kind, (_, i) => kindAt(s, i))).toEqual(['lift car', 'lantern', 'light strip', 'lit panel']);
  });
  it('marks the floors of rooms, of concrete or paving, for who wets the street, and nothing else', () => {
    const rows = [[0, 60, 0, 4, .12, 2.2, 0, 1, 2, 1], [9, 60, 0, 2.2, .12, 3, 0, 1, 0, 1], [18, 60, 0, 4, .12, 2.2, 0, 1, 11, 1], [27, 60, 0, 4, .12, 3, 0, 1, 2, 1], [36, 60, 0, 4, .3, 2.2, 0, 1, 2, 1]], drawn = { ...file(rows), tints: true as const }, { solids } = drawnOf(drawn), s = sortDrawn(drawn);
    expect(solids.map((b) => b.paint!.as)).toEqual([18 + INDOORS, 16 + INDOORS, 27, 18, 18]); expect(solids.map((b) => kindAt(s, b.nth!) === 'room floor')).toEqual([true, true, false, false, false]);
    // (the byte still has room for the end of its face, and whoever draws such a floor is told its real surface)
    const { nrm } = joinMesh(solids.slice(0, 1), undefined, [0, 0, 0]); expect(new Set([...nrm].filter((_, i) => i % 4 === 3).map((k) => k & 127))).toEqual(new Set([18 + INDOORS]));
  });
  it('is found again from the solid, painted or measured', () => {
    const { solids } = drawnOf(file(ROWS, BARS)), wall: Solid = { x: 0, y: 50, z: 0, hx: 5, hy: 6, hz: 5, tone: 'wall', piece: 0, nth: 16, paint: { as: 64, tint: 0 } }, s = sortCity(file(ROWS, BARS), [wall, ...solids]);
    expect(kindAt(s, wall.nth!)).toBe('house'); expect(solids.map((b) => kindAt(s, b.nth!)).filter((k) => k === 'bicycle').length).toBe(5); expect(solids.some((b) => kindAt(s, b.nth!) === 'arm')).toBe(false);
  });
});

describe('who draws them', () => {
  const site = {} as Site, setup = (all: Signed[]) => { const { solids } = drawnOf(file(ROWS, BARS)), gone = new Set<Solid>(), again: string[][] = []; return { solids, gone, again, p: new Painted({ drawn: file(ROWS, BARS), palette: [0x111111, 0x222222, 0x333333] }, solids, { there: () => (b) => !gone.has(b), again: (c) => { again.push([...c]); } }, all) }; };
  it('leaves the signed kinds out near by, hands over each as one thing, and says what is still there when some have gone', async () => {
    const got = new Map<string, readonly Part[]>(), near: [string, boolean][] = [], { p, solids, gone, again } = setup([paints({ kinds: ['awning', 'street stall'], opens: () => ({ stands: (id, l) => { got.set(id, l); }, near: (id, yes) => { near.push([id, yes]); } }) })]);
    expect(solids.some((b) => p.takes(b))).toBe(false); await p.opens(site); expect(solids.filter((b) => p.takes(b)).length).toBe(7); expect(solids.some((b) => p.takes(b, true))).toBe(false); expect(again.length).toBe(1);
    const all = [...got.values()].flat(), roof = all.find((q) => q.kind === 'awning')!; expect(all.length).toBe(2); expect(roof).toMatchObject({ no: 5, l: 3, w: 1.2, tint: 0x333333, surface: 14 }); expect(roof.yaw).toBeCloseTo(Math.PI / 2); expect(roof.rot).toBeUndefined(); expect(roof.boxes.length).toBe(2);
    const id = cellOf(9, 62, 0); p.near(id, true); expect(near).toEqual([[id, true]]); gone.add(roof.boxes[0]!); p.again(id); expect(got.get(id)!.some((q) => q.kind === 'awning')).toBe(false);
  });
  it('keeps the number of everything else when one more district hides a part', async () => {
    const parts = async (hides: Card[]): Promise<Part[]> => { const drawn = file(ROWS, BARS), all: Part[] = []; undress({ city: { pieces: [], land: {}, counts: { pieces: 0 } }, drawn } as unknown as Packed, hides); const { solids } = drawnOf(drawn), p = new Painted({ drawn, palette: [1, 2, 3, 4] }, solids, { there: () => () => true, again() { /* */ } }, [paints({ kinds: ['street stall', 'awning', 'air box', 'bicycle'], opens: () => ({ stands: (_, l) => { all.push(...l); }, near() { /* */ } }) })]); await p.opens(site); return all; };
    const hides = (x: number, z: number): Card => ({ unpainted: [{ min: { x: x - 1, y: 55, z: z - 1 }, max: { x: x + 1, y: 65, z: z + 1 } }] }) as unknown as Card, no = (l: Part[]): string[] => l.map((p) => `${p.kind} ${p.no}`).sort();
    const all = no(await parts([])); expect(all).toEqual(['air box 9', 'awning 5', 'bicycle 11', 'street stall 0']); expect(no(await parts([hides(0, 0)]))).toEqual(all.filter((k) => !k.startsWith('street stall'))); expect(no(await parts([hides(0, 0), hides(9, 0)]))).toEqual(['air box 9', 'bicycle 11']);
  });
  it('goes back to the plain boxes when a painter breaks, and names a kind that two have signed for', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined), bad = paints({ kinds: ['awning'], opens: () => ({ stands() { /* */ }, near() { /* */ }, draw() { throw new Error('no'); } }) }), { p, solids, again } = setup([bad]);
    await p.opens(site); expect(solids.some((b) => p.takes(b))).toBe(true); p.draw({} as THREE.Vector3, 0); expect(solids.some((b) => p.takes(b))).toBe(false); expect(again.length).toBe(2); expect(warn).toHaveBeenCalledTimes(1); warn.mockRestore();
    expect(both([bad, bad])).toEqual(['awning']);
  });
  it('leaves the plain boxes where a painter only lays something over them, beside others for the same kind, also when it breaks', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined), told: Part[] = [], over = paints({ kinds: ['awning'], over: true, opens: () => ({ stands(_, l) { told.push(...l); }, near() { /* */ }, draw() { throw new Error('no'); } }) }), own = paints({ kinds: ['awning'], opens: () => ({ stands() { /* */ }, near() { /* */ } }) });
    const alone = setup([over]); await alone.p.opens(site); expect(told.length).toBe(1); expect(alone.solids.some((b) => alone.p.takes(b))).toBe(false); expect(alone.again.length).toBe(0);
    const both2 = setup([over, own]); await both2.p.opens(site); both2.p.draw({} as THREE.Vector3, 0); expect(both2.solids.some((b) => both2.p.takes(b))).toBe(true); expect(both2.again.length).toBe(1); warn.mockRestore(); expect(both([over, over, own])).toEqual([]);
  });
});

it('a painted corner says at which end of its face it lies, and is of the same kind as before', () => {
  for (const rot of [undefined, { x: 0, y: Math.sin(.3), z: 0, w: Math.cos(.3) }]) {
    const { nrm, pos } = joinMesh([{ x: 0, y: 0, z: 0, hx: 1, hy: 2, hz: 3, paint: { as: 64, tint: 7, pitch: 2.9 }, ...(rot ? { rot } : {}) }], undefined, [0, 0, 0]);
    for (let v = 0; v < 24; v++) { const byte = nrm[v * 4 + 3]! & 255, up = Math.abs(nrm[v * 4 + 1]!) > 100; expect(byte & 127).toBe(64); if (!up) expect(byte > 127).toBe(pos[v * 3 + 1]! > 0); else if (!rot) expect(byte > 127).toBe(pos[v * 3 + 2]! > 0); }
  }
  expect([...joinMesh([{ x: 0, y: 0, z: 0, hx: 1, hy: 2, hz: 3, tone: 'wall' }], undefined, [0, 0, 0]).nrm].filter((_, i) => i % 4 === 3).every((k) => k === 1)).toBe(true);
});

it('keeps the window numbers and sign corners on every face of an eight-corner hull', () => {
  const wall = { x: 73, y: 20, z: -120, hx: 4, hy: 2, hz: 3, paint: { as: 64, tint: 9, pitch: 1 } };
  const boxes = [
    wall,
    { ...wall, x: 71, hx: 2, was: wall },
    { ...wall, hx: 1, hy: .5, hz: .1, paint: { as: 21, tint: 2, board: true as const } },
  ];
  const hulls = boxes.map((b) => ({
    ...b, rot: { x: 0, y: 0, z: 0, w: 1 },
    hull: [-b.hz, b.hz].flatMap((z) => [-b.hy, b.hy].flatMap((y) => [-b.hx, b.hx].flatMap((x) => [x, y, z]))),
  }));
  const at: [number, number, number] = [96, 32, -96];
  expect(joinMesh(hulls, undefined, at)).toEqual(joinMesh(boxes, undefined, at));
});
