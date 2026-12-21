// Furnish the temple roof, Clock Yard, Lift Hall and Kite Ledge. The old
// shrine and signal clock stand on the foundations laid in square.ts.
import type { Build, P3 } from '../build';
import { SQUARE_Y as F, world } from '../../ground/atlas';
import { awning, line, pendant, pipes, sign, supper, tree, X, Z } from './streets';

// North side of the Bell Porch, facing the racer coming up the tea gallery.
// Leave the running line to the stairs clear along its southern side.
export const BELL: P3 = [0.26, 5, -46.54];


// Elevated positions from the plan. Preserve a central landing and hook
// lip at each. The bases of the four columns correspond to the drawn feet.
export const DECKS = {
  gable:  { x: 7.78,  y: 6,  z: -32.61, w: 6.28, d: 3.71, rise: 3, west: true },
  shop:   { x: 31.93, y: 0,  z: -28.82, w: 11.5, d: 3.88, rise: 5, west: true },
  lift:   { x: 58.24, y: 0,  z: -17.31, w: 12.9, d: 3.32, rise: 5, west: true },
  kite:   { x: 49.88, y: 12, z: -64.12, w: 8.14, d: 2.87, rise: 4, west: false },
} as const;

function decks(b: Build) {
  for (const [id, { x, y, z, w, d, rise, west }] of Object.entries(DECKS)) {
    const top = F + y + rise, hx = (west ? d : w) / 2, hz = (west ? w : d) / 2;
    b.box('wood', [x - hx, x + hx], [top - 0.243, top], [z - hz, z + hz], { ghost: true });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = x + sx * (hx - 0.215), c = z + sz * (hz - 0.215);
      b.box('metal', [a - 0.124, a + 0.124], [F + y, top], [c - 0.124, c + 0.124], { ghost: true });
    }
    b.hook('court-' + id, [west ? x - hx - 0.21 : x, top + 0.21, west ? z : z + hz + 0.21], [x, top, z]);
    const rail = (u: number, v: number): P3 => west ? [x - v, top, z + u] : [x + u, top, z + v];
    for (const sign of [-1, 1]) {
      const u = sign * (w / 2 - 0.069);
      b.rail(rail(u, -d / 2 + 0.06), rail(u, d / 2 - 0.06), { high: 0.88, shade: 'red' });
      b.rail(rail(u, d / 2 - 0.06), rail(sign * 1.53, d / 2 - 0.06), { high: 0.88, shade: 'red' });
    }
    if (!west) b.rail(rail(-w / 2, -d / 2 + 0.09), rail(w / 2, -d / 2 + 0.09), { high: 0.88 });
  }
}

// The collision and both drawing distances use these same floor marks.
export const COURT_SEATS: P3[] = [[14.61, 0, -26.94], [52.88, 0, -8.55], [55.06, 0, -8.55]];
export const JARS = [[14.56, -34.77, 1.13], [14.56, -25.32, 1.13], [51.17, -8.58, 1.09], [56.72, -8.61, 1.34]] as const;
export const BURNER: P3 = [DECKS.gable.x + 1.39, DECKS.gable.y + .98, DECKS.gable.z];

function jar(b: Build, [x, z, scale]: typeof JARS[number]) {
  b.mark({ kind: 'court-jar', at: [x,F,z], yaw: 0 }, () => b.pot(x,F,z,scale));
}

function bench(b: Build, p: P3, alongZ = false) {
  const [x, y, z] = world(p), a = alongZ ? 0.228 : 1.05, c = alongZ ? 1.05 : 0.228;
  b.mark({ kind: 'bench', id: COURT_SEATS.includes(p) ? 'court-carp' : undefined, at: [x, y, z], yaw: alongZ ? -Math.PI / 2 : 0, size: [2.1, 0.48, 0.46] }, () =>
    b.box('wood', [x - a, x + a], [y, y + 0.48], [z - c, z + c]));
}

function incense(b: Build) {
  const [x, y, z] = BELL;
  b.box('wood', [x - 1.26, x + 1.26], [F + y, F + y + 3.56], [z - 0.92, z + 0.91], { ghost: true });
  pendant(b, [x - 1.44, y + 3.31, z + 0.72], 'amber', 0.39, 11, 4);
  // Small offerings opposite the gable. The bell keeper's tin and its
  // approach, on the other side of the terrace, keep a free radius of 1.4 m.
  b.box('wood', [8.79, 9.61], [F + 6, F + 6.96], [-34.81, -30.41], { ghost: true });
  b.box('slab', [1.98, 5.46], [F + 6, F + 6.34], [-21.23, -20.14], { ghost: true });
  for (const x of [0.03, 6.09]) line(b, [x, 10.64, -36.05], [x, 10.64, -21.13], 6);
  bench(b, [1.15, 6, -23.39], true);
  for (const z of [-35.47, -29.75]) pendant(b, [5.81, 8.73, z], 'amber', 0.47, 12, 4);
  b.pot(8.74, F + 6, -28.39, 1.22);
  b.pot(0.21, F + 6, -22.02, 0.89);
}

