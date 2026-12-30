// The way through the Hanging Village and what holds it: planks, steps, the stair, the great ropes, and the line one clips on to.
import type { Solid } from '../../core/place';
import { edge } from '../../zone/city/edges';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { HEMP, IRON, lashing, luck, postLashing, slack } from './houses';
import { rockAt } from './rock';
import { STANDS as WHEEL } from '../village-wheel/where';
import { FLIGHTS, HOUSES, LANDINGS, LOW, PATH, PLATES, ROPES, ROW, TURNS, floorOf, ropeAt } from './where';

const RAD = Math.PI / 180, wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.35 * k, 1.08 * k, .82 * k], wet: .35, grime: .45 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .45 }, STEEL: Paint = { scan: 'plain', tint: [.45, .46, .48], metal: 1, wet: .6 };

/** a rail of poles on posts, with rope where a pole is missing. The line runs along the drop */
export function poles(s: Shape, line: readonly V3[], id: string): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(long / 1.7)), at = (k: number, up: number): V3 => { const t = k / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t]; };
    for (let k = i ? 1 : 0; k <= n; k++) { s.tube([at(k, -.35), at(k, 1.12)], .048, wood(1.1), 7, true); postLashing(s, at(k, .9), .048, 2); }
    for (let k = 0; k < n; k++) {
      const c = luck(id, i * 40 + k); if (c < .62) s.tube([at(k, .99), at(k + 1, .97)], .036, wood(.9 + c * .5), 6); else slack(s, at(k, 1), at(k + 1, 1), .07, .024);
      if (c < .8) s.tube([at(k, .5), at(k + 1, .52)], .024, OLD, 5); else slack(s, at(k, .55), at(k + 1, .55), .09, .018);
    }
  }
}
/** one plate of planks between two houses: boards across the way, on two beams, with brackets back to the rock */
function plate(s: Shape, { from, to, front, deep, row }: (typeof PLATES)[number], k: number): void {
  const y = floorOf(row), n = Math.round((to - from) / .235), w = (to - from) / n, back = front - deep;
  for (let i = 0; i < n; i++) { const c = luck('plate', k * 60 + i), z = from + i * w; s.box([back, y - .045, z + .006], [front + (luck('end', k * 60 + i) - .4) * .12, y + .028 + (c - .5) * .01, z + w - .006], wood(.78 + c * .55), { skip: 'x' }); }
  for (const x of [front - .22, front - 1.7]) s.box([x - .09, y - .27, from - .06], [x + .09, y - .05, to + .06], OLD, { bevel: .012 });
  for (let z = from + .5; z < to; z += 1.9) s.tube([[front - .25, y - .2, z], [rockAt(y - 1.6, z) + .1, y - 1.6, z]], .06, OLD, 6);
}
/** The path from Gold Street, a board for each step on two long poles, and the line along the rock with its iron eyes. The houses of the second street were
 *  built on it: from the first street it comes down to their terrace, and its foot in the yards ends at boards under their floor */
