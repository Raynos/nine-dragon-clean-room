// The stair street when it is his to walk: the same street, and all of its roofs. The mission's own place (stair.ts) has two walls 12 m high where the
// houses are; here they are the houses that are drawn, with balconies to stand on, irons for the hook, pipes to climb, a bridge of planks, a raft that
// hangs over the lower flight, a mast that only the umbrella reaches and, over the theatre, the water tower.
//
// What there is to find lies on the marks whose names begin with 'find ' and 'view ' (src/zone/finds.ts says what it is).
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark, PlaceParts } from '../../../pages/one/types';
import type { Anchor } from '../../core/hook';
import type { Solid } from '../../core/place';
import { block } from '../../kit/grey';
import type { Props } from '../../look/catalogue/catalogue';
import { openHomes, type HomesName } from '../../look/catalogue/red-door';
import { openRoofs, type RoofName } from '../../look/catalogue/roofs';
import { Green } from '../../look/green/green';
import { leafPot } from '../../look/green/plants';
import { line } from '../../look/green/washing';
import { gripPipes } from '../../look/kit/climb-wall';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Roof } from '../../look/street/dress';
import type { HoldFace } from '../../move/catches';
import { lanterns } from '../../look/doors/fronts';
import { window as pane } from '../../look/parts/parts';
import { Set4 } from '../m4/build';
import { HEAP, heapAt } from './fallen';
import { FALLEN, PLAN, STAIR, stairOf } from './stair';

const W = 4.4, BACK = 11.4, { foot, middle } = STAIR, PI = Math.PI;
const p = (scan: string, tint: V3, wet = 0.8, grime = 0.7): Paint => ({ scan, tint, wet, grime });
const TAR = p('concrete-stained', [0.82, 0.8, 0.8], 0.9, 0.7), COPING = p('concrete-cast', [0.85, 0.83, 0.8], 0.8, 0.8), PLANK = p('wood-planks', [0.95, 0.74, 0.55], 0.6, 0.6), BAMBOO = p('plain', [0.36, 0.25, 0.1], 0.5, 0.4), ROPE = p('plain', [0.3, 0.21, 0.1], 0.2, 0.5);
const STEEL = p('metal-flaking', [0.62, 0.36, 0.27], 0.8, 0.8), IRON = p('metal-flaking', [0.42, 0.42, 0.45], 0.8, 0.7), TIN = p('roof-tin', [0.95, 0.9, 0.85], 0.9, 0.8), TANK = p('wood-planks', [0.8, 0.5, 0.36], 0.8, 0.7), RAG: Paint = { scan: 'plain', tint: [0.62, 0.03, 0.025], wet: 0.3 };
const WARM: V3 = [1, 0.66, 0.34], RED: V3 = [1, 0.16, 0.08];

/** the houses by name and the height of their roofs, as they are drawn. (A front can be several houses: the first) */
export const TOPS = { theatre: 8.95, w0: 7.01, w1: 8.38, w2: 5.69, w3: 4.32, w4: 4, w5: 2.54, w6: 4.13, e0: 8.21, e1: 7.29, e2: 8.57, e3: 3.3, e4: 5.09, e5: 1.25, e6: 3.49, end: 2.67 } as const;
/** the water tower: its two floors, and the roof of its tank; the mast; the raft; the ledge behind the third house */
export const TOWER = { x: 2.4, z: -7, half: 2.2, a: 13.6, b: 18.4, top: 21.4, tank: 1.05, arm: 9 } as const, MAST = { x: 9.7, z: 15, y: 12.6, half: 1.1 } as const, RAFT = { x: 0, z: 26, y: -0.6, half: 1.1 } as const, LEDGE = { x: -12, z: 10.8, y: 2.3 } as const;
/** the planks from roof to roof over the street's foot */
const PLANKS = { z: 28.95, half: 0.42, from: [-4.75, 3.24], to: [4.75, 1.94] } as const;

