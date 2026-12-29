// Plain shopfronts are drawn a second time by the tile worker, after
// the physical boxes have been cut. Clip their measured bays too, before
// the flat, distant and close meshes split. Otherwise a counter or pane
// can still stand across an open room without a body to stop the player.
import type { Room } from '../zone/city/cut';
import type { Interior } from '../zone/city/district';
import { inCity, type Bay, type Front } from './form';

interface Band {
  id: string;
  left: number;
  right: number;
  low: number;
  high: number;
}
interface Cut {
  room: Room;
  s: number;
  c: number;
  r: number;
}
const index = (n: number): number => Math.floor(n / 16);
const key = (x: number, z: number): number => x * 1024 + z;
const spare = .012;

// Clip the line of the façade against the actual oriented cut. A doorway
// on the far face, a deep reveal, a thin shop board in front of the house
// and an oblique return can all cross the same old room.
function band(f: Front, a: number, b: number, { room: { box, id }, s, c }: Cut): Band | undefined {
  const x = f.at[0] + a * (f.before ?? 0) - box.x, z = f.at[2] + b * (f.before ?? 0) - box.z;
  let left = 0, right = f.wide;
  const clip = (origin: number, travel: number, half: number): boolean => {
    if (Math.abs(travel) < 1e-6) return Math.abs(origin) <= half + spare;
    const u = (-half - spare - origin) / travel, v = (half + spare - origin) / travel;
    left = Math.max(left, Math.min(u, v)); right = Math.min(right, Math.max(u, v));
    return right - left > .001;
  };
  if (!clip(x * c - z * s, b * c + a * s, box.hx) || !clip(x * s + z * c, b * s - a * c, box.hz)) return;
  return { id, left, right, low: box.y - box.hy - f.at[1] - .04, high: box.y + box.hy - f.at[1] + spare };
}

function trim(b: Bay, q: Band): Bay[] {
  const right = b.x + b.wide, top = b.y + b.high;
  const left = Math.max(q.left, b.x), end = Math.min(q.right, right);
  const low = Math.max(q.low, b.y), high = Math.min(q.high, top);
  if (end < left + .001) return [b];
  if (high < low + .001) {
    // A flat balcony bakes a dark quad down the wall underneath. Stop
    // that quad at the lintel while keeping the balcony and its laundry.
    if (q.high <= b.y + .001 && q.high > b.y - 1.4 && b.fill.is === 'balcony')
      return [{ ...b, shadeFrom: Math.max(b.shadeFrom ?? 0, q.high) }];
    return [b];
  }
  const wall: Bay[] = [];
  // The room has its own trim and lamp. Retain the original colour on
  // the four untouched strips without duplicating a sign or resident.
  const put = (x: number, y: number, to: number, up: number) => {
    if (to - x > .001 && up - y > .001) wall.push({ x, y, wide: to - x, high: up - y,
      col: b.col, row: b.row, seed: b.seed, dice: b.dice, fill: { is: 'wall' }, hung: [] });
  };
  put(b.x, b.y, left, top); put(end, b.y, right, top);
  put(left, b.y, end, low); put(left, high, end, top);
  return wall;
}

