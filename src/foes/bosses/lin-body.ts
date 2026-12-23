// Doctor Lin, surgeon (mission 14): forty-five, green theatre scrubs with a V at the neck and wide short sleeves, her hair tied up in gauze, a
// mask pulled down under the chin, bare forearms and pale gloves: both hands stand out from the green, and her face is free, for she looks at him
// before every step. A small blade in the right hand, a dentist's syringe in the left; both are things of their own.
import * as THREE from 'three/webgpu';
import { dressRing, neckLine, overlap, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, Skin, type Ring } from '../../hero/geo';
import { cord } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { gauss, lerp, spl, ss } from '../../hero/rng';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const GREEN = hex(0x4a6e61), SHIRT = hex(0xd5d8d2), GAUZE = hex(0xe4e2d4), MASK = hex(0xc9dbd9), GLOVE = hex(0xdde3dc), SHOE = hex(0xc9cdc6), GUM = hex(0x8f948e), HAIR = hex(0x1d1a18);
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** the V at her neck: a white undershirt shows in it, its edge turned over; the shirt's own band is what stands round the neck. And the edge of each glove */
function neckAndGloves(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, top = neckLine(W), deep = 0.125 * s, half = 0.056 * s, p = V(0, 0, 0), skn = new Skin(), trunk = (q: THREE.Vector3, o: Skin): void => { B.torsoSkin(q, o); };
  for (let v = W.coat!.base + (W.coat!.nu + 1) * (W.coat!.rows - 3); v < g.verts; v++) if (g.mat[v] === MAT.cloth && g.pos[v * 3 + 1] > top - 0.012 * s && Math.hypot(g.pos[v * 3], g.pos[v * 3 + 2]) < 0.1 * s) for (let j = 0; j < 3; j++) g.col[v * 4 + j] *= SHIRT[j] / GREEN[j];
  const at = (x: number, y: number, off: number, o: THREE.Vector3): THREE.Vector3 => { const ring = dressRing(W, y); return g.ringPoint(ring, overlap(ring, 0, 0, x), off * s, o); }, m = g.mark();
  g.grid(6, 8, (i, j) => { const t = i / 8, x = (j / 6 * 2 - 1) * half * (1 - t) ** 0.85, y = lerp(top + 0.002 * s, top - deep, t); at(x, y, 0.0085, p); trunk(p, skn.clear()); return g.vert(p, skn, x, y, MAT.cloth, [...SHIRT, 0.92]); }, true);
  g.smooth(m);
  for (const sx of [-1, 1]) cord(g, Array.from({ length: 9 }, (_, i) => at(sx * half * (1 - i / 8) ** 0.85, lerp(top + 0.002 * s, top - deep, i / 8), 0.0095, V(0, 0, 0))), 0.0052 * s, MAT.cloth, GREEN.map((c) => c * 0.86) as RGB, trunk, 5);
  for (const sd of ['L', 'R'] as const) {
    const at = (t: number, e: number): Ring => B.limbRing('arm', sd, t, e * s);
    // the glove's rolled edge above the wrist
    const m2 = g.mark(); g.tube([[1.8, 0.001], [1.8, 0.0045], [1.815, 0.0062], [1.83, 0.004], [1.9, 0.0032], [1.98, 0.003]].map(([t, e]) => at(t, e)), 12, { mat: MAT.leather, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, col: (_r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = GLOVE[j]; } }); g.smooth(m2);
  }
}
const HEAD: Record<'half' | 'front' | 'back', [number, number][]> = {
  half: [[-0.05, 0.058], [-0.01, 0.07], [0.03, 0.077], [0.05, 0.0765], [0.07, 0.0705], [0.09, 0.0665], [0.11, 0.0605], [0.125, 0.0525], [0.14, 0.036], [0.149, 0.016], [0.152, 0.0002]],
  front: [[-0.05, 0.097], [0.05, 0.099], [0.07, 0.097], [0.09, 0.096], [0.11, 0.085], [0.125, 0.0735], [0.14, 0.0505], [0.149, 0.027], [0.152, 0.0112]],
  back: [[-0.05, -0.04], [-0.01, -0.053], [0.03, -0.069], [0.05, -0.0755], [0.07, -0.077], [0.09, -0.073], [0.11, -0.0605], [0.125, -0.046], [0.14, -0.0235], [0.149, -0.003], [0.152, 0.0108]],
};
/** The cap by height over the head's joint: half its width, how far it reaches forward and back (z), and where its edge runs at an angle from the front.
 *  `built` goes over the head the body brings; `head` over her finished one, whose skull is smaller, with her hair gathered low behind */
