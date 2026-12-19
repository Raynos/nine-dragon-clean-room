/**
 * What the look kit (src/look) gets for each 64 m cell, beside the grey mesh: solids for lamp shadows, the sky
 * openings over it, wall faces to dress with clear slots on them for additions, and named props to stand in for
 * the grey blocks. Plain numbers in world metres, the same for a cell every time, so it crosses from the worker.
 *
 *   for (const w of cell.dress.walls) dressFacade(look, chunk, { ...w, bays: Math.floor(w.width / BAY_W), ... });
 *   for (const [x0, y0, z0, x1, y1, z1] of cell.dress.solids) look.lamps.occlude(x0, y0, z0, x1, y1, z1);
 *
 * Dressing is to look at. It never adds a collider, so it stays inside `clear` and `slots`.
 */
import { polyDist, triDist } from '../city/geom';
import type { CityPlan, DistrictId, Vec2, Vec3 } from '../city/types';
import { hash2 } from '../core/rng';
import type { CellId } from '../core/space';
import { CELLS } from '../core/space';
import { M } from '../metrics';
import { COL, corner, inCube, LAYERS, mid, STOREY, type Columns } from './columns';
import type { Kit } from './kit';

/** Room on a wall for something built out from it: a stacked flat, a gantry, a sign. Nothing the hero uses is in it. */
export interface Slot {
  /** Its lower left corner on the wall, metres across and up from the wall's own. */
  readonly u: number; readonly v: number;
  readonly width: number; readonly height: number;
  /** How far out it may reach, 1 to 4 m. */
  readonly depth: number;
}
/** A flat upright rectangle of wall, in the air. Placed as look/facade.ts takes it. */
export interface WallFace {
  /** The same for this wall in every run, while the plan is. */
  readonly id: string;
  /** Its left end at its foot, seen from outside; it faces +z turned by `yaw`. */
  readonly x: number; readonly y: number; readonly z: number; readonly yaw: number;
  /** Whole 2 m columns and whole 3.5 m storeys. Bays of 3.2 m leave up to 3.1 m over. */
  readonly width: number; readonly height: number;
  readonly floors: number;
  /** A whole number, 0 to 65535, from where the wall is. */
  readonly seed: number;
  /** Its foot stands on paving: shopfronts belong here. */
  readonly shops: boolean;
  /** Anything flat (cages, air-conditioners, pipes) may stick out this far all over it. */
  readonly clear: number;
  readonly slots: readonly Slot[];
  /** The District whose ground is before it, if any: for its paint and signs. */
  readonly district: DistrictId | null;
}
export interface SkyOpening {
  /** 'throat', or the id of a Sky in city/skies.ts. */
  readonly id: string;
  /** Its narrowest cut, where the light comes in: the outline, the box round it, and its height. */
  readonly poly: readonly Vec2[];
  readonly rect: readonly [x0: number, z0: number, x1: number, z1: number];
  readonly top: number;
  /** The Spire stands in it. */
  readonly spire: boolean;
}
/** A set piece or module of the look kit at its true place. The grey city stands a block of `size` there, with a collider. */
export interface Prop {
  readonly id: string;
  readonly kind: 'temple' | 'stall' | 'bounty-wall' | 'gangway' | 'stairs' | 'tank' | 'planter';
  /** The middle of its foot; its front faces +z turned by `yaw`. */
  readonly at: Vec3; readonly yaw: number;
  /** Width, height, depth, before the turn. */
  readonly size: Vec3;
  /** 0 to 1, as Kit.add takes it. */
  readonly seed: number;
}
export interface CellDressing {
  /** Upright boxes, lowest corner then highest: for LampField.occlude. They fill walls, not whole blocks. */
  readonly solids: readonly (readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number])[];
  /** Every opening near enough to light this cell, the nearest first. */
  readonly openings: readonly SkyOpening[];
  readonly walls: readonly WallFace[];
  readonly props: readonly Prop[];
}

const N = M.cellSize / COL;
/** an opening further off than this, in plan, gives a cell no light worth having (m) */
const NEAR = 24;
/** how far the air before a wall is looked at (m) */
const LOOK = 12;
const SIDES = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]] as const;

export function openings(plan: CityPlan, id: CellId): SkyOpening[] {
  const [i, j, k] = id.split(',').map(Number), S = M.cellSize, o = (-CELLS * S) / 2, cx = o + (i + 0.5) * S, cz = o + (k + 0.5) * S;
  const throat = plan.wells.find((w) => w.id === 'throat')!;
  const all = [{ id: throat.id, spire: true, at: throat.sections[throat.sections.length - 1] }, ...plan.skies.map((s) => ({ id: s.id, spire: s.spire, at: s.sections[0] }))];
  return all
    .map((s) => ({ s, far: polyDist(s.at.poly, cx, cz) }))
    .filter(({ s, far }) => far < S / 2 + NEAR && s.at.y > j * S)
    .sort((a, b) => a.far - b.far)
    .map(({ s }) => {
      const xs = s.at.poly.map((p) => p[0]), zs = s.at.poly.map((p) => p[1]);
      return { id: s.id, spire: s.spire, poly: s.at.poly, rect: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], top: s.at.y };
    });
}

