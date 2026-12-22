// The people on the company's lift (mission 7): Mr Gao, who plays the grandfather, with a beard that comes off and a birdcage; the woman in
// the green coat; the two of the film crew, one with a slate, one with a big camera on his shoulder. Their clothes are costumes: nothing on
// them is worn or mended. What they carry are meshes of their own, to be hung on a socket or a bone. Invented people, from numbers.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Place } from '../crowd/gorge';
import type { GangRole } from './gang';
import { beltY, type Outfit, type RGB, type Wardrobe } from './garments';
import { MAT, type Skin } from './geo';
import { cord, laid, pad } from './guard';
import type { CreateOptions, Hero } from './hero';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const GREY = hex(0x8b8f96), ASH = hex(0x5f636b), GREEN = hex(0x173f2b), MOSS = hex(0x0d2419), SLATE = hex(0x748a9c), CARGO = hex(0x454c56), PITCH = hex(0x17181b), PALE = hex(0xf2f6f6), BRASS = hex(0xb08637), CREAM = hex(0xd9cfb8), INK: RGB = [0.014, 0.012, 0.012], WHITE: RGB = [0.7, 0.69, 0.66];

/** cord knots along the gown's edge, which runs from his left collarbone to his right hip */
const knots = (col: RGB, n: number) => (W: Wardrobe): void => {
  const { B, gear: g } = W, s = B.s, { chest } = laid(W), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, top = B.rig.m.shY - 0.06 * s, low = beltY(B) + 0.05 * s;
  for (let i = 0; i < n; i++) { const u = i / (n - 1), on = chest((0.036 - 0.07 * u) * s, top + (low - top) * u, 0.004 * s, false, 0.1); cord(g, [-0.03, -0.01, 0.012].map((x) => on(x * s, 0, 0.004 * s, new THREE.Vector3())), 0.0042 * s, MAT.cloth, col, skin, 5); }
};
/** a coat's turned collar, its two sides falling to a small V, and three buttons under it */
const lapels = (col: RGB, button: RGB) => (W: Wardrobe): void => {
  const { B, gear: g } = W, s = B.s, { chest } = laid(W), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, y = B.rig.m.shY - 0.03 * s;
  // (the blouse that shows between them)
  pad(g, chest(0, y + 0.012 * s, 0.003 * s, false, 0.05), { w: 0.04 * s, h: 0.055 * s, n: 3, thick: 0.003 * s, mat: MAT.cloth, col: CREAM, skin, seg: 12, cut: (x, h) => [x * (0.62 + (h / (0.055 * s)) * 0.38), h] as const });
  for (const side of [-1, 1]) pad(g, chest(side * 0.043 * s, y, 0.007 * s, false, 0.05), { w: 0.027 * s, h: 0.07 * s, n: 5, thick: 0.006 * s, mat: MAT.cloth, col, skin, seg: 14, cut: (x, h) => [x + side * h * 0.42, h] as const });
  for (let i = 0; i < 3; i++) pad(g, chest(0.012 * s, y - (0.115 + i * 0.085) * s, 0.005 * s, false, 0.1), { w: 0.011 * s, h: 0.011 * s, n: 2, thick: 0.005 * s, mat: MAT.metal, col: button, skin, seg: 9 });
};
/** the company's pale band across the breast, and a pass on a cord */
const crewBand = (W: Wardrobe): void => {
  const { B, gear: g } = W, s = B.s, { chest } = laid(W), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  pad(g, chest(0, B.chestY + 0.02 * s, 0.005 * s), { w: 0.085 * s, h: 0.019 * s, n: 6, thick: 0.004 * s, mat: MAT.cloth, col: PALE, skin, seg: 10 });
  pad(g, chest(0.055 * s, B.chestY - 0.07 * s, 0.008 * s), { w: 0.024 * s, h: 0.034 * s, n: 6, thick: 0.003 * s, mat: MAT.cloth, col: CREAM, skin, seg: 8 });
};
const plain = (o: Pick<Outfit, 'coat' | 'trousers' | 'boots' | 'hair'> & Partial<Outfit>): Outfit => ({ bracers: null, scarf: null, hat: null, sword: false, hook: false, held: null, ...o });
export type Rider = GangRole & Pick<CreateOptions, 'fittings'>;
const SHOES = { col: PITCH, top: 1.8, sole: 0.022, polished: true };

