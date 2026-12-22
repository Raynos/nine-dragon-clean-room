// What the city's designers painted on its measured pieces: roof plates, rails, parapets, planters (B4d). It carries no load and is no
// piece, but he sees it and bumps into it: without it he walks through roofs and off edges that are closed. One row a part, in a
// file beside the city's own (tools/join/drawn.py says what is left out and why).
import type { Solid } from '../core/place';
import { paintOf, solidsOf, startsOf, surfaceFloor, type CityBuilt, type CityFile } from './pieces';

export interface DrawnFile {
  /** the city it was painted on: the same as in the city's own file */ city: string;
  counts: { rows: number; bars: number };
  /** x, y, z of its middle, length, height, width, yaw (degrees), owner, surface, solid: 0 only seen, 1 a box, 2 an arch, then half its opening's width, its straight height and its rise */ rows: number[][];
  /** the owner's number is the colour's instead: a file made for a page to show in colour (tools/city-page.mjs) */ tints?: true;
  /** round and leaning ones: from x, y, z to x, y, z, thickness, owner, surface */ bars: number[][];
}

const RAD = Math.PI / 180, inside = (x: number, y: number, z: number): boolean => Math.abs(x) <= 256 && Math.abs(z) <= 256 && y >= 0 && y <= 512;
/** The parts as solids for the cells, near him only (`near`: the far picture leaves them out), and how many could not be read. `bars`: with the round and leaning ones */
export function drawnOf(file: DrawnFile, bars = true): { solids: Solid[]; bad: number } {
  const has = [file.rows.length, file.bars.length], says = [file.counts.rows, file.counts.bars]; if (has.join() !== says.join()) throw new Error(`the painted parts' file says ${says.join(' and ')}, and holds ${has.join(' and ')}`);
  const solids: Solid[] = []; let bad = 0;
  for (const [x, y, z, l, h, w, yaw, tint, surface, solid, half, straight, rise] of file.rows) {
    if (![x, y, z, l, h, w, yaw].every(Number.isFinite) || Math.min(l, h, w) <= 0 || !inside(x, y, z) || (solid === 2 && !(half > 0 && straight >= 0 && rise >= 0))) { bad++; continue; }
    if (!solid) continue; const a = (yaw * RAD) / 2, like = surfaceFloor(surface), floor = { ...(like && like !== 'stone' ? { floor: like } : {}), ...(file.tints ? { paint: paintOf(surface, tint) } : {}) };
    if (solid === 2) for (const { of: _, piece: __, ...s } of solidsOf({ id: '', kind: '', g: '', dist: 0, shape: 'arch', c: [x, y, z], size: [l, h, w], yaw, arch: [half, straight, rise] }, 0)) solids.push({ ...s, ...floor, near: true });
    else solids.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, tone: h < 0.6 && Math.min(l, w) > 0.6 ? 'floor' : 'wall', near: true, ...floor, ...(Math.abs(Math.sin(a)) > 1e-6 ? { rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } } : {}) });
  }
  if (bars) for (const [x0, y0, z0, x1, y1, z1, thick, tint, surface] of file.bars) {
    const d = [x1 - x0, y1 - y0, z1 - z0], flat = Math.hypot(d[0], d[2]), long = Math.hypot(flat, d[1]); if (!(long > 0) || !(thick > 0) || !inside(x0, y0, z0) || !inside(x1, y1, z1)) { bad++; continue; }
    const y = flat > 1e-3 ? Math.atan2(-d[2], d[0]) / 2 : 0, t = Math.atan2(d[1], flat) / 2;
    solids.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: long / 2, hy: thick / 2, hz: thick / 2, tone: 'wall', near: true, ...(surfaceFloor(surface) === 'metal' ? { floor: 'metal' as const } : {}), ...(file.tints ? { paint: paintOf(surface, tint) } : {}), rot: { x: Math.sin(y) * Math.sin(t), y: Math.sin(y) * Math.cos(t), z: Math.cos(y) * Math.sin(t), w: Math.cos(y) * Math.cos(t) } });
  }
  return { solids, bad };
}

/** The city with its painted parts. Two files that are not of the same city are an error: half a city's rails hang in the air */
export function withDrawn(built: CityBuilt, city: CityFile, file: DrawnFile, bars = true): CityBuilt {
  if (file.city !== city.city) throw new Error(`the painted parts are of city ${file.city}, the pieces of ${city.city}`);
  const { solids, bad } = drawnOf(file, bars);
  // (something painted may stand where he would start)
  const all = [...built.geo.solids, ...solids], stations = city.spots?.length ? built.stations : startsOf(city, all, built.land);
  if (!stations.length) throw new Error('with its painted parts the city has no floor to start on');
  return { ...built, stations, geo: { ...built.geo, solids: all, spawn: stations[0].at }, dropped: bad ? [...built.dropped, { id: `${bad} painted parts`, why: 'their rows cannot be read, or they are outside the 500 m cube' }] : built.dropped };
}