function clockYard(b: Build) {
  // Clock repair shop under the slab opposite a shaded place for tea.
  b.box('wood', [32.76, 33.92], [F, F + 1.13], [-32.36, -25.28], { ghost: true });
  b.box('metal', [33.61, 33.93], [F, F + 4.74], [-33.58, -24.06], { ghost: true });
  pendant(b, [31.22, 4.53, -26.61], 'amber', 0.74, 19, 5);
  pendant(b, [31.22, 4.53, -31.82], 'warm', 0.68, 17, 5);
  awning(b, Z(14.02, 1), -29.81, 3.55, 8.7, 0, 3.73);
  bench(b, COURT_SEATS[0], true);
  supper(b, 16.24, 0, -30.43);
  tree(b, 15.87, 0, -35.51, 5.45);
  jar(b,JARS[0]); jar(b,JARS[1]);
  line(b, [14.33, 6.76, -25.67], [33.64, 6.76, -25.67], 8);
  line(b, [14.21, 8.4, -34.21], [33.78, 8.4, -28.03], 1.14, false);
  pipes(b, Z(14.06, 1), -37.6, -20.44, 0, 5.85);
  sign(b, Z(14.19, 1), -23.83, 2.78, 'watch', 3.43, 0.37);
}

function hall(b: Build) {
  b.box('metal', [59.23, 59.98], [F, F + 4.72], [-23.64, -10.98], { ghost: true });
  for (const z of [-21.49, -17.31, -13.13]) pendant(b, [57.18, 4.63, z], 'amber', 0.37, 17, 5.8);
  bench(b, COURT_SEATS[1]); bench(b, COURT_SEATS[2]);
  jar(b,JARS[2]); jar(b,JARS[3]);
  pipes(b, X(-8.08, -1), 49.2, 59.76, 0, 5.94);
  line(b, [43.13, 6.09, -25.82], [57.04, 6.09, -25.82], 1.03, false);
  for (const x of [51.72, 56.28]) b.rail([x, F, -26.14], [x, F + 12, -49.87], { shade: 'red', gap: 1.75 });
  for (const t of [0.08, 0.41, 0.74]) pendant(b, [54, t * 12 + 4.36, -26 - 24 * t], 'amber', 0.35, 12, 4.55);
}

export const KITE_SEATS = [-4.91, 9.07, 25.52, 39.41];

// Feet are inside the existing perimeter rail. The last two dimensions
// place the shade over the way, on the end of a bent arm.
export const KITE_POSTS = [
  [44.06, 12, -52.17, 1.35, 0], [57.6, 12, -50.1, 0, -1.73],
  [61.91, 12, -60.19, -1.45, 0], [67.91, 12, -57.27, -1.62, 0],
  [68.09, 80, -60.06, 1.57, 0], [76.3, 80, -54.09, 0, -1.61],
  [87.92, 80, -57.3, -1.48, 0], [87.92, 80, -70.28, -1.88, 0],
  [78.18, 80, -77.89, 0, 1.59], [68.09, 80, -71.58, 1.55, 0],
  ...Array.from({ length: 8 }, (_, i) => [62.09, 20.5 + i * 8.5, i % 2 ? -57.3 : -74.48, 1.79, 0]),
];

function ledge(b: Build) {
  for (const x of KITE_SEATS) {
    bench(b, [x, 12, -61.25]);
    b.pot(x + 1.69, F + 12, -61.21, 1.03);
    pendant(b, [x, 14.83, -60.56], 'warm', .31, 12, 6.5);
  }
  for (const [i, [x, y, z, dx, dz]] of KITE_POSTS.entries())
    pendant(b, [x + dx, y + 3.18, z + dz], i % 3 === 0 ? 'cool' : 'warm', .53, 23, 8.7);
  bench(b, [47.99, 12, -65.13]);
  bench(b, [51.47, 12, -65.13]);
  tree(b, 60.25, 12, -63.47, 4.03);
  for (const x of [46.42, 53.29]) pendant(b, [x, 15.67, -63.12], 'amber', 0.61, 11, 4);
  line(b, [9.06, 16.41, -61.42], [25.52, 16.41, -61.42], 7);
  line(b, [25.52, 16.41, -61.42], [39.41, 16.41, -61.42], 6);
  line(b, [39.41, 16.41, -61.42], [46.15, 16.41, -63.06], 4);
}

export function court(b: Build) {
  decks(b);
  incense(b);
  clockYard(b);
  hall(b);
  ledge(b);
}