/** the old gentleman: a scholar's long grey gown with a high collar. `GAO_OPEN` is he in the changing room, his collar down */
export const GAO: Rider = { seed: 1501, params: { sex: 0, age: 68, height: 1.7, build: -0.45, muscle: 0.1, skin: 0.3, legRatio: 0, face: { jawWidth: -0.3, chin: 0.1, cheek: 0.5, brow: 0.1, browTilt: -0.4, fat: -0.4, noseLen: 0.3, lidFold: 0.2 } },
  outfit: plain({ coat: { col: GREY, trim: GREY, hem: 0.16, flare: 0.05, sleeve: 1.95, wide: 0.7, collar: 0.012, pressed: true, sash: null, belt: null }, trousers: GREY, boots: SHOES, hair: { col: WHITE, style: 'short', cut: 'brushed' } }), fittings: knots(ASH, 6) };
export const GAO_OPEN: Rider = { ...GAO, outfit: { ...GAO.outfit, coat: { ...GAO.outfit.coat, collar: 0 } }, fittings: knots(ASH, 3) };
/** she weeps for joy at every bridge */
export const WOMAN_IN_GREEN: Rider = { seed: 1502, params: { sex: 1, age: 38, height: 1.62, build: -0.4, muscle: 0.15, skin: 0.26, legRatio: 0.15, face: { jawWidth: -0.3, chin: 0.1, cheek: 0.4, brow: -0.4, browTilt: -0.2, fat: -0.1, eyeSize: 0.3, lips: 0.3 } },
  outfit: plain({ coat: { col: GREEN, trim: GREEN, hem: 0.44, flare: 0.08, sleeve: 1.95, wide: 0.35, pressed: true, sash: null, belt: null }, trousers: hex(0x2a2c31), boots: SHOES, hair: { col: INK, style: 'bun' } }), fittings: lapels(MOSS, BRASS) };
const crew = (seed: number, params: GangRole['params'], cap: RGB): Rider => ({ seed, params, outfit: plain({ coat: { col: SLATE, trim: CARGO, hem: 0.9, flare: 0.01, sleeve: 1.93, wide: 0.45, pressed: true, sash: null, belt: null }, trousers: CARGO, boots: { col: PITCH, top: 1.8, sole: 0.026 }, hair: { col: INK, style: 'short' }, cap: { col: cap, band: PITCH, peak: PITCH } }), fittings: crewBand });
/** "Bridge. Look hopeful." */
export const SLATE_MAN = crew(1503, { sex: 0, age: 30, height: 1.74, build: -0.1, muscle: 0.3, skin: 0.34, legRatio: 0.1, face: { jawWidth: 0, chin: -0.1, brow: 0, browTilt: -0.3, fat: 0.2, lidFold: 0.1, noseLen: 0.2 } }, SLATE);
export const CAMERA_MAN = crew(1504, { sex: 0, age: 41, height: 1.8, build: 0.45, muscle: 0.6, skin: 0.4, legRatio: 0, face: { jawWidth: 0.6, chin: 0.2, brow: 0.4, browTilt: 0.2, fat: 0.4, noseWidth: 0.4 } }, CARGO);

// ---------------------------------------------------------------- the other thirty-eight