export function path(s: Shape): void {
  const { x: [x0, x1], z: [z0, z1], n, wide, rise, first } = PATH, h = wide / 2, at = (t: number, off: number, up: number): V3 => [x0 + (x1 - x0) * t + off, first + rise * (n - 1) * t + up, z0 + (z1 - z0) * t], tread = (z1 - z0) / (n - 1);
  const BUILT = [9, 30] as const; for (let i = 0; i < n; i++) { if (i > BUILT[0] && i < BUILT[1]) continue; const c = luck('step', i), [x, y, z] = at(i / (n - 1), 0, 0); s.box([x - h, y - .06, z - tread / 2 - .02], [x + h + (c - .4) * .1, y + .02, z + tread / 2 + .012], wood(.8 + c * .5), { bevel: .008, skip: 'x' }); }
  const foot = (BUILT[0] + .3) / (n - 1), head = BUILT[1] / (n - 1); for (const o of [-h + .5, h - .16]) for (const [a, b] of [[-.01, foot], [head, 1.01]] as const) s.tube([at(a, o, -.2), at(b, o, -.2)], .1, OLD, 8, true);
  poles(s, [at(0, h - .1, 0), at(foot, h - .1, 0)], 'foot'); poles(s, [at(head + .05, h - .1, 0), at(1, h - .1, 0)], 'path');
  for (let i = 0; i < 11; i++) { const c = luck('shut', i), [x, y, z] = at(foot, -h + .13 + i * (wide - .26) / 10, 0); s.box([x - .12, y - .3, z + .2 + c * .02], [x + .115, y + 2.1 + c * .15, z + .24 + c * .02], wood(.7 + c * .5), { skip: 'y' }); }
  const eyes = Array.from({ length: 5 }, (_, i): V3 => { const p = at(head + (1 - head) * i / 4, 0, 1.25); return [rockAt(p[1], p[2]) + .52, p[1], p[2]]; }); s.tube(eyes, .012, STEEL, 5);
  for (const [x, y, z] of eyes) { s.tube([[x - .5, y + .05, z], [x, y, z]], .018, IRON, 5); s.tube(Array.from({ length: 8 }, (_, i): V3 => [x, y + Math.sin(i * .9) * .04, z + Math.cos(i * .9) * .04]), .011, IRON, 4); }
}
/** Rails that stand nowhere in the city, so they are solid here too: beside the foot of the stair, across the first row's end and the step before it, across the
 *  landing of the fourth row, which nobody lives on, and at three corners of the fifth */
const CORNER: readonly V3[] = [[-175.74, floorOf(1), -93.6], [-176.97, floorOf(1), -93.6], [-176.99, floorOf(1), -92.4]];
const FIFTH = floorOf(4), OURS: readonly (readonly V3[])[] = [
  [[-173.45, ROW, -124.6], [-173.45, ROW, -123.2]], [[-176.38, ROW, -89.65], [-178.7, ROW, -89.65]], [[-174.95, ROW, -94.45], [-175.7, ROW, -94.45]],
  [[LANDINGS[5]!.x + LANDINGS[5]!.deep / 2 - .1, LANDINGS[5]!.y, LANDINGS[5]!.z + .68], [LANDINGS[5]!.x - LANDINGS[5]!.deep / 2 + .3, LANDINGS[5]!.y, LANDINGS[5]!.z + .68]],
  [[-174.95, FIFTH, -114.2], [-174.95, FIFTH, -112.2], [-175.35, FIFTH, -112.2]], [[-175.66, FIFTH, -107.3], [-175.66, FIFTH, -105.9]], [[-175.66, FIFTH, -102.4], [-175.66, FIFTH, -100.4], [-176.2, FIFTH, -100.4]],
  // (the second row's south end, where its boards step back by a metre: the city's rail ends before that corner, and whoever ran on fell 14 m. Mission 16, 25 December 2026)
  CORNER,
];
/** a rail from there to there, for him to run against */
const between = (a: V3, b: V3): Solid => ({ x: (a[0] + b[0]) / 2, y: a[1] + .53, z: (a[2] + b[2]) / 2, hx: Math.max(.045, Math.abs(a[0] - b[0]) / 2), hy: .53, hz: Math.max(.045, Math.abs(a[2] - b[2]) / 2), tone: 'wall' });
/** the open side of the stair's first flight, where a rope is drawn: he leapt over it, down to the yards. An unseen edge stands over its lower part; over the rest the tool lays one (tools/zone/rails.mjs) */
const flightRail = (): Solid[] => { const n = 5, { south, north, rise, wide } = TURNS, { x, y } = FLIGHTS[0]!; return Array.from({ length: n }, (_, i): Solid[] => { const z = south + (north - south) * (i + .5) / n, foot = y + rise * i / n; return [...(i < 3 ? [edge([x + wide / 2 + .06, foot + 1, z, (south - north) / n / 2 + .01, 8, 90])] : []), { x: x + wide / 2 + .06, y: y + rise * (i + .5) / n + .5, z, hx: .04, hy: .5 + rise / n / 2, hz: (south - north) / n / 2 + .01, tone: 'wall' }]; }).flat(); };
/** The rope on the open side of every flight, as something solid: it was only drawn, and what is unseen holds nobody who goes about the free city. He ran off the flights, 14 to 19 m down */
export const flightRails = ({ flights, turns: { south, north, rise, wide } }: Pick<Stair, 'flights' | 'turns'>, /** the first flights that have theirs already */ has = 0): Solid[] => { const n = 5; return flights.flatMap(({ x, y }, k) => k < has ? [] : Array.from({ length: n }, (_, i): Solid => { const t = (i + .5) / n; return { x: x + wide / 2 + .06, y: y + rise * t + .5, z: k % 2 ? north + (south - north) * t : south + (north - south) * t, hx: .04, hy: .5 + rise / n / 2, hz: (south - north) / n / 2 + .01, tone: 'wall' }; })); };
/** Unseen edges over the drop, where he leapt over the rail and fell to his death or down a floor or more (counted with tools/zone/rails.mjs --drops): beside every flight that has the
 *  drop at its side but the first, which has its own above, before the landing it ends on (lower, for the next but one lies over it), and along the planks at the stair's head, where nobody lives */