/** The walls that stand in a cell. `kit` is that of the cell and those round it: what must stay free to land on and hook to. */
export function walls(plan: CityPlan, cols: Columns, kit: Kit, id: CellId): WallFace[] {
  const [ci, cj, ck] = id.split(',').map(Number), i0 = ci * N, j0 = ck * N, y0 = cj * M.cellSize;
  const k0 = Math.ceil(y0 / STOREY - 1e-6), k1 = Math.min(LAYERS, Math.ceil((y0 + M.cellSize) / STOREY - 1e-6)), K = k1 - k0;
  const keep = [...kit.pieces.map((p) => ({ x: p.x, y: p.y, z: p.z, r: p.length / 2 + 1, up: 3.5 })), ...kit.anchors.map((a) => ({ x: a.x, y: a.y, z: a.z, r: 2, up: 3 }))];
  const out: WallFace[] = [];
  for (const [di, dj, yaw] of SIDES) {
    // along the wall, left to right as seen from outside
    const ai = dj, aj = -di, from = ai + aj > 0 ? 0 : N - 1;
    for (let plane = 0; plane < N; plane++) {
      const col = (u: number): [number, number] => (di ? [i0 + plane, j0 + from + aj * u] : [i0 + from + ai * u, j0 + plane]);
      const shown = (u: number, k: number): boolean => {
        const [i, j] = col(u);
        return inCube(mid(i), mid(j)) && inCube(mid(i + di), mid(j + dj)) && !cols.openAt(i, j, k0 + k) && cols.openAt(i + di, j + dj, k0 + k);
      };
      const left = new Uint8Array(N * K);
      for (let u = 0; u < N; u++) for (let k = 0; k < K; k++) left[k * N + u] = shown(u, k) ? 1 : 0;
      for (let k = 0; k < K; k++) for (let u = 0; u < N; u++) {
        if (!left[k * N + u]) continue;
        let b = k + 1, a = u + 1;
        // tall first: a tenement front is a stack, and a step in plan ends it
        while (b < K && left[b * N + u]) b++;
        grow: while (a < N) { for (let y = k; y < b; y++) if (!left[y * N + a]) break grow; a++; }
        for (let y = k; y < b; y++) for (let x = u; x < a; x++) left[y * N + x] = 0;
        out.push(face(u, a, k, b));
      }
      function face(u0: number, u1: number, b0: number, b1: number): WallFace {
        const w = u1 - u0, h = b1 - b0, [li, lj] = col(u0);
        // the wall's own face, at its left end
        const x = di ? corner(li + (di > 0 ? 1 : 0)) : corner(li + (ai > 0 ? 0 : 1)), z = dj ? corner(lj + (dj > 0 ? 1 : 0)) : corner(lj + (aj > 0 ? 0 : 1));
        const room: number[] = [];
        let clear = LOOK, shops = false, district: DistrictId | null = null;
        for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
          const [i, j] = col(u0 + u), k = k0 + b0 + v;
          let d = 0;
          while (d < LOOK / COL && cols.openAt(i + di * (d + 1), j + dj * (d + 1), k)) d++;
          clear = Math.min(clear, d * COL);
          const foot = cols.floorUnder(i + di, j + dj, (k + 1) * STOREY), drop = foot ? k * STOREY - foot.y : Infinity;
          if (v === 0 && foot && Math.abs(drop) < STOREY && foot.kind !== 'ledge' && foot.kind !== 'slot') shops = true;
          if (!district && foot?.id.includes('/')) district = foot.id.split('/')[0] as DistrictId;
          let reach = Math.min(4, Math.floor((d * COL) / 3));
          // over heads, and clear of what the hero lands on, hooks to, rides past and looks along
          if (drop < 4) reach = 0;
          const p: Vec3 = [mid(i) + di * 2, (k + 0.5) * STOREY, mid(j) + dj * 2];
          if (reach && keep.some((q) => p[1] > q.y - STOREY && p[1] < q.y + q.up + STOREY / 2 && Math.hypot(p[0] - q.x, p[2] - q.z) < q.r + 2.5)) reach = 0;
          if (reach && plan.viewCuts.some((c) => triDist(p, c.a, c.b, c.target) < c.half + 3)) reach = 0;
          if (reach && cols.ridden(p[0], p[1], p[2], 4)) reach = 0;
          // floors of other ways along this wall
          if (reach && cols.at(i + di, j + dj).floors.some((f) => f.y > k * STOREY - 3 && f.y < (k + 1) * STOREY + 0.6)) reach = 0;
          room.push(reach);
        }
        const cx = x + Math.cos(yaw) * w, cz = z - Math.sin(yaw) * w;
        return {
          id: `${id}/${di}${dj}/${plane}/${u0},${b0}`, x, y: (k0 + b0) * STOREY, z, yaw, width: w * COL, height: h * STOREY, floors: h,
          seed: Math.floor(hash2(Math.round(cx * 4), Math.round(cz * 4), k0 + b0) * 65536), shops, clear: Math.min(1.5, clear / 3), slots: slots(room, w, h), district,
        };
      }
    }
  }
  return out;
}

/** The room on a wall as rectangles, each 2 columns or more wide. */
function slots(room: number[], w: number, h: number): Slot[] {
  const out: Slot[] = [];
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const d = room[v * w + u];
    if (d < 1) continue;
    let a = u + 1, b = v + 1;
    while (a < w && room[v * w + a] === d) a++;
    grow: while (b < h) { for (let x = u; x < a; x++) if (room[b * w + x] !== d) break grow; b++; }
    for (let y = v; y < b; y++) for (let x = u; x < a; x++) room[y * w + x] = 0;
    if (a - u > 1) out.push({ u: u * COL, v: v * STOREY, width: (a - u) * COL, height: (b - v) * STOREY, depth: d });
  }
  return out;
}