/** a coat, its trim, its trousers: clear colours that nobody has worn yet. In the street everybody is in brown and black */
const NEW: readonly (readonly [number, number, number])[] = [
  [0x3f6f9c, 0xe6dfcc, 0x39424f], [0xb5483a, 0xe8c45a, 0x33363d], [0xe3d8bc, 0x9c4a32, 0x4a5562], [0x4f8a6b, 0xe6dfcc, 0x2f3a40], [0xd49a3a, 0x7c3326, 0x3d3a44], [0x8a5a86, 0xe3d8bc, 0x343640], [0xc9d6dc, 0x3f6f9c, 0x3a4552], [0xcf7f6e, 0xe8e2d2, 0x40424c], [0x2f5f66, 0xd9b65c, 0x2c343a],
];
const WHO = ['shop', 'porter', 'bun', 'tiles', 'shop', 'skewer', 'granny', 'porter', 'shop'] as const, DOES = ['up', 'proud', 'talk', 'behind', 'points', 'listen', 'hip', 'tells', 'fold'] as const;
/** The neatly dressed townspeople behind the glass, for the street's crowd (crowd/gorge.ts, Standing), one draw each. Where they stand and what they look at is the lift's to say. Every ninth is a child */
export const PASSENGERS: readonly Omit<Place, 'at' | 'face'>[] = Array.from({ length: 38 }, (_, i) => ({ who: WHO[(i * 4 + Math.floor(i / 9)) % 9], pose: DOES[(i * 5 + Math.floor(i / 9) * 2) % 9], wears: NEW[(i * 7 + Math.floor(i / 9) * 2) % 9], ...(i % 9 === 4 && { kind: 'child' as const }) }));

// ---------------------------------------------------------------- what they carry (m, for somebody of 1.75 m; each hangs down or stands up from its own origin)

const std = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness });
const named = (name: string, s: number, ...parts: [THREE.BufferGeometry[], THREE.Material][]): THREE.Group => {
  const g = new THREE.Group(); g.name = name; g.scale.setScalar(s);
  for (const [all, m] of parts) { const mesh = new THREE.Mesh(mergeGeometries(all.map((a) => (a.index ? a.toNonIndexed() : a)))!, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); }
  return g;
};
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const rod = (r: number, long: number, x = 0, y = 0, z = 0, seg = 6): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, long, seg).translate(x, y, z);

