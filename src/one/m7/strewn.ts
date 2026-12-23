// What makes the hill a house that came down, and not a hill of slabs: broken floors with their iron out, walls with somebody's paper still on them, rubble in
// every joint, and the things of the flats one knew. Only to look at: nothing here stops anybody, so nothing lies where he has to go (`clear`).
import { Matrix4, type Object3D, Quaternion, Vector3 } from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { heapTop } from '../../fall/red-door/heap';
import { HOMES, openHomes, type HomesName } from '../../look/catalogue/red-door';
import { Green } from '../../look/green/green';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted } from '../../look/terrace/furnish';

/** the ways and places where people stand, x and z from and to: nothing lies in them */
const KEPT: readonly (readonly [number, number, number, number])[] = [[3.7, 6.3, -4, 19], [0.4, 4.4, 9.4, 12.2], [5.2, 10.6, 3.6, 11.8], [-1, 6, -3.4, -0.6]];
const clear = (x: number, z: number, room: number): boolean => KEPT.every(([x0, x1, z0, z1]) => x < x0 - room || x > x1 + room || z < z0 - room || z > z1 + room);
const UP = new Vector3(0, 1, 0);
/** how the hill leans there, for a thing that is turned by so many degrees first: it lies on it */
function lies(x: number, z: number, turn: number, more = 0, seed = 0): Quaternion {
  const h = (a: number, b: number): number => heapTop(a, b) ?? 0, n = new Vector3((h(x - 0.5, z) - h(x + 0.5, z)), 1, (h(x, z - 0.5) - h(x, z + 0.5))).normalize(), yaw = new Quaternion().setFromAxisAngle(UP, (turn * Math.PI) / 180);
  if (more) n.add(new Vector3((hash2(seed, 91) - 0.5) * more, 0, (hash2(seed, 92) - 0.5) * more)).normalize();
  return yaw.clone().invert().multiply(new Quaternion().setFromUnitVectors(UP, n)).multiply(yaw);
}

const C: Paint = { scan: 'concrete-stained', tint: [0.95, 0.84, 0.72], grime: 0.9 }, D: Paint = { scan: 'concrete-dark', tint: [1.1, 1.05, 1], grime: 0.9 }, RUST: Paint = { scan: 'metal-flaking', tint: [0.6, 0.36, 0.26], grime: 0.7 }, B: Paint = { scan: 'tile-brown', tint: [1.1, 0.62, 0.48], grime: 0.8 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.72, 0.5, 0.36], grime: 0.8 };
/** what was on their walls and floors */
const SKINS: readonly Paint[] = ([['plaster-pink', 1.5, 0.95, 0.85], ['plaster-teal', 0.75, 1.35, 1.15], ['tile-white', 1.15, 1.12, 0.95], ['plaster-mossy', 1.35, 1.3, 0.8], ['plaster-pink', 1.35, 0.5, 0.4], ['plaster-teal', 0.6, 0.95, 1.4], ['tile-mosaic', 1.2, 1.1, 1]] as const).map(([scan, a, b, c]) => ({ scan, tint: [a, b, c], grime: 0.55 }));

/** a piece of a floor or a wall, w by d (m): its edge broken off in teeth, what was on it on top, and its iron out on one side */
function plate(s: Shape, at: V3, turn: number, lean: Quaternion, w: number, d: number, thick: number, top: Paint, iron: number, seed: number): void {
  s.at(at, turn, () => {
    const n = Math.max(4, Math.round(w / 0.22)); for (let k = 0; k < n; k++) {
      const x0 = -w / 2 + (k * w) / n, a = hash2(seed, k) ** 2 * 0.3 * d, b = hash2(seed + 7, k) ** 2 * 0.3 * d, bare = 0.03 + 0.1 * hash2(seed + 3, k);
      s.box([x0, -thick, -d / 2 + a], [x0 + w / n, 0, d / 2 - b], k % 3 ? C : D); if (-d / 2 + a + bare < d / 2 - b - bare) s.box([x0, 0, -d / 2 + a + bare], [x0 + w / n, 0.014, d / 2 - b - bare], top, { skip: 'y' });
    }
    for (let i = 0; i < iron; i++) { const x = -w / 2 + ((i + 0.5) * w) / iron, out = 0.2 + 0.55 * hash2(seed + 11, i), up = (hash2(seed + 13, i) - 0.3) * 0.7 * out, z = d / 2 - 0.3 * d; s.tube([[x, -thick / 2, z], [x + 0.02, -thick / 2, d / 2 + 0.05], [x + 0.06 * (i % 2 ? 1 : -1), -thick / 2 + up * 0.4, d / 2 + out * 0.6], [x + 0.12 * (hash2(seed + 17, i) - 0.5), -thick / 2 + up, d / 2 + out]], 0.011, RUST, 5); }
  }, lean);
}

