import { Color, Quaternion, Vector3, type BufferGeometry } from 'three/webgpu';
import { Geo, MAT, type Ring, type Skin } from '../../hero/geo';
import { CatRig, LINK, TAIL, type Leg } from './rig';
import type { Home } from './homes';

const Y = new Vector3(0, 1, 0),
  X = new Vector3(1, 0, 0);
const across = new Quaternion().setFromAxisAngle(X, Math.PI / 2),
  backward = new Quaternion().setFromAxisAngle(X, -Math.PI / 2);
const upright = new Quaternion();
const colors = {
  ginger: [0xbb713a, 0x74442c, 0xe5d6be, 0x8bb16f, 0xaa2821],
  silver: [0x938983, 0x473834, 0xeee8d6, 0xccb153, 0x136b84],
  soot: [0x363641, 0x191822, 0xf2efe5, 0x86d69a, 0xbd4730],
  calico: [0x403737, 0xd57b38, 0xf7eee2, 0xd5aa4e, 0x358879],
};
const palette = (c: Home['coat']) => [...colors[c], 0x130e12, 0xd98982, 0xfff9e6, 0xd9a753, 0x81403b].map(x => new Color(x));
type Point = [number, number, number];
type Slice = [number, number, number, number, number];
type Dye = (p: Vector3, i: number, angle: number) => number;
type Bind = (i: number, out: Skin) => void;
const v = new Vector3(),
  w = new Vector3();

/** A single continuous coat with the markings in the vertex colors. Change palette
 * only on crossing into another district. Dark around sockets, lighter at the ruff. */
export class CatCoat {
  private readonly g = new Geo();
  private readonly pattern: number[] = [];
  private readonly shade: number[] = [];
  private current: Home['coat'] | null = null;
  readonly geo: BufferGeometry;
  constructor(
    private readonly rig: CatRig,
    private readonly small: boolean
  ) {
    this.body();
    for (const leg of rig.legs) this.leg(leg);
    this.tail();
    this.face();
    this.g.smooth();
    this.geo = this.g.toGeometry();
    this.geo.deleteAttribute('uv1');
    this.geo.deleteAttribute('mat');
    this.dye('ginger');
  }

  dye(coat: Home['coat']) {
    if (coat === this.current) return;
    this.current = coat;
    const paint = palette(coat),
      cs = this.geo.attributes.color;
    for (let i = 0; i < this.pattern.length; i++) {
      const c = paint[this.pattern[i]],
        k = this.shade[i];
      cs.setXYZ(i, c.r * k, c.g * k, c.b * k);
    }
    cs.needsUpdate = true;
  }