/** The birdcage, hanging from its hook: bent bamboo, a domed top, a perch, a painted bird that does not move */
export function birdcage(body: Hero): THREE.Group {
  const R = 0.105, bars: THREE.BufferGeometry[] = [], n = 18, dome = 0.09, high = 0.2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), pts = [new THREE.Vector3(R * c, -0.09 - dome - high, R * s), new THREE.Vector3(R * c, -0.09 - dome, R * s), new THREE.Vector3(R * 0.8 * c, -0.09 - dome * 0.42, R * 0.8 * s), new THREE.Vector3(0.012 * c, -0.09, 0.012 * s)];
    bars.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3), 9, 0.0017, 4));
  }
  for (const y of [-0.09 - dome, -0.09 - dome - high * 0.55, -0.09 - dome - high]) bars.push(new THREE.TorusGeometry(R, 0.0036, 5, 28).rotateX(Math.PI / 2).translate(0, y, 0));
  bars.push(rod(R + 0.004, 0.018, 0, -0.09 - dome - high - 0.008, 0, 28), rod(0.003, R * 1.9, 0, 0, 0).rotateZ(Math.PI / 2).translate(0, -0.09 - dome - high * 0.62, 0));
  const hook = [new THREE.TorusGeometry(0.02, 0.0032, 6, 16, Math.PI * 1.5).rotateZ(-Math.PI / 4).translate(0, -0.02, 0), rod(0.0032, 0.052, 0, -0.066), new THREE.SphereGeometry(0.014, 10, 8).translate(0, -0.09, 0)];
  const y = -0.09 - dome - high * 0.62 + 0.024, bird = [new THREE.SphereGeometry(0.021, 12, 9).scale(0.85, 0.95, 1.35).translate(0, y, 0), new THREE.SphereGeometry(0.0135, 10, 8).translate(0, y + 0.022, 0.02), new THREE.ConeGeometry(0.004, 0.012, 6).rotateX(Math.PI / 2).translate(0, y + 0.021, 0.037), new THREE.BoxGeometry(0.014, 0.004, 0.045).rotateX(0.35).translate(0, y - 0.008, -0.042)];
  return named('birdcage', body.body.s, [bars, std(0x9a6a35, 0.6)], [hook, std(0xb08637, 0.35, 0.8)], [bird, std(0xe0b52c, 0.8)]);
}
/** His beard: long white locks on a strip of gauze, glued to the chin for the show. `worn` hangs it on his face; else hang it from a hand's socket, which holds it by the strip */
export function beard(body: Hero, worn: boolean): THREE.Group {
  const locks: THREE.BufferGeometry[] = [], n = 21, s = body.body.s;
  for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1, a = u * 1.25, w = 1 - 0.55 * u * u, long = (0.17 - 0.035 * row) * w + 0.02 * Math.sin(i * 7.3 + row * 2.1), r = 0.05 + 0.005 * row, x = r * Math.sin(a), z = r * Math.cos(a) - 0.05, sway = 0.007 * Math.sin(i * 4.7 + row);
    const pts = [0, 0.35, 0.7, 1].map((k) => new THREE.Vector3(x * (1 - 0.5 * k) + sway * k, 0.016 * u * u * 1.6 - long * k, z + 0.012 * Math.sin(k * 2.6) - 0.012 * k * k));
    const lock = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 5, 0.0066, 4), p = lock.attributes.position;
    // (a lock is thick at the chin and ends in a point)
    for (let v = 0; v < p.count; v++) { const ring = Math.floor(v / 5), k = ring / 5, c = new THREE.CatmullRomCurve3(pts).getPointAt(Math.min(1, k)), f = Math.max(0.06, 1 - k ** 1.8); p.setXYZ(v, c.x + (p.getX(v) - c.x) * f, c.y + (p.getY(v) - c.y) * f, c.z + (p.getZ(v) - c.z) * f); }
    lock.computeVertexNormals(); locks.push(lock);
  }
  const g = named('beard', s, [locks, std(0xe6e2d8, 0.75)]);
  // (on his chin: found from the head's own mesh, so it sits on whichever face he has)
  if (worn) { const head = body.bones[body.rig.id.head]; body.group.updateMatrixWorld(true); const at = head.getWorldPosition(new THREE.Vector3()); g.position.copy(head.worldToLocal(at.add(new THREE.Vector3(0, -0.03 * s, 0.083 * s)))); head.add(g); }
  // (in a fist it hangs the way the fingers point: the socket's +z)
  else g.rotation.x = -Math.PI / 2;
  return g;
}
/** the slate: a black board with white lines, a striped bar hinged on top. It stands up from the hand */
export function slate(body: Hero): THREE.Group {
  const lines = [0.1, 0.15, 0.2].map((y) => box(0.21, 0.003, 0.002, 0, y, 0.0065)), bar: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) bar.push(box(0.022, 0.026, 0.002, -0.095 + i * 0.0475, 0.262, 0.0075));
  return named('slate', body.body.s, [[box(0.24, 0.2, 0.012, 0, 0.145), box(0.24, 0.028, 0.013, 0, 0.262)], std(0x16181a, 0.7)], [[...lines, ...bar], std(0xf0f0ea, 0.7)]);
}
/** the big camera: its pad lies on his right shoulder, the lens looks along +z */
export function filmCamera(body: Hero): THREE.Group {
  const dark = [box(0.12, 0.17, 0.34, 0, 0.12, 0.05), new THREE.CylinderGeometry(0.05, 0.043, 0.16, 20).rotateX(Math.PI / 2).translate(0, 0.12, 0.3), new THREE.CylinderGeometry(0.066, 0.052, 0.05, 20).rotateX(Math.PI / 2).translate(0, 0.12, 0.4), box(0.09, 0.026, 0.2, 0, 0.022, -0.03), box(0.03, 0.05, 0.12, 0.085, 0.14, 0.12)];
  const reels = [-0.07, 0.085].map((z) => new THREE.CylinderGeometry(0.075, 0.075, 0.05, 26).rotateZ(Math.PI / 2).translate(0, 0.27, z)), bright = [new THREE.TorusGeometry(0.059, 0.004, 6, 24).translate(0, 0.12, 0.425), box(0.014, 0.014, 0.18, 0, 0.36, 0.01)];
  return named('film-camera', body.body.s, [dark, std(0x1d2024, 0.55, 0.2)], [reels, std(0x5b6670, 0.45, 0.5)], [bright, std(0xb9bec0, 0.3, 0.9)], [[new THREE.CircleGeometry(0.056, 24).translate(0, 0.12, 0.424)], std(0x24384c, 0.05, 0.6)]);
}
