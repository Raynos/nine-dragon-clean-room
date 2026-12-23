// Miss Kwan, who dances with whoever she has been paid for (story-v2/missions/m16-m20.md, M17): forty, a long dress of grey silk with a stand collar, its skirt wide
// enough for a turn, white gloves to over the elbow, her hair pinned up. Nothing on her is worn but one thing: the left glove has been mended at the thumb, many
// times and very neatly. That hand is close to the camera for six minutes. The blade between their palms is as thin as a hairpin, and hollow: a thing of its own.
import * as THREE from 'three/webgpu';
import { silken } from '../../hero/chest';
import { beltY, coatRing, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { fingerRest, HAND } from '../../hero/skeleton';
import { ss } from '../../hero/rng';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const SILK = hex(0x646b75), EDGE = hex(0x5e656f), BAND = hex(0x535a65), WHITE = hex(0xd9d6ce), SEAM = hex(0xb5b1a6), THREAD = hex(0xf6f3ea), OLD = hex(0xd8d0bd), LEGS = hex(0xb59a86), SHOE = hex(0x4c525b), SOLE = hex(0x33363c), HAIR = hex(0x161314);

/** long gloves of white silk, of one piece with the hand: close to the arm, a turned edge over the elbow, small folds where it bends and at the wrist; and a cuff round each short sleeve */
function gloves(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, near = B.q > 0.6;
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(), T = [0.68, 0.675, 0.695, 0.72, 0.8, 0.88, 0.94, 1, 1.06, 1.14, 1.3, 1.5, 1.7, 1.82, 1.89, 1.945], E = [0.001, 0.0062, 0.0066, 0.0048, 0.0042, 0.0042, 0.0045, 0.0048, 0.0045, 0.004, 0.0036, 0.0034, 0.0036, 0.0038, 0.0034, 0.0024];
    const id = B.rig.id['hand' + sd], q = B.rig.restQ[id], hs = B.rig.m.hand / 0.189, wr = B.limbRing('arm', sd, 2);
    // (the last two lie on the heel of the hand, whose first rings are these (body.ts): a seam, and nothing of her wrist between)
    const heel = [[0.0045, 0.0013], [0.0052, -0.0015]].map(([y, e]) => ({ ...wr, c: new THREE.Vector3(0, y * hs, 0).applyQuaternion(q).add(B.rig.restPos[id]), q, rx: wr.rx * 1.01 + e * hs, rz: wr.rz * 1.012 + e * hs, rzb: wr.rz * 1.022 + e * hs, s: 2 + y * 0.01 }));
    g.tube([...T.map((t, i) => ({ ...B.limbRing('arm', sd, t, E[i] * s), s: t })), ...heel], near ? 20 : 12, {
      mat: MAT.silk, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, Math.min(2, r.s!), o); if (r.s! > 2) o.mix(id, 0.16); }, disp: (r, i, a) => { const t = r.s!, k = Math.exp(-(((t - 1) / 0.1) ** 2)) + 0.7 * Math.exp(-(((t - 1.86) / 0.07) ** 2)); return i > 2 && i < 14 ? 0.0016 * s * k * Math.sin(t * 68 + 1.4 * Math.sin(a)) : 0; },
      col: (_r, i, _a, o) => { const c = i < 1 ? SEAM : WHITE, k = i === 3 ? 0.82 : 1; for (let j = 0; j < 3; j++) o[j] = c[j] * k; },
    }); g.smooth(m);
    const c = g.mark(); g.tube([[0.262, 0.009], [0.264, 0.0132], [0.3, 0.0138], [0.304, 0.0105], [0.29, 0.007]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), near ? 18 : 12, { mat: MAT.silk, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, col: (_r, i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = BAND[j] * (i > 3 ? 0.5 : 1); } }); g.smooth(c);
  }
}

