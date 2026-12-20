// Equipped pieces sit on the same rest-pose rings as the clothes underneath.
// All the additions share one skin, one material and one draw.
import { Color, Vector3 } from 'three/webgpu';
import { lookOf, type Gear, type Item } from '../game/items';
import { beltY, coatRing, prism, type RGB } from './garments';
import { Geo, MAT, Skin, type Ring } from './geo';
import type { Hero } from './hero';
import { basis, type Side } from './skeleton';

const rgb = (code: string | number, k = 1): RGB => {
  const c = new Color(code);
  return [c.r * k, c.g * k, c.b * k];
};
const paint = (item: Item) => {
  const { colour, accent } = lookOf(item);
  return { core: rgb(colour, colour === accent ? 0.24 : 1), edge: rgb(accent) };
};
const brass = rgb(0xdb9f51), steel = rgb(0x515659), hide = rgb(0x3b2117), ink = rgb(0x211e20);
const up = new Vector3(0, 1, 0), rear = new Vector3(0, 0, -1);
const flat = (color: RGB) => (_r: Ring, _i: number, _a: number, out: number[]) => { for (let j = 0; j < 3; j++) out[j] = color[j]; };

export function fittings(hero: Hero, gear: Gear, stripe: boolean, ribbon = false, rewards: readonly { id: string; tint: number }[] = []): Geo {
  const g = new Geo(), B = hero.body, { id, m } = B.rig, s = B.s, sk = new Skin();
  const light = B.q < 0.9, around = light ? 10 : 16;
  const { module, coat, boots, bow } = gear.worn;

  function band(kind: 'arm' | 'leg', side: Side, st: number, span: number, lift: number, dye: RGB, mat: number, twist = 0) {
    const first = g.mark();
    const layers = light ? [[-0.5, 0], [0.5, 0]] : [[-0.5, -0.005], [-0.42, 0], [0.42, 0], [0.5, -0.005]];
    const ring = layers.map(([k, r]) => B.limbRing(kind, side, st + k * span, (lift + r) * s));
    g.tube(ring, around, { mat, skin: (r, _i, _a, _p, out) => B.limbSkin(kind, side, r.s!, out), col: flat(dye) });
    if (twist) for (let i = 0; i < ring.length; i++) for (let j = 0; j <= around; j++) {
      const a = 2 * Math.PI * j / around, v = first.v + i * (around + 1) + j;
      const t = ring[i].s! + twist * Math.sin(a);
      const p = g.ringPoint(B.limbRing(kind, side, t, (lift + layers[i][1]) * s), a, 0, new Vector3());
      g.pos[v * 3] = p.x; g.pos[v * 3 + 1] = p.y; g.pos[v * 3 + 2] = p.z;
      sk.clear(); B.limbSkin(kind, side, t, sk);
      for (let b = 0; b < 4; b++) { g.si[v * 4 + b] = sk.b[b]; g.sw[v * 4 + b] = sk.w[b]; }
    }
    g.smooth(first);
  }

  const laundry = rewards.find(r => r.id === 'laundry-ribbon');
  if (ribbon || laundry) {
    // Woven in the same red, green and cream as the yard's drying flags.
    band('arm', 'L', .407, .075, .033, rgb(0x2dc6a7), MAT.cloth, .021);
    band('arm', 'L', .422, .024, .035, rgb(0xffecb9), MAT.cloth, .021);
    band('arm', 'L', .456, .017, .033, rgb(laundry?.tint ?? 0xd4432c), MAT.cloth, .021);
  }
  if (stripe) {
    // The black-and-amber switch-house band is sewn above the right elbow.
    // Its diagonal stripes are cut on the bias and meet at the inner seam.
    const gold = rgb(0xffbc33);
    const mark = g.mark();
    for (let k = 0; k < 14; k++) {
      g.grid(2, 2, (i, j) => {
        const t = 0.39 + i * 0.098, a = Math.PI / 7 * (k + j * 0.5 + i * 0.74);
        const p = g.ringPoint(B.limbRing('arm', 'R', t, 0.031 * s), a, 0, new Vector3());
        sk.clear(); B.limbSkin('arm', 'R', t, sk);
        return g.vert(p, sk, a * 0.08, t * 0.26, MAT.cloth, [...(k % 2 ? gold : ink), i === 1 ? 1 : 0.62]);
      });
    }
    g.smooth(mark);
  }

  if (boots) {
    const { core, edge } = paint(boots);
    for (const side of ['L', 'R'] as const) {
      band('leg', side, 1.19, 0.077, 0.022, core, MAT.leather);
      band('leg', side, 1.24, 0.025, 0.0225, edge, MAT.cloth);
      band('leg', side, 1.82, 0.083, 0.024, hide, MAT.leather);
      band('leg', side, 1.83, 0.032, 0.027, edge, MAT.cloth, 0.042);
      if (boots.base === 'light-boots') band('leg', side, 1.8, 0.026, 0.026, edge, MAT.cloth, -0.047);
    }
  }

  if (module) {
    const { core, edge } = paint(module), which = module.base;
    if (which === 'reed-hat' || which === 'opera-hat') {
      const start = g.mark(), q = which === 'opera-hat' ? 0.81 : 0.63;
      const rim = [q - 0.06, q - 0.05, q, q + 0.014].map((r): Ring => {
        const y = m.H + m.sole + m.hk * (0.074 - 0.14 * Math.pow(r, 0.92));
        return { c: new Vector3(0, y, 0.004), q: basis(up, rear), rx: r * 0.275 * m.hk, rz: r * 0.275 * m.hk, v: r * 0.29 };
      }).reverse();
      g.tube(rim, light ? 26 : 46, { mat: MAT.cloth, skin: (_r, _i, _a, _p, out) => out.one(id.head),
        col: (r, i, a, out) => flat(i === 0 || i === 3 ? edge : core)(r, i, a, out) });
      g.smooth(start);
    } else {
      band('arm', 'R', 1.715, 0.26, 0.015, core, MAT.leather);
      const spring = which === 'wrist-spring', wrap = which === 'insulated-wrap';
      const winds = spring ? 6 : wrap ? 3 : 2;
      for (let i = 0; i < winds; i++) band('arm', 'R', 1.605 + 0.22 * i / (winds - 1), spring ? 0.024 : 0.036, 0.018, edge, wrap ? MAT.wool : MAT.metal, wrap ? 0.036 : 0);
      if (!spring && !wrap) {
        const t = 1.71, r = B.limbRing('arm', 'R', t, 0.015 * s), p = g.ringPoint(r, Math.PI, 0, new Vector3());
        const normal = p.clone().sub(r.c).normalize(), q = basis(normal, up), mark = g.mark();
        const cup = [[-0.009, 0.031], [0.004, 0.033], [0.013, 0.03], [0.014, 0.021], [0.019, 0.016], [0.021, 0.004]];
        g.tube(cup.map(([d, a]) => ({ c: p.clone().addScaledVector(normal, d * s), q, rx: a * s, rz: a * s, v: d })), around,
          { mat: MAT.metal, cap1: true, skin: (_r, _i, _a, _p, out) => B.limbSkin('arm', 'R', t, out),
            col: (r, i, a, out) => flat(i < 1 ? steel : i < 3 ? brass : edge)(r, i, a, out) });
        g.smooth(mark);
      }
    }
  }
  if (coat) {
    const { core, edge } = paint(coat), tin = coat.base === 'plate-coat' || coat.base === 'heat-guard';
    // Tabs are sewn to the curved front and back of the coat. The raised
    // edge catches light along the lip of a pocket or the next scale down.
    const panel = (a0: number, y: number, width: number, h: number, metal: boolean, dye: RGB, trim: RGB) => {
      const mark = g.mark();
      const count = light ? 3 : 5;
      g.grid(count, 4, (i, j) => {
        const u = j / count - 0.5, v = [0, 0.13, 0.81, 0.91, 1][i];
        const ring = coatRing(B, y + h * v), a = a0 + width * u;
        const lift = (0.011 + (1 - v) * 0.008 + (i === 3 ? 0.004 : 0) - Math.abs(u) * 0.007) * s;
        const p = g.ringPoint(ring, a, lift, new Vector3());
        sk.clear(); B.torsoSkin(p, sk);
        const c = i === 3 ? trim : dye, shade = i === 0 || i === 4 ? 0.26 : 1;
        return g.vert(p, sk, a * ring.rx, y + h * v, metal ? MAT.metal : MAT.cloth, [...c, shade], 2.8 + u * 1.8, v * h * 145);
      });
      g.smooth(mark);
    };
    const rows = tin ? (light ? 3 : 4) : 1;
    for (const side of [-1, 1]) {
      for (let i = 0; i < rows; i++) {
        const step = light ? 0.063 : 0.047;
        const y = m.shY - (0.189 - step * i) * s;
        const width = tin ? 0.62 : 0.53;
        panel(side * 0.68, y, width, (tin ? step - 0.001 : 0.071) * s, tin, core, edge);
        if (tin) panel(Math.PI + side * 0.65, y, width, (step - 0.001) * s, true, core, edge);
      }
      const sd = side > 0 ? 'L' : 'R';
      band('arm', sd, 0.16, 0.073, 0.02, core, MAT.wool);
      band('arm', sd, 0.207, 0.036, 0.021, edge, MAT.cloth);
    }
  }

  if (bow) {
    // A folded tiller with two arms and the latch visible over the back.
    // The sight in first person is built by look/props with the same dye.
    const { core, edge } = paint(bow);
    const from = new Vector3(-0.149 * s, beltY(B) + 0.036 * s, -0.193 * s);
    const to = new Vector3(-0.076 * s, m.shY + 0.044 * s, -0.205 * s);
    const dir = to.clone().sub(from).normalize(), cross = new Vector3().crossVectors(dir, rear).normalize();
    const at = (x: number, y: number, z: number) => from.clone().lerp(to, y).addScaledVector(cross, x * s).addScaledVector(rear, z * s);
    const bar = (x: number, lo: number, hi: number, z: number, w: number, d: number, col: RGB, mat: number) => {
      sk.one(id.chest);
      const sections = [lo, hi].map(t => [at(x - w, t, z - d), at(x - w, t, z + d), at(x + w, t, z + d), at(x + w, t, z - d)]);
      prism(g, sections, sk, mat, [...col, 1]);
    };
    bar(0, 0, 1, 0, 0.023, 0.027, core, MAT.leather);
    bar(0, 0.19, 0.98, 0.028, 0.009, 0.004, steel, MAT.metal);
    for (const side of [-1, 1]) {
      bar(0.033 * side, 0.44, 0.962, 0, 0.008, 0.021, steel, MAT.metal);
      bar(0.034 * side, 0.49, 0.9, 0.022, 0.005, 0.003, edge, MAT.cloth);
    }
    bar(0, 0.916, 0.971, 0, 0.047, 0.029, edge, MAT.metal);
    bar(0, 0.063, 0.091, 0, 0.025, 0.03, brass, MAT.metal);
    if (bow.base === 'arc-bolt-mod') for (let i = 0; i < 5; i++) bar(0, 0.271 + 0.032 * i, 0.282 + 0.032 * i, 0, 0.03, 0.034, edge, MAT.cloth);
  }
  // A fastening at the belt for each run. Ribbons follow the upper edge of
  // the coat as the hips turn. The long tails end above the knee hinge.
  for (const reward of rewards) {
    const dye = rgb(reward.tint);
    if (reward.id === 'laundry-ribbon') continue;
    const y = beltY(B);
    const at = (a: number, d: number, h: number) => g.ringPoint(coatRing(B, y - Math.min(d, 0.128) * s, h * s), a, 0, new Vector3()).setY(y - d * s);
    const pendant = (a: number, path: [number, number, RGB][], extra = .056) => {
      const o = g.mark(), q = basis(new Vector3(0, -1, 0), new Vector3(Math.sin(a), 0, Math.cos(a)));
      const rings = path.map(([d, radius]) => ({ c: at(a, d, extra + d * .14), q, rx: radius * s, rz: radius * s, v: d * s }));
      g.tube(rings, light ? 6 : 10, {
        mat: MAT.leather, cap0: true, cap1: true,
        skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o),
        col: (_r, i, _a, out) => { const c = path[i][2]; out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; },
      });
      g.smooth(o);
    };
    const strip = (a: number, w: number, len: number, tilt: number, turn: number, loop = false) => {
      const o = g.mark(), n = light ? 5 : 9;
      g.grid(1, n, (i, j) => {
        const t = i / n, d = loop ? Math.sin(t * Math.PI) * len : t * len;
        const ang = a + tilt * t + w * (j - .5) * (.86 + .14 * Math.cos(t * turn)) + .025 * Math.sin(t * turn);
        const p = at(ang, d + .009, .066 + .014 * Math.sin(t * turn) + .14 * d);
        const colour = i === 0 || i === n - 1 ? brass : dye;
        sk.clear(); B.torsoSkin(p, sk);
        return g.vert(p, sk, j * .027, t * len, MAT.cloth, [...colour, j ? 1 : .68]);
      });
      g.smooth(o);
      const end = g.idx.length;
      for (let i = o.i; i < end; i += 3) g.idx.push(g.idx[i], g.idx[i + 2], g.idx[i + 1]);
    };
    if (reward.id === 'luggage-cord') {
      strip(2.62, .066, .096, .65, 3.4, true);
      strip(2.69, .041, .069, .5, 3.1, true);
    } else if (reward.id === 'heron-tail') {
      strip(4.47, .12, .215, .145, 9);
      strip(4.5, .098, .178, -.096, 6);
    } else if (reward.id === 'cart-tassel') {
      pendant(-1.31, [[.007,.009,brass],[.048,.014,brass],[.06,.02,dye],[.076,.009,hide],[.146,.025,dye],[.152,.022,dye]]);
    } else if (reward.id === 'float-charm') {
      pendant(3.61, [[.014,.008,hide],[.046,.008,brass],[.052,.021,dye],[.073,.027,dye],[.093,.02,dye],[.102,.009,brass]], .071);
    } else if (reward.id === 'steam-streamer') {
      strip(1.91, .136, .188, -.208, 8);
      strip(1.86, .061, .144, .139, 13);
    }
  }
  return g;
}