/** all that is broken, into the place's own shape */
export function broken(s: Shape): void {
  // the big ones: they stand out of the hill at every angle
  for (let n = 0, i = 0; n < 74 && i < 400; i++) {
    const x = (hash2(i, 201) - 0.5) * 30, z = 15.4 - 21 * hash2(i, 202), y = heapTop(x, z), w = 0.8 + 1.6 * hash2(i, 203), d = 0.6 + 1.1 * hash2(i, 204); if (y === null || y < 0.4 || !clear(x, z, 0.5 * Math.max(w, d))) continue; n++;
    const turn = 360 * hash2(i, 205), skin = hash2(i, 206); plate(s, [x, y + 0.12 + 0.12 * hash2(i, 207), z], turn, lies(x, z, turn, 0.5 + 1.3 * hash2(i, 208) ** 2, i), w, d, 0.1 + 0.08 * hash2(i, 209), skin < 0.68 ? SKINS[Math.floor(skin * 10.2) % SKINS.length] : skin < 0.84 ? B : C, 2 + Math.floor(4 * hash2(i, 210)), i);
  }
  // rubble, most of it at the foot and in the joints, down to the size of a fist
  for (let i = 0; i < 1100; i++) {
    const foot = i % 4 === 0, x = (hash2(i, 221) - 0.5) * (foot ? 34 : 30), z = foot ? 15.6 + 1.9 * hash2(i, 222) ** 1.6 : 15.8 - 21 * hash2(i, 222), y = heapTop(x, z) ?? (foot ? 0 : null); if (y === null || !clear(x, z, 0.1)) continue;
    const r = 0.035 + 0.17 * hash2(i, 223) ** 3, p = hash2(i, 224); s.at([x, y + r * 0.4, z], 360 * hash2(i, 225), () => s.box([-r * 1.3, -r * 0.7, -r], [r * 1.3, r * 0.7, r], p < 0.4 ? C : p < 0.66 ? D : p < 0.9 ? B : SKINS[i % SKINS.length]), new Quaternion().setFromAxisAngle(new Vector3(hash2(i, 226) - 0.5, 0.2, hash2(i, 227) - 0.5).normalize(), 2.4 * hash2(i, 228)));
  }
  // joists and boards, and the iron of pillars: a bundle of bars, bent over
  for (let i = 0; i < 34; i++) { const x = (hash2(i, 241) - 0.5) * 28, z = 14.6 - 19 * hash2(i, 242), y = heapTop(x, z); if (y === null || y < 0.4 || !clear(x, z, 1.3)) continue; const turn = 360 * hash2(i, 243), l = 0.7 + 1.1 * hash2(i, 244); s.at([x, y + 0.12, z], turn, () => s.box([-l, -0.05, -0.07], [l, 0.05, 0.07], WOOD, { shift: i }), lies(x, z, turn, 0.9, i)); }
  for (let i = 0; i < 16; i++) { const x = (hash2(i, 251) - 0.5) * 26, z = 13 - 16 * hash2(i, 252), y = heapTop(x, z); if (y === null || y < 1 || !clear(x, z, 0.7)) continue; const b = 6.28 * hash2(i, 253), h = 0.6 + 0.9 * hash2(i, 254); for (let k = 0; k < 4; k++) { const ox = 0.11 * (k % 2 ? 1 : -1), oz = 0.11 * (k > 1 ? 1 : -1), far = 0.3 + 0.5 * hash2(i, 255 + k); s.tube([[x + ox, y - 0.2, z + oz], [x + ox, y + h * 0.5, z + oz], [x + ox + Math.cos(b) * far * 0.4, y + h * (0.85 + 0.1 * k), z + oz + Math.sin(b) * far * 0.4], [x + ox + Math.cos(b) * far, y + h * (0.9 + 0.12 * k), z + oz + Math.sin(b) * far]], 0.013, RUST, 5); } }
  slippers(s);
}

