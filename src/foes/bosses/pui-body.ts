// The Night Market's fire watch (story-v2/bosses-and-zone.md): four people in patched canvas coats, who have worked in one line for years. The coats are of
// one cut, with a pale band round chest, sleeves and hem that shows in smoke; what tells them apart in a lane is their build, their patches and what they
// carry. Captain Pui, 53, a red collar and a wrecking bar; Wai, 22, small, the hose; Chung, 40, broad, sleeves up, the axe; Hoi, 29, long and thin, the long hook.
import * as THREE from 'three/webgpu';
import { beltY, coatRing, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const PALE = hex(0xcfc9b4), RED = hex(0x9c3326), LEGS = hex(0x33352f), RUBBER = hex(0x24282a), HIDE = hex(0x4b3420), BLACK = hex(0x1b1917), STEEL = hex(0x8d9496), STITCH = hex(0x3d3527);
export type Watch = 'pui' | 'wai' | 'chung' | 'hoi';
/** a patch: angle round the coat (0 in front, a quarter turn his left), height over the belt (m), half its width and height, of what */
type Patch = readonly [a: number, up: number, w: number, h: number, col: RGB];

/** the band round the chest, the sleeves and the hem, the patches with their stitches, a hook and eye instead of a buckle */
function watched(W: Wardrobe, patches: readonly Patch[], sleeve: number | null): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, at = laid(W), P = W.cloth.pos, hem = W.out.coat.hem;
  const m = g.mark(), y = yb + 0.155 * s; g.tube([[-0.024, 0.0015], [-0.023, 0.0085], [0.023, 0.0085], [0.024, 0.0015]].map(([d, e]) => ({ ...coatRing(B, y + d * s, e * s), s: d })), 28, { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => { skin(p, o); }, disp: (_r, i, a) => (i === 1 || i === 2 ? 0.0022 * s * Math.sin(a * 6) : 0), col: (_r, _i, a, o) => { const k = 0.9 + 0.08 * Math.sin(a * 13); for (let j = 0; j < 3; j++) o[j] = PALE[j] * k; } }); g.smooth(m);
  for (let v = 0; v < P.length / 3; v++) { const up = P[v * 3 + 1] / s - hem; if (up > 0.035 && up < 0.095) for (let j = 0; j < 3; j++) W.cloth.col[v * 4 + j] = PALE[j] * 0.92; }
  if (sleeve !== null) for (const sd of ['L', 'R'] as const) { const n = g.mark(); g.tube([[-0.062, 0.008], [-0.06, 0.0175], [0.06, 0.0175], [0.062, 0.008]].map(([d, e]) => ({ ...B.limbRing('arm', sd, sleeve + d, e * s), s: sleeve + d })), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, col: (_r, _i, a, o) => { const k = 0.9 + 0.08 * Math.sin(a * 5); for (let j = 0; j < 3; j++) o[j] = PALE[j] * k; } }); g.smooth(n); }
  for (const [a, up, w, h, col] of patches) { const on = at.waist(a, yb + up * s, 0.0055 * s); pad(g, on, { w: (w + 0.004) * s, h: (h + 0.004) * s, n: 7, thick: 0.0022 * s, mat: MAT.cloth, col: STITCH, skin, seg: 12 }); pad(g, at.waist(a, yb + up * s, 0.0065 * s), { w: w * s, h: h * s, n: 7, thick: 0.0032 * s, mat: MAT.cloth, col, edge: dim(col, 0.8), skin, seg: 12 }); }
  pad(g, at.waist(0, yb, 0.02 * s), { w: 0.022 * s, h: 0.024 * s, n: 5, thick: 0.005 * s, mat: MAT.metal, col: STEEL, skin, seg: 10 });
}
/** Chung's sleeves are turned up to the elbow */
function turned(W: Wardrobe, col: RGB): void {
  const { B, gear: g } = W, s = B.s; for (const sd of ['L', 'R'] as const) { const m = g.mark(); g.tube([[0.95, 0.012], [0.955, 0.023], [1.06, 0.0255], [1.12, 0.023], [1.13, 0.018], [1.12, 0.006]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, col: (_r, i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = col[j] * (i === 5 ? 0.35 : 1); } }); g.smooth(m); }
}
const coat = (col: RGB, more: Partial<Outfit['coat']> = {}): Outfit['coat'] => ({ col, trim: dim(col, 0.62), hem: 0.62, flare: 0.035, sleeve: 1.86, wide: 1.14, collar: 0.01, sash: null, belt: HIDE, ...more });
const base = { trousers: LEGS, boots: { col: RUBBER, top: 1.26, sole: 0.026, soleCol: dim(PALE, 0.55) }, bracers: null, scarf: null, hat: null, sword: false, hook: false, held: null } as const;
const TAN = hex(0x8d7a55), OCHRE = hex(0x967243), OLIVE = hex(0x6f6c4a), SAND = hex(0xa08c66), BLUE = hex(0x45596b), BROWN = hex(0x5f4731), TICK = hex(0xb9ad92);

