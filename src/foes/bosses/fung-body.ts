// Fung, twenty-six years with wind engine six (story-v2/bosses-and-zone.md): forty-four, strong in the shoulders from the brake. A blue boiler suit washed pale on
// top and black with grease at the cuffs, sleeves rolled, a safety belt with a steel ring and a short line, a red cloth over her hair against the
// wheel; thin canvas shoes, through which she feels every step on the iron. Her brake bar is as long as she is: a thing of its own.
import * as THREE from 'three/webgpu';
import { jumper } from '../../hero/chest';
import { beltY, coatRing, dressRing, neckLine, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { lerp, ss } from '../../hero/rng';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const BLUE = hex(0x46688a), WASHED = hex(0x7391a8), SEAM = hex(0x30495f), GREASE = hex(0x1d1e20), WEB = hex(0xb98b35), STEEL = hex(0x939a9c), RED = hex(0xa23a2c), CANVAS = hex(0xc4bba4), GUM = hex(0x6a5138), HAIR = hex(0x211d1b), RAG = hex(0xb9ad94);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), PI = Math.PI;

/** one suit from collar to ankle: a flap down the front, two pockets, sleeves in a roll, pale where the sun has been and black where the grease is */
function suited(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), top = neckLine(W), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, { chest, waist } = laid(W);
  for (let v = 0; v < g.verts; v++) { if (g.mat[v] !== MAT.cloth) continue; const x = g.pos[v * 3] / s, y = g.pos[v * 3 + 1] / s, z = g.pos[v * 3 + 2] / s, sun = 0.55 * ss(0.1, 0.9, g.nrm[v * 3 + 1]) + 0.18 * ss(1, 1.4, y), oil = 0.7 * ss(0.62, 0.95, Math.sin(x * 23 + 1) * Math.sin(y * 17 + x * 9)) * ss(0, 0.06, z) * ss(1.2, 0.8, y); for (let j = 0; j < 3; j++) g.col[v * 4 + j] = lerp(lerp(g.col[v * 4 + j], WASHED[j], sun), GREASE[j], oil); }
  for (const x of [-0.013, 0.013]) cord(g, Array.from({ length: 11 }, (_, i) => { const y = lerp(top - 0.004 * s, yb + 0.02 * s, i / 10), r = dressRing(W, y); return g.ringPoint(r, Math.asin((x * s) / r.rx), 0.003 * s, V()); }), 0.0024 * s, MAT.cloth, SEAM, skin, 4);
  for (const sx of [1, -1]) { pad(g, chest(sx * 0.088 * s, yb + 0.2 * s, 0.005 * s, false, 0.1), { w: 0.043 * s, h: 0.05 * s, n: 7, thick: 0.004 * s, mat: MAT.cloth, col: WASHED, edge: SEAM, skin, seg: 12 }); pad(g, chest(sx * 0.088 * s, yb + 0.245 * s, 0.0085 * s, false, 0.1), { w: 0.045 * s, h: 0.014 * s, n: 7, thick: 0.004 * s, mat: MAT.cloth, col: BLUE, edge: SEAM, skin, seg: 8 }); }
  for (const sd of ['L', 'R'] as const) { const m = g.mark(); g.tube([[0.93, 0.012], [0.935, 0.0215], [1.0, 0.024], [1.045, 0.0205], [1.05, 0.0235], [1.1, 0.023], [1.12, 0.018], [1.11, 0.006]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i && i < 7 ? 0.0016 * s * Math.sin(a * 3 + r.s! * 30) : 0), col: (_r, i, a, o) => { const k = i === 3 ? 0.6 : i === 7 ? 0.35 : 1, d = 0.35 + 0.25 * Math.sin(a * 2); for (let j = 0; j < 3; j++) o[j] = lerp(WASHED[j], GREASE[j], d) * k; } }); g.smooth(m); }
  // the belt, its ring in front, the line from it in one loop to a hook at her right hip; a rag in the back pocket
  const m = g.mark(); g.tube([[-0.031, 0.008], [-0.03, 0.0205], [0.03, 0.0205], [0.031, 0.008]].map(([d, e]) => ({ ...coatRing(B, yb + d * s, e * s), s: d })), 26, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => { skin(p, o); }, col: (_r, _i, a, o) => { const k = 0.85 + 0.12 * Math.sin(a * 5); for (let j = 0; j < 3; j++) o[j] = WEB[j] * k; } }); g.smooth(m);
  const on = waist(0, yb, 0.026 * s), side = waist(-1.05, yb, 0.03 * s); cord(g, Array.from({ length: 13 }, (_, i) => on(0.026 * s * Math.sin((i / 12) * PI * 2), (0.026 * Math.cos((i / 12) * PI * 2) - 0.008) * s, 0, V())), 0.0048 * s, MAT.metal, STEEL, skin, 6);
  const a = on(-0.004 * s, -0.032 * s, 0.002 * s, V()), b = side(0, -0.015 * s, 0, V()); cord(g, Array.from({ length: 10 }, (_, i) => { const u = i / 9, p = a.clone().lerp(b, u), sag = 0.115 * s * 4 * u * (1 - u), r = coatRing(B, Math.max(p.y - sag, B.rig.m.hipY - 0.02 * s)), t = Math.atan2(p.x / r.rx, (p.z - r.c.z) / r.rz); r.c.y = p.y - sag; return g.ringPoint(r, t, 0.031 * s, V()); }), 0.0065 * s, MAT.cloth, RED, skin, 6);
  cord(g, [0.02, -0.005, -0.03].map((y) => side(0, y * s, 0, V())), 0.007 * s, MAT.metal, STEEL, skin, 6); pad(g, waist(2.65, yb - 0.1 * s, 0.022 * s), { w: 0.034 * s, h: 0.058 * s, n: 3, thick: 0.012 * s, crown: 0.006 * s, mat: MAT.cloth, col: RAG, edge: dim(RAG, 0.6), skin, seg: 10 });
}