export class Passages {
  private readonly bins = new Map<number, Cut[]>();
  private readonly approaches = new Map<number, Interior[]>();
  constructor(rooms: readonly Room[], sills: readonly Interior[]) {
    for (const s of sills) {
      if (!s.apron) continue;
      const [x, , z] = s.centre, r = Math.max(Math.hypot(s.deep, s.half), s.deep + s.apron) + 3;
      for (let i = index(x - r); i <= index(x + r); i++) for (let j = index(z - r); j <= index(z + r); j++) {
        const k = key(i, j), l = this.approaches.get(k);
        if (l) l.push(s); else this.approaches.set(k, [s]);
      }
    }
    for (const room of rooms) {
      // Earlier shops on the two rings have their own authored fronts.
      if (!room.id.startsWith(room.group + '-')) continue;
      const { box: p } = room, r = Math.hypot(p.hx, p.hz) + spare;
      const angle = p.rot ? Math.atan2(p.rot.y, p.rot.w) * 2 : 0;
      const cut = { room, s: Math.sin(angle), c: Math.cos(angle), r };
      for (let x = index(p.x - r); x <= index(p.x + r); x++) for (let z = index(p.z - r); z <= index(p.z + r); z++) {
        const k = key(x, z);
        const l = this.bins.get(k);
        if (l) l.push(cut); else this.bins.set(k, [cut]);
      }
    }
  }
  bands(f: Front): Band[] {
    const [x, y, z] = f.at, w = f.wide, angle = f.turn * Math.PI / 180, a = Math.sin(angle), b = Math.cos(angle);
    const u = x + b * w, v = z - a * w, margin = (f.before ?? 0) + .03;
    const out: Band[] = [];
    for (let i = index(Math.min(x, u) - margin); i <= index(Math.max(x, u) + margin); i++)
      for (let j = index(Math.min(z, v) - margin); j <= index(Math.max(z, v) + margin); j++) {
        const list = this.bins.get(key(i, j));
        if (!list) continue;
        for (const q of list) {
          const p = q.room.box;
          if (p.y + p.hy + spare <= y || p.y - p.hy - .04 >= y + f.high ||
              Math.abs((x - p.x) * a + (z - p.z) * b) > q.r + margin || out.some(k => k.id === q.room.id)) continue;
          const slice = band(f, a, b, q);
          if (slice) out.push(slice);
        }
      }
    return out;
  }
  // At an oblique junction a bay can be clear of the room itself but
  // still overhang its short approach. Test the actual projecting slab
  // against the oriented front (and any return) on all four ground axes.
  private projects(f: Front, b: Bay, left: number, bottom: number, width: number, high: number, out: number, mount = f.before ?? 0): boolean {
    const half = width / 2, depth = out / 2;
    const [x, y, z] = inCity(f, [b.x + left + half, b.y + bottom, mount + depth]);
    const near = this.approaches.get(key(index(x), index(z)));
    if (!near) return false;
    const a = f.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return near.some(t => {
      const [cx, cy, cz] = t.centre;
      if (y > cy + t.high || y + high < cy + .06) return false;
      const side = (x - cx) * t.cos - (z - cz) * t.sin;
      const out = (x - cx) * t.sin + (z - cz) * t.cos;
      const u = c * t.cos + s * t.sin, v = s * t.cos - c * t.sin;
      const ux = Math.abs(u), vx = Math.abs(v);
      const meets = (d: number, across: number, reach: number) => Math.abs(side) < across + ux * half + vx * depth &&
        Math.abs(d) < reach + vx * half + ux * depth &&
        Math.abs(u * side - v * d) < half + ux * across + vx * reach &&
        Math.abs(v * side + u * d) < depth + vx * across + ux * reach;
      // A counter or gallery can face the side wall of a built-out
      // workshop without sharing either its opening or its wall cut.
      if (meets(out, t.half - .025, t.deep - .075)) return true;
      return y <= cy + 2.53 && (meets(out - t.deep - .475, t.apron!, 1) ||
        !!t.through && meets(out + t.deep + .475, t.apron!, 1));
    });
  }
  // A room on a perpendicular or opposite wall may be behind a bay,
  // where a facade-only cut cannot reach it. Advance this bay's width
  // along its inward normal and stop at the first shared wall.
  private fit(f: Front, b: Bay): Bay {
    const door = b.fill.is === 'door';
    const available = Math.min(b.deep ?? f.deep, 7);
    // The page-only corridor reaches behind the door's normal floor plan.
    // Include the inset wall and the last stair at its painted far end.
    const d = door ? Math.max(available, 4) : b.fill.is === 'shop' ? available : .3;
    const a = f.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), half = b.wide / 2;
    const [x, y, z] = inCity(f, [b.x + half, b.y, f.before ?? 0]);
    const reach = Math.hypot(d, half);
    let depth = d;
    for (let i = index(x - reach); i <= index(x + reach); i++)
      for (let j = index(z - reach); j <= index(z + reach); j++) {
        const cuts = this.bins.get(key(i, j));
        if (!cuts) continue;
        for (const cut of cuts) {
          const p = cut.room.box, dx = x - p.x, dz = z - p.z;
          if (p.y + p.hy <= y || p.y - p.hy >= y + b.high || Math.hypot(dx, dz) > reach + cut.r) continue;
          const u = c * cut.c + s * cut.s, v = s * cut.c - c * cut.s;
          const ux = Math.abs(u), vx = Math.abs(v);
          if (Math.abs(dx * c - dz * s) >= half + ux * p.hx + vx * p.hz - .001) continue;
          const z0 = dx * s + dz * c, zHalf = vx * p.hx + ux * p.hz;
          let from = z0 - zHalf, to = z0 + zHalf;
          if (from >= depth || to <= .001) continue;
          const meet = (at: number, axis: number, limit: number) => {
            if (Math.abs(axis) < 1e-6) return Math.abs(at) < limit - .001;
            const p = (at - limit) / axis, q = (at + limit) / axis;
            from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q));
            return to > from + .001;
          };
          if (meet(dx * cut.c - dz * cut.s, v, p.hx + ux * half) &&
              meet(dx * cut.s + dz * cut.c, u, p.hz + vx * half) && to > .001)
            depth = Math.min(depth, from);
        }
      }
    if (depth >= d - .001) return b;
    const reveal = depth < .3 ? Math.max(.028, depth - spare) : undefined;
    if (!door && b.fill.is !== 'shop') return { ...b, reveal };
    // The shop can work over a shallow counter. A family with no floor
    // behind its private door keeps it shut.
    if (depth < 1.02 || b.fill.is === 'door' && depth < 2.5) {
      const fill = b.fill;
      return { ...b, reveal, fill: fill.is === 'door' ? { is: 'door', lit: fill.lit } : { is: 'shutter' } };
    }
    return { ...b, deep: Math.min(available, depth - spare), ...(door && depth < 4 && { shortHall: true as const }) };
  }
  private setback(f: Front, b: Bay): Bay {
    const h = b.hole;
    if (!h) return b;
    // The close hardware shop has its real furniture inside. Its flat
    // approximation needs a narrower ledge at the opposite sill too.
    if (b.fill.is === 'shop' && this.projects(f, b, h.x + .03 * h.wide, h.y, h.wide * .69, .92, .3))
      return { ...b, insetCounter: true };
    // The page kit adds braces beyond the shop or the door. Its near
    // replacement in the worker can arrive a frame later.
    if (b.fill.is === 'shop' && this.projects(f, b, h.x - .25, h.y + h.high - .49, h.wide + .5, .8, 1.34) ||
        b.fill.is === 'door' && this.projects(f, b, h.x - .32, h.y + h.high + .12, h.wide + .64, .65, .78))
      return { ...b, sheltered: true };
    // Keep the occupied workshop and its lamp behind a full-height pane.
    // Neither a hanging rail nor the washing on it fits at this junction.
    if (b.fill.is === 'balcony' && this.projects(f, b, b.wide * .06, h.y - .34, b.wide * .88, 1.42, .96))
      return { ...b, fill: { is: 'window', kind: 'wide', behind: b.fill.behind },
        hung: b.hung.filter(q => q.is !== 'washing') };
    return b;
  }
  private clears(f: Front, b: Bay): Bay {
    // The old condenser drain hangs 1.4 m lower than its mounting point.
    // It can come from the storey above or across a narrow lane.
    // A window cage on the opposite wall can reach the same threshold.
    const hung = b.hung.filter(item => {
      if (item.is === 'hood' || item.is === 'awning')
        return !this.projects(f, b, (b.wide - item.wide) / 2 + item.x, item.y - .1, item.wide, item.high + .2, item.out, 0);
      if (item.is !== 'airbox' && item.is !== 'cage') return true;
      const [x, y, z] = inCity(f, [b.x + b.wide / 2 + item.x, b.y + item.y, .28]);
      const list = this.approaches.get(key(index(x), index(z)));
      return !list?.some(s => {
        const [cx, cy, cz] = s.centre;
        const low = y - (item.is === 'airbox' ? 1.4 : .15);
        if (y + item.high + .15 < cy || low > cy + s.high) return false;
        const u = (x - cx) * s.cos - (z - cz) * s.sin, v = (x - cx) * s.sin + (z - cz) * s.cos;
        if (Math.abs(u) < s.half + item.wide / 2 && Math.abs(v) < s.deep + .25 + item.out) return true;
        return low < cy + 2.53 && Math.abs(u) < s.apron! + item.wide / 2 + .13 && (v > 0 || s.through) && Math.abs(Math.abs(v) - s.deep - .5) < 1.56;
      });
    });
    // The bent tube above a lit sign extends 28 cm into the next storey.
    // Keep the sign and its lit lettering even at a low ceiling.
    for (let i = 0; i < hung.length; i++) {
      const q = hung[i]!;
      if (q.is === 'board' && q.lit && this.projects(f, b, (b.wide - q.wide) / 2 + q.x, q.y + q.high, q.wide, .29, .62, 0))
        hung[i] = { ...q, selfLit: true };
    }
    return hung.length === b.hung.length && hung.every((q, i) => b.hung[i] === q) ? b : { ...b, hung };
  }
  bays(f: Front): readonly Bay[] {
    const cuts = this.bands(f);
    const a = f.turn * Math.PI / 180;
    const [x, , z] = f.at, endX = x + Math.cos(a) * f.wide, endZ = z - Math.sin(a) * f.wide;
    let close = false;
    for (let i = index(Math.min(x, endX) - 1); i <= index(Math.max(x, endX) + 1) && !close; i++)
      for (let j = index(Math.min(z, endZ) - 1); j <= index(Math.max(z, endZ) + 1); j++)
        if (this.approaches.has(key(i, j))) { close = true; break; }
    if (!cuts.length && !close) return f.bays;
    let bays = f.bays;
    for (const q of cuts) bays = bays.flatMap(b => trim(b, q));
    return close ? bays.map(b => {
      const q = b.fill.is === 'shop' || b.fill.is === 'balcony' || b.fill.is === 'door' ? this.setback(f, b) : b;
      const r = q.hole ? this.fit(f, q) : q;
      return r.hung.length ? this.clears(f, r) : r;
    }) : bays;
  }
}