export const PUI_WATCH: Readonly<Record<Watch, Boss>> = {
  pui: { seed: 1222, params: { sex: 0, age: 53, neck: 0.011, height: 1.71, build: 0.3, muscle: 0.6, shoulders: 1.04, skin: 0.5, legRatio: -0.02 }, outfit: { ...base, coat: coat(TAN, { trim: RED, collar: 0.016 }), hair: { col: hex(0x5b5854), style: 'short', cut: 'crop', grey: 0.55 } }, fittings: (W) => { watched(W, [[0.5, 0.07, 0.04, 0.034, BROWN], [2.6, 0.27, 0.05, 0.045, OLIVE], [-1.1, 0.05, 0.036, 0.04, TICK]], 1.5); } },
  wai: { seed: 1223, params: { sex: 1, age: 22, neck: 0.013, height: 1.6, build: -0.3, muscle: 0.4, skin: 0.42, legRatio: 0.03 }, outfit: { ...base, coat: coat(SAND, { hem: 0.58, wide: 1.25 }), hair: { col: BLACK, style: 'long', cut: 'tail' }, towel: { col: PALE, stripe: BLUE } }, fittings: (W) => { watched(W, [[-0.55, 0.27, 0.04, 0.036, BLUE], [0.9, 0.05, 0.04, 0.036, TAN], [3.4, 0.06, 0.055, 0.04, BLUE]], 1.5); } },
  chung: { seed: 1224, params: { sex: 0, age: 40, neck: 0.009, height: 1.83, build: 0.75, muscle: 0.95, shoulders: 1.12, skin: 0.54, legRatio: -0.03, hands: 1.08 }, outfit: { ...base, coat: coat(OCHRE, { sleeve: 1.08, hem: 0.68 }), hair: { col: BLACK, style: 'bald' } }, fittings: (W) => { turned(W, dim(OCHRE, 1.18)); watched(W, [[0.6, 0.26, 0.05, 0.045, TICK], [-0.75, 0.06, 0.045, 0.036, OLIVE], [2.9, 0.05, 0.06, 0.04, BROWN]], null); } },
  hoi: { seed: 1225, params: { sex: 0, age: 29, neck: 0.013, height: 1.87, build: -0.55, muscle: 0.45, shoulders: 0.98, skin: 0.46, legRatio: 0.06 }, outfit: { ...base, coat: coat(OLIVE, { hem: 0.66, wide: 1.02 }), hair: { col: BLACK, style: 'short', cut: 'side' }, band: RED, coil: TICK }, fittings: (W) => { watched(W, [[-0.5, 0.06, 0.036, 0.04, SAND], [0.62, 0.27, 0.036, 0.03, BROWN], [3.6, 0.27, 0.045, 0.05, SAND]], 1.5); } },
};

