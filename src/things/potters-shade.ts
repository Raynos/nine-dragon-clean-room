// Two closed canvas backs face one another under the Riverside spiral.
// The body's long side and the roof have independent turns in the film.
// Keep the existing collision outline legible even through the opening.
import { Shape, type V3 } from '../look/parts/shape';
import { BARE, CHINA, DARK, ENAMEL, RED_WOOD, STEEL, WOOD, bowl, dye, dyed, painted, turned } from '../look/things/make';
import type { Part } from '../zone/city/painted';
import { Cloth } from './cloth';
import { PLANK, ROPE, type Form, type Level } from './forms';

const clay = dyed([.59, .184, .065], { grime: .33, wet: .22 });
const slip = dyed([.88, .56, .31], { grime: .24, wet: .18 });
const ink = painted([.035, .199, .19], { grime: .38, wet: .36 });
const cord = dyed([.88, .42, .07], { wet: .55 });
// The river leaves the exposed brass dull, especially at the shoe.
export const tarnished = dyed([.61, .346, .091], { metal: .26, wet: .56, grime: .31 });
const FOOT = -1.1, SILL = FOOT + .80, POST = 1.54;
const DEG = Math.PI / 180;
// The deep sill carries the uprights. Set the pair at the service window
// behind its edge, and the one on the inside of the stair turn beside them.
const seat = (x: number, front: boolean, pots: boolean) =>
  front ? !pots && x < 0 ? -.18 : .68 : pots && x < 0 ? -.307 : -1.052;

// A blue sampan with a triangular sail recurs here and at the crossing.
export function imprint(s: Shape, at: V3, angle: number, r: number): void {
  s.at(at, angle, () => {
    s.box([-r, -r, -.018], [r, r, .012], slip, { bevel: .009 });
    const line = (points: [number, number][]) =>
      s.tube(points.map(([x, y]) => [x * r, y * r, .013]), r * .073, ink, 5);
    line([[-.79, -.25], [-.52, -.58], [.56, -.58], [.8, -.25], [-.79, -.25]]);
    line([[-.46, -.1], [.12, .71], [.12, -.25]]);
    line([[.11, .57], [.56, -.055], [.12, -.055]]);
  });
}

// The top of each cap can be landed on. Hold the centre near its measured
// 66.97 m. Take the outer seam round the lip to show its dark reverse.
function canopy(c: Cloth, s: Shape, angle: number, high: boolean, level: Level) {
  const co = Math.cos(angle), si = Math.sin(angle);
  const at = (u: number, v: number, fall = 0): V3 => {
    const x = (u - .5) * 4.4, z = (v - .5) * 3.6;
    const sag = Math.sin(u * Math.PI) * Math.abs(v - .5);
    return [x * co + z * si, (high ? 1.714 : 1.654) - .04 * Math.abs(2 * v - 1) - .017 * sag - fall, z * co - x * si];
  };
  const n = [14, 5, 2][level]!;
  c.lit = { clean: .17 };
  c.sheet(n, [10, 4, 2][level]!, (u, v) => ({
    at: at(u, v), u: 4.4 * u, v: v * 3.6, shade: .92, wet: Math.abs(2 * v - 1),
    pale: u > .76 && u < .88 ? .7 : 0, loose: .1 * Math.sin(Math.PI * u),
  }));
  for (const side of [0, 1]) {
    c.lit = { hue: [.69, .68, .59] };
    c.sheet(n, level ? 1 : 3, (u, t) => {
      const x = side ? u : 1 - u;
      // Fold back the old fringe where the camera moves under the cap.
      const [a, b, d] = at(x, side, (.051 + .008 * Math.sin(x * 29)) * t);
      const lip = (side ? -1 : 1) * t * t * .027;
      return { at: [a + si * lip, b, d + co * lip], u: x * 4.4, v: .19 * t,
        pale: t > .87 ? .8 : 0, shade: .93, wet: t, loose: .5 * t };
    });
    if (!level) {
      const edge = side ? .988 : .012;
      s.tube([at(.015, edge, .031), at(.5, edge, .029), at(.985, edge, .031)], .021, WOOD, 6);
      s.tube([at(edge, .014, .028), at(edge, .5, .035), at(edge, .986, .028)], .021, WOOD, 6);
    }
  }
  if (level === 2) return;
  // The two tops are skewed against their posts. A batten's end may be
  // inboard of its post, so take each brace to a seat under that roof.
  for (const x of [-POST, POST]) for (const front of [false, true]) {
    const z = seat(x, front, high);
    const u = .5 + (x * co - z * si) / 4.4;
    const v = Math.min(.957, Math.max(.043, .5 + (x * si + z * co) / 3.6));
    s.tube([[x, 1.42, z], at(u, v, .009)], .039, WOOD, 5);
    if (!level) s.tube([at(u - .047, v, .034), at(u + .047, v, .034)], .036, PLANK, 6, true);
  }
  // A piece of used sailcloth has been sewn over the split top.
  const centre = high ? .26 : .57;
  c.lit = { hue: [.62, 1.04, 1.06], clean: .58 };
  c.sheet(4, 2, (u, v) => ({ at: at(centre + (u - .5) * .235 + .035 * v, .28 + v * .26, -.012),
    u, v, pale: .75, shade: .84 + .14 * v }));
  if (!level) for (let i = 0; i < 7; i++) {
    const u = centre + (i - 3) * .034;
    s.tube([at(u - .007, .266, -.018), at(u + .005, .302, -.021)], .007, ROPE, 4);
  }
}

