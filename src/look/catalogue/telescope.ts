// Keep the catalogue's housing, pedestal and aim. Its eyepieces were on
// the centres of its objectives, 164 mm apart. Behind the prism housing
// they sit 65 mm apart, with the glass recessed inside the rubber.
import type { Corners, Green } from '../green/green';
import type { Props } from './catalogue';

type Shell = Corners & { readonly index: Uint32Array };
type Finish = readonly [red: number, green: number, blue: number, roughness: number, metal: number];
// Square roots of the three reflectances, as on the catalogue page.
const ENAMEL: Finish = [.182, .245, .233, .38, .16];
const BRASS: Finish = [.71, .532, .31, .33, .72];
const NICKEL: Finish = [.59, .566, .505, .32, .68];
const IRON: Finish = [.125, .145, .144, .42, .23];
const FOOT: Finish = [.305, .29, .246, .69, 0];
const RUBBER: Finish = [.079, .085, .087, .64, .01];
const GLASS: Finish = [.061, .134, .17, .065, .03];
const made = new WeakMap<Shell, Shell>();

/** Work once on the unturned housing. The raw vertices also serve other catalogue users. */
function housing(q: Shell): Shell {
  const ready = made.get(q);
  if (ready) return ready;
  const { place: p, mat, index } = q, own = q.own.slice(), metal = q.metal.slice(), rough = q.rough.slice();
  const skip = new Uint8Array(mat.length);
  for (let i = 0; i < mat.length; i++) {
    const y = p[3 * i + 1]!, z = p[3 * i + 2]!, m = mat[i]!;
    // The old glasses, their plugs and the two tubular extensions on +z.
    const sleeve = m === 1 && (Math.abs(z - .198) < .0002 || Math.abs(z - .217) < .0002);
    if (m >= 4 || y > 1.2 && (sleeve || (m === 2 || m === 3) && z > .197)) { skip[i] = 1; continue; }
    const finish = m === 0 ? FOOT : m === 2 ? BRASS : m === 3 ? (Math.abs(z) < .1 && y > .9 ? IRON : NICKEL)
      : z > .18 && y > 1.15 ? NICKEL : y < 1.08 ? IRON : ENAMEL;
    own[3 * i] = finish[0]; own[3 * i + 1] = finish[1]; own[3 * i + 2] = finish[2];
    rough[i] = Math.round(255 * finish[3] * .69 + rough[i]! * .31);
    metal[i] = Math.round(255 * finish[4]);
  }
  const faces: number[] = [];
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j]!, b = index[j + 1]!, c = index[j + 2]!;
    if (!(skip[a] || skip[b] || skip[c])) faces.push(a, b, c);
  }
  const shell = { ...q, own, rough, metal, index: Uint32Array.from(faces) };
  made.set(q, shell);
  return shell;
}

/** Circumference in the xy plane. As the cut comes towards the eye it also turns over the lip and back inside. */
function rings(g: Green, x: number, y: number, sides: number, dir: 1 | -1, aspect = 1, stamped = false) {
  let previous = -1;
  return (radius: number, depth: number, slope: number, finish: Finish, aperture = 0): void => {
    const first = g.points, [r, green, b, rough, metal] = finish;
    const radial = Math.cos(slope), along = Math.sin(slope) * dir;
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides, c = Math.cos(a), s = Math.sin(a) * dir;
      g.point([x + radius * c, y + aspect * radius * s, depth * dir], [radial * c, radial * s / aspect, along],
        .5 + c * aperture * .5, .5 + s * aperture * .5, [stamped ? 1 : 2, 0, 2 * r], .96, rough, metal, green, b);
      if (previous < 0) continue;
      const next = (i + 1) % sides;
      g.tri(previous + i, previous + next, first + i);
      if (radius) g.tri(previous + next, first + next, first + i);
    }
    previous = first;
  };
}

function faceplate(g: Green): void {
  const rim = rings(g, 0, 1.276, 40, 1, .657);
  rim(.174, .182, .05, BRASS);
  rim(.165, .215, .32, NICKEL);
  rim(.161, .221, 1.02, NICKEL);
  rim(.154, .222, 1.54, BRASS);
  rim(.151, .220, 2.54, IRON);
  rim(.15, .219, 2.82, IRON);
  const plate = rings(g, 0, 1.276, 40, 1, .625, true);
  plate(.159, .219, .34, NICKEL, .159 / .16);
  plate(.149, .222, Math.PI / 2, NICKEL, .149 / .16);
  plate(0, .222, Math.PI / 2, NICKEL);
  for (const side of [-1, 1]) for (const up of [-1, 1]) {
    const x = .108 * side, y = 1.276 + up * .047, ring = rings(g, x, y, 10, 1);
    ring(.007, .221, 0, IRON);
    ring(.007, .224, .47, BRASS);
    ring(.0053, .225, 1.24, BRASS);
    ring(0, .225, Math.PI / 2, BRASS);
    // A screwdriver slot, each head left at a different angle.
    const angle = side * 1.25 + up * .69, c = Math.cos(angle), s = Math.sin(angle), i = g.points;
    for (const a of [-.0055, .0055]) for (const b of [-.00088, .00088])
      g.point([x + c * a - s * b, y + s * a + c * b, .2252], [0, 0, 1], 0, 0, [2, 0, .025], .21, .76, .1, .01, .01);
    g.tri(i, i + 2, i + 1); g.tri(i + 1, i + 2, i + 3);
  }
}

function lens(g: Green, x: number, y: number, z: number, r: number, dir: 1 | -1): void {
  const ring = rings(g, x, y, 20, dir), curvature = r / .45;
  for (const d of [1, .57, 0]) {
    const angle = Math.asin(d * r / curvature);
    ring(r * d, z - curvature * (1 - Math.cos(angle)), Math.PI / 2 - angle, GLASS, d);
  }
}

export function telescope(g: Green, props: Pick<Props<'telescope'>, 'corners'>): number {
  const start = g.triangles, shell = housing(props.corners('telescope')), { index } = shell;
  const first = g.copies(shell, 0, () => 0);
  for (let i = 0; i < index.length; i += 3) g.tri(first + index[i]!, first + index[i + 1]!, first + index[i + 2]!);
  faceplate(g);
  for (const side of [-1, 1]) {
    const x = side * .0325, ring = rings(g, x, 1.276, 20, 1);
    ring(.031, .214, 0, BRASS);
    ring(.031, .225, .35, BRASS);
    ring(.025, .228, .87, NICKEL);
    ring(.024, .232, .1, NICKEL);
    ring(.024, .264, 0, IRON);
    ring(.027, .266, -.6, BRASS);
    ring(.027, .274, .19, BRASS);
    ring(.024, .277, .53, RUBBER);
    ring(.024, .301, .2, RUBBER);
    ring(.022, .305, 1.2, RUBBER);
    ring(.018, .305, 1.95, RUBBER);
    ring(.015, .301, 2.85, RUBBER);
    ring(.015, .288, Math.PI, RUBBER);
    lens(g, x, 1.276, .297, .0157, 1);
    lens(g, side * .082, 1.368, .295, .067, -1);
  }
  return g.triangles - start;
}