export const FUNG_BODY: Boss = {
  seed: 1229, params: { sex: 1, age: 44, neck: 0.011, height: 1.67, build: 0.15, muscle: 0.85, shoulders: 1.1, skin: 0.54, legRatio: 0, hands: 1.07 },
  outfit: {
    coat: { col: BLUE, trim: SEAM, hem: 0.9, flare: 0.004, sleeve: 1.08, wide: 1.12, sash: null, belt: null }, trousers: BLUE, boots: { col: CANVAS, top: 1.8, sole: 0.008, soleCol: GUM },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'bun', cut: 'knot', grey: 0.15 }, band: RED, held: null,
  },
  fittings: (W) => { jumper(W, BLUE, BLUE, MAT.cloth); suited(W); },
};

/** The brake bar, in her right hand a third of the way up, along +y: 1.62 m of iron, a claw at the top that fits the wheel, bright where she holds it. Once, after `create` */
export function fungThings(body: Hero): { bar: THREE.Group } {
  const s = body.body.s, iron = new THREE.MeshStandardNodeMaterial({ color: 0x43494c, roughness: 0.55, metalness: 0.65 }), bright = new THREE.MeshStandardNodeMaterial({ color: 0xa3aaac, roughness: 0.3, metalness: 0.85 }), paint = new THREE.MeshStandardNodeMaterial({ color: 0xb98b35, roughness: 0.6, metalness: 0.2 });
  const bar = new THREE.Group(); bar.name = 'brake bar'; const add = (g: THREE.BufferGeometry, m: THREE.Material): void => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; bar.add(o); };
  add(new THREE.CylinderGeometry(0.0145, 0.0155, 1.5, 10).translate(0, 0.25, 0), iron); for (const y of [0, 0.42]) add(new THREE.CylinderGeometry(0.0153, 0.0157, 0.24, 10).translate(0, y, 0), bright); add(new THREE.CylinderGeometry(0.0168, 0.0168, 0.07, 10).translate(0, 0.8, 0), paint); add(new THREE.SphereGeometry(0.021, 10, 7).translate(0, -0.505, 0), iron);
  for (const z of [1, -1]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.98, 0], [1.02, 0.024], [1.07, 0.031], [1.115, 0.026]].map(([y, w]) => V(0, y, w * z))), 8, 0.0105, 7), iron); add(new THREE.CylinderGeometry(0.02, 0.0175, 0.05, 10).translate(0, 0.98, 0), iron);
  bar.scale.setScalar(s * 1.04); body.sockets.gripR.add(bar); return { bar };
}