const beside = ({ x, y }: { x: number; y: number }, { south, north, rise, wide }: Stair['turns'], high = 8): Solid[] => Array.from({ length: 5 }, (_, i) => edge([x + wide / 2 + .06, y + rise * i / 5 + 1, south + (north - south) * (i + .5) / 5, (south - north) / 10 + .01, high, 90]));
export const dropEdges = (second: Pick<Stair, 'flights' | 'landings' | 'turns' | 'open'>): Solid[] => {
  const outer = <T>(all: readonly T[]): T[] => all.filter((_, k) => k && k % 2 === 0), plate = PLATES.find((p) => p.row === 4)!, head = LANDINGS[7]!;
  return [...[{ flights: FLIGHTS, landings: LANDINGS, turns: TURNS, open: undefined }, second].flatMap(({ flights, landings, turns, open }) => [/* (over the last ones lies the next floor, whose own edges the tool lays) */ ...outer(flights).flatMap((f) => beside(f, turns, f === flights[8] ? 4.8 : 8)), ...outer(landings).filter((l) => l !== landings[open ?? -1]).map((l) => edge([l.x + l.deep / 2 + .06, l.y + 1, l.z, .8, 5, 90]))]),
    edge([FLIGHTS[8]!.x + TURNS.wide / 2 + .06, head.y + 1, head.z, .75, 4.8, 90]), edge([plate.front - .07, FIFTH + 1, (plate.from - 115.7) / 2, (-115.7 - plate.from) / 2, 4.8, 90])];
};
/** the short rail before that way out */ const BESIDE: readonly V3[] = [[-175.98, ROW, -93.5], [-176.2, ROW, -92.5]];
export const plankRails = (): Solid[] => [
  // (with the city's rail there, which went for the wheel's sake, the metre before it lost its body too)
  ...(WHEEL ? [between([-175.72, ROW, -94.5], [-175.72, ROW, -93.5]), between(BESIDE[0]!, BESIDE[1]!), edge([(BESIDE[0]![0] + BESIDE[1]![0]) / 2, ROW + 1.1, (BESIDE[0]![2] + BESIDE[1]![2]) / 2, .6, 4.8, 90])] : []),
  ...flightRail(),
  ...OURS.flatMap((line) => line.slice(1).map((b, i) => between(line[i]!, b))),
  // (between the houses of the first row the city has its rail before the stair and at the end alone)
  ...PLATES.filter((p) => !p.row && p.from > -108 && p.from < -96).map((p) => between([p.front - .12, ROW, p.from], [p.front - .12, ROW, p.to])),
];
export function planks(s: Shape): void {
  PLATES.forEach((p, k) => plate(s, p, k));
  // rails where there is no house: before the stair, before the rope makers' place, and at the end
  poles(s, [[-174.42, ROW, -133], [-173.42, ROW, -133], [-173.42, ROW, -130.5]], 'before'); poles(s, [[-173.47, ROW, -123.2], [-173.47, ROW, -117.5]], 'after'); /* (the last one is the way out to the wheel's basket: ../village-wheel) */ poles(s, WHEEL ? BESIDE : [[-176.3, ROW, -92.4], [-176.35, ROW, -89.7]], 'end'); OURS.forEach((line, i) => poles(s, line, `ours${i}`));
  for (const p of PLATES) if (p.row || (p.from > -117 && p.from < -93)) { const x = p.front - .12, y = floorOf(p.row); s.tube([[x, y + 1, p.from - .1], [x, y + .98, p.to + .1]], .04, wood(1.1), 6); slack(s, [x, y + .55, p.from - .1], [x, y + .55, p.to + .1], .06, .02); }
}
/** the stair from row to row: treads on two stringers, a rope for the hand, landings of planks */
export interface Stair { flights: typeof FLIGHTS; landings: typeof LANDINGS; turns: { south: number; north: number; wide: number; rise: number; steps: number }; id: string; /** the landing whose far end is open: something goes on from there */ open?: number; /** and a gap in the rope on that landing's side, from x to x */ gap?: readonly [number, number] }
export function stair(s: Shape, { flights, landings, turns, id, open, gap }: Stair = { flights: FLIGHTS, landings: LANDINGS, turns: TURNS, id: '' }): void {
  const { south, north, wide, rise, steps } = turns, h = wide / 2, run = (south - north) / steps;
  flights.forEach(({ x, y }, k) => {
    const up = k % 2 === 0, at = (i: number, off: number, lift: number): V3 => [x + off, y + rise * i / steps + lift, up ? south - run * i : north + run * i];
    for (let i = 1; i <= steps; i++) { const [, py, pz] = at(i, 0, 0), back = pz + (up ? run : -run), c = luck(`${id}tread`, k * 20 + i); s.box([x - h, py - .05, Math.min(pz, back) - .02], [x + h, py + .01, Math.max(pz, back) + .02], wood(.8 + c * .5), { bevel: .008 }); }
    for (const e of [-1, 1]) s.tube([at(0, e * (h - .08), -.12), at(steps, e * (h - .08), -.12)], .07, OLD, 6, true);
    for (const i of [1, steps / 2, steps - 1]) { const [px, py, pz] = at(i, h - .04, 0); s.tube([[px, py - .1, pz], [px, py + 1.05, pz]], .035, wood(1), 6); postLashing(s, [px, py + .95, pz], .035, 1); }
    slack(s, at(1, h - .04, .98), at(steps / 2, h - .04, .98), .06, .026); slack(s, at(steps / 2, h - .04, .98), at(steps - 1, h - .04, .98), .06, .026);
    // (and on the rock's side, where the city's own handrail stands, solid, and was not drawn: he stopped at the landing's edge against nothing. Plainer, for the village is at its limit of triangles)
    for (const i of [1, steps / 2, steps - 1]) s.tube([at(i, .04 - h, -.1), at(i, .04 - h, 1.05)], .035, wood(1), 5);
    for (const [a, b] of [[1, steps / 2], [steps / 2, steps - 1]] as const) slack(s, at(a, .04 - h, .98), at(b, .04 - h, .98), .06, .026, HEMP, 4);
  });
  landings.forEach(({ x, z, y, deep }, k) => {
    const n = 18, w = deep / n, e = k % 2 ? 1 : -1, out = x + deep / 2 - .1, end = x - deep / 2 + .06;
    for (let i = 0; i < n; i++) { const c = luck(`${id}land`, k * 30 + i); s.box([x - deep / 2 + i * w + .005, y - .05, z - .75], [x - deep / 2 + (i + 1) * w - .005, y + .025, z + .75 + (c - .5) * .06], { ...wood(.8 + c * .5), turn: true }); }
    for (const q of [-.55, .55]) s.box([x - deep / 2, y - .3, z + q - .08], [x + deep / 2 + .1, y - .05, z + q + .08], OLD);
    // (the side away from the flights is open where a row of houses begins: every second landing)
    if (k === open && gap) { poles(s, [[out, y, z - .68], [gap[1], y, z - .68]], `${id}land${k}`); /* (on round the boards' end, where no rock holds him, and back to the flight that arrives: he ran out there and fell 24 m) */ poles(s, [[gap[0], y, z - .68], [end, y, z - .68], [end, y, z + .68], [flights[k]!.x - h - .06, y, z + .68]], `${id}land${k}`); } else poles(s, k % 2 ? [[out, y, z - .68], [out, y, z + .68]] : [...(k === open ? [] : [[out, y, z + .68] as V3]), [out, y, z - .68], [x - deep / 2 + 1.1, y, z + e * .68]], `${id}land${k}`);
    // (the lowest of the first street stands on two posts: its brace ran across his head as he arrived)
    if (!id && !k) for (const q of [-.6, .6]) s.tube([[out - .1, ROW, z + q], [out - .1, y - .28, z + q]], .07, OLD, 7);
    else s.tube([[out - .2, y - .25, z], [rockAt(y - 2, z) + .1, y - 2, z]], .08, OLD, 6);
  });
}
/** What he bumps into at the stair's landings: their rails, as they are drawn above. The city has none there, and he ran out through the drawn one */
export const landingRails = ({ flights, turns, landings, open, gap }: Pick<Stair, 'landings' | 'open' | 'gap'> & Partial<Pick<Stair, 'flights' | 'turns'>>): Solid[] => landings.flatMap(({ x, z, y, deep }, k): Solid[] => {
  const out = x + deep / 2 - .1, inner = x - deep / 2 + 1.1, e = k % 2 ? 1 : -1, high = .54, box = (cx: number, cz: number, hx: number, hz: number): Solid => ({ x: cx, y: y + high, z: cz, hx, hy: high, hz, tone: 'wall' });
  if (k === open && gap) { const end = x - deep / 2 + .06, along = (a: number, b: number, side: number): Solid => box((a + b) / 2, z + side * .68, (b - a) / 2, .04); return [along(gap[1], out, e), along(end, gap[0], e), box(end, z, .04, .68), ...(flights && turns ? [along(end, flights[k]!.x - turns.wide / 2 - .06, -e)] : [])]; }
  return [...(k === open ? [] : [box(out, z, .04, .7)]), ...(k % 2 ? [] : [box((out + inner) / 2, z + e * .68, (out - inner) / 2, .04)])];
});
const LAY = 2.7, STRAND = .165, OFF = .16, THIRD = Math.PI * 2/3;
const BANDS = [...new Set(HOUSES.map(h => floorOf(h.row)-1.4))];

