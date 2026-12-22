// Only for tools/zone/station-road.mjs: the houses along Station Road as the city has them, dressed with the tower kit into one made file. No page loads this.
// What is dressed is no longer drawn plain: `covers` holds one tight box for each, and card.ts gives them to the city.
import { clothe, HOMES, loose, PLAIN, FRONTS, type P3, type Piece } from '../../look/towers/clothe';
import { pack } from '../../look/towers/mesh';
import { awake, shaded } from '../../look/towers/shade';
import { joined } from '../../look/towers/shipped';
import { dice } from '../../look/stand/street';
import type { Box } from '../../zone/city/district';
import { EAVES, HOUSES, PLAN, Y } from './plan';

/** a piece of the city's file, as far as this needs it */
export interface CityBox { kind: string; g: string; shape: string; c: readonly [number, number, number]; size: readonly [number, number, number]; yaw: number; ends?: readonly (readonly number[])[]; thick?: readonly number[]; look?: { surface: number; tint?: number } }
/** `rows` are what hangs on the houses: x, y, z, along, up, across, yaw, colour, surface */
export interface CityFile { pieces: readonly CityBox[]; rows: readonly (readonly number[])[]; bars: readonly (readonly number[])[]; palette: readonly number[] }
/** the station: its hall is station.ts's, the tower beside it and the floors over the platform are dressed as houses are. Houses with open stairs in them, and how far from the road houses are dressed (m) */
const STATION = '421', HALLS: Box = { min: { x: 186.6, y: 251.1, z: 4.1 }, max: { x: 197.3, y: 285.5, z: 19.6 } }, PORTAL: Box[] = [[186, 250, 6.9, 6.46, 4, 6.46], [186, 260.7, 6.9, 3.33, 17.4, 3.33], [186, 250, -8.3, 6.46, 4, 6.46], [186, 260.7, -8.3, 3.33, 17.4, 3.33], [186, 270.7, -.7, 3.6, 2.6, 18.6], [189.06, 250.4, 13.3, 1.7, 1.45, 6]].map(([x, y, z, a, b, c]) => ({ min: { x: x! - a! / 2 - .05, y: y! - b! / 2 - .05, z: z! - c! / 2 - .05 }, max: { x: x! + a! / 2 + .05, y: y! + b! / 2 + .05, z: z! + c! / 2 + .05 } })), GLAZED: P3 = [.4, .17, .12], STAIRS = new Set(['3402', '3405', '3406', '3407', '2177']), REACH = 62;
/** three plain coaches on the line; train.ts has the real ones */
const TRAIN: Box = { min: { x: 138, y: 278.1, z: -2.3 }, max: { x: 184.6, y: 281.7, z: .9 } };
/** the open stair up the cliff, drawn by stair.ts, and the surfaces of its steps and its iron */
const CLIMB = '3406', CLIMBS: Box = { min: { x: 176, y: 249.3, z: -29 }, max: { x: 198, y: 292, z: -8.5 } }, STEPS = 0, IRON = 3;
/** surfaces of what hangs on a house: a room, a sign, a lit tube, cloth */
const ROOM = 1, TRINKETS = new Set([4, 13, 14]);
/** how far things hang out from a wall (m) */ const OUT = 1.9;
const EYES: readonly P3[] = PLAN.way.flatMap(({ at: [x, y, z] }): P3[] => [[x, y + 1.7, z]]);
const away = (x: number, y: number, z: number): number => Math.min(...EYES.map((e) => Math.hypot(e[0] - x, Math.max(0, y - e[1]), e[2] - z)));
/** metres from a point to the nearest front that the street kit draws */
const toFront = (x: number, z: number): number => Math.min(...HOUSES.map(({ left: [a, b], right: [c, d] }) => { const dx = c - a, dz = d - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a - dx * t, z - b - dz * t); }));
const corners = (b: Piece): [number, number][] => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]].map(([u, v]) => { const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0); return [b.x + u! * b.hx * c - v! * b.hz * s, b.z + u! * b.hx * s + v! * b.hz * c]; });
const e2 = (v: number): number => Math.round(v * 100) / 100;
/** the upright box round a turned one, `more` metres larger along the ground (and never less than its own half sizes: the city compares those as they are) */
const round = (b: Piece, more: number): Box => { const c = Math.abs(Math.cos(b.yaw ?? 0)), s = Math.abs(Math.sin(b.yaw ?? 0)), ex = Math.max(b.hx, c * b.hx + s * b.hz) + more, ez = Math.max(b.hz, s * b.hx + c * b.hz) + more; return { min: { x: e2(b.x - ex), y: e2(b.y - b.hy - .05), z: e2(b.z - ez) }, max: { x: e2(b.x + ex), y: e2(b.y + b.hy + .05), z: e2(b.z + ez) } }; };
const within = (a: Box, b: Box): boolean => (['x', 'y', 'z'] as const).every((k) => a.min[k] >= b.min[k] && a.max[k] <= b.max[k]);

