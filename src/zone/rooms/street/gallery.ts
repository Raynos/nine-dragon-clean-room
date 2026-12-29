// The same plan locates the rooms, landings, stair treads and gaps in the
// perimeter. All these measures are local until translated into the city.
import type { V3 } from '../../../look/parts/shape';
import { place, streetSites, WALL, REVEAL, type Purpose, type StreetSite } from './plan';

export interface Port {
  side: 'front' | 'rear' | 'left' | 'right';
  level: number;
  /** x on a front or rear rim, z on an end. */
  centre: number;
  width: number;
}
export interface Gallery {
  area: string;
  wing: string;
  owner: string;
  /** Midpoint of the first row of doors, looking out onto the main gallery. */
  at: V3;
  turn: number;
  /** Width of the row, depth of its houses including walls, walk on both faces. */
  length: number;
  depth: number;
  walk: number;
  /** Per floor, in order from negative to positive local x. */
  rows: readonly string[];
  ports: readonly Port[];
}
export interface Section {
  kind: 'deck' | 'tread' | 'landing' | 'rail' | 'bannister' | 'post' | 'beam';
  lo: V3;
  hi: V3;
}
export interface Flight {
  low: V3;
  high: V3;
  steps: number;
  width: number;
}
export interface BuiltGallery {
  plan: Gallery;
  sites: StreetSite[];
  sections: Section[];
  flights: Flight[];
  ports: { port: Port; at: V3; turn: number }[];
  limit: number;
}

const uses: Readonly<Record<string, Purpose>> = { r: 'route', f: 'fight', t: 'trade', h: 'home', s: 'secret' };
// The open shop's centred aisle needs a frontage over 4.4 m. A narrower
// shop uses a side door, which misses the gallery's centred opening.
const need: Readonly<Record<Purpose, number>> = { route: 3.25, fight: 6.12, trade: 4.55, home: 4.1, secret: 3.3 };
const rise = .17, tread = .31, steps = 10, run = steps * tread;
export const STOREY = rise * steps * 2, STAIRS = 3.6, RETURN = 2.65;
const HALF_FLIGHT = .76;
export const endOf = (g: Gallery): number => g.length / 2 + STAIRS + RETURN;
export const heightOf = (g: Gallery): number => STOREY * g.rows.length;

export function sitesFor(plan: Gallery): StreetSite[] {
  const { area, owner, length, turn, at, depth } = plan;
  return streetSites(area, plan.rows.flatMap((line, level) => {
    const roles = [...line].map((c) => uses[c]);
    if (!roles.length || roles.some((r) => !r)) throw new Error('Missing room purpose at ' + area);
    const left = length - roles.reduce((n, r) => n + need[r!] + .32, 0);
    if (left < 0) throw new Error('Room row does not fit at ' + area + ' level ' + level);
    let x = -length / 2;
    return roles.map((role, bay) => {
      const purpose = role!, space = need[purpose] + .32 + left / roles.length;
      const centre = x + space / 2;
      x += space;
      const wide = space - 2 * WALL - .08, hole = {
        wide: purpose === 'fight' ? 2.8 : purpose === 'trade' ? 2.2 : purpose === 'route' ? 2 : 1.64,
        high: purpose === 'fight' ? 2.48 : 2.32,
      };
      return { id: area + '-' + plan.wing + '-' + (level + 1) + '-' + (bay + 1), owner, area, purpose,
        construction: 'gallery' as const, foot: place(at, turn, [centre, level * STOREY, 0]), turn,
        hole, wide, high: STOREY - .4, deep: depth - REVEAL - WALL, rear: purpose === 'route' };
    });
  }));
}