/** a box given along a front and out from it, as one of the world */
function along(r: Roof, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid {
  const t = r.turn * PI / 180, c = Math.cos(t), s = Math.sin(t), at = (x: number, z: number): [number, number] => [r.at[0] + c * x + s * z, r.at[2] - s * x + c * z], [ax, az] = at(x0, z0), [bx, bz] = at(x1, z1);
  return block(Math.min(ax, bx), Math.max(ax, bx), y0, y1, Math.min(az, bz), Math.max(az, bz), tone);
}
/** what the houses are to his feet and hands */
function houses(roofs: readonly Roof[]): Solid[] {
  return roofs.flatMap((r) => {
    // (under the theatre's roof is its hall, and the front has its door: only what is over the hall's ceiling)
    const low = r.front === 'theatre' ? 4.9 : foot.y - 1, out = [along(r, 0, r.wide, low, r.y, -r.deep, 0, 'floor'), along(r, 0, r.wide, r.y, r.y + r.edge, -0.22, 0.06), along(r, 0, r.wide, r.y, r.y + 0.42, -r.deep, -r.deep + 0.16)];
    if (r.shed) out.push(along(r, r.shed[0], r.shed[1], r.y, r.y + r.shed[2], -4, -1.2)); return out;
  });
}

type Put<K extends string> = (name: K, at: V3, turn?: number) => void;
/** one list of the catalogue in one draw. Without a page there is none of it; if it does not come, the roofs stand without it */
async function from<K extends string>(open: () => Promise<Props<K>>, draw: (put: Put<K>) => void): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  try { const props = await open(), g = new Green(); draw((name, at, turn = 0) => g.at(at, turn, () => { props.put(g, name); })); return [props.mesh(g)]; } catch (e) { console.warn('the roofs stand without some of their things:', e); return []; }
}

/** what stands on the roofs: its name, where, how it is turned, and half its size and its height for his feet */
const HOUSEHOLD: readonly (readonly [HomesName, number, number, number, number, number, number, number])[] = [
  ['pigeon-house', -9.6, TOPS.w1, 5.4, 90, 0.5, 0.85, 1.1], ['water-tank', -10.5, TOPS.w4, 22, 90, 0.6, 1.1, 1.5], ['water-tank', 10.4, TOPS.e4, 27, -90, 0.6, 1.1, 1.5], ['aerial', -9.9, TOPS.w2, 9, 60, 0.2, 0.2, 1.7], ['aerial', 9.6, TOPS.e6, 44.6, 20, 0.2, 0.2, 1.7],
  ['sofa', -9.9, TOPS.w5, 30.6, 80, 0.5, 1.1, 0.8], ['bird-cages', 10.5, TOPS.e1, 4.2, -60, 0.4, 0.45, 1.6], ['aerial', -3.2, TOPS.theatre, -8.9, 0, 0.2, 0.2, 1.7],
];
const PLANT: readonly (readonly [RoofName, number, number, number, number, number, number, number])[] = [
  ['stair-house', -9.4, TOPS.w3, 18.5, 90, 1.68, 1.65, 2.9], ['stair-house', 9.4, TOPS.e2, 11, -90, 1.68, 1.65, 2.9], ['tank', -9.8, TOPS.w6, 38.6, 90, 0.65, 0.75, 1.8], ['cistern', 10.4, TOPS.e5, 28.9, 0, 0.5, 0.5, 1.4], ['chimney', 10.4, TOPS.e6, 37.2, 0, 0.5, 0.45, 1.4],
  ['vent-cowl', 7.6, TOPS.e4, 21.6, -90, 0.3, 0.55, 0.8], ['turbine', -7.6, TOPS.w4, 27.2, 0, 0.33, 0.33, 1.1], ['turbine', -5.6, TOPS.w4, 21.2, 0, 0.33, 0.33, 1.1], ['duct-bend', -8.4, TOPS.w3, 14.4, 0, 1.2, 0.35, 1.2], ['chimney', -9.8, TOPS.w2, 12.3, 0, 0.5, 0.45, 1.4], ['cistern', 2.8, TOPS.end, 51.9, 0, 0.5, 0.5, 1.4],
];

