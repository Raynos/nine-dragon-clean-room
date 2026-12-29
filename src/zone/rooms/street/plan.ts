// Site data may be read by a district card before any furniture, meshes or
// street scripts are loaded. The one origin is the outer centre of its sill.
import type { V3 } from '../../../look/parts/shape';
import type { Room } from '../../city/cut';
import type { RoomSite } from '../open/sites';

export type Purpose = RoomSite['purpose'];
export interface StreetSite extends RoomSite {
  construction: 'through' | 'cut' | 'left' | 'right' | 'back' | 'rim' | 'court' | 'gallery';
  /** A second measured opening through the rear service wall. */
  rear?: true;
}

// Equal to FRONT, WALL and STEP in ../open/room. The assembly test checks the
// generated room, its physical solids and its cut against these measures.
export const REVEAL = .3, WALL = .12, STEP = .02;
export const depthOf = (s: Pick<RoomSite, 'deep'>): number => REVEAL + s.deep + WALL;
export function place(origin: V3, turn: number, [x, y, z]: V3): V3 {
  const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [origin[0] + x * c + z * s, origin[1] + y, origin[2] - x * s + z * c];
}
export const atSite = (q: RoomSite, side: number, up: number, out: number): V3 => place(q.foot, q.turn, [side, up, out]);
export const wayOut = (q: StreetSite): V3 | undefined => q.rear ? atSite(q, 0, 0, -depthOf(q)) : undefined;
export const boresWall = (q: StreetSite): boolean => q.construction === 'cut' || q.construction === 'through';

/** This box goes directly to the runtime cutter. The lower 20 mm of the
 * original wall stay as a step. Never submit it again as an untrimmed box. */
export function opening(q: StreetSite): Room | undefined {
  if (!boresWall(q)) return;
  const hy = (q.high + WALL - STEP) * .5, hz = depthOf(q) * .5;
  const [x, y, z] = atSite(q, q.aside ?? 0, hy + STEP, -hz), a = q.turn * Math.PI / 360;
  return { id: q.id, group: q.area, box: { x, y, z, hx: q.wide / 2 + WALL, hy, hz, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } } };
}

export interface SurveyRow {
  id: string;
  owner: string;
  area: string;
  purpose: Purpose;
  foot: V3;
  turn: number;
  wide: number;
  deep: number;
  high: number;
  hole: { wide: number; high: number };
  construction: StreetSite['construction'];
  reserve?: boolean;
  rear?: boolean;
}
/** Explicit opt-in. A survey reserve can never become a hole by import. */
export function streetSites(area: string, rows: readonly SurveyRow[]): StreetSite[] {
  const ids = new Set<string>();
  return rows.map(({ reserve, rear, ...row }): StreetSite => {
    const { id, owner, foot, turn, wide, deep, high, hole, purpose } = row;
    if (row.area !== area || !area || !owner || !id || ids.has(id) || reserve)
      throw new Error('Unassigned, duplicate or reserved street opening ' + id);
    ids.add(id);
    if (foot.length !== 3 || ![...foot, turn, wide, deep, high, hole.wide, hole.high].every(Number.isFinite) ||
      hole.wide < 1.5 || hole.high < 2.24 || wide < hole.wide + .2 || high < hole.high || deep < 2.4)
      throw new Error('Unusable threshold in ' + id);
    if (purpose === 'route' && !rear) throw new Error('Missing measured rear exit in ' + id);
    if (purpose === 'fight' && (wide < 5.6 || deep < 4.8)) throw new Error('No room for a fight in ' + id);
    return { ...row, ...(rear && purpose === 'route' && { rear: true as const }) };
  });
}