// Radial distance to the convex hull of the three strands, allowing
// for the thickness of any cord we are laying over them.
function around(i: number, a: number, h: number, r: number, out: number): V3 {
  const [x, , z] = ropeAt(i,h), delta = a - h*LAY;
  const d = Math.abs(delta - THIRD * Math.round(delta/THIRD));
  const u = OFF*Math.sin(d), to = Math.atan2(r*Math.sin(THIRD/2), OFF+r*.5);
  const radius = out + (d < to ? OFF*Math.cos(d) + Math.sqrt(r*r-u*u) : (r+OFF*.5)/Math.cos(THIRD/2-d));
  return [x + Math.cos(a)*radius, h, z + Math.sin(a)*radius];
}

/** A continuous seizing. In cross section the binder hugs a strand, crosses
 * the valley along their common tangent, then hugs the next strand. */
function bind(s: Shape, i: number, y: number, turns: number, by: Paint, red: boolean): void {
  const line: V3[] = [], r = STRAND + .029;
  const phase = (i ? .46 : -.43) + (luck('tie', Math.round(y*10))-.5) * .93;
  const at = (a: number, h: number, out: number): V3 => around(i, a, h, r, out);
  const steps = red ? 10 : 12, pitch = .061;
  line.push(at(phase-.3, y+.018, -.07));
  for (let k = 0; k <= turns*steps; k++) {
    const t = k / steps, a = phase + t*Math.PI*2;
    line.push(at(a, y+t*pitch, .007+.003*Math.sin(a*2)));
  }
  // Tuck the free end back across the last two wraps. The last few
  // fibres escape the tuck and hang on the lee side.
  const tip = y+turns*pitch;
  line.push(at(phase+.24, tip-.01, .038), at(phase+.23, tip-.066, .071), at(phase+.06, tip-.139, .07),
    at(phase-.1,tip-.15,-.04));
  s.tube(line, .031, by, 5);
  if (red) return;
  const pen = at(phase-.16, tip-.176, .026);
  const [x,h,z] = at(phase-.3, tip-.31, .062);
  s.tube([pen, at(phase-.25, tip-.223, .078), [x,h,z]], .027, by, 5, true);
  for (let j = 0; j < 7; j++) {
    const a = 2*Math.PI*j/7, dx = Math.cos(a), dz = Math.sin(a), end = h-.055-.084*luck('tuft',j+i*13);
    s.tube([[x+.018*dx,h+.022,z+.018*dz],[x+.032*dx,h-.036,z+.034*dz],
      [x+.041*dx,end,z+.057*dz]], .004 + (j%3)*.002, by, 3);
  }
}