function tied(c: Cloth, s: Shape, side: number, level: Level, tucked: boolean) {
  const a = side > 0 ? 1.21 : 1.07;
  const hem = (u: number, v: number): V3 => {
    const gather = v < .68 ? Math.min(1, 12 * v) : 1 - ((v - .68) / .75) ** 1.4;
    const shoulder = Math.min(1, Math.max(0, (.62 - v) / .15));
    const inner = .055 + (a + (1.365 - a) * shoulder) * gather;
    const fold = Math.cos(u * 31 + v * 1.9) * (.063 - .03 * gather);
    const depth = Math.min(1, v / .11, Math.max(0, (.605 - v) / .17));
    return [side * (inner + (1.56 - inner) * u), 1.377 - 1.615 * v - .085 * Math.sin(Math.PI * u) * (1 - v),
      (tucked ? -.18 : 1.025 - .345 * depth) + fold];
  };
  c.lit = { inner: true, clean: .41, hue: [1, .94, .79] };
  c.sheet([18, 6, 2][level]!, [12, 4, 3][level]!, (u, v) => {
    const f = side < 0 ? u : 1 - u;
    return { at: hem(f, v), u: 1.58 * f, v: 1.64 * v, shade: .69 + .26 * Math.sin(f * 16) ** 2,
      wet: v * v * .6, loose: Math.abs(v - .68) * v * .42, pale: f < .06 ? .72 : 0 };
  });
  if (level) return;
  // A strap around the gathered folds and two twisted strands at the toggle.
  const y = .236, x = side * (a + 1.54) / 2;
  const tie = tucked ? -1.205 : 0;
  for (const k of [-1, 1]) {
    const strand = Array.from({ length: 14 }, (_, i): V3 => {
      const r = i / 13, bend = k * Math.sin(3 * Math.PI * r);
      return [side * (a + (1.61 - a) * r), y + r * .055 + bend * .013,
        tie + 1.10 + Math.sin(Math.PI * r) * .05 + k * Math.cos(3 * Math.PI * r) * .013];
    });
    s.tube(strand, .012, k === 1 ? cord : ROPE, 5);
  }
  s.tube([[x - side * .064, y - .09, tie + 1.147], [x + side * .04, y + .134, tie + 1.156]], .021, BARE, 7, true);
  // Tiny old triangular holes on the bound edge, above the new pull.
  for (let i = 0; i < 5; i++) {
    const [u, v, z] = hem(.045, .36 + i * .045);
    s.tube([[u - .013, v, z + .006], [u, v - .024, z + .006], [u + .012, v, z + .006]], .006, DARK, 4);
  }
  if (side === 1) {
    s.tube([[x, y, 1.14], [x - .09, y - .20, 1.15], [x - .176, y, 1.125]], .011, ROPE, 5);
    imprint(s, [x - .09, y - .245, 1.145], 0, .10);
  }
}