/** iron on the edge of a roof, with a red rag: here the hook holds */
function iron(s: Set4, x: number, y: number, z: number, side: 1 | -1): void {
  const { shape } = s; shape.tube([[x + side * 0.35, y - 0.55, z], [x + side * 0.1, y - 0.05, z], [x - side * 0.12, y, z]], 0.032, IRON, 7, true);
  shape.tube(Array.from({ length: 13 }, (_, i): V3 => [x - side * 0.12, y - 0.13 + Math.cos(i * PI / 6) * 0.13, z + Math.sin(i * PI / 6) * 0.13]), 0.022, IRON, 6); shape.quad([x, y - 0.75, z - 0.08], [x, y - 0.75, z + 0.1], [x, y - 0.03, z + 0.13], [x, y - 0.03, z - 0.12], RAG); shape.quad([x, y - 0.75, z + 0.1], [x, y - 0.75, z - 0.08], [x, y - 0.03, z - 0.12], [x, y - 0.03, z + 0.13], RAG);
}
/** four legs with their braces, from one height to another */
function legs(s: Set4, x: number, z: number, half: number, y0: number, y1: number, thick = 0.07): void {
  const { shape } = s, sides = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, n = Math.max(1, Math.round((y1 - y0) / 2.4)), h = (y1 - y0) / n;
  for (const [a, b] of sides) s.box(x + a * half - thick, x + a * half + thick, y0, y1, z + b * half - thick, z + b * half + thick, STEEL);
  sides.forEach(([a, b], i) => { const [c, d] = sides[(i + 1) % 4]!; for (let k = 0; k < n; k++) { const lo = y0 + k * h, hi = lo + h; shape.tube([[x + a * half, lo, z + b * half], [x + c * half, hi, z + d * half]], 0.022, IRON, 5); shape.tube([[x + c * half, lo, z + d * half], [x + a * half, hi, z + b * half]], 0.022, IRON, 5); shape.tube([[x + a * half, hi - 0.03, z + b * half], [x + c * half, hi - 0.03, z + d * half]], 0.035, STEEL, 6); } });
}
/** a floor of planks: half its width each way */
function deck(s: Set4, x: number, y: number, z: number, hx: number, hz: number): void {
  s.box(x - hx, x + hx, y - 0.14, y, z - hz, z + hz, PLANK, { tone: 'floor', unseen: true }); const n = Math.max(2, Math.round(hx * 2 / 0.24)), w = hx * 2 / n;
  for (let i = 0; i < n; i++) s.shape.box([x - hx + i * w + 0.008, y - 0.05, z - hz], [x - hx + (i + 1) * w - 0.008, y - (i % 3) * 0.006, z + hz], PLANK, { bevel: 0.008, shift: i }); for (const a of [-0.8, 0.8]) s.shape.box([x - hx, y - 0.14, z + a * hz - 0.05], [x + hx, y - 0.05, z + a * hz + 0.05], STEEL);
}

