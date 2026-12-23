// Fok, night watchman of the Black Streets (story-v2/bosses-and-zone.md): sixty-six, thirty years on this beat, and he still does the round. A heavy blue
// coat to the knee with its collar up, brass buttons he keeps bright, a pale band on his left arm so that people know who is coming, a peaked cap, rubber
// boots, because he comes up by the drains. A hardwood stave in his right hand, a tin lantern with a shutter in his left.
import * as THREE from 'three/webgpu';
import { madeOf } from '../../hero/chest';
import { beltY, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { ss } from '../../hero/rng';
import type { Boss } from './bodies';
import { plumb } from './sung-body';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const WOOL = hex(0x47545f), EDGE = hex(0x323c45), LEGS = hex(0x2c2d2f), RUBBER = hex(0x23282a), MUD = hex(0x5d5546), BAND = hex(0xd3cbb0), STRIPE = hex(0xa49c82), BRASS = hex(0xb58d43), HIDE = hex(0x38291d), INK = hex(0x262d34), HAIR = hex(0xa3a19b);

/** the band on his arm, two pocket flaps, and the whistle on its chain from the second button to the breast pocket */
function watchman(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, { chest } = laid(W), m = g.mark();
  g.tube([[0.4, 0.012], [0.405, 0.0215], [0.45, 0.022], [0.455, 0.022], [0.535, 0.022], [0.54, 0.022], [0.585, 0.0215], [0.59, 0.012]].map(([t, e]) => ({ ...B.limbRing('arm', 'L', t, e * s), s: t })), 16, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', 'L', r.s!, o); }, col: (_r, i, _a, o) => { const c = i < 2 || i > 5 ? STRIPE : BAND; for (let j = 0; j < 3; j++) o[j] = c[j]; } }); g.smooth(m);
  for (const x of [0.09, -0.09]) pad(g, chest(x * s, yb + 0.25 * s, 0.006 * s, false, 0.1), { w: 0.046 * s, h: 0.015 * s, n: 6, thick: 0.005 * s, mat: MAT.wool, col: EDGE, skin, seg: 10 });
  const on = chest(0, yb + 0.25 * s, 0.013 * s, false, 0.15); cord(g, Array.from({ length: 9 }, (_, i) => { const u = i / 8; return on((0.01 + 0.075 * u) * s, (0.004 - 0.05 * 4 * u * (1 - u) * 0.6) * s, 0, new THREE.Vector3()); }), 0.0026 * s, MAT.metal, BRASS, skin, 5);
}
/** the boots are wet from the drains, and dry mud stands up to the ankle */
function muddy(W: Wardrobe): void {
  const { gear: g, B } = W, s = B.s; for (let v = 0; v < g.verts; v++) { if (g.mat[v] !== MAT.leather && g.mat[v] !== MAT.polish) continue; const y = g.pos[v * 3 + 1] / s; if (y > 0.36) continue; const k = 0.75 * ss(0.13, 0.03, y + 0.025 * Math.sin(g.pos[v * 3] * 90 + g.pos[v * 3 + 2] * 70)); for (let j = 0; j < 3; j++) g.col[v * 4 + j] += (MUD[j] - g.col[v * 4 + j]) * k; }
}

function dressed(W: Wardrobe): void { madeOf(W, MAT.wool, WOOL, EDGE); watchman(W); muddy(W); }
/** The cap is cut for the head a body brings. A finished head is slimmer, above all behind: cap, peak and badge are drawn in to its measures, and the crown is a finger lower */
function drawnIn(W: Wardrobe): void {
  const { gear: g, B } = W, M = B.rig.m, k = M.hk; for (let v = 0; v < g.verts; v++) { const i = v * 3, y = (g.pos[i + 1] - M.headY) / k; if (y < 0.075) continue; g.pos[i] *= 0.078 / 0.0865; g.pos[i + 2] = (0.0055 + (g.pos[i + 2] / k + 0.006) * (0.0955 / 0.105)) * k; if (y > 0.13) g.pos[i + 1] = M.headY + (0.13 + (y - 0.13) * 0.8) * k; }
}

export const FOK_BODY: Boss = {
  seed: 1218, params: { sex: 0, age: 66, neck: 0.01, height: 1.72, build: 0.25, muscle: 0.35, shoulders: 0.95, belly: 0.055, skin: 0.4, legRatio: 0, hands: 1.05 },
  outfit: {
    coat: { col: WOOL, trim: EDGE, hem: 0.56, flare: 0.045, sleeve: 1.88, wide: 1.12, collar: 0.012, cuffs: EDGE, sash: null, belt: HIDE }, trousers: LEGS, boots: { col: RUBBER, top: 1.22, sole: 0.026, soleCol: dim(RUBBER, 0.8) },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, cap: { col: INK, band: EDGE, peak: dim(INK, 0.6) }, hair: { col: HAIR, style: 'short', under: true, grey: 0.9 }, buttons: BRASS, held: null,
  },
  fittings: dressed,
};
/** the same with his cap drawn in to his finished head */
export const FOK_HEAD_BODY: Boss = { ...FOK_BODY, fittings: (W) => { dressed(W); drawnIn(W); } };

export interface FokThings {
  /** right hand, along y, a third of it below the fist */ stave: THREE.Group;
  /** left hand, hanging from its handle; its glass looks forward (+z). It can be taken off the hand and stood in the street: its foot is at y -0.36 m */ lantern: THREE.Group;
  /** the shutter: 0 shut, only the slits glow, 1 open in his face. The light it throws is the fight's */ opens(k: number): void;
  /** every frame, after the bones: the lantern hangs straight down, whatever his hand does. `stands`: he has put it down at his left, because he needs the hand */ hangs(stands?: boolean): void;
}
/** Once, after `create` */
export function fokThings(body: Hero): FokThings {
  const s = body.body.s, node = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness }), wood = node(0x6a4427, 0.5), brass = node(0xb08a40, 0.35, 0.8), tin = node(0x59615f, 0.5, 0.65), dark = node(0x2b2f30, 0.6, 0.5), glow = node(0xffe3b0, 0.4);
  glow.emissive.set(0xffb45a); const add = (on: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; on.add(o); return o; };
  const stave = new THREE.Group(); stave.name = 'stave'; add(stave, new THREE.CylinderGeometry(0.0145, 0.0165, 1.68, 9).translate(0, 0.28, 0), wood); for (const y of [-0.55, 1.11]) add(stave, new THREE.CylinderGeometry(0.0182, 0.0182, 0.05, 9).translate(0, y, 0), brass); add(stave, new THREE.CylinderGeometry(0.0178, 0.0178, 0.16, 9), dark);
  const lantern = new THREE.Group(); lantern.name = 'lantern'; const H = 2 * Math.PI, high = 0.13, mid = -0.225;
  // a wire handle, a chimney with a lid, a tin drum with a window in front, a foot that holds the oil
  add(lantern, new THREE.TorusGeometry(0.062, 0.0032, 5, 14, Math.PI).translate(0, -0.06, 0), dark); add(lantern, new THREE.CylinderGeometry(0.0085, 0.0085, 0.07, 7).rotateZ(Math.PI / 2), wood); for (const x of [-0.062, 0.062]) add(lantern, new THREE.CylinderGeometry(0.0032, 0.0032, 0.1, 5).translate(x, -0.11, 0), dark);
  add(lantern, new THREE.ConeGeometry(0.052, 0.035, 12).translate(0, -0.105, 0), dark); add(lantern, new THREE.CylinderGeometry(0.034, 0.05, 0.035, 12, 1, true).translate(0, -0.14, 0), tin); add(lantern, new THREE.CylinderGeometry(0.058, 0.058, 0.01, 14).translate(0, -0.158, 0), dark);
  add(lantern, new THREE.CylinderGeometry(0.055, 0.055, high, 12, 1, true, 0.62, H - 1.24).translate(0, mid, 0), tin); tin.side = THREE.DoubleSide; add(lantern, new THREE.CylinderGeometry(0.043, 0.043, high - 0.006, 10).translate(0, mid, 0), glow);
  add(lantern, new THREE.CylinderGeometry(0.058, 0.063, 0.066, 14).translate(0, -0.323, 0), dark); for (const a of [-0.64, 0.64]) add(lantern, new THREE.CylinderGeometry(0.0036, 0.0036, high, 5).translate(Math.sin(a) * 0.056, mid, Math.cos(a) * 0.056), brass);
  // the shutter runs round the drum; shut, it leaves a slit above and below
  const shutter = add(lantern, new THREE.CylinderGeometry(0.0585, 0.0585, high - 0.018, 8, 1, true, -0.68, 1.36).translate(0, mid, 0), tin);
  for (const o of [stave, lantern]) o.scale.setScalar(s); body.sockets.gripR.add(stave); body.sockets.gripL.add(lantern);
  const opens = (k: number): void => { shutter.rotation.y = 1.42 * k; glow.emissiveIntensity = 0.7 + 3.3 * k; }; opens(0);
  return { stave, lantern, opens, hangs(stands = false) {
    const on = stands ? body.group : body.sockets.gripL; if (lantern.parent !== on) { on.add(lantern); lantern.position.set(stands ? 0.44 * s : 0, stands ? 0.36 * s : 0, stands ? 0.16 * s : 0); } plumb(body, lantern);
  } };
}