export function bake({ pieces, rows, bars, palette }: CityFile) {
  const own: Piece[] = [], low: Piece[] = [], hues = new Map<string, P3>(), r = dice(2401); let covers: Box[] = [HALLS, ...PORTAL, CLIMBS, TRAIN]; const stair: { boxes: number[][]; beams: number[][]; rods: number[][] } = { boxes: [], beams: [], rods: [] }, climbs = (b: Piece): boolean => within(round(b, 0), CLIMBS);
  const box = ([x, y, z]: readonly number[], [l, h, w]: readonly number[], yaw: number): Piece => ({ x: x!, y: y!, z: z!, hx: l! / 2, hy: h! / 2, hz: w! / 2, yaw: -yaw * Math.PI / 180, kind: HOMES });
  const reached = (b: Piece): boolean => b.y + b.hy > Y && away(b.x, b.y - b.hy, b.z) - Math.hypot(b.hx, b.hz) < REACH;
  /** behind the street kit's fronts a house begins over their eaves, and what lies below stands back from them */
  const take = (b: Piece): void => {
    const kit = Math.min(...corners(b).map(([u, v]) => toFront(u, v))) < 1.6 || toFront(b.x, b.z) < Math.max(b.hx, b.hz); if (!kit || b.y - b.hy > EAVES - .3) { own.push(b); return; }
    const top = b.y + b.hy, foot = b.y - b.hy; if (top > EAVES + 1.2) own.push({ ...b, y: (EAVES - .3 + top) / 2, hy: (top - EAVES + .3) / 2 }); if (Math.min(b.hx, b.hz) > 2) { const end = Math.min(top, EAVES - .3); low.push({ ...b, y: (foot + end) / 2, hy: (end - foot) / 2, hx: b.hx - .4, hz: b.hz - .4, kind: PLAIN }); }
  };
  const walls: Piece[] = [];
  for (const p of pieces) {
    if (p.kind !== 'shell') continue; const b = box(p.c, p.size, p.yaw); if (within(round(b, 0), HALLS)) continue; if (p.g === STATION) { b.hue = GLAZED; own.push(b); walls.push(b); covers.push(round(b, .05)); continue; } if (!reached(b)) continue;
    // (a house and what is hung on it wear one colour, most of the time)
    if (!hues.has(p.g) || r() < .25) hues.set(p.g, FRONTS[Math.floor(r() * FRONTS.length)]!); b.hue = hues.get(p.g)!; walls.push(b); take(b); covers.push(round(b, STAIRS.has(p.g) ? .05 : OUT));
  }
  // the stair: its steps are rows of the drawing, its flights and railings sloping bars
  for (const p of pieces) if (p.g === CLIMB && p.kind !== 'shell' && climbs(box(p.c, p.size, p.yaw))) { if (p.shape === 'bar') stair.beams.push([...p.ends!.flat(), ...p.thick!].map(e2)); else stair.boxes.push([...p.c.map(e2), ...p.size.map(e2), e2(p.yaw), p.size[1] < .7 && p.size[2] > 1.8 ? 1 : 0]); }
  for (const q of rows) if ((q[8] === STEPS || q[8] === IRON) && climbs(box(q, q.slice(3), q[6]!))) stair.boxes.push([...q.slice(0, 7).map(e2), q[8] === STEPS ? 2 : 0]);
  for (const q of bars) if (climbs({ x: (q[0]! + q[3]!) / 2, y: (q[1]! + q[4]!) / 2, z: (q[2]! + q[5]!) / 2, hx: Math.abs(q[0]! - q[3]!) / 2, hy: Math.abs(q[1]! - q[4]!) / 2, hz: Math.abs(q[2]! - q[5]!) / 2, kind: PLAIN })) stair.rods.push(q.slice(0, 7).map(e2));
  // what hangs on them: rooms are dressed like houses, signs and cloths come from the kit
  const near = (b: Piece): Piece | undefined => walls.find((w) => { const c = Math.cos(w.yaw!), s = Math.sin(w.yaw!), dx = b.x - w.x, dz = b.z - w.z; return Math.abs(b.y - w.y) < w.hy + 1 && Math.abs(dx * c + dz * s) < w.hx + OUT && Math.abs(dz * c - dx * s) < w.hz + OUT; });
  const rest: { b: Piece; tint: number }[] = [];
  for (const q of rows) {
    const b = box(q, q.slice(3), q[6]!); if (!reached(b) || within(round(b, 0), HALLS) || ((q[8] === STEPS || q[8] === IRON) && climbs(b))) continue; const w = near(b); if (!w) continue;
    if (q[8] === ROOM) { b.hue = r() < .5 ? w.hue! : FRONTS[Math.floor(r() * FRONTS.length)]!; take(b); covers.push(round(b, .05)); } else if (TRINKETS.has(q[8]!)) covers.push(round(b, .05)); else rest.push({ b, tint: q[7]! });
  }
  covers = covers.filter((a, i) => !covers.some((b, k) => k !== i && within(a, b) && (k < i || !within(b, a))));
  // whatever else a cover takes in is drawn here, in its own colour, unless it is thin: it is still solid
  for (const p of pieces) if (p.kind !== 'shell' && p.shape === 'box' && p.g !== STATION && p.g !== CLIMB) { const b = box(p.c, p.size, p.yaw); if (reached(b)) rest.push({ b, tint: p.look?.tint ?? 0 }); }
  // (but not the tin roof of a room that hung before one of the street kit's fronts)
  for (const { b, tint } of rest) if (!(toFront(b.x, b.z) < 3 && b.y < EAVES + 2 && Math.max(b.hx, b.hz) < 3) && Math.min(b.hx, b.hy, b.hz) > .06 && covers.some((c) => within({ min: { x: b.x - b.hx, y: b.y - b.hy, z: b.z - b.hz }, max: { x: b.x + b.hx, y: b.y + b.hy, z: b.z + b.hz } }, c))) { const n = palette[tint] ?? 0x777777; low.push({ ...b, kind: PLAIN, hue: [16, 8, 0].map((k) => (((n >> k) & 255) / 255) ** 2.2 * 1.2) as unknown as P3 }); }
  const houses = [...own, ...low], more = clothe(own, EYES, { near: 45, reach: 60, clear: 5, under: 3, over: 6, down: 12, up: 70, seed: 'station road', among: houses }), all = [...houses, ...more], off = new Set(loose(all)), left = shaded(all.filter((b) => !off.has(b)), houses, { sun: [-.6, .5, .3], dull: .2, least: .4 });
  return { ...joined({ awake: pack(left.filter(awake), EYES, [], 3500), asleep: pack(left.filter((b) => !awake(b)), EYES, [], 3500) }), covers, stair, blocks: left.length, houses: own.length };
}