/** A great rope: three strands as thick as a thigh laid round each other, each of them ridged with yarns, bound in red every few metres, tied off below the first row round a log with stones on it */
export function greatRope(s: Shape, i: number, top: number): void {
  const step = .15, n = Math.round((top - LOW) / step), SIDES = 14, laid = (k: number): Paint => ({ scan: 'rope-hemp', tint: [.99 * k, 1.02 * k, 1.02 * k], wet: .48, grime: .52 }), red: Paint = { scan: 'rope-hemp', tint: [.83, .18, .16], wet: .4, grime: .3 };
  // (a strand's cut is no circle: seven yarns stand out of it, and the grooves between them are what makes it hemp)
  const cut = Array.from({ length: SIDES }, (_, k) => { const a = k / SIDES * Math.PI * 2, r = STRAND * (k % 2 ? .89 : 1); return [Math.cos(a) * r, Math.sin(a) * r] as const; });
  for (let q = 0; q < 3; q++) {
    const angle = (y: number): number => y * LAY + q * THIRD, line = Array.from({ length: n + 1 }, (_, k): V3 => { const y = LOW + (top - LOW) * k / n, [x, , z] = ropeAt(i, y), a = angle(y); return [x + Math.cos(a) * OFF, y, z + Math.sin(a) * OFF]; });
    s.sweep(cut, line, laid(.94 + q * .07), { soft: true, ends: true, carry: true });
    // the groove between two strands is dark with tar and dust
    s.tube(line.map(([, y], k): V3 => { const [x, , z] = ropeAt(i, y), a = angle(y) + THIRD/2; return [x + Math.cos(a) * .162, y, z + Math.sin(a) * .162]; }), .034, { scan: 'plain', tint: [.085, .052, .024], wet: 0, grime: .5 }, 4);
    // loose fibres stand off it all the way up
    for (let k = q; k + 2 < n; k += 2) { const [px, py, pz] = line[k]!, c = luck('yarn', i * 900 + k * 3 + q), a = angle(py) + (c - .5) * 2.4, r = STRAND * .93, out = r + .035 + luck('fray', i * 900 + k * 3 + q) * .05; s.tube([[px + Math.cos(a) * r, py, pz + Math.sin(a) * r], [px + Math.cos(a + .2) * (r + .012), py + .06, pz + Math.sin(a + .2) * (r + .012)], [px + Math.cos(a + .35) * out, py + .1 + c * .09, pz + Math.sin(a + .35) * out]], .0045, laid(1.25), 3); }
  }
  for (let y = LOW + 2.2 + i * .37, k = 0; y < top - 1; y += 2.3 + luck('bound', i * 30 + k++) * .7) {
    const crossing = BANDS.find(b => y < b+.41 && y+.33 > b);
    bind(s, i, crossing === undefined ? y : crossing-.39, 4, red, true);
  }
  const [x, , z] = ropeAt(i, LOW); s.tube([[x, LOW + .55, z - 1.3], [x, LOW + .55, z + 1.3]], .2, OLD, 10, true);
  for (const e of [-1, 1]) { s.at([x, LOW - .35, z + e * .95], e * 20, () => s.box([-.3, -.45, -.27], [.3, .4, .27], { scan: 'rock-dark', tint: [1.4, 1.35, 1.25], wet: .4 }, { bevel: .11 })); lashing(s, [x, LOW + .1, z + e * .95], .3, 2); }
  for (let k = 0; k < 5; k++) lashing(s, [x, LOW + .75 + k * .12, z], .34, 1);
}
// The nearer guys go round the cliff side of the rope. The long ones
// come in on the far side. The tangent must support all three strands.
function guy(s: Shape, i: number, from: V3, h: number): void {
  const [x, , z] = ropeAt(i,h), dx = from[0]-x, dz = from[2]-z;
  const distance = Math.hypot(dx,dz), side = (dz > 0 ? 1 : -1) * (distance > 4.2 ? -1 : 1);
  // Two compressed layers of cord over the surface of the strand.
  const r = STRAND + .101;
  let a = Math.atan2(dz,dx);
  for (let k = 0; k < 3; k++) {
    const theta = h*LAY + k*THIRD, cx = OFF*Math.cos(theta), cz = OFF*Math.sin(theta);
    const normal = Math.atan2(dz-cz, dx-cx) + side*Math.acos(r/Math.hypot(dx-cx,dz-cz));
    if (Math.cos(normal-theta) < .5 - 1e-8) continue;
    a = Math.atan2(cz+r*Math.sin(normal), cx+r*Math.cos(normal));
    break;
  }
  const [tx, , tz] = around(i,a,h,r,0);
  const line: V3[] = [], sag = .035 + .018*distance;
  for (let j = 0; j <= 6; j++) {
    const t = j/6;
    line.push([from[0]+t*(tx-from[0]), from[1]+t*(h-from[1])-4*sag*t*(1-t), from[2]+t*(tz-from[2])]);
  }
  // Slide over the band, bed into it, then tuck into the next turn.
  for (let j = 1; j <= 4; j++) line.push(around(i, a+side*.265*j, h+.008*j, r, -.002*j));
  line.push(around(i, a+side*1.25, h+.018, r, -.089));
  s.tube(line, .045, HEMP, 7);
}