function drying(s: Shape, pots: boolean) {
  const y = SILL + .011;
  if (pots) {
    for (const [x, z, r, h] of [[-.59, .72, .116, .237], [-.88, .68, .15, .32], [.82, .62, .17, .404]] as const) {
      turned(s, [x, y, z], [[.59*r, 0], [r, .36*h], [.84*r, .67*h], [.42*r, .81*h],
        [.42*r, .94*h], [.54*r, h], [.4*r, h], [.35*r, .84*h], [0, .63*h]], clay, 12,
      { paints: [clay, clay, slip, clay, ink, CHINA, clay, DARK] });
    }
    bowl(s, [.38, y, .88], .145, .1, ink, CHINA, 12);
    s.tube([[.28, y + .103, .993], [.44, y + .164, .726]], .009, BARE, 5);
  } else {
    // Upright tiles stand in separate comb slots so the slip can dry.
    s.box([-.97, y, .635], [.96, y + .063, .928], RED_WOOD);
    for (let i = 0; i < 9; i++) {
      const x = -.83 + i * .205;
      s.at([x, y + .054, .79], 26 + 4 * (i % 3), () => {
        const y1 = .244 - .004 * (i % 4);
        s.box([-.022, 0, -.10], [.022, y1, .094], dye(i % 3 ? clay : slip, .81 + (7*i % 5) * .075),
          { top: CHINA, bevel: .004 });
        // Test a brushload on the edge before firing the glaze.
        if (i !== 3 && i !== 7) {
          const t = .158 + .012 * (i % 4);
          s.tube([[-.02, t, .094], [.006, t + .012, .094], [.022, t + .01, .087]], .009, ink, 4);
        }
      });
    }
    imprint(s, [-.73, y + .22, .975], 5, .145);
    s.tube([[-1.01, y + .1, .959], [.98, y + .1, .959]], .013, ROPE, 5);
  }
  for (const side of [-1, 1]) {
    const x = side * 1.29;
    s.box([x - .19, SILL, -.85], [x + .18, SILL + .24, -.39], WOOD, { top: BARE });
    for (let i = 0; i < 3; i++) {
      const a = x - .19 + i * .108;
      s.box([a, SILL, -.864], [a + .092, SILL + .26, -.852], i === 1 ? BARE : PLANK);
    }
  }
  bowl(s, [-.18, y, -.87], .19, .117, CHINA, ink, 14);
  bowl(s, [-.18, y + .074, -.87], .19, .117, clay, CHINA, 14);
  imprint(s, [.45, SILL - .278, -1.134], 180, .172);
}

