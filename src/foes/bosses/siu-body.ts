// Siu of the Kite Roofs (story-v2/missions/m16-m20.md, M16): twenty, quick, and nobody has beaten him up here. A thin wind jacket in the red of his
// own kite with pale shoulders, zipped to the chin, tight at wrist and hip so that no string catches in it; narrow trousers, light high shoes; tape on every
// finger, over the scars that glass string leaves; a reel of string at his belt. In each hand a hooked knife. Hooks open: he wants a sword. Closed: he strikes.
import * as THREE from 'three/webgpu';
import { jumper } from '../../hero/chest';
import { beltY, dressRing, neckLine, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { lerp } from '../../hero/rng';
import { fingerRest, HAND } from '../../hero/skeleton';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const KITE = hex(0xb23a2a), PALE = hex(0xd8cfb8), CUFF = hex(0x3a3d43), LEGS = hex(0x3a4048), SHOE = hex(0x24272c), SOLE = hex(0xc9c2b0), TAPE = hex(0xe0d8c4), ZIP = hex(0x8c9294), WOOD = hex(0x9a6e3e), STRING = hex(0xd9d3c0), HAIR = hex(0x191615);
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), PI = Math.PI;

/** pale over the shoulders down to the breast, trunk and sleeves; a seam between the two, the zip, tight dark cuffs */
function zipped(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, line = M.shY - 0.105 * s, yb = beltY(B), coat = W.coat!, end = coat.base + (coat.nu + 1) * coat.rows, top = neckLine(W);
  // (it is thin and shines a little; the seam lies on a row of the coat, so the two colours meet cleanly)
  let row = 0, best = 1e9; for (let i = 0; i < coat.rows; i++) { const d = Math.abs(g.pos[(coat.base + i * (coat.nu + 1)) * 3 + 1] - line); if (d < best) { best = d; row = i; } } const at = g.pos[(coat.base + row * (coat.nu + 1)) * 3 + 1];
  const lip = coat.base + (coat.rows - 2) * (coat.nu + 1); /* (the collar's edge is dark like the cuffs, not red: made paler like the red, it came out bright cyan) */
  for (let v = coat.base; v < g.verts; v++) { if (g.mat[v] !== MAT.cloth) continue; g.mat[v] = MAT.silk; if (v >= lip && v < lip + coat.nu + 1) continue; const y = g.pos[v * 3 + 1], arm = v >= end && Math.abs(g.pos[v * 3]) > M.sw - 0.02 * s; if (arm ? y > M.shY - 0.09 * s && Math.abs(g.pos[v * 3]) < M.sw + 0.05 * s : y >= at - 1e-4) for (let j = 0; j < 3; j++) g.col[v * 4 + j] *= PALE[j] / KITE[j]; }
  cord(g, Array.from({ length: 29 }, (_, i) => { const r = dressRing(W, at - 0.004 * s); return g.ringPoint({ ...r, wing: 0 }, (i / 28) * PI * 2, 0.0035 * s, V()); }), 0.0036 * s, MAT.cloth, CUFF, skin, 4);
  cord(g, Array.from({ length: 13 }, (_, i) => { const r = dressRing(W, lerp(top + 0.004 * s, yb - 0.03 * s, i / 12)); return g.ringPoint(r, 0, (0.004 + 0.013 * Math.max(0, i / 12 - 0.72)) * s, V()); }), 0.0038 * s, MAT.metal, ZIP, skin, 5);
  for (const sd of ['L', 'R'] as const) { const m = g.mark(); g.tube([[1.79, 0.006], [1.795, 0.0135], [1.83, 0.0125], [1.9, 0.0085], [1.925, 0.007], [1.92, 0.002]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, { mat: MAT.wool, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, col: (_r, i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = CUFF[j] * (i === 5 ? 0.4 : 1); } }); g.smooth(m); }
  // the reel at his left hip: two discs, string between them
  const on = laid(W).waist(1.35, yb - 0.075 * s, 0.026 * s), ring = (r: number, z: number): THREE.Vector3[] => Array.from({ length: 15 }, (_, i) => on(r * s * Math.sin((i / 14) * PI * 2), r * s * Math.cos((i / 14) * PI * 2), z * s, V()));
  for (const z of [0, 0.034]) cord(g, ring(0.047, z), 0.006 * s, MAT.polish, WOOD, skin, 5); for (const z of [0.01, 0.018, 0.026]) cord(g, ring(0.036, z), 0.0075 * s, MAT.cloth, STRING, skin, 5); cord(g, [V(), V()].map((_, i) => on(0, 0, (0.04 - 0.045 * i) * s, V())), 0.012 * s, MAT.polish, dim(WOOD, 0.7), skin, 7); cord(g, [[0, 0.045], [0.003, 0.07], [0, 0.09]].map(([x, y]) => on(x * s, y * s, 0.006 * s, V())), 0.0045 * s, MAT.cloth, CUFF, skin, 5);
}
/** two turns of tape round every finger, one on either side of the knuckle in its middle */
function taped(W: Wardrobe): void {
  const { B: { rig, s }, gear: g } = W;
  for (const [sd, sx] of [['L', 1], ['R', -1]] as const) {
    const id = rig.id[`hand${sd}`], hs = (0.108 * rig.m.H * (W.B.p.hands ?? 1)) / 0.189; void s;
    for (let f = 0; f < 5; f++) { const { pos, q, d } = fingerRest(f, sx, hs, rig.restPos[id], rig.restQ[id]); let from = 0; for (let j = 0; j < 2; j++) { const l = HAND.len[f][j] * hs, r = (HAND.rad[f] * (1 - 0.06 * j) + 0.0011) * hs, b = rig.finger(sd, f, j), m = g.mark(); g.tube([[0.2, -0.0012], [0.22, 0], [0.78, 0], [0.8, -0.0012]].map(([u, e]) => ({ c: pos.clone().addScaledVector(d, from + l * u), q, rx: r + e * hs, rz: r + e * hs, v: u })), 8, { mat: MAT.cloth, skin: (_r, _i, _a, _p, o) => { o.one(b); }, col: (_r, _i, _a, o) => { for (let k = 0; k < 3; k++) o[k] = TAPE[k]; } }); g.smooth(m); from += l; } }
  }
}

export const SIU_BODY: Boss = {
  seed: 1227, params: { sex: 0, age: 20, neck: 0.013, height: 1.73, build: -0.4, muscle: 0.5, shoulders: 1, skin: 0.5, legRatio: 0.04 },
  outfit: {
    coat: { col: KITE, trim: CUFF, hem: 0.89, flare: 0.004, sleeve: 1.84, wide: 1.12, collar: 0.012, sash: null, belt: null }, trousers: LEGS, legs: { end: 1.86, wide: -0.004 }, boots: { col: SHOE, top: 1.74, sole: 0.02, soleCol: SOLE },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short', cut: 'fringe' }, held: null,
  },
  fittings: (W) => { jumper(W, KITE, CUFF, MAT.cloth); zipped(W); taped(W); },
};

export interface SiuThings { /** a hooked knife in each hand, the blade up +y, the hook's mouth to +z */ left: THREE.Group; right: THREE.Group }
/** Once, after `create` */
export function siuThings(body: Hero): SiuThings {
  const s = body.body.s, node = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness }), steel = node(0xc4cbcc, 0.24, 0.85), tape = node(0xd8cfb8, 0.9), iron = node(0x4c5154, 0.45, 0.7), red = node(0xb23a2a, 0.8);
  const make = (name: string): THREE.Group => {
    const o = new THREE.Group(); o.name = name; const add = (g: THREE.BufferGeometry, m: THREE.Material): void => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; o.add(q); };
    // straight for a hand's length, then the point comes round: what a kite man cuts string with, only longer
    const b = new THREE.Shape(); b.moveTo(-0.012, 0.075); b.lineTo(-0.013, 0.27); b.bezierCurveTo(-0.013, 0.35, 0.035, 0.385, 0.078, 0.35); b.quadraticCurveTo(0.095, 0.332, 0.094, 0.3); b.quadraticCurveTo(0.08, 0.335, 0.05, 0.33); b.bezierCurveTo(0.02, 0.325, 0.013, 0.3, 0.012, 0.26); b.lineTo(0.012, 0.075); b.closePath();
    add(new THREE.ExtrudeGeometry(b, { depth: 0.0016, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.0022, bevelSegments: 1, curveSegments: 7 }).translate(0, 0, -0.0008).rotateY(-PI / 2), steel);
    add(new THREE.CylinderGeometry(0.0125, 0.0135, 0.135, 8).scale(0.85, 1, 1.25), tape); add(new THREE.BoxGeometry(0.012, 0.01, 0.045).translate(0, 0.072, 0), iron); add(new THREE.TorusGeometry(0.0135, 0.0032, 5, 12).rotateY(PI / 2).translate(0, -0.082, 0), iron); add(new THREE.BoxGeometry(0.0025, 0.075, 0.012).rotateX(0.25).translate(0, -0.128, -0.009), red);
    o.scale.setScalar(s * 1.05); return o;
  };
  const left = make('knife L'), right = make('knife R'); body.sockets.gripL.add(left); body.sockets.gripR.add(right); return { left, right };
}