/** from every leg's head a line to the nearest great rope, and round it */
export function ties(s: Shape): void {
  const bound = new Set<number>();
  for (const h of HOUSES) {
    const y = floorOf(h.row) - .7, i = ROPES.map((r, k) => [Math.abs(r.z[0] - h.z), k] as const).sort((a, b) => a[0] - b[0])[0]![1], to = ropeAt(i, y - .5), t = h.turn * RAD;
    for (const e of [-1, 1]) {
      const u = e * (h.wide / 2 - .7);
      const from: V3 = [h.x + Math.cos(t) * u + Math.sin(t) * 2.3, y, h.z - Math.sin(t) * u + Math.cos(t) * 2.3];
      guy(s, i, from, to[1] - .056 + e*.077);
    }
    const key = h.row * ROPES.length + i;
    if (bound.has(key)) continue;
    bound.add(key);
    bind(s, i, to[1]-.2, 5, HEMP, false);
  }
}
/** The rope makers' place, on the wide planks between stair and first house: hanks of combed hemp on a rack, three strands on their hooks, a wheel to twist them, coils ready to go */
export function ropeWork(s: Shape): void {
  const y = ROW + .03, x = -175.6, gold: Paint = { scan: 'rope-hemp', tint: [1.24, 1.35, 1.17], wet: .3, grime: .3 }, r = .46;
  for (const z of [-121.9, -118.6]) { s.tube([[x, y, z], [x, y + 2.15, z]], .05, wood(1.1), 7); s.tube([[x - .3, y, z], [x, y + 1.1, z]], .03, OLD, 5); }
  s.tube([[x, y + 2.08, -122.2], [x, y + 2.08, -118.3]], .045, wood(1.2), 7, true);
  // the strands from the wheel (things.ts) to a post at the first house
  s.tube([[-173.75, y, -117.75], [-173.75, y + 1.2, -117.75]], .055, wood(1.1), 7, true); for (const o of [-.1, 0, .1]) slack(s, [-173.92 + o, y + 1.05, -122.3], [-173.75, y + 1.05 + o * .3, -117.8], .08, .02, gold, 9);
}
