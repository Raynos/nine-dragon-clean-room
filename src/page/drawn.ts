// What the city's designers painted on its measured pieces: roof plates, rails, parapets, planters (B4d). It carries no load and is no
// piece, but he sees it and bumps into it: without it he walks through roofs and off edges that are closed. One row a part, in a
// file beside the city's own (tools/join/drawn.py says what is left out and why).
import type { Solid } from '../core/place';
import { backOf, indoorsOf, paintOf, solidsOf, startsOf, surfaceFloor, type CityBuilt, type CityFile } from './pieces';

export interface DrawnFile {
  /** the city it was painted on: the same as in the city's own file */ city: string;
  counts: { rows: number; bars: number };
  /** x, y, z of its middle, length, height, width, yaw (degrees), owner, surface, solid: 0 only seen, 1 a box, 2 an arch, then half its opening's width, its straight height and its rise */ rows: number[][];
  /** the owner's number is the colour's instead: a file made for a page to show in colour (tools/city-page.mjs) */ tints?: true;
  /** Each part's number before a district hid anything (src/zone/city/undress.ts), rows first, then bars, and how many there were: whoever throws dice by a number gets the same ones, whatever else is hidden */ was?: { no: Int32Array; all: number };
  /** (each solid made of a row has the row's number, `nth`; of a bar, the bar's and as many as there are rows) round and leaning ones: from x, y, z to x, y, z, thickness, owner, surface */ bars: number[][];
}

const RAD = Math.PI / 180, inside = (x: number, y: number, z: number): boolean => Math.abs(x) <= 256 && Math.abs(z) <= 256 && y >= 0 && y <= 512;
/** The market stalls' awnings hang over their counters on nothing: a counter's row (surface 8, 1.2 m high) with its stripes of cloth after it (surface 14, .6 m each). Four thin
 *  posts from the counter's corners hold them; they stand on its own ground, so they are in nobody's way */