function shed(angle: number, pots: boolean, level: Level): Form {
  const c = new Cloth(), s = new Shape();
  canopy(c, s, angle, pots, level);
  for (const side of [-1, 1]) {
    const tucked = !pots && side < 0;
    tied(c, s, side, level, tucked);
    // A rolled blind over the side counter, seen going the other way.
    c.lit = { inner: true, clean: .24 };
    c.sheet([12, 5, 2][level]!, [5, 2, 1][level]!, (u, v) => {
      const back = seat(side, false, pots), front = seat(side, true, pots);
      const z = back + (front - back) * (side > 0 ? 1 - u : u);
      return { at: [side * (1.54 + .018 * Math.sin(19 * u)), 1.424 - (.097 + .061 * u) * v, z],
        u: 2 * u, v: v * .7, wet: v * .56, loose: .26 * v, shade: .81 + .14 * Math.cos(u * 21) };
    });
    for (const end of [-1, 1]) {
      const x = POST * side, z = seat(side, end > 0, pots);
      if (level === 2) {
        c.lit = { is: 'goods', plain: true, hue: [.14, .09, .047] };
        c.box([x - .06, SILL, z - .06], [x + .06, 1.584, z + .06]);
        continue;
      }
      s.box([x - .048, FOOT, z - .047], [x + .048, 1.49, z + .047], end === side ? RED_WOOD : WOOD);
      if (!level) {
        s.box([x - .069, FOOT, z - .069], [x + .069, FOOT + .159, z + .069], STEEL, { top: tarnished });
        s.tube([[x, .983, z], [x - .4 * side, 1.366, z]], .036, PLANK, 5);
        s.box([x - .055, .95, z - .056], [x + .055, 1.035, z + .056], tarnished);
      }
    }
    if (level === 2) continue;
    // The tiles need room to stand and dry on the sill. Sling the short
    // half of the blind on a second rail inside the service opening.
    if (tucked) s.box([-1.54, 1.343, -.215], [1.54, 1.407, -.15], WOOD);
    s.box([-1.61, 1.342, side * 1.05 - .048], [1.61, 1.438, side * 1.05 + .048], WOOD);
    s.box([side * 1.545 - .042, 1.361, -1.12], [side * 1.545 + .042, 1.501, 1.12], WOOD);
    if (!level) {
      s.tube([[side * 1.55, 1.354, 1.1], [side * 1.27, 1.394, 1.12], [side * .65, 1.416, 1.114]], .016, ROPE, 6);
      for (let i = 0; i < 3; i++) {
        const x = -1.62 + i * 1.08, z = side * 1.098;
        s.box([x, FOOT + .067, z - .02], [x + 1.068, SILL - .045, z + .02], i === 1 ? ink : RED_WOOD);
        const edge = z + side * .02;
        s.box([x, FOOT + .165, edge - .01], [x + 1.068, FOOT + .211, edge + .01], ENAMEL);
      }
    }
  }
  if (level) {
    c.lit = { is: 'goods', plain: true, hue: [.143, .095, .054] };
    c.box([-1.62, FOOT, -1.105], [1.62, SILL, 1.105]);
    if (level === 1) {
      c.lit = { is: 'goods', plain: true, hue: [.56, .193, .067] };
      for (const x of [-.89, -.58, .77]) c.lump([x, SILL + .143, .69], [.125, .19, .134], 1, x, .12);
    }
  } else {
    s.box([-1.596, FOOT, -1.065], [1.596, SILL - .04, 1.065], WOOD);
    for (let i = 0; i < 6; i++) {
      const z = -1.154 + i * .385;
      s.box([-1.663, SILL - .046, z], [1.663, SILL + .011, z + .377], i % 3 ? PLANK : BARE, { bevel: .007 });
    }
    drying(s, pots);
  }
  return level === 2 ? { cloth: c } : { cloth: c, frame: s };
}

// Distinct cache entries for these two trades. Never re-use a pressed
// canvas on another tent when close and middle forms are rebuilt.
const cut = (no: number, angle: number) => ({
  address: 'potter ' + no, near: 10, middle: 95, l: [3.4], w: [2.4],
  form: (_l: number, _w: number, _seed: number, level: Level) => shed(angle * DEG, no === 163499, level),
});
const tiles = cut(163489, 178.83 - 229.66), pots = cut(163499, 82.34 - 346.46);
export function shadeAt(p: Pick<Part, 'no' | 'kind' | 'x' | 'y' | 'z' | 'l' | 'h' | 'w'>) {
  if (p.kind !== 'tent' || p.y !== 65.3 || p.l !== 3.4 || p.h !== 2.6 || p.w !== 2.4) return;
  if (p.no === 163489 && p.x === -.45 && p.z === -139.46) return tiles;
  if (p.no === 163499 && p.x === -2.98 && p.z === -142.9) return pots;
}
