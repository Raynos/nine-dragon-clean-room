// The long cell (missions/m16-m20.md, M17): eleven people who climbed up to tell the city, and have not seen the sun for ten months. Grey, thin, barefoot, in the
// clothes they were taken in, washed in a bucket until all of them were nearly the same colour. The cook is the first of them: she has kept her apron, and on its
// string a tag off a rice sack. The other ten are cut from what everybody wears (hero/garments.ts), each in another colour and worn through in another place.
import * as THREE from 'three/webgpu';
import { armholes, jumper, madeOf } from '../../hero/chest';
import { hairOf, type CutName } from '../../hero/cuts';
import { beltY, coatRing, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import type { BodyParams } from '../../hero/params';
import { lerp, ss } from '../../hero/rng';
import { tied } from '../../foes/bosses/lo-body';
import { hangs } from '../../foes/bosses/sung-body';
import type { Bearing } from '../bearing';
import { collarOf, elbow, type Dressed } from '../m12/folk';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), base = { bracers: null, scarf: null, hat: null, sword: false, hook: false, held: null } as const;
const DUST = hex(0x8d8980), GRIME = hex(0x3a3732), THREAD = hex(0xb9b2a0), HORN = hex(0x3a322b);
/** no shoes: they were taken from them at the door */
const BARE: Outfit['boots'] = { col: GRIME, top: 1.96, sole: 0, bare: true };

/** ten months on a floor: paler in patches where the cloth is worn thin, dark at the seat, the knees, the cuffs and the hem */
function lived(W: Wardrobe, much: number): void {
  const s = W.B.s, M = W.B.rig.m;
  for (const g of [W.gear, W.cloth]) for (let v = 0; v < g.col.length / 4; v++) {
    if (g.mat[v] !== MAT.cloth && g.mat[v] !== MAT.wool) continue; const x = g.pos[v * 3] / s, y = g.pos[v * 3 + 1] / s, z = g.pos[v * 3 + 2] / s;
    const thin = 0.4 * ss(0.35, 1, Math.sin(x * 17 + y * 9) * Math.sin(y * 13 - z * 15 + 1)), dirt = 0.55 * ss(0.2, 0.9, Math.sin(x * 23 - z * 11) * Math.sin(y * 19 + x * 7) + (0.75 * Math.exp(-(((y - M.kneeY / s) / 0.07) ** 2)) + 0.6 * Math.exp(-(((y - M.hipY / s) / 0.06) ** 2)) * (z < 0 ? 1 : 0.3)));
    for (let j = 0; j < 3; j++) g.col[v * 4 + j] = lerp(lerp(g.col[v * 4 + j], DUST[j], thin * much), GRIME[j], dirt * much);
  }
}

// ---------------------------------------------------------------- the cook
const SMOCK = hex(0x77807d), SMOCK_EDGE = hex(0x626b68), APRON = hex(0xaaa597), HEM = hex(0x8e887a), TROUSERS = hex(0x4a4a49), CORD = hex(0xa39a83);
/** the apron's string: twice round her, because she has grown thin, and knotted in front, where the tag hangs */
function string(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  for (const [d, k] of [[0.008, 1], [-0.011, -1]] as const) cord(g, Array.from({ length: 23 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return g.ringPoint(coatRing(B, yb + (d + 0.004 * k * Math.sin(a + 0.6)) * s), a, 0.0135 * s, V()); }), 0.0046 * s, MAT.cloth, CORD, skin, 5);
  const on = laid(W).waist(-0.42, yb, 0.02 * s); for (const [x, y] of [[0.028, 0.017], [-0.03, 0.014], [0.012, -0.085], [-0.014, -0.07]] as const) cord(g, [0, 0.35, 0.7, 1].map((u) => on(x * s * u, y * s * u - 0.006 * s * u * u, 0.004 * s * Math.sin(u * 3), V())), 0.004 * s, MAT.cloth, CORD, skin, 5);
}
const cook = (up: boolean): Dressed => ({
  seed: 1759, params: { sex: 1, age: 54, neck: 0.018, height: 1.57, build: -0.6, muscle: 0.3, shoulders: 1, skin: 0.32, pallor: 0.35, legRatio: -0.03, hands: 1.05 },
  outfit: {
    ...base, coat: { col: SMOCK, trim: SMOCK_EDGE, hem: 0.74, flare: 0.022, sleeve: up ? 1.02 : 1.8, wide: 1.15, sash: null, belt: null }, trousers: TROUSERS, legs: { end: 1.68, wide: 0.012 }, boots: BARE,
    hair: hairOf('knot', 0.35), apron: { col: APRON, edge: HEM },
  },
  fittings: (W) => { lived(W, 0.7); string(W); if (up) tied(W, CORD); },
});
export const COOK_BODY = cook(false);
/** after "they called us actors": her sleeves are tied up with a string that crosses behind her shoulders */
export const COOK_TIED = cook(true);