export function stallPosts(file: DrawnFile): Solid[] {
  const out: Solid[] = [], { rows } = file;
  rows.forEach(([x, y, z, l, h, w, yaw, , surface, solid], i) => {
    const cloth = rows[i + 1]; if (!solid || surface !== 8 || h !== 1.2 || !cloth || cloth[8] !== 14 || cloth[3] !== 0.6 || cloth[4]! > 0.2 || cloth[1]! - y < 1.5 || cloth[1]! - y > 3.5 || Math.hypot(cloth[0]! - x, cloth[2]! - z) > 2) return;
    const a = yaw * RAD, c = Math.cos(a), s = Math.sin(a), low = y - h / 2, high = cloth[1]! - cloth[4]! / 2, rot = { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) };
    for (const e of [-1, 1]) for (const d of [-1, 1]) { const u = e * (l / 2 - 0.06), v = d * (w / 2 - 0.06), at = { x: x + u * c + v * s, z: z - u * s + v * c }; if (inside(at.x, high, at.z)) out.push({ ...at, y: (low + high) / 2, hx: 0.035, hy: (high - low) / 2, hz: 0.035, tone: 'wall', near: true, nth: i, rot, ...(file.tints ? { paint: paintOf(11, cloth[7]!) } : {}) }); }
  });
  return out;
}
type Bar = readonly number[];
/** The file has the arms of the people who once were painted at every stall and table, and no bodies to them: 11,700 pairs of sticks in the air, each of which stopped him */
const isArm = ([, y0, , , y1, , thick, , surface]: Bar): boolean => thick === .09 && surface === 0 && y1! < y0!;
const isLeg = (b: Bar | undefined): boolean => !!b && b[6] === .04 && b[8] === 3 && b[0] === b[3] && b[2] === b[5] && b[4]! - b[1]! > .6 && b[4]! - b[1]! < .8;
/** Its small tables are four thin legs without a top. Whoever came down between them stood on their ends and was held for good: each gets its top */
export function tableTops({ bars, tints, rows }: DrawnFile): Solid[] {
  const out: Solid[] = []; for (let i = 0; i + 3 < bars.length; i++) {
    const four = bars.slice(i, i + 4), a = four[0]!, b = four[1]!, c = four[2]!; if (!isLeg(a) || !four.every((l) => isLeg(l) && l[4] === a[4] && Math.hypot(l[0]! - a[0]!, l[2]! - a[2]!) < 1.2)) continue; const nth = rows.length + i; i += 3;
    const mean = (k: number): number => four.reduce((n, l) => n + l[k]!, 0) / 4, wide = Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!), deep = Math.hypot(c[0]! - a[0]!, c[2]! - a[2]!), half = Math.atan2(-(b[2]! - a[2]!), b[0]! - a[0]!) / 2; if (!inside(mean(0), a[4]!, mean(2))) continue;
    out.push({ x: mean(0), y: a[4]! + .02, z: mean(2), hx: wide / 2 + .05, hy: .025, hz: deep / 2 + .05, tone: 'wall', near: true, nth, ...(tints ? { paint: paintOf(11, a[7]!) } : {}), rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) } });
  }
  return out;
}
/** The parts as solids for the cells, near him only (`near`: the far picture leaves them out), and how many could not be read. `bars`: with the round and leaning ones */
export function drawnOf(file: DrawnFile, bars = true): { solids: Solid[]; bad: number } {
  const has = [file.rows.length, file.bars.length], says = [file.counts.rows, file.counts.bars]; if (has.join() !== says.join()) throw new Error(`the painted parts' file says ${says.join(' and ')}, and holds ${has.join(' and ')}`);
  const solids: Solid[] = [...stallPosts(file)]; let bad = 0, nth = -1;
  for (const [x, y, z, l, h, w, yaw, tint, surface, solid, half, straight, rise] of file.rows) {
    nth++; if (![x, y, z, l, h, w, yaw].every(Number.isFinite) || Math.min(l, h, w) <= 0 || !inside(x, y, z) || (solid === 2 && !(half > 0 && straight >= 0 && rise >= 0))) { bad++; continue; }
    if (!solid) continue; const a = (yaw * RAD) / 2, like = surfaceFloor(surface), floor = { ...(like && like !== 'stone' ? { floor: like } : {}), ...(file.tints ? { paint: solid === 2 ? paintOf(surface, tint) : indoorsOf(backOf(paintOf(surface, tint), [l, h, w]), surface, [l, h, w]) } : {}) };
    if (solid === 2) for (const { of: _, piece: __, ...s } of solidsOf({ id: '', kind: '', g: '', dist: 0, shape: 'arch', c: [x, y, z], size: [l, h, w], yaw, arch: [half, straight, rise] }, 0)) solids.push({ ...s, ...floor, near: true, nth });
    else solids.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, tone: h < 0.6 && Math.min(l, w) > 0.6 ? 'floor' : 'wall', near: true, nth, ...floor, ...(Math.abs(Math.sin(a)) > 1e-6 ? { rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } } : {}) });
  }
  if (bars) solids.push(...tableTops(file)); if (bars) for (const bar of file.bars) {
    nth++; if (isArm(bar)) continue; const [x0, y0, z0, x1, y1, z1, thick, tint, surface] = bar as [number, number, number, number, number, number, number, number, number];
    const d = [x1 - x0, y1 - y0, z1 - z0], flat = Math.hypot(d[0], d[2]), long = Math.hypot(flat, d[1]); if (!(long > 0) || !(thick > 0) || !inside(x0, y0, z0) || !inside(x1, y1, z1)) { bad++; continue; }
    const y = flat > 1e-3 ? Math.atan2(-d[2], d[0]) / 2 : 0, t = Math.atan2(d[1], flat) / 2;
    solids.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: long / 2, hy: thick / 2, hz: thick / 2, tone: 'wall', near: true, nth, ...(surfaceFloor(surface) === 'metal' ? { floor: 'metal' as const } : {}), ...(file.tints ? { paint: paintOf(surface, tint) } : {}), rot: { x: Math.sin(y) * Math.sin(t), y: Math.sin(y) * Math.cos(t), z: Math.cos(y) * Math.sin(t), w: Math.cos(y) * Math.cos(t) } });
  }
  return { solids, bad };
}

/** The city with its painted parts. Two files that are not of the same city are an error: half a city's rails hang in the air */
export function withDrawn(built: CityBuilt, city: CityFile, file: DrawnFile, bars = true): CityBuilt {
  if (file.city !== city.city) throw new Error(`the painted parts are of city ${file.city}, the pieces of ${city.city}`);
  const { solids, bad } = drawnOf(file, bars), many = file.rows.length + file.bars.length; /* (the measured ones have the numbers after them) */ built.geo.solids.forEach((s, i) => { s.nth = many + i; });
  // (something painted may stand where he would start)
  const all = [...built.geo.solids, ...solids], stations = city.spots?.length ? built.stations : startsOf(city, all, built.land);
  if (!stations.length) throw new Error('with its painted parts the city has no floor to start on');
  return { ...built, stations, geo: { ...built.geo, solids: all, spawn: stations[0].at }, dropped: bad ? [...built.dropped, { id: `${bad} painted parts`, why: 'their rows cannot be read, or they are outside the 500 m cube' }] : built.dropped };
}
