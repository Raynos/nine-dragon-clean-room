// Captain Yip, who keeps the lowest gate (mission 12): fifty, square, a gatekeeper's dark oilskin that ends over the knee, its sleeves rolled to
// the elbow so that the pale lining shows. What is read of her is hands on a shaft and a foot that turns out: so bare forearms, and rubber boots
// on pale soles, the right one (her back foot) with its top turned down. A river pike in her right hand; a cut on her left arm, hidden until she has it.
import * as THREE from 'three/webgpu';
import { madeOf } from '../../hero/chest';
import { beltY, dressRing, neckLine, overlap, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Ring, type Skin } from '../../hero/geo';
import { laid, pad } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { lerp } from '../../hero/rng';
import { pike } from '../clips/gear';
import type { Boss } from './bodies';
import { hangs } from './sung-body';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const OIL = hex(0x3d423a), EDGE = hex(0x2f332d), LINING = hex(0xa8956e), WOOL = hex(0x3b3834), RUBBER = hex(0x24272a), INSIDE = hex(0xa99c80), GUM = hex(0xb5a27c), HIDE = hex(0x3c2a1c), IRON = hex(0x8f8f88), HAIR = hex(0x6a6864);

/** sleeves in a thick roll over the elbow, two iron clasps and a flap down the front, the right boot turned down */
function wears(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, tint = (c: RGB, k = 1) => (_r: Ring, _i: number, _a: number, o: number[]): void => { for (let j = 0; j < 3; j++) o[j] = c[j] * k; };
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(), seed = sd === 'L' ? 1 : 4;
    g.tube([[1.0, 0.012], [1.01, 0.024], [1.06, 0.031], [1.14, 0.032], [1.21, 0.029], [1.245, 0.021], [1.24, 0.01], [1.16, 0.004]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, {
      mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i && i < 6 ? 0.0022 * s * Math.sin(a * 2 + r.s! * 46 + seed) : 0), col: (r, i, a, o) => { const k = (i > 5 ? 0.45 : 0.92 + 0.12 * Math.sin(a * 2 + r.s! * 46 + seed)) * (i === 0 ? 0.5 : 1); for (let j = 0; j < 3; j++) o[j] = LINING[j] * k; },
    });
    g.smooth(m);
  }
  { const m = g.mark(), top = W.out.boots.top; g.tube([[top - 0.03, 0.016], [top - 0.035, 0.026], [top + 0.05, 0.034], [top + 0.17, 0.037], [top + 0.18, 0.031], [top + 0.1, 0.022]].map(([t, e]) => ({ ...B.limbRing('leg', 'R', t, e * s), s: t })), 14, { mat: MAT.leather, skin: (r, _i, _a, _p, o) => { B.limbSkin('leg', 'R', r.s!, o); }, col: tint(INSIDE) }); g.smooth(m); }
  const skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, top = neckLine(W) - 0.003 * s, low = beltY(B) - 0.02 * s;
  for (const t of [0.2, 0.42, 0.66]) {
    const y = lerp(top, low, t), x = Math.sin(overlap(dressRing(W, y), t, s)) * dressRing(W, y).rx, on = laid(W).chest(x, y, 0.009 * s);
    pad(g, on, { w: 0.034 * s, h: 0.0085 * s, n: 4, thick: 0.005 * s, mat: MAT.leather, col: HIDE, skin, seg: 10 }); pad(g, laid(W).chest(x + 0.01 * s, y, 0.013 * s), { w: 0.0115 * s, h: 0.0125 * s, n: 4, thick: 0.006 * s, mat: MAT.metal, col: IRON, skin, seg: 10 });
  }
}

export const YIP_BODY: Boss = {
  seed: 1212, params: { sex: 1, age: 50, neck: 0.014, height: 1.7, build: 0.5, muscle: 0.82, shoulders: 1.07, skin: 0.5, legRatio: -0.2, face: { jawWidth: 0.7, chin: 0.2, cheek: 0.3, brow: 0.3, browTilt: 0.4, noseWidth: 0.3, eyeSize: -0.15, lips: -0.1, fat: 0.25 } },
  outfit: {
    coat: { col: OIL, trim: EDGE, hem: 0.56, flare: 0.07, sleeve: 1.12, wide: 1.25, sash: null, belt: HIDE }, trousers: WOOL, boots: { col: RUBBER, top: 1.2, sole: 0.034, soleCol: GUM },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short' }, held: null,
  },
  fittings: (W) => { madeOf(W, MAT.leather, OIL, EDGE); wears(W); },
};

export interface YipThings { /** in her right hand, its point along +y */ pike: THREE.Mesh; /** across her left forearm, on the outer side: `visible` once she has it */ cut: THREE.Mesh }
/** Once, after `create` */
export function yipThings(body: Hero): YipThings {
  const { body: B, rig } = body, s = B.s, pole = pike(s); body.sockets.gripR.add(pole);
  // a slit on the slant, open in its middle, its rims swollen; and what has run down from it to the wrist
  const pos: number[] = [], col: number[] = [], idx: number[] = [], p = new THREE.Vector3(), out = new THREE.Vector3(), c = new THREE.Color(), n = 22;
  const put = (t: number, a: number, lift: number, h: number): void => { const r = B.limbRing('arm', 'L', t), l = r.rx + lift * s; p.copy(r.c).add(out.set(Math.sin(a) * l, 0, Math.cos(a) * (r.rz + lift * s)).applyQuaternion(r.q)); pos.push(p.x, p.y, p.z); c.set(h); col.push(c.r, c.g, c.b); };
  const strip = (rows: number, wide: readonly (readonly [number, number, number])[], at: (u: number) => readonly [number, number, number]): void => {
    const b = pos.length / 3, w = wide.length; for (let i = 0; i <= rows; i++) { const [t, a, k] = at(i / rows); for (const [d, lift, h] of wide) put(t + d * k, a, lift, h); }
    for (let i = 0; i < rows; i++) for (let j = 0; j + 1 < w; j++) { const q = b + i * w + j; idx.push(q, q + 1, q + w + 1, q, q + w + 1, q + w); }
  };
  strip(n, [[-0.075, 0.0002, 0x7a1512], [-0.035, 0.0034, 0x8d1f19], [0, 0.0012, 0x2c0303], [0.035, 0.0034, 0x8d1f19], [0.1, 0.0002, 0x6d100e]], (u) => [1.4 + 0.12 * u, 0.5 + 1.9 * u, Math.sin(Math.PI * Math.min(1, Math.max(0.02, u))) ** 0.7]);
  for (const [a, to] of [[1.1, 0.34], [1.55, 0.42], [1.95, 0.24]]) { const b = pos.length / 3; for (let i = 0; i <= 8; i++) { const u = i / 8, w = 0.1 * (1 - 0.65 * u) * (i === 8 ? 0.2 : 1); for (const k of [-1, 0, 1]) put(1.45 + 0.06 * (a - 1.1) + to * u, a + k * w + 0.05 * Math.sin(u * 5 + a * 7), k ? 0.0004 : 0.0022, 0x6a0c0a); } for (let i = 0; i < 8; i++) for (const j of [0, 1]) { const q = b + i * 3 + j; idx.push(q, q + 1, q + 4, q, q + 4, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const cut = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.24, side: THREE.DoubleSide })); cut.name = 'cut'; cut.visible = false; hangs(body, rig.id.foreL, cut);
  return { pike: pole, cut };
}