export const CAPS = {
  built: {
    top: 0.188, nape: -0.016,
    at: (y: number): [number, number, number] => { const r = spl([[-0.05, 0.074], [0, 0.082], [0.05, 0.0875], [0.09, 0.0875], [0.12, 0.081], [0.15, 0.066], [0.172, 0.044], [0.184, 0.022], [0.188, 0.0002]], y), bun = 0.03 * gauss(y, 0.075, 0.05); return [r, r * 1.21 - 0.01, -r * 1.17 - 0.01 - bun]; },
    rim: (f: number): number => lerp(lerp(0.104, 0.058, ss(0.7, 1.35, f)), -0.02, ss(2.1, 2.65, f)),
  },
  head: {
    top: 0.152, nape: -0.022,
    at: (y: number): [number, number, number] => [spl(HEAD.half, y), spl(HEAD.front, y), spl(HEAD.back, y)],
    rim: (f: number): number => lerp(lerp(0.1, 0.064, ss(0.75, 1.3, f)), -0.026, ss(1.78, 2.3, f)),
  },
  /** a finished head that is higher and rounder in front (Chow's, measured; below y 0.05 as above) */
  high: {
    top: 0.158, nape: -0.022,
    at: (y: number): [number, number, number] => { const low = ss(0.05, 0.02, y), h = Math.max(0.05, y); return [lerp(spl([[0.05, 0.078], [0.07, 0.07], [0.09, 0.066], [0.11, 0.063], [0.13, 0.055], [0.15, 0.036], [0.158, 0.0002]], h), spl(HEAD.half, y), low), lerp(spl([[0.05, 0.101], [0.07, 0.101], [0.09, 0.098], [0.11, 0.09], [0.13, 0.079], [0.15, 0.052], [0.158, 0.018]], h), spl(HEAD.front, y), low), lerp(spl([[0.05, -0.069], [0.07, -0.072], [0.09, -0.07], [0.11, -0.063], [0.13, -0.048], [0.15, -0.013], [0.158, 0.0178]], h), spl(HEAD.back, y), low)]; },
    rim: (f: number): number => lerp(lerp(0.1, 0.064, ss(0.75, 1.3, f)), -0.026, ss(1.78, 2.3, f)),
  },
} as const;
/** where the cloth lies at a height and an angle from the front, `off` outside the cap's own shape: x and z */
export function capAt(fit: keyof typeof CAPS, y: number, a: number, off = 0): [number, number] {
  const [half, front, back] = CAPS[fit].at(y), mid = fit === 'built' ? -0.01 : (front + back) / 2, c = Math.cos(a); return [(half + off) * Math.sin(a), mid + (c > 0 ? front - mid + off * 1.21 : mid - back + off * 1.17) * c];
}
/** gauze wound over her hair, from the brow to the nape, fuller behind where the hair is gathered; and tied there */
function gauze(W: Wardrobe, fit: keyof typeof CAPS): void {
  const { B, gear: g } = W, M = B.rig.m, k = M.hk, head = B.rig.id.head, m = g.mark(), nu = 26, nv = 9, p = V(0, 0, 0), F = CAPS[fit], top = F.top;
  const at = (y: number, a: number, off: number, o: THREE.Vector3): THREE.Vector3 => { const [x, z] = capAt(fit, y, a, off); return o.set(x * k, M.headY + y * k, z * k); };
  const rim = (a: number): number => F.rim(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));
  const skn = new Skin().one(head);
  g.grid(nu, nv + 1, (i, j) => {
    const a = (j / nu) * Math.PI * 2, y0 = rim(a), t = Math.max(0, i - 1) / nv, y = i === 0 ? y0 + 0.012 : lerp(y0, top, 1 - (1 - t) ** 1.5), turn = Math.sin(y * 210 + 2.4 * Math.sin(a) + 1.1 * Math.sin(a * 2 + 1)), shade = i === 0 ? 0.35 : 0.9 + 0.1 * turn;
    at(y, a, i === 0 ? -0.004 : 0.0055 + 0.0022 * turn, p); return g.vert(p, skn, a * 0.09, y, MAT.cloth, [GAUZE[0] * shade, GAUZE[1] * shade, GAUZE[2] * shade, i === 0 ? 0.4 : 1]);
  });
  g.smooth(m);
  // the edge is a twisted roll, and its ends hang from a knot at the nape
  const edge: THREE.Vector3[] = []; for (let j = 0; j <= nu; j++) { const a = (j / nu) * Math.PI * 2; edge.push(at(rim(a) + 0.002, a, 0.006, V(0, 0, 0))); }
  cord(g, edge, 0.0036 * k, MAT.cloth, GAUZE.map((c) => c * 0.9) as RGB, (_p, o) => { o.one(head); }, 6);
  const nape = at(F.nape, Math.PI, 0.006, V(0, 0, 0)); cord(g, [V(-0.014 * k, 0, 0), V(0, 0.004 * k, -0.007 * k), V(0.014 * k, 0, 0)].map((d) => d.add(nape)), 0.009 * k, MAT.wool, GAUZE, (_p, o) => { o.one(head); }, 7);
  for (const sx of [-1, 1]) cord(g, [0, 0.4, 1].map((u) => V(sx * (0.006 + 0.016 * u) * k, -0.068 * u * k, -(0.004 + 0.006 * Math.sin(u * 3)) * k).add(nape)), 0.0046 * k, MAT.wool, GAUZE, (_p, o) => { o.one(head); }, 5);
}
/** the mask, pulled down: a pleated strip in a soft bow under the chin, its two tapes round the neck */
function mask(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, id = B.rig.id, m = g.mark(), p = V(0, 0, 0), k = M.hk, skn = new Skin().add(id.neck, 0.5).add(id.chest, 0.3).add(id.head, 0.2), y0 = lerp(M.neckY, M.headY - 0.075 * k, 0.12), n = 12;
  const at = (a: number, h: number, off: number, o: THREE.Vector3): THREE.Vector3 => { const c = Math.cos(a); return o.set(Math.sin(a) * (0.058 + off) * s, y0 + (h - 0.026 * Math.max(0, c)) * s, (-0.012 + (0.078 + off) * c) * s); };
  const rows = [[-0.024, 0.001, 0.4], [-0.026, 0.006, 0.9], [-0.013, 0.013, 1], [-0.007, 0.0085, 0.72], [0.004, 0.0145, 1], [0.01, 0.009, 0.72], [0.022, 0.0095, 1], [0.021, 0.003, 0.4]] as const;
  g.grid(n, rows.length - 1, (i, j) => { const u = j / n * 2 - 1, [h, off, c] = rows[i], pinch = 1 - 0.55 * Math.abs(u) ** 3; at(u * 1.08, h * pinch, off * (0.4 + 0.6 * pinch), p); return g.vert(p, skn, u * 0.08, h, MAT.cloth, [MASK[0] * c, MASK[1] * c, MASK[2] * c, c]); });
  g.smooth(m);
  for (const h of [0.008, -0.008]) cord(g, Array.from({ length: 13 }, (_, i) => { const u = Math.sin((i / 12) * Math.PI), q = at(lerp(1.0, Math.PI * 2 - 1.0, i / 12), h + 0.022 * u, 0.0065, V(0, 0, 0)); /* (close round the neck, where the collar stands) */ q.x *= 1 - 0.14 * Math.min(1, 2 * u); q.z = lerp(q.z, (q.z + 0.012 * s) * 0.8 - 0.012 * s, u); return q; }), 0.0018 * s, MAT.cloth, MASK, (_p, o) => { o.add(id.neck, 0.6).add(id.chest, 0.4); }, 5);
}