export interface CookThings {
  /** off a rice sack, on her apron string: sacking, a printed date, a red stamp. Its string's end is at the origin, it hangs down -y, its face is +z. Take it off her when she unties it */ tag: THREE.Group;
  /** back on the string */ hang(): void;
}
/** Once, after `create` */
export function cookThings(body: Hero): CookThings {
  const s = body.body.s, B = body.body, tag = new THREE.Group(); tag.name = 'tag'; const w = 0.052, h = 0.078, n = 6, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  const put = (x: number, y: number, z: number, k: number): number => { pos.push(x, y, z); c.set(k); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; }, quad = (x0: number, y0: number, x1: number, y1: number, z: number, k: number): void => { const a = put(x0, y0, z, k); put(x1, y0, z, k); put(x1, y1, z, k); put(x0, y1, z, k); idx.push(a, a + 1, a + 2, a, a + 2, a + 3); };
  // (sacking, a little bent; both sides the same)
  for (let i = 0; i <= n; i++) for (const x of [-w / 2, w / 2]) put(x + 0.0012 * Math.sin(i * 2.1), -0.03 - (i / n) * h, 0.003 * Math.sin((i / n) * 3), i % 2 ? 0xb39b6b : 0xaa9262);
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1, a, a + 3, a + 2, a, a + 1, a + 3); }
  const y = (v: number): number => -0.03 - v * h, z = 0.0046;
  // a blue band, three printed lines and the date in a row of strokes; over them the stamp, a red ring with a bar through it, put on crooked
  quad(-0.022, y(0.17), 0.022, y(0.08), z, 0x2c4a63); for (const [v, l] of [[0.27, 0.036], [0.35, 0.028]] as const) quad(-0.021, y(v + 0.025), -0.021 + l, y(v), z, 0x3a332a); for (let i = 0; i < 8; i++) if (i !== 4) quad(-0.021 + i * 0.0052, y(0.53), -0.0176 + i * 0.0052, y(0.44), z, 0x3a332a);
  for (let i = 0; i < 20; i++) { const p = (k: number, r: number): number => put(0.005 + r * Math.cos((k / 20) * Math.PI * 2), y(0.72) + r * Math.sin((k / 20) * Math.PI * 2), z + 0.0004, 0xa32a22), a = p(i, 0.0125), b = p(i + 1, 0.0125), d = p(i + 1, 0.0152), e = p(i, 0.0152); idx.push(a, d, b, a, e, d); }
  { const a = [[-0.011, -0.0042], [0.0125, 0.0012], [0.0115, 0.0056], [-0.012, 0.0002]].map(([x, d]) => put(0.005 + x, y(0.72) + d, z + 0.0005, 0xa32a22)); idx.push(a[0], a[1], a[2], a[0], a[2], a[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const sack = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.9 })), line = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.034, 5).translate(0, -0.016, 0), new THREE.MeshStandardNodeMaterial({ color: 0xc9bfa6, roughness: 0.9 }));
  for (const o of [sack, line]) { o.castShadow = o.receiveShadow = true; tag.add(o); } tag.scale.setScalar(s * 1.05);
  const hang = (): void => { const y0 = beltY(B) - 0.012 * s, a = -0.42, r = coatRing(B, y0), out = V(Math.sin(a), 0, Math.cos(a)); tag.position.set(Math.sin(a) * r.rx, y0, r.c.z + Math.cos(a) * r.rz).addScaledVector(out, 0.03 * s); tag.quaternion.setFromUnitVectors(V(0, 0, 1), out).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.1)); hangs(body, body.rig.id.hips, tag); };
  hang();
  return { tag, hang };
}