function tower(s: Set4, holds: HoldFace[]): void {
  const { x, z, half, a, b, top, tank, arm } = TOWER, y0 = TOPS.theatre, front = z + half, { shape } = s;
  legs(s, x, z, half - 0.1, y0, a - 0.14, 0.09); deck(s, x, a, z, half, half);
  // up to the first floor by the pipes on its front, over tin
  s.box(x - 0.75, x + 0.75, y0, a, front - 0.12, front, TIN); gripPipes(shape, { id: 'tower', x, z: front, half: 0.6, y0: y0 + 0.1, y1: a }); holds.push({ id: 'tower', x, z: front, nx: 0, nz: 1, half: 0.6, y0, y1: a });
  // (nothing goes up from here: out on the arm, and the hook has the second floor's edge before it)
  s.box(x + half, arm, a - 0.12, a, z - 0.16, z + 0.16, STEEL, { tone: 'floor' }); deck(s, arm, a, z, 0.5, 0.5); shape.tube([[x + half - 0.1, a + 2.4, z], [arm, a + 0.05, z + 0.45]], 0.014, IRON, 5); shape.tube([[x + half - 0.1, a - 2.4, z], [arm - 1.6, a - 0.1, z]], 0.04, STEEL, 6);
  legs(s, x, z, 1.5, a, b - 0.14, 0.07); deck(s, x, b, z, half - 0.2, half - 0.2); iron(s, x + half - 0.15, b + 0.55, z, -1);
  // the tank: staves and hoops, and a lid to stand on
  s.box(x - tank, x + tank, b, top, z - tank, z + tank, TANK, { unseen: true, tone: 'floor' }); const ring = (y: number, r: number): V3[] => Array.from({ length: 25 }, (_, i) => [x + Math.cos(i * PI / 12) * r, y, z + Math.sin(i * PI / 12) * r]);
  shape.tube([[x, b, z], [x, top - 0.06, z]], tank + 0.12, TANK, 24, true); shape.tube([[x, top - 0.07, z], [x, top, z]], tank + 0.22, TIN, 24, true); for (let y = b + 0.35; y < top - 0.2; y += 0.55) shape.tube(ring(y, tank + 0.13), 0.022, IRON, 5);
  s.lamp([x - 0.9, top + 2.6, z - 0.9], RED, 30, 16); shape.tube([[x - 0.9, top, z - 0.9], [x - 0.9, top + 2.5, z - 0.9]], 0.03, IRON, 6); s.lamp([x + 1.7, a + 2.1, z + 1.7], WARM, 16, 9); s.lamp([arm, a + 1.3, z - 0.45], WARM, 12, 7); shape.tube([[arm, a, z - 0.45], [arm, a + 1.2, z - 0.45]], 0.02, IRON, 5);
}
function mast(s: Set4): void {
  const { x, z, y, half } = MAST, y0 = TOPS.e3; legs(s, x, z, 0.55, y0, y - 0.14, 0.06); deck(s, x, y, z, half, half); s.lamp([x + 0.9, y + 1.7, z + 0.9], WARM, 20, 11); s.shape.tube([[x + 0.9, y, z + 0.9], [x + 0.9, y + 1.6, z + 0.9]], 0.025, IRON, 5);
  // (a ladder that ends after two metres: whoever comes on foot sees that this is no way)
  for (const a of [-0.2, 0.2]) s.shape.tube([[x + a, y0, z - 0.64], [x + a, y0 + 2 + a, z - 0.64]], 0.02, IRON, 5); for (let k = 0.3; k < 1.8; k += 0.3) s.shape.tube([[x - 0.2, y0 + k, z - 0.64], [x + 0.2, y0 + k, z - 0.64]], 0.014, IRON, 5);
}
function raft(s: Set4): void {
  const { x, y, z, half } = RAFT, { shape } = s; s.box(x - half, x + half, y - 0.1, y, z - half, z + half, BAMBOO, { tone: 'floor', unseen: true });
  for (let i = 0; i < 17; i++) { const q = x - half + 0.06 + i * (half * 2 - 0.12) / 16; shape.tube([[q, y - 0.045, z - half - 0.12 * (i % 3) * 0.6], [q, y - 0.045, z + half + 0.1 * ((i + 1) % 3)]], 0.045 + 0.004 * (i % 4), BAMBOO, 7, true); } for (const q of [-0.8, 0, 0.8]) shape.tube([[x - half - 0.1, y - 0.12, z + q], [x + half + 0.1, y - 0.12, z + q]], 0.04, BAMBOO, 7, true);
  for (const a of [-1, 1]) for (const b of [-1, 1]) shape.tube([[x + a * half, y - 0.08, z + b * half], [x + a * W, a < 0 ? TOPS.w4 - 0.1 : TOPS.e4 - 0.1, z + b * 1.9]], 0.016, ROPE, 5);
  shape.tube([[x - half, y, z - half], [x - half, y + 1.25, z - half]], 0.022, BAMBOO, 5); s.lamp([x - half, y + 1.35, z - half], WARM, 14, 8);
}
/** planks from roof to roof, and a crate before each end */
function planks(s: Set4): void {
  const { z, half, from: [x0, y0], to: [x1, y1] } = PLANKS, n = 16, { shape } = s;
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y = y0 + (y1 - y0) * (a + b) / 2; s.box(x0 + (x1 - x0) * a, x0 + (x1 - x0) * b, y - 0.12, y, z - half, z + half, PLANK, { tone: 'floor', unseen: true }); }
  for (const q of [-0.28, 0, 0.28]) shape.quad([x0, y0, z + q + 0.13], [x1, y1, z + q + 0.13], [x1, y1, z + q - 0.13], [x0, y0, z + q - 0.13], PLANK, { u0: q * 7 }); for (const q of [-0.41, 0.41]) shape.quad(...(q > 0 ? [[x0, y0 - 0.07, z + q], [x1, y1 - 0.07, z + q], [x1, y1, z + q], [x0, y0, z + q]] : [[x1, y1 - 0.07, z + q], [x0, y0 - 0.07, z + q], [x0, y0, z + q], [x1, y1, z + q]]) as [V3, V3, V3, V3], PLANK);
  shape.quad([x0, y0 - 0.07, z - 0.41], [x1, y1 - 0.07, z - 0.41], [x1, y1 - 0.07, z + 0.41], [x0, y0 - 0.07, z + 0.41], PLANK);
  for (const [x, y] of [[-5.05, TOPS.w5], [5.05, TOPS.e5]] as const) s.box(x - 0.3, x + 0.3, y, y + 0.34, z - 0.4, z + 0.4, PLANK, { bevel: 0.015, tone: 'floor' });
}
/** a strip of slab on the third house's back, over nothing */
function ledge(s: Set4): void { const { x, y, z } = LEDGE; s.box(x - 0.6, -BACK, y - 0.2, y, z - 1.6, z + 1.6, COPING, { tone: 'floor', bevel: 0.02 }); for (const a of [-1.2, 0, 1.2]) s.shape.tube([[-BACK, y - 1, z + a], [x - 0.4, y - 0.2, z + a]], 0.035, STEEL, 6); s.lamp([-BACK - 0.14, y + 1.5, z + 1.3], WARM, 11, 6); }