/** What each has in the right hand, along +y: the captain a wrecking bar, Wai the nozzle with the first of the hose, Chung the axe, Hoi the long hook. Once, after `create` */
export function watchThing(body: Hero, who: Watch): THREE.Group {
  const s = body.body.s, node = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness }), V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z), ash = node(0x8d6b43, 0.6), steel = node(0xa7aeb0, 0.32, 0.8), iron = node(0x494f52, 0.5, 0.65), red = node(0xa03225, 0.5, 0.15), brass = node(0xb48d43, 0.32, 0.8), hose = node(0xb7a888, 0.9), black = node(0x1f2122, 0.8);
  const o = new THREE.Group(), add = (g: THREE.BufferGeometry, m: THREE.Material): void => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; o.add(q); }, bent = (at: readonly (readonly [number, number])[], r: number, m: THREE.Material, n = 14): void => { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at.map(([y, z]) => V(0, y, z))), n, r, 7), m); };
  if (who === 'pui') { o.name = 'wrecking bar'; bent([[-0.16, 0], [0.1, 0], [0.42, 0], [0.5, 0.012], [0.535, 0.045], [0.52, 0.085]], 0.0105, iron, 18); add(new THREE.BoxGeometry(0.03, 0.05, 0.007).rotateX(0.35).translate(0, 0.5, 0.098), steel); add(new THREE.BoxGeometry(0.026, 0.06, 0.007).translate(0, -0.18, 0), steel); add(new THREE.CylinderGeometry(0.0135, 0.0135, 0.15, 8), black); }
  if (who === 'wai') { o.name = 'nozzle'; add(new THREE.CylinderGeometry(0.0125, 0.026, 0.24, 12).translate(0, 0.17, 0), brass); add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.022, 12).translate(0, 0.292, 0), brass); add(new THREE.CylinderGeometry(0.029, 0.029, 0.03, 12).translate(0, 0.04, 0), brass); add(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 10).translate(0, -0.03, 0), black); bent([[-0.08, 0], [-0.17, -0.005], [-0.26, -0.03], [-0.34, -0.08]], 0.0225, hose, 10); add(new THREE.CylinderGeometry(0.027, 0.027, 0.025, 12).translate(0, -0.1, 0), brass); }
  if (who === 'chung') {
    o.name = 'axe'; bent([[-0.2, -0.018], [-0.12, 0], [0.2, 0.006], [0.62, 0]], 0.0145, ash, 12); add(new THREE.BoxGeometry(0.03, 0.075, 0.055).translate(0, 0.585, 0.004), red);
    // the edge forward (+z), a spike behind
    const blade = new THREE.Shape(); blade.moveTo(0.02, 0.55); blade.lineTo(0.02, 0.622); blade.quadraticCurveTo(0.08, 0.63, 0.142, 0.672); blade.quadraticCurveTo(0.168, 0.585, 0.142, 0.488); blade.quadraticCurveTo(0.08, 0.54, 0.02, 0.55);
    add(new THREE.ExtrudeGeometry(blade, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -0.0025).rotateY(-Math.PI / 2), steel); add(new THREE.ConeGeometry(0.0165, 0.1, 5).rotateX(-Math.PI / 2).translate(0, 0.588, -0.07), steel);
  }
  if (who === 'hoi') { o.name = 'long hook'; add(new THREE.CylinderGeometry(0.0135, 0.0155, 2.1, 9).translate(0, 0.42, 0), ash); add(new THREE.CylinderGeometry(0.0165, 0.0175, 0.12, 9).translate(0, 1.46, 0), iron); add(new THREE.ConeGeometry(0.012, 0.15, 6).translate(0, 1.595, 0), steel); bent([[1.47, 0.006], [1.52, 0.04], [1.53, 0.08], [1.49, 0.112], [1.44, 0.108]], 0.0085, steel, 12); add(new THREE.CylinderGeometry(0.0172, 0.0172, 0.2, 9), black); add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.12, 9).translate(0, 1.0, 0), red); }
  o.scale.setScalar(s); body.sockets.gripR.add(o); return o;
}