// ---------------------------------------------------------------- the ten
type Kind = 'shirt' | 'jacket' | 'jumper' | 'vest';
interface One { kind: Kind; /** how he stands while nobody speaks to him */ stands: Bearing | null; p: Partial<BodyParams>; col: number; under?: number; legs: number; end: number; wide?: number; sleeve: number; hem?: number; cut: CutName; grey: number; patch?: 'L' | 'R' | 'both'; worn: number }
// (no two backs alike: two are bent, two are drawn out thin, three had shoulders once and still have the bones, one keeps hold of a bad arm)
// (work blue, rust, bottle green, plum, mustard: what the riverside wears, and what ten months have left of it)
const TEN: readonly One[] = [
  { kind: 'jacket', stands: 'before', p: { sex: 0, age: 61, height: 1.7, build: -0.5, muscle: 0.25, skin: 0.36, stoop: 0.85, shoulders: 0.97 }, col: 0x5a6672, under: 0x8c8878, legs: 0x3d3f42, end: 1.8, sleeve: 1.76, cut: 'thin', grey: 0.9, patch: 'both', worn: 0.8 },
  { kind: 'shirt', stands: 'loose', p: { sex: 0, age: 33, height: 1.79, build: -0.3, muscle: 0.6, skin: 0.4, shoulders: 1.1, legRatio: 0.1 }, col: 0x7d776a, legs: 0x4a4640, end: 1.55, wide: 0.012, sleeve: 0.95, cut: 'back', grey: 0, worn: 0.9 },
  { kind: 'jumper', stands: 'nurses', p: { sex: 1, age: 28, height: 1.6, build: -0.65, muscle: 0.2, skin: 0.3 }, col: 0x6e4f45, legs: 0x3f4650, end: 1.7, sleeve: 1.84, cut: 'tail', grey: 0, patch: 'R', worn: 0.7 },
  { kind: 'vest', stands: 'folded', p: { sex: 0, age: 47, height: 1.64, build: -0.1, muscle: 0.55, skin: 0.44, shoulders: 1.08, legRatio: -0.3 }, col: 0x4c5a4d, under: 0x969081, legs: 0x46433c, end: 1.62, wide: 0.01, sleeve: 1.4, cut: 'side', grey: 0.3, worn: 0.8 },
  { kind: 'shirt', stands: null, p: { sex: 1, age: 66, height: 1.52, build: -0.3, muscle: 0.15, skin: 0.4, stoop: 1, legRatio: -0.15 }, col: 0x5d4d5a, legs: 0x38383c, end: 1.74, sleeve: 1.6, hem: 0.74, cut: 'knot', grey: 0.95, patch: 'L', worn: 0.6 },
  { kind: 'jacket', stands: null, p: { sex: 0, age: 24, height: 1.84, build: -0.95, muscle: 0.2, skin: 0.34, stoop: 0.35, shoulders: 0.95, legRatio: 0.35 }, col: 0x6d6a5c, under: 0x4d5458, legs: 0x4b5058, end: 1.72, sleeve: 1.62, cut: 'back', grey: 0, worn: 0.9 },
  { kind: 'jumper', stands: 'behind', p: { sex: 0, age: 55, height: 1.68, build: -0.05, muscle: 0.4, skin: 0.42, stoop: 0.3, shoulders: 1.09, legRatio: -0.2 }, col: 0x7a6a45, legs: 0x413d37, end: 1.8, sleeve: 1.5, cut: 'side', grey: 0.7, patch: 'both', worn: 0.8 },
  { kind: 'vest', stands: 'before', p: { sex: 1, age: 41, height: 1.61, build: -0.2, muscle: 0.35, skin: 0.35, shoulders: 1.03, legRatio: -0.25 }, col: 0x565266, under: 0x8a877c, legs: 0x4a463f, end: 1.58, wide: 0.014, sleeve: 1.1, cut: 'bob', grey: 0.15, worn: 0.7 },
  { kind: 'shirt', stands: 'folded', p: { sex: 0, age: 19, height: 1.71, build: -0.9, muscle: 0.15, skin: 0.38, stoop: 0.5, shoulders: 0.94, legRatio: 0.15 }, col: 0x66757c, legs: 0x54504a, end: 1.66, sleeve: 1.72, cut: 'side', grey: 0, patch: 'L', worn: 1 },
  { kind: 'jacket', stands: 'hip', p: { sex: 1, age: 36, height: 1.69, build: -0.55, muscle: 0.4, skin: 0.42, shoulders: 1.04, legRatio: 0.3 }, col: 0x50574a, under: 0x7e6a62, legs: 0x3c3b40, end: 1.68, sleeve: 1.8, cut: 'plait', grey: 0.05, worn: 0.8 },
];
const grey = (h: number): RGB => { const c = hex(h), l = 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2]; return c.map((v) => lerp(v, l, 0.45) * 1.15 + 0.008) as RGB; };
const dressed = (o: One, i: number): Dressed => {
  const col = grey(o.col), trim = dim(col, 0.75), under = o.under === undefined ? null : grey(o.under), knit = o.kind === 'jumper', vest = o.kind === 'vest';
  return {
    seed: 1760 + i * 7, params: { neck: 0.018, legRatio: 0.02 * Math.sin(i * 2.3), pallor: 0.35, hands: 1.03, face: { fat: -0.6, cheek: 0.3 }, ...o.p },
    outfit: {
      ...base, coat: { col, trim, ...(vest ? { sleeves: under!, cuffs: dim(under!, 0.9) } : {}), hem: o.hem ?? (knit ? 0.84 : 0.8), flare: 0.014, sleeve: o.sleeve, wide: 1.12, sash: null, belt: null },
      trousers: grey(o.legs), legs: { end: o.end, wide: o.wide ?? 0.008, ...(o.wide ? { roll: true } : {}) }, boots: BARE, hair: hairOf(o.cut, o.grey), ...(o.kind === 'jacket' ? { buttons: HORN } : {}),
    },
    fittings: (W) => {
      if (knit) { jumper(W, col, trim); madeOf(W, MAT.wool, col, trim); } if (vest) armholes(W, col, under!); if (under) collarOf(W, col, under);
      lived(W, o.worn); if (o.patch) for (const sd of o.patch === 'both' ? (['L', 'R'] as const) : [o.patch]) elbow(W, sd, sd === 'L' ? dim(DUST, 0.7) : THREAD, 0.025, knit ? MAT.wool : MAT.cloth);
    },
  };
};
/** the other ten, oldest and youngest among each other: `LONG_CELL[0]` stands beside the cook */
export const LONG_CELL: readonly Dressed[] = TEN.map(dressed);
/** how each of them stands, for `Standing.bears`: `LONG_BEARS[i]` belongs to `LONG_CELL[i]` */
export const LONG_BEARS: readonly (Bearing | null)[] = TEN.map((o) => o.stands);