export const LIN_BODY: Boss = {
  seed: 1214, params: { sex: 1, age: 45, neck: 0.012, height: 1.66, build: -0.2, muscle: 0.35, skin: 0.3, legRatio: 0.05, face: { jawWidth: -0.05, chin: 0.05, cheek: 0.35, brow: 0, browTilt: 0.2, noseBridge: 0.1, eyeSize: 0.1, lips: -0.1, fat: -0.2 } },
  outfit: {
    coat: { col: GREEN, trim: GREEN, hem: 0.86, flare: 0.012, sleeve: 0.68, wide: 1.2, pressed: true, sash: null, belt: null }, trousers: GREEN, legs: { end: 1.86, wide: 0.02 }, boots: { col: SHOE, top: 1.96, sole: 0.022, soleCol: GUM },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'bald' }, gloves: GLOVE, held: null,
  },
  fittings: (W) => { neckAndGloves(W); gauze(W, 'built'); mask(W); },
};
/** the same for whoever puts her finished head on (Worn.on(body, 'lin')): the cap sits close on it */
export const LIN_HEAD_BODY: Boss = { ...LIN_BODY, fittings: (W) => { neckAndGloves(W); gauze(W, 'head'); mask(W); } };

export interface LinThings { /** right hand, its edge along +y */ blade: THREE.Mesh; /** left hand, its needle along +y */ syringe: THREE.Group; /** `position.y` from 0 (drawn) to PRESSED (empty) */ plunger: THREE.Object3D }
/** how far the plunger goes in (m) */ export const PRESSED = 0.034;
/** Once, after `create` */
export function linThings(body: Hero): LinThings {
  const s = body.body.s, steel = new THREE.MeshStandardNodeMaterial({ color: 0xc3c9cb, roughness: 0.24, metalness: 0.85 }), bright = new THREE.MeshStandardNodeMaterial({ color: 0xf0f4f4, roughness: 0.14, metalness: 0.8 }), glass = new THREE.MeshStandardNodeMaterial({ color: 0xe2cf8a, roughness: 0.08, transparent: true, opacity: 0.72 });
  // a surgeon's knife: a flat grip with a waist, a short belly of a blade
  const grip = new THREE.Shape(); grip.moveTo(-0.006, -0.075); grip.quadraticCurveTo(-0.0085, -0.03, -0.005, 0.01); grip.lineTo(-0.0055, 0.07); grip.lineTo(0.0055, 0.07); grip.lineTo(0.005, 0.01); grip.quadraticCurveTo(0.0085, -0.03, 0.006, -0.075); grip.closePath();
  const edge = new THREE.Shape(); edge.moveTo(-0.006, 0.068); edge.lineTo(-0.0055, 0.172); edge.quadraticCurveTo(0.006, 0.16, 0.0105, 0.12); edge.quadraticCurveTo(0.0115, 0.088, 0.006, 0.068); edge.closePath();
  const flat = (sh: THREE.Shape, d: number): THREE.BufferGeometry => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -d / 2).rotateY(-Math.PI / 2);
  const blade = new THREE.Mesh(flat(grip, 0.005), steel); blade.name = 'blade'; blade.add(new THREE.Mesh(flat(edge, 0.0006), bright)); blade.scale.setScalar(s * 1.12);
  // the dentist's: a steel frame with a ring for the thumb and a bar for two fingers, amber in the glass, a long thin needle
  const syringe = new THREE.Group(), plunger = new THREE.Group(), add = (on: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material): void => { on.add(new THREE.Mesh(g, m)); }, rod = (r: number, r2: number, a: number, b: number, n = 12): THREE.BufferGeometry => new THREE.CylinderGeometry(r2, r, b - a, n).translate(0, (a + b) / 2, 0); syringe.name = 'syringe';
  add(syringe, rod(0.0082, 0.0082, 0.03, 0.098, 14), glass); add(syringe, rod(0.0098, 0.0098, 0.02, 0.034, 14), steel); add(syringe, rod(0.0098, 0.0034, 0.096, 0.116, 14), steel); add(syringe, rod(0.0011, 0.0005, 0.114, 0.162, 6), bright); add(syringe, rod(0.0052, 0.0052, -0.031, 0.031, 8).rotateX(Math.PI / 2).translate(0, 0.018, 0), steel);
  for (const x of [-1, 1]) add(syringe, new THREE.BoxGeometry(0.0026, 0.07, 0.006).translate(x * 0.0088, 0.064, 0), steel);
  add(plunger, rod(0.0027, 0.0027, -0.055, 0.05, 8), steel); add(plunger, new THREE.TorusGeometry(0.0125, 0.0026, 7, 20).rotateY(Math.PI / 2).translate(0, -0.068, 0), steel); syringe.add(plunger); syringe.scale.setScalar(s * 1.12);
  for (const o of [blade, syringe]) o.traverse((q) => { q.castShadow = q.receiveShadow = true; });
  body.sockets.gripR.add(blade); body.sockets.gripL.add(syringe);
  return { blade, syringe, plunger };
}
