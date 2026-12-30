// Kang's doorman's umbrella. The socket is at the top hand, +Y up the
// shaft. All parts share a material and draw together with the frame.
import { Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring, type TubeOpts } from './geo';
import { RIB } from '../move/canopy';

export const SHADE = { radius: RIB.radius, hub: .84, peg: .43, runner: .532, ribs: 10 };
const drop = (t: number) => RIB.drop * Math.pow(t, 1.9);
export const JOINT = { r: SHADE.peg * SHADE.radius, y: SHADE.hub - drop(SHADE.peg) - .009 };

export class Cut {
  tip = 0;
  readonly tips: number[] = [];
  cloth = 0;
  runner = 0;
  fixed = 0;
  readonly stays: number[] = [];
}

export function umbrellaGeo(s = 1, phone = false, layout = new Cut()): Geo {
  const g = new Geo(), sk = new Skin().one(0), up = new Quaternion(), p = new Vector3();
  const { radius, hub, ribs, runner } = SHADE;
  const rows = phone ? [.023, .19, .43, .68, .88, .967, .984, 1] : [.023, .075, .177, .31, .43, .61, .736, .855, .93, .97, .981, .989, 1];
  const STEEL = [.293, .318, .359], DARK = [.044, .049, .061], BRASS = [.435, .24, .088], WOOD = [.126, .052, .021];
  const skin: TubeOpts['skin'] = (_r, _i, _a, _p, o) => o.one(0);
  const tint = (c: number[]): TubeOpts['col'] => (_r, _i, a, o) => {
    const light = .87 + .1 * Math.cos(2 * a);
    o[0] = c[0] * light; o[1] = c[1] * light; o[2] = c[2] * light;
  };
  const ring = (y: number, r: number): Ring => ({ c: new Vector3(0, y * s, 0), q: up, rx: r * s, rz: r * s, v: y });
  // The panels are cut on the bias. Each seam forms a channel near
  // the hub. Scallops carry the water out to the ten covered tips.
  for (const outer of [true, false]) {
    const per = phone ? 3 : 6, nu = ribs * per;
    // Match the outer contour exactly. The underside needs fewer
    // rings where its shape is held by the stretchers.
    const bands = outer ? rows : rows.filter(t => t <= .023 || t >= .4 || (!phone && t === .177));
    const mark = g.mark();
    g.grid(nu, bands.length - 1, (i, j) => {
      const t = bands[i]!, a = j / nu * Math.PI * 2, between = Math.abs(Math.sin(a * ribs * .5));
      const r = t * radius * (1 - .073 * between * t);
      const panel = Math.floor(j / per), selvedge = j % per === 0;
      const gather = between * (.007 * Math.sin(a * 13 + t * 2.3) + .004 * Math.sin(9 * a - 6 * t)) * t;
      const height = hub - drop(t) + .025 * between * t * t + gather - (outer ? 0 : .004);
      p.set(Math.sin(a) * r, height, Math.cos(a) * r).multiplyScalar(s);
      const v = (outer ? 1 : .59) * (selvedge ? .63 : 1 + .12 * Math.sin(panel * 3.91));
      // Old copper thread under the rolled black binding, visible inside too.
      const piping = t >= .981 && t < .986;
      const c = piping ? [.19, .104, .042, .91] : [.014 * v, .017 * v, .023 * v, t === 1 ? .69 : .97];
      const n = g.vert(p, sk, Math.sin(a) * r, Math.cos(a) * r, outer ? MAT.shell : MAT.sole, c);
      if (outer && t === 1 && !j) layout.tip = n;
      if (outer && t === 1 && selvedge && j < nu) layout.tips.push(n);
      return n;
    }, outer);
    g.smooth(mark);
  }
  layout.cloth = g.verts;
  const rod = (base: Vector3, tip: Vector3, w: number, colour: number[], sides: number, closed = false) => {
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), tip.clone().sub(base).normalize());
    const mark = g.mark();
    g.tube([base, tip].map((c, v) => ({ c, q, v, rx: w * s, rz: w * s })), sides,
      { skin, mat: MAT.metal, col: tint(colour), cap1: closed });
    g.smooth(mark);
  };
  const steps = phone ? [.018, .43, .77, 1] : [.018, .22, .43, .61, .78, .93, 1];
  const directions = Array.from({ length: ribs }, (_, i) => {
    const a = i / ribs * Math.PI * 2;
    return new Vector3(Math.sin(a), 0, Math.cos(a));
  });
  for (const d of directions) {
    const along = (t: number) => d.clone().multiplyScalar(radius * t).setY(hub - drop(t) - .009).multiplyScalar(s);
    const mark = g.mark();
    g.tube(steps.map(t => ({
      c: along(t), q: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().setY(-.59 * t).normalize()),
      rx: .0046 * s, rz: .0046 * s, v: t,
    })), phone ? 3 : 4, { skin, mat: MAT.metal, col: tint(STEEL) });
    g.smooth(mark);
    rod(along(.973), along(1.021), .009, BRASS, phone ? 3 : 5, true);
    if (!phone) rod(along(.414), along(.446), .011, DARK, 4);
  }
  // The inner row of each stretcher rides down with the runner.
  for (const d of directions) {
    const n = g.verts;
    rod(d.clone().multiplyScalar(.016 * s).setY(runner * s), d.clone().multiplyScalar(JOINT.r * s).setY(JOINT.y * s), .0045, DARK, 4);
    for (let i = 0; i < 5; i++) layout.stays.push(n + i);
  }
  const lathe = (section: number[][], mat: number, col: number[]) => {
    const mark = g.mark();
    g.tube(section.map(([y, r]) => ring(y, r)), phone ? 6 : 9, { mat, skin, col: tint(col), cap0: true, cap1: true });
    g.smooth(mark);
  };
  layout.runner = g.verts;
  lathe([[runner - .071, .011], [runner - .066, .016], [runner - .013, .015], [runner - .007, .026], [runner + .009, .023]], MAT.metal, BRASS);
  layout.fixed = g.verts;
  lathe([[.065, .0093], [.126, .008], [.817, .008], [.858, .014], [.955, .004]], MAT.metal, STEEL);
  lathe([[.804, .013], [.825, .027], [.846, .031], [.87, .012]], MAT.metal, DARK);
  lathe([[.854, .022], [.862, .018], [.878, .01]], MAT.metal, BRASS);
  const mark = g.mark(), bend = .045, turns = phone ? 6 : 11;
  const crook: Ring[] = Array.from({ length: turns }, (_, i) => {
    const a = Math.PI * 1.17 * (1 - i / turns);
    return { ...ring(-.142 - bend * Math.sin(a), .013), v: i * .021,
      c: new Vector3(0, -.142 - bend * Math.sin(a), bend * (1 - Math.cos(a))).multiplyScalar(s),
      q: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -a) };
  });
  g.tube([...crook, ring(.056, .014), ring(.071, .012)], phone ? 7 : 10, { mat: MAT.leather, skin, col: tint(WOOD), cap0: true, cap1: true });
  g.smooth(mark);
  lathe([[.059, .014], [.07, .015], [.077, .011]], MAT.metal, BRASS);
  return g;
}