export function gallery(plan: Gallery): BuiltGallery {
  const { length, walk, rows, depth, ports: gates } = plan, edge = length / 2, limit = endOf(plan);
  if (![length, walk, depth, plan.turn, ...plan.at].every(Number.isFinite) || walk < 2.65 || depth < 5.3 ||
    !rows.length || gates.length < 2) throw new Error('Incomplete gallery ' + plan.area);
  const sites = sitesFor(plan), sections: Section[] = [], flights: Flight[] = [], ports: BuiltGallery['ports'] = [];
  const box = (kind: Section['kind'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => {
    if (!(x1 > x0 && y1 > y0 && z1 > z0)) throw new Error('Bad gallery section ' + kind);
    sections.push({ kind, lo: [x0, y0, z0], hi: [x1, y1, z1] });
  };
  for (let level = 0; level < rows.length; level++) {
    const y = level * STOREY;
    box('deck', -limit, limit, y - .2, y, 0, walk);
    box('deck', -limit, limit, y - .2, y, -depth - walk, -depth);
    for (const side of [-1, 1]) {
      const outer = side * limit, inside = side * (edge + STAIRS);
      box('deck', Math.min(inside, outer), Math.max(inside, outer), y - .2, y, -depth, 0);
      const centre = side * (edge + STAIRS / 2);
      // One stair opens onto the street gallery, the other onto the service walk.
      const front = side < 0, near = front ? 0 : -depth, sign = front ? -1 : 1;
      const stepAt = (d: number) => near + sign * d;
      const slab = (kind: Section['kind'], x: number, half: number, top: number, thick: number, start: number, end: number) =>
        box(kind, x - half, x + half, top - thick, top, Math.min(stepAt(start), stepAt(end)), Math.max(stepAt(start), stepAt(end)));
      const rail = (x: number, low: number, a: number, b: number) => slab('rail', x, .046, low + 1.10, 1.10, a, b);
      // The landing never opens into the opposite street across an exposed edge.
      slab('rail', centre, STAIRS / 2, y + 1.10, 1.10, depth - .10, depth);
      rail(inside - side * .05, y, 0, depth);
      if (level === rows.length - 1) slab('rail', centre - .85, .81, y + 1.1, 1.1, 0, .1);
      if (level === 0) slab('rail', centre + .85, .81, y + 1.1, 1.1, 0, .1);
      if (level + 1 === rows.length) continue;
      for (const returning of [false, true]) {
        const x = centre + (returning ? .85 : -.85), base = y + (returning ? STOREY / 2 : 0);
        const begin = returning ? run : 0, delta = returning ? -tread : tread;
        flights.push({ low: [x, base, stepAt(begin)], high: [x, base + STOREY / 2, stepAt(begin + delta * steps)], steps, width: HALF_FLIGHT * 2 });
        for (let i = 0; i < steps; i++) {
          const top = base + (i + 1) * rise, a = begin + delta * i, b = a + delta;
          slab('tread', x, HALF_FLIGHT, top, .22, a, b);
          // The centre rail serves the two flights at different heights.
          for (const k of [-1, 1]) slab('bannister', x + k * (HALF_FLIGHT - .035), .046, top + 1.1, 1.1, a, b);
        }
      }
      slab('landing', centre, STAIRS / 2, y + STOREY / 2, .19, run, run + 1.65);
      slab('rail', centre, STAIRS / 2, y + STOREY / 2 + 1.10, 1.1, run + 1.55, run + 1.65);
      for (const s of [-1, 1]) rail(centre + s * (STAIRS / 2 - .06), y + STOREY / 2, run, run + 1.65);
    }
    for (const side of ['front', 'rear', 'left', 'right'] as const) {
      const along = side === 'front' || side === 'rear';
      const start = along ? -limit : -depth - walk, end = along ? limit : walk;
      const at = side === 'front' ? walk : side === 'rear' ? -depth - walk : side === 'left' ? -limit : limit;
      const turn = side === 'front' ? 0 : side === 'rear' ? 180 : side === 'left' ? -90 : 90;
      const coord = (u: number): V3 => along ? [u, y, at] : [at, y, u];
      const bar = (a: number, b: number): void => {
        if (!(b > a)) return;
        const p = coord(a), q = coord(b);
        box('rail', p[0] - (along ? 0 : .05), q[0] + (along ? 0 : .05), y, y + 1.10,
          p[2] - (along ? .05 : 0), q[2] + (along ? .05 : 0));
      };
      let cursor = start;
      for (const port of gates.filter((p) => p.level === level && p.side === side).sort((a, b) => a.centre - b.centre)) {
        const a = port.centre - port.width / 2, b = port.centre + port.width / 2;
        if (!(port.width >= 1.8 && a >= cursor + .2 && b <= end - .2)) throw new Error('Overlapping gallery exits at ' + plan.area);
        bar(cursor, a);
        cursor = b;
        ports.push({ port, at: place(plan.at, plan.turn, coord(port.centre)), turn: plan.turn + turn });
      }
      bar(cursor, end);
    }
  }
  if (ports.length !== gates.length) throw new Error('Missing gallery exit at ' + plan.area);
  return { plan, sites, sections, flights, ports, limit };
}