/** one pair of slippers, side by side on a broken floor by the way up, as they stood before a door; and a shoe by itself further down */
function slippers(s: Shape): void {
  const RUBBER: Paint = { scan: 'plain', tint: [0.75, 0.16, 0.2] }, SOLE: Paint = { scan: 'plain', tint: [0.85, 0.8, 0.7] };
  const one = (x: number, z: number, turn: number, size = 1): void => { const y = (heapTop(x, z) ?? 0) + 0.06; s.at([x, y, z], turn, () => { s.box([-0.045 * size, 0, -0.125 * size], [0.045 * size, 0.022 * size, 0.125 * size], SOLE, { bevel: 0.01 }); s.tube([[-0.05 * size, 0.012, -0.03 * size], [-0.03 * size, 0.055 * size, -0.05 * size], [0.03 * size, 0.055 * size, -0.05 * size], [0.05 * size, 0.012, -0.03 * size]], 0.014 * size, RUBBER, 6); }, lies(x, z, turn)); };
  one(3.42, 13.1, 14); one(3.3, 13.12, 8); one(6.75, 14.4, 130, 0.62);
}

/** Things from flats one knew: what it is, where (x, z), how it is turned, and how it lies: 'on' its feet along the slope, on its 'side', on its 'back', or head down */
type Lies = 'on' | 'side' | 'back' | 'over';
const HOME: readonly (readonly [HomesName, number, number, number, Lies])[] = [
  // by the way up, where he passes them
  ['rice-cooker', 6.75, 13.2, 40, 'side'], ['front-door', 2.3, 14.2, 24, 'back'], ['quilt', 7.4, 15.3, 70, 'on'], ['wood-stool', 3.1, 15.7, 200, 'over'], ['newspapers', 6.7, 16, 15, 'on'], ['alarm-clock', 3.25, 12.6, 160, 'on'],
  // over the face of it
  ['wardrobe', -3.4, 11.4, 65, 'back'], ['sofa', 10.6, 13.4, 205, 'back'], ['bunk-bed', -7.2, 9.6, 30, 'side'], ['cabinet', 12.4, 9.8, 120, 'side'], ['front-door', -6.2, 13.6, 100, 'back'], ['front-door', 11.9, 5.4, 60, 'back'], ['ceiling-airer', -1.7, 13.9, 80, 'on'], ['stove', -4.9, 14.8, 20, 'over'],
  ['fan', -2.2, 15.4, 130, 'side'], ['radio', 9.1, 14.9, 300, 'side'], ['enamel-lamp', 8.3, 13.1, 0, 'side'], ['rice-cooker', -8.6, 13.1, 10, 'over'], ['quilt', -5.1, 10.2, 160, 'on'], ['quilt', 11.3, 11.6, 20, 'on'], ['quilt', -10.4, 11.6, 95, 'on'], ['wood-stool', -9.2, 14.7, 45, 'side'], ['wood-stool', 13.2, 13.3, 70, 'over'], ['house-chest', -0.8, 8.9, 35, 'side'],
  ['square-table', -9.9, 8.1, 15, 'over'], ['camp-bed', 13.1, 7.2, 40, 'side'], ['newspapers', -1.4, 12.4, 70, 'on'], ['newspapers', 9.7, 15.8, 40, 'on'], ['newspapers', -7.6, 15.4, 110, 'on'], ['bird-cages', -11.6, 9.6, 70, 'side'], ['wardrobe', 7.6, 1.6, 140, 'side'], ['sofa', -4.2, 5.4, 10, 'over'],
];
/** how far under its own zero a thing reaches once it is turned so: it stands with the middle of its foot there */
function lowest(name: HomesName, roll: Quaternion): number {
  const [w, h, d] = HOMES[name].size as unknown as V3; let y = Infinity;
  for (const a of [-w / 2, w / 2]) for (const b of [0, h]) for (const c of [-d / 2, d / 2]) y = Math.min(y, new Vector3(a, b, c).applyQuaternion(roll).y);
  return y;
}
export async function things(): Promise<Object3D[]> {
  if (!painted()) return []; const props = await openHomes(), g = new Green(), X = new Vector3(1, 0, 0), HALF = Math.PI / 2;
  for (const [name, x, z, turn, how] of HOME) {
    const y = heapTop(x, z); if (y === null) continue; const roll = new Quaternion(); if (how === 'side') roll.setFromAxisAngle(new Vector3(0, 0, 1), HALF); if (how === 'back') roll.setFromAxisAngle(X, -HALF); if (how === 'over') roll.setFromAxisAngle(X, Math.PI);
    // (a thing's own zero is its foot: laid down or turned over, it comes up again by as much as now lies under it)
    g.at([x, y, z], turn, () => { const under = lowest(name, roll); (g as unknown as { m: Matrix4 }).m.multiply(new Matrix4().makeTranslation(0, 0.04 - under, 0)).multiply(new Matrix4().makeRotationFromQuaternion(roll)); props.put(g, name, { dirt: 0.75 }); }, lies(x, z, turn, 0.25, Math.round(x * 10)));
  }
  const m = props.mesh(g); m.frustumCulled = false; return [m];
}