/** the left thumb, darned: threads across and along over its last joint, and beside it two older mends, drawn together with small even stitches */
function mended(W: Wardrobe): void {
  const { B, gear: g } = W, rig = B.rig, hs = rig.m.hand / 0.189, id = rig.id.handL, { pos, q, d } = fingerRest(0, 1, hs, rig.restPos[id], rig.restQ[id]), L = HAND.len[0].map((l) => l * hs), all = L[0] + L[1] + L[2], r0 = HAND.rad[0] * hs * 1.13;
  // (a: round the thumb, 0 its back; t: along it. The glove's own round there, body.ts)
  const on = (a: number, t: number, lift = 0): THREE.Vector3 => { const k = r0 * (1.04 - 0.18 * (t / all)) * (1 + 0.11 * Math.exp(-(((t - L[0] - L[1]) / (0.004 * hs)) ** 2))) + (0.0003 + lift) * hs; return new THREE.Vector3(Math.sin(a) * k, 0, Math.cos(a) * k * 0.97).applyQuaternion(q).addScaledVector(d, t).add(pos); };
  const thread = (n: number, at: (u: number) => THREE.Vector3, bone: number, col: RGB, thick = 0.00055): void => { cord(g, Array.from({ length: n }, (_, i) => at(i / (n - 1))), thick * hs, MAT.cloth, col, (_p, o: Skin) => { o.one(rig.finger('L', 0, bone)); }, B.q > 0.6 ? 4 : 3); };
  const end = L[0] + L[1], from = end + 0.0035 * hs, long = 0.0125 * hs;
  for (let i = 0; i < 9; i++) { const t = from + (i / 8) * long, w = 0.95 * Math.sqrt(1 - ((i - 4) / 5.2) ** 2); thread(7, (u) => on(0.35 + w * (2 * u - 1), t, 0.0002 * (((u * 6 + i) | 0) % 2)), 2, THREAD); }
  for (let i = 0; i < 7; i++) { const a = 0.35 + 0.95 * ((i - 3) / 3.4), w = long * 0.5 * Math.sqrt(1 - ((i - 3) / 4) ** 2); thread(5, (u) => on(a, from + long / 2 + w * (2 * u - 1), 0.0003), 2, i % 2 ? THREAD : OLD); }
  for (const [a0, t0, n] of [[-0.75, L[0] + 0.006 * hs, 7], [1.15, L[0] + 0.01 * hs, 6]] as const) {
    thread(4, (u) => on(a0 + 0.12 * u, t0 - 0.001 * hs + u * n * 0.0021 * hs), 1, SEAM, 0.0005);
    for (let i = 0; i < n; i++) thread(3, (u) => on(a0 + 0.02 * i + 0.32 * (u - 0.5), t0 + (i + 0.35 * u) * 0.0021 * hs, 0.0003), 1, i % 3 ? THREAD : OLD);
  }
}
/** a coat hangs loose between chest and belt; a dress is cut to her there */
function fitted(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B);
  for (let v = 0; v < g.verts; v++) {
    if (g.mat[v] !== MAT.silk) continue; const y = g.pos[v * 3 + 1], k = ss(B.chestY - 0.005 * s, yb + 0.075 * s, y) * ss(yb - 0.06 * s, yb + 0.03 * s, y); if (k <= 0) continue;
    const cz = B.torso(y).cz, x = g.pos[v * 3], z = g.pos[v * 3 + 2] - cz, l = Math.hypot(x, z) || 1, f = 1 - (0.024 * s * k) / l; g.pos[v * 3] = x * f; g.pos[v * 3 + 2] = cz + z * f;
  }
}
/** a band of the same silk, a tone darker and drawn round twice, where the bodice meets the skirt */
function waist(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), m = g.mark(), R = [[-0.056, 0.005], [-0.052, 0.0145], [-0.02, 0.0095], [-0.015, 0.0055], [-0.01, 0.0075], [0.014, 0.0025], [0.018, -0.0005], [0.023, 0.001], [0.044, -0.0055], [0.047, -0.016]];
  g.tube(R.map(([d, e]) => ({ ...coatRing(B, yb + d * s, e * s), s: d })), 30, { mat: MAT.silk, skin: (_r, _i, _a, p, o: Skin) => { B.torsoSkin(p, o); }, col: (_r, i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = BAND[j] * (i === 3 || i === 6 ? 0.72 : 1); } }); g.smooth(m);
}

export const KWAN_BODY: Boss = {
  seed: 1229, params: { sex: 1, age: 40, neck: 0.016, height: 1.7, build: -0.25, muscle: 0.35, shoulders: 0.98, skin: 0.3, legRatio: 0.03 },
  outfit: {
    coat: { col: SILK, trim: EDGE, hem: 0.085, flare: 0.21, pressed: true, silk: true, sleeve: 0.3, wide: 0.9, collar: 0.012, sash: null, belt: null }, trousers: LEGS, legs: { end: 0.7 }, boots: { col: SHOE, top: 1.96, sole: 0.03, soleCol: SOLE }, gloves: WHITE, silkGloves: true,
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'bun', cut: 'knot' }, held: null,
  },
  fittings: (W) => { silken(W, SILK, EDGE); fitted(W); waist(W); gloves(W); mended(W); },
};

export interface KwanThings {
  /** between their palms: hollow, cut slantwise at the point, 12 cm. Its middle is at the origin and its point along +y: turn it about z of the palm it lies in. In her left hand until taken out */ blade: THREE.Group;
  /** which of her hands has it; null: it isn't seen */ holds(hand: 'left' | 'right' | null): void;
}
/** Once, after `create` */
export function kwanThings(body: Hero): KwanThings {
  const s = body.body.s, steel = new THREE.MeshStandardNodeMaterial({ color: 0xdfe5e8, roughness: 0.14, metalness: 0.92, side: THREE.DoubleSide }), blade = new THREE.Group(); blade.name = 'needle';
  // an open tube: at its point one side runs on for a centimetre, as a pen's nib does; at the other end a small bead
  const tube = new THREE.CylinderGeometry(0.0013, 0.0015, 0.12, 9, 6, true), P = tube.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0.055) { const k = P.getX(i) / 0.0013; P.setY(i, 0.053 + 0.007 * (k + 1)); P.setX(i, P.getX(i) * 0.75); } tube.computeVertexNormals();
  for (const o of [new THREE.Mesh(tube, steel), new THREE.Mesh(new THREE.SphereGeometry(0.0026, 10, 8).translate(0, -0.061, 0), steel)]) { o.castShadow = o.receiveShadow = true; blade.add(o); }
  blade.scale.setScalar(s);
  const holds = (hand: 'left' | 'right' | null): void => { blade.visible = !!hand; if (hand) body.sockets[hand === 'left' ? 'gripL' : 'gripR'].add(blade); }; holds('left');
  return { blade, holds };
}