  private loft(pts: Slice[], n: number, frame: Quaternion, bone: number | Bind, dye: number | Dye, light = 1, head = false) {
    const rings: Ring[] = pts.map(([x, y, z, rx, rz], i) => ({ c: new Vector3(x, y, z), q: frame, rx, rz, v: i * 0.012 }));
    const base = this.g.tube(rings, n, {
      mat: MAT.hair,
      cap0: true,
      cap1: true,
      skin: (r, i, a, p, out) => {
        if (typeof bone === 'number') out.one(bone);
        else bone(i, out);
        this.pattern.push(typeof dye === 'number' ? dye : dye(p, i, a));
        this.shade.push(light * (0.91 + 0.09 * Math.cos(9 * a + i * 0.92)));
      },
    });
    const first = head ? 0.502 : 0.002;
    for (let j = 0; j < rings.length; j++)
      for (let i = 0; i <= n; i++) {
        const a = (base + j * (n + 1) + i) * 2;
        this.g.uv[a] = first + (i / n) * 0.496;
        this.g.uv[a + 1] = (j + 0.01) / (rings.length - 0.98);
      }
  }
  private ball(b: number, c: Point, x: number, y: number, z: number, dye: number | Dye, n = 8, light = 1, head = false) {
    const rows = Math.max(4, Math.round(n * 0.61)),
      rings: Slice[] = [];
    for (let i = 0; i <= rows; i++) {
      const t = Math.PI * (i / rows - 0.5),
        r = Math.max(0.02, Math.cos(t));
      rings.push([c[0], c[1] + y * Math.sin(t), c[2], x * r, z * r]);
    }
    this.loft(rings, n, upright, b, dye, light, head);
  }
  private line(b: number, from: Point, to: Point, r: number, end: number, dye: number, light = 1, n = 5) {
    v.set(...from);
    w.set(...to).sub(v);
    const q = new Quaternion().setFromUnitVectors(Y, w.normalize());
    this.loft(
      [
        [...from, r, r],
        [...to, end, end],
      ],
      n,
      q,
      b,
      dye,
      light
    );
  }
  private body() {
    const r = this.rig;
    const rows: Slice[] = [
      [0, 0.216, -0.234, 0.016, 0.021],
      [0, 0.218, -0.216, 0.046, 0.057],
      [0, 0.215, -0.187, 0.069, 0.079],
      [0, 0.213, -0.142, 0.077, 0.087],
      [0, 0.211, -0.096, 0.074, 0.084],
      [0, 0.208, -0.047, 0.072, 0.082],
      [0, 0.207, 0, 0.073, 0.083],
      [0, 0.211, 0.047, 0.077, 0.089],
      [0, 0.214, 0.095, 0.077, 0.09],
      [0, 0.219, 0.132, 0.071, 0.087],
      [0, 0.222, 0.16, 0.065, 0.079],
      [0, 0.229, 0.184, 0.048, 0.057],
      [0, 0.243, 0.202, 0.019, 0.027],
    ];
    // Extra rings allow narrow stripes to wrap around the flanks.
    const bands: Slice[] = [];
    rows.forEach((u, i) => {
      if (i) bands.push(u.map((x, k) => (x + rows[i - 1][k]) * 0.5) as Slice);
      bands.push(u);
    });
    this.loft(
      bands,
      this.small ? 12 : 19,
      across,
      (i, sk) => {
        const k = Math.max(0, Math.min(1, (i - 5) / 12));
        sk.add(r.pelvis, 1 - k).add(r.ribs, k);
      },
      (p, i, a) => {
        if (p.y < 0.15 + 0.062 * Math.max(0, (i - 16) / 8)) return 2;
        if (p.y > 0.274 || ((i + Math.round(1.45 * Math.sin(2 * a))) % 4 === 0 && p.y > 0.188)) return 1;
        return 0;
      }
    );
    this.loft(
      [
        [0, 0.17, 0.149, 0.061, 0.057],
        [0, 0.216, 0.17, 0.073, 0.067],
        [0, 0.247, 0.181, 0.067, 0.062],
        [0, 0.271, 0.197, 0.056, 0.054],
        [0, 0.297, 0.21, 0.048, 0.045],
      ],
      this.small ? 10 : 15,
      upright,
      (i, sk) => sk.add(r.ribs, 1 - i / 4).add(r.head, i / 4),
      (p, i) => (p.z > 0.195 ? 2 : i % 3 === 0 ? 1 : 0)
    );
    // Narrow dyed collar, clasp and a brass bell.
    this.loft(
      [
        [0, 0.239, 0.177, 0.071, 0.065],
        [0, 0.245, 0.18, 0.073, 0.068],
        [0, 0.255, 0.186, 0.069, 0.064],
      ],
      18,
      upright,
      r.neck,
      4,
      0.68
    );
    this.ball(r.neck, [0, 0.231, 0.245], 0.011, 0.012, 0.01, 8, 9, 0.94);
    this.line(r.neck, [-0.009, 0.229, 0.254], [0.009, 0.229, 0.254], 0.0014, 0.0014, 5);
  }
  private leg(l: Leg) {
    const { upper, lower, ankle, paw, front } = l,
      r = this.rig.rest;
    const bend = front ? [upper, lower, paw] : [upper, lower, ankle, paw];
    const hip = front ? this.rig.ribs : this.rig.pelvis;
    const { x: cx, y: cy, z: cz } = r[upper];
    // A single skin from the shoulder to the pads, with one ring on
    // either side of each joint to keep the outline round under flexion.
    const profile = front
      ? [
          [-0.51, 0.012],
          [-0.36, 0.028],
          [-0.16, 0.036],
          [0, 0.039],
          [0.21, 0.038],
          [0.46, 0.034],
          [0.69, 0.03],
          [0.86, 0.026],
          [1, 0.025],
          [1.14, 0.021],
          [1.44, 0.018],
          [1.72, 0.016],
          [1.92, 0.015],
          [2, 0.016],
        ]
      : [
          [-0.51, 0.018],
          [-0.33, 0.038],
          [-0.14, 0.046],
          [0, 0.048],
          [0.2, 0.051],
          [0.41, 0.05],
          [0.64, 0.045],
          [0.83, 0.038],
          [1, 0.031],
          [1.2, 0.028],
          [1.47, 0.026],
          [1.7, 0.022],
          [1.86, 0.019],
          [2, 0.019],
          [2.18, 0.017],
          [2.57, 0.015],
          [2.83, 0.015],
          [3, 0.017],
        ];
    profile.reverse();
    const rows: Slice[] = profile.map(([s, w]) => [cx * (1 - Math.max(0, -s) * 0.48), cy - LINK * s, cz, w, w * (front ? 1.09 : 1.19)]);
    this.loft(
      rows,
      this.small ? 7 : 11,
      upright,
      (i, out) => {
        const d = profile[i][0];
        if (d < 0.23) {
          const base = Math.min(1, (0.23 - d) * 1.5);
          out.add(hip, base).add(upper, 1 - base);
        } else {
          const j = Math.round(d);
          if (j === 0) out.one(upper);
          else {
            const mix = Math.max(0, Math.min(1, 0.5 + (d - j) * 2.3));
            out.add(bend[j - 1], 1 - mix).add(bend[j], mix);
          }
        }
      },
      (_p, i) => {
        const t = profile[i][0];
        if (t > (front ? 1.55 : 2.3)) return 2;
        if (Math.abs(t - 0.76) < 0.13 || Math.abs(t - 1.42) < 0.12 || (!front && Math.abs(t - 2.08) < 0.13)) return 1;
        return 0;
      }
    );
    const { x, y, z } = r[paw];
    this.ball(paw, [x, y, z + 0.005], 0.024, 0.018, 0.036, 2, this.small ? 6 : 9, 0.86);
    if (!this.small)
      for (const s of [-1, 0, 1]) this.ball(paw, [x + s * 0.012, y - 0.005, z + 0.029 - 0.005 * Math.abs(s)], 0.009, 0.011, 0.012, 2, 5, 0.89);
  }
  private tail() {
    const { tail, rest } = this.rig;
    const p: Slice[] = tail.map((b, i) => {
      const { x, y, z } = rest[b],
        r = 0.021 - (0.006 * i) / tail.length;
      return [x, y, z, r, r];
    });
    const tip = rest[tail.at(-1)!];
    p.push([tip.x, tip.y, tip.z - TAIL, 0.007, 0.007]);
    this.loft(
      p,
      this.small ? 7 : 11,
      backward,
      (i, sk) => {
        if (i === 0) sk.add(this.rig.pelvis, 0.36).add(tail[0], 0.64);
        else if (i === tail.length) sk.one(tail[i - 1]);
        else sk.add(tail[i - 1], 0.5).add(tail[i], 0.5);
      },
      (_p, i) => (i > tail.length - 2 ? 2 : i % 3 === 0 ? 1 : 0)
    );
  }
  private face() {
    const { head: h, eyes, ears, rest } = this.rig;
    this.ball(
      h,
      [0, 0.301, 0.224],
      0.074,
      0.063,
      0.069,
      (p, i, a) => {
        if ((p.y < 0.281 && p.z > 0.227) || (p.z > 0.269 && Math.abs(p.x) < 0.012 && p.y < 0.322)) return 2;
        if (p.y > 0.316 && p.z > 0.259 && Math.abs(p.x) < 0.039 && Math.sin(a * 22) > 0.12) return 1;
        return i < 5 && p.z < 0.245 ? 1 : 0;
      },
      this.small ? 15 : 22,
      1,
      true
    );
    for (const [i, side] of [-1, 1].entries()) {
      const ear = ears[i],
        root = rest[ear];
      this.loft(
        [
          [root.x, 0.322, 0.216, 0.029, 0.022],
          [side * 0.047, 0.342, 0.212, 0.03, 0.021],
          [side * 0.056, 0.37, 0.208, 0.018, 0.011],
          [side * 0.068, 0.396, 0.211, 0.0035, 0.002],
        ],
        8,
        upright,
        ear,
        (p, i) => (p.z > 0.216 && i > 1 ? 1 : 0)
      );
      this.loft(
        [
          [side * 0.047, 0.342, 0.23, 0.018, 0.004],
          [side * 0.055, 0.36, 0.222, 0.015, 0.004],
          [side * 0.066, 0.386, 0.215, 0.002, 0.001],
        ],
        6,
        upright,
        ear,
        6,
        0.86
      );
      // The dark waterline follows the curvature of the head, then a
      // raised almond of iris, the slit pupil and two catchlights.
      const face = (x: number, y: number) => 0.224 + 0.069 * Math.sqrt(Math.max(0.002, 1 - (x / 0.074) ** 2 - ((y - 0.301) / 0.063) ** 2));
      const almond = (tone: number, width: number, height: number, bump: number) => {
        const rows: Slice[] = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 4 - 1,
            x = side * (0.031 + width * t),
            y = 0.309 + 0.0037 * t;
          const s = Math.max(0.032, Math.cos(t * 1.57) ** 0.72);
          rows.push([x, y, face(x, y) + bump, 0.0003 + height * s, 0.0022 * s + 0.00024]);
        }
        this.loft(
          rows,
          this.small ? 5 : 7,
          new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (-side * Math.PI) / 2),
          eyes,
          tone,
          tone === 3 ? 1.15 : 0.7
        );
      };
      almond(5, 0.016, 0.0097, 0.0003);
      almond(3, 0.0132, 0.0084, 0.0016);
      const x = side * 0.031,
        z = face(x, 0.309);
      this.ball(eyes, [x, 0.309, z + 0.0039], 0.0034, 0.0086, 0.0017, 5, 8, 0.47);
      this.ball(eyes, [x - 0.003, 0.313, z + 0.0061], 0.002, 0.0021, 0.0011, 7, 5, 2.6);
      this.ball(eyes, [x + 0.004, 0.305, z + 0.0052], 0.00073, 0.0009, 0.00042, 7, 4, 1.35);
      this.ball(h, [side * 0.014, 0.281, 0.284], 0.023, 0.016, 0.018, 2, this.small ? 9 : 14, 0.88);
      this.line(h, [0, 0.276, 0.299], [side * 0.009, 0.273, 0.2995], 0.00105, 0.0012, 9);
      this.line(h, [side * 0.009, 0.273, 0.2995], [side * 0.022, 0.275, 0.296], 0.0012, 0.0006, 9);
      const count = this.small ? 3 : 6;
      for (let k = 0; k < count; k++) {
        const f = k / (count - 1),
          mx = side * (0.065 + 0.009 * Math.sin(k * 1.7)),
          my = 0.281 - 0.025 * f;
        this.line(h, [side * 0.024, 0.287 - 0.011 * f, 0.295], [mx, my, 0.309], 0.00048, 0.00039, 7, 0.74, 3);
        this.line(h, [mx, my, 0.309], [side * (0.099 + 0.022 * f), my - 0.012 * f, 0.308], 0.00039, 0.000076, 7, 0.73, 3);
      }
    }
    this.ball(h, [0, 0.268, 0.281], 0.024, 0.013, 0.019, 2, 9, 0.85);
    this.line(h, [0, 0.276, 0.299], [0, 0.287, 0.301], 0.00072, 0.00092, 9);
    this.loft(
      [
        [0, 0.284, 0.302, 0.002, 0.002],
        [0, 0.291, 0.3, 0.008, 0.004],
        [0, 0.293, 0.3, 0.007, 0.003],
      ],
      7,
      upright,
      h,
      6,
      0.81
    );
  }
}
