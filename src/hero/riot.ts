// What the company's crews wear over the uniform, after the approved picture of the fight on the cable car: a round shell of a
// helmet with its shield pushed up over the brow and a strap under the chin, three plates down each shoulder and one along each
// forearm. All of it is part of the body's own skinned mesh and costs no draw.
import { Quaternion, Vector3 } from 'three/webgpu';
import { MAT, type Ring, type Skin } from './geo';
import type { RGB, Wardrobe } from './garments';

export interface Riot { col: RGB; /** the plates' worn edges, and the strap */ edge: RGB; /** the shield over the brow */ glass: RGB; /** a cap instead: only the plates */ bare?: boolean }
const X = new Vector3(1, 0, 0);
const flat = (c: readonly number[]) => (_r: Ring, _i: number, _a: number, o: number[]): void => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; };

export function riot(W: Wardrobe): void {
  const c = W.out.riot; if (!c) return;
  const { B, gear: g } = W, s = B.s, { hk, headY } = B.rig.m, head = B.rig.id.head, cz = -0.006 * hk;
  const onHead = (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin): void => { o.one(head); };
  if (!c.bare) {
    // [height of its middle over the head bone, half width, half depth, how far it tips up in front]: over the brow, down to the nape
    const nu = Math.max(18, Math.round(32 * B.q)), ring = (y: number, rx: number, rz: number, tip: number, z = 0): Ring => ({ c: new Vector3(0, headY + y * hk, cz + z * hk), q: new Quaternion().setFromAxisAngle(X, -tip), rx: rx * hk, rz: rz * hk, v: y * hk, s: y });
    const tube = (rings: Ring[], col: RGB, mat: number, cap1 = false): void => { const m = g.mark(); g.tube(rings, nu, { mat, cap1, skin: onHead, col: flat(col) }); g.smooth(m); };
    tube([ring(0.034, 0.086, 0.104, 0.52), ring(0.028, 0.098, 0.118, 0.52), ring(0.036, 0.103, 0.122, 0.5), ring(0.075, 0.105, 0.123, 0.36), ring(0.115, 0.104, 0.121, 0.22), ring(0.155, 0.095, 0.111, 0.1), ring(0.19, 0.077, 0.091, 0.04), ring(0.216, 0.05, 0.06, 0), ring(0.227, 0.018, 0.022, 0)], c.col, MAT.metal, true);
    // its rolled rim
    tube([ring(0.022, 0.1, 0.12, 0.52), ring(0.022, 0.107, 0.127, 0.52), ring(0.036, 0.108, 0.128, 0.5), ring(0.04, 0.1, 0.12, 0.5)], c.edge, MAT.leather);
    // the shield, pushed up: in front it stands off the shell, and behind it is inside it
    tube([ring(0.084, 0.098, 0.116, 0.5, 0.012), ring(0.084, 0.105, 0.124, 0.5, 0.014), ring(0.125, 0.105, 0.122, 0.42, 0.016), ring(0.158, 0.094, 0.11, 0.36, 0.016), ring(0.158, 0.088, 0.102, 0.36, 0.012)], c.glass, MAT.metal);
    // the strap, ear to ear under the chin
    const up = new Quaternion().setFromAxisAngle(X, Math.PI / 2);
    tube([[-0.009, 0], [-0.007, 0.004], [0.007, 0.004], [0.009, 0]].map(([z, off]) => ({ c: new Vector3(0, headY + 0.008 * hk, cz + (0.026 + z) * hk), q: up, rx: (0.079 + off) * hk, rz: (0.127 + off) * hk, n: 2.3, v: z * hk, s: z })), c.edge, MAT.leather);
  }
  const nu = Math.max(8, Math.round(14 * B.q));
  for (const side of ['L', 'R'] as const) {
    const skin = (r: Ring, _i: number, _a: number, _p: Vector3, o: Skin): void => { B.limbSkin('arm', side, r.s!, o); };
    /** a plate round the arm from `a` to `b` along it, wider at its foot than at its head, with a worn edge there */
    const plate = (a: number, b: number, off: number, flare: number): void => {
      const m = g.mark(), sts: [number, number][] = [[a, off - 0.012], [a + 0.01, off], [b - 0.025, off + flare], [b, off + flare + 0.002], [b + 0.004, off + flare - 0.014]];
      g.tube(sts.map(([t, o]) => ({ ...B.limbRing('arm', side, t, o * s), s: t })), nu, { mat: MAT.metal, skin, col: (_r, i, _a, o) => { const k = i === 3 ? c.edge : c.col; o[0] = k[0]; o[1] = k[1]; o[2] = k[2]; } });
      g.smooth(m);
    };
    plate(0.1, 0.27, 0.04, 0.008); plate(0.24, 0.39, 0.036, 0.007); plate(0.36, 0.5, 0.032, 0.006);
    plate(1.16, 1.5, 0.05, -0.006); plate(1.47, 1.84, 0.044, -0.01);
  }
}