export const roofs: BuildPlace = () => over(false);
/** the same after mission 6: no theatre, and so no tower. What was to be found on it lies on the hill, and the mast's chest on the third house */
export const roofsFallen: BuildPlace = () => over(true);
/** A place that lies under the hill now is on top of it: whoever is put there would be stuck in it */
const lifted = (m: Mark): Mark => { const { x, y, z } = m.at, top = z < HEAP.back ? HEAP.top : heapAt(z) + 0.02; return z < HEAP.out && y < top ? { ...m, at: { x, y: top, z: Math.max(z, HEAP.end + 1) } } : m; };
async function over(down: boolean): Promise<PlaceParts> {
  const { roofs: tops, hung, ...street } = await stairOf(down ? FALLEN : PLAN), look = street.look!, green = look.green as Green, cloth = look.cloth as Green, s = new Set4(), holds: HoldFace[] = [], anchors: Anchor[] = [], solids: Solid[] = [...houses(tops)];
  // the mission's two walls and the end of its street go, and the theatre's front is no higher than one sees it
  const kept = street.ground.solids.filter((b) => !(b.hy > 5 && Math.abs(b.x) > W && Math.abs(b.z - 23.5) < 0.1) && !(Math.abs(b.z - 47.4) < 0.1 && b.hy > 5)).map((b) => (!down && b.y + b.hy > 11.9 ? block(b.x - b.hx, b.x + b.hx, b.y - b.hy, TOPS.theatre, b.z - b.hz, b.z + b.hz) : b));
  for (const a of [-1, 1]) solids.push(block(a < 0 ? -6.4 : W, a < 0 ? -W : 6.4, foot.y - 1, foot.y + 3.4, 45.98, 47)); // (the gap beside the last house)
  // the canopy over the door, and what hangs on the houses and carries a man
  if (!down) solids.push(block(-3.1, 3.1, 3.72, 3.9, 0, 2.5, 'floor'), block(-3.16, 3.16, 3.6, 4.12, 2.42, 2.56));
  for (const q of hung) {
    const r: Roof = { front: '', at: q.at, turn: q.turn, wide: 0, deep: 0, y: q.at[1], edge: 0, shed: null }, w = (q.ask.wide ?? 2.6) / 2, y = q.at[1];
    if (q.part === 'balcony') solids.push(along(r, -w, w, y - 0.18, y, 0, 1.05, 'floor'), along(r, -w, w, y, y + 1, 1, 1.05), along(r, -w, -w + 0.05, y, y + 1, 0, 1.05), along(r, w - 0.05, w, y, y + 1, 0, 1.05));
    if (q.part === 'cistern') solids.push(along(r, -0.65, 0.65, y, y + 1.8, -0.65, 0.65, 'floor'));
  }

  // ---- the ways up. Every iron has its landing 1 m behind the edge
  const hook = (id: string, x: number, top: number, z: number, side: 1 | -1): void => { const edge = tops.find((r) => Math.abs(r.y - top) < 0.02)?.edge ?? 0.6, y = top + edge + 0.55; iron(s, x, y, z, side); anchors.push({ id: `roof-${id}`, x, y, z, land: { x: x + side * 1.05, y: top, z } }); };
  hook('e5', W, TOPS.e5, 34.6, 1); hook('w6', -W, TOPS.w6, 38.4, -1); hook('w3', -W, TOPS.w3, 16.4, -1); hook('e1', W, TOPS.e1, 5, 1);
  if (!down) anchors.push({ id: 'roof-tower', x: TOWER.x + TOWER.half - 0.15, y: TOWER.b + 0.55, z: TOWER.z, land: { x: TOWER.x + TOWER.half - 0.6, y: TOWER.b, z: TOWER.z } });
  // the end house: its own pipes, from the street to the roof
  const END = { x: -0.55, z: 47, half: 0.34 }, last = tops.find((r) => Math.abs(r.y - 2.13) < 0.02)!, top = last.y + last.edge; s.shape.at([END.x, 0, END.z], 180, () => gripPipes(s.shape, { id: 'end', x: 0, z: 0.02, half: END.half, y0: foot.y + 0.1, y1: top }));
  holds.push({ id: 'end', x: END.x, z: END.z, nx: 0, nz: -1, half: END.half, y0: foot.y, y1: top });
  if (!down) tower(s, holds); mast(s); raft(s); planks(s); ledge(s);

  // ---- what people keep up there
  for (const r of tops) { const t = r.turn * PI / 180, at = (x: number, z: number): V3 => [r.at[0] + Math.cos(t) * x + Math.sin(t) * z, r.y, r.at[2] - Math.sin(t) * x + Math.cos(t) * z];
    s.shape.at([r.at[0], r.y, r.at[2]], r.turn, () => { s.shape.box([0.02, 0, -r.deep + 0.16], [r.wide - 0.02, 0.012, -0.22], TAR, { skip: 'yxXzZ' }); s.shape.box([0, 0, -r.deep], [r.wide, 0.42, -r.deep + 0.16], COPING, { bevel: 0.02 }); s.shape.box([-0.02, r.edge, -0.25], [r.wide + 0.02, r.edge + 0.05, 0.09], COPING, { bevel: 0.012 }); });
    // light to walk by: a lamp on a post at the back, paper lanterns from it to the front, a lit window in the shed, and over it all a little of the sky's
    const wide = r.wide > 4, post = at(r.wide * (wide ? 0.72 : 0.5), wide ? -5.6 : -r.deep + 0.6), [x, y, z] = post; s.shape.tube([[x, y, z], [x, y + 2.5, z]], 0.028, IRON, 6); s.lamp([x, y + 2.6, z], WARM, 42, 12);
    const near = at(wide ? 0.5 : r.wide - 0.3, -0.12); s.shape.tube([[near[0], y, near[2]], [near[0], y + 2.75, near[2]]], 0.024, IRON, 6); lanterns(s.shape, [near[0], y + 2.7, near[2]], [x, y + 2.45, z], { seed: Math.round(r.at[2] * 3), count: wide ? 6 : 4, lit: true });
    const mid = at(r.wide / 2, -r.deep / 2); s.shape.lamp({ at: [(near[0] + x) / 2, y + 2.1, (near[2] + z) / 2], colour: [1, 0.42, 0.18], power: 16, reach: 8, kind: 'lamp' }); s.shape.lamp({ at: [mid[0], y + 6.5, mid[2]], colour: [0.42, 0.56, 1], power: 60, reach: 13, kind: 'lamp' });
    if (r.shed) { const [a, b, high] = r.shed; s.shape.at([r.at[0], r.y, r.at[2]], r.turn, () => s.shape.at([(a + b) / 2, 0, -1.19], 0, () => pane(s.shape, { at: [0, Math.min(0.95, high - 1.05)], wide: Math.min(0.9, b - a - 0.5), tall: 0.8, lit: 0.8, room: 5, sill: true, cage: true }))); const l = at((a + b) / 2, -0.75); s.shape.lamp({ at: [l[0], y + 1.4, l[2]], colour: WARM, power: 14, reach: 6, kind: 'room' }); } }
  for (const [x, y, z, k] of [[-5, TOPS.w5, 29.8, 0.6], [-5, TOPS.w5, 31, 0.45], [-5, TOPS.w4, 24, 0.5], [5, TOPS.e4, 23.4, 0.6], [5.1, TOPS.e4, 24.6, 0.4], [-10.8, TOPS.w3, 15.6, 0.7], [5, TOPS.e2, 9.4, 0.5], [-5, TOPS.w1, 4, 0.55], [10.8, TOPS.e6, 39.2, 0.7], [5, TOPS.e6, 40.4, 0.5], [-10.8, TOPS.w2, 8.8, 0.6], [4, TOPS.theatre, -0.7, 0.5], [0.4, TOPS.theatre, -0.7, 0.4]] as const) if (!down || y !== TOPS.theatre) s.shape.at([x, y, z], x * 40, () => green.at([x, y, z], x * 40, () => leafPot(green, s.shape, { seed: Math.round(Math.abs(z * 10)), size: k, near: 1 })));
  for (const [x, y, z0, z1, seed] of [[9.4, TOPS.e5, 29.6, 34.9, 4], [10.3, TOPS.e5, 29.6, 34.9, 9], [-7.4, TOPS.w4, 21.4, 26.6, 6], [8, TOPS.e4, 22.6, 27.4, 11]] as const) { for (const z of [z0, z1]) { s.shape.tube([[x, y, z], [x, y + 2.25, z]], 0.03, IRON, 7, true); solids.push(block(x - 0.05, x + 0.05, y, y + 2.2, z - 0.05, z + 0.05)); } line(cloth, s.shape, [x, y + 2.2, z0], [x, y + 2.2, z1], { seed, near: 1 }); }
  for (const [, x, y, z, , hx, hz, high] of [...HOUSEHOLD, ...PLANT]) if (!down || y !== TOPS.theatre) solids.push(block(x - hx, x + hx, y, y + high, z - hz, z + hz));
  const props = (await Promise.all([from<HomesName>(openHomes, (put) => { for (const [name, x, y, z, turn] of HOUSEHOLD) if (!down || y !== TOPS.theatre) put(name, [x, y, z], turn); for (const [x, y, z, t] of [[-8.6, TOPS.w1, 6.6, 40], [-8.2, TOPS.w1, 4.7, 150], [-9, TOPS.w1, 7.2, 260], [TOWER.x + 1.6, TOWER.b, TOWER.z - 1.5, 30], [TOWER.x - 1.7, TOWER.b, TOWER.z + 1.2, 200]] as const) if (!down || y !== TOWER.b) put('pigeon', [x, y + 0.012, z], t); }), from<RoofName>(openRoofs, (put) => { for (const [name, x, y, z, turn] of PLANT) put(name, [x, y, z], turn); })])).flat();

  const at = (x: number, y: number, z: number, facing = 0): Mark => ({ at: { x, y: y + 0.02, z }, facing }), hill = (x: number, z: number): Mark => at(x, z < HEAP.back ? HEAP.top : heapAt(z), z);
  return {
    ...street, things: [...street.things ?? [], ...props], look: { ...look, shapes: { ...look.shapes, roofs: s.shape } }, solids: [...street.solids, ...s.light], lamps: [...street.lamps, ...s.shape.lamps],
    ground: { ...street.ground, solids: [...kept, ...solids, ...s.solids], anchors, catches: { ...street.ground.catches, holds } },
    marks: {
      ...(down ? Object.fromEntries(Object.entries(street.marks).map(([name, m]) => [name, lifted(m)])) : street.marks),
      'view laundry': at(5.6, TOPS.e6, 37, 0), 'view theatre': at(3.6, TOPS.theatre, -1.1, 0), 'view tower': at(TOWER.x + 0.6, TOWER.top, TOWER.z + 0.5, 0),
      'find laundry': at(9.9, TOPS.e5, 32.2, -PI / 2), 'find canopy': at(-2.3, 3.9, 0.7, 0), 'find balcony': at(-3.95, 1.56, 13.95, PI / 2), 'find raft': at(0.45, RAFT.y, RAFT.z + 0.4, 0), 'find end': at(4.7, TOPS.end, 51.9, PI), 'find ledge': at(-11.85, LEDGE.y, LEDGE.z - 1.1, 0),
      'find mast': at(MAST.x, MAST.y, MAST.z, -PI / 2), 'find shed': at(7, TOPS.e3 + 2.2, 17.8, -PI / 2), 'find pigeons': at(-10.4, TOPS.w1, 6.9, PI / 2), 'find wing': at(6.4, TOPS.theatre - 0.52, -8.6, 0), 'find arm': at(TOWER.arm + 0.1, TOWER.a, TOWER.z, -PI / 2), 'find crown': at(TOWER.x - 0.45, TOWER.top, TOWER.z - 0.1, 0),
      'find cartons': down ? at(3.85, middle.y, 15.4, -PI / 2) : at(-3.85, middle.y, 18.1, PI / 2),
      ...(down ? { 'view theatre': hill(0, -9.5), 'view tower': at(-9.4, TOPS.w0, 1.7, 0), 'find canopy': hill(2.4, 4.2), 'find wing': hill(7.6, -6.5), 'find arm': hill(-8, -3.4), 'find crown': hill(-1.2, -12), 'find mast': at(6.2, TOPS.e2, 10.4, -PI / 2) } : {}),
    },
  };
}
