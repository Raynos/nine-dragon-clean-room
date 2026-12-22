// The inside of a building, made when it is wanted and thrown away after. Nothing here has a place of its own: every wall, stair,
// door and table names the structural piece it belongs to, so what the collapse check drops takes its rooms with it.
import type { Graph } from './graph';

export interface Inside { /** the bay the stair climbs in, up through every storey */ stair: [i: number, k: number]; /** the row of bays people walk along */ hall: number; /** what each run of storeys is for */ use: { from: number; to: number; is: 'shop' | 'flats' | 'hall' }[]; /** a hand-made room instead of a made-up one */ fixed?: { storey: number; bay: [number, number]; id: string }[]; /** bays with a door to the street */ street: { storey: number; bay: [number, number]; side: 0 | 1 | 2 | 3 }[] }
export interface Part { piece: number; kind: 'plate' | 'wall' | 'stair' | 'door' | 'thing'; x: number; y: number; z: number; hx: number; hy: number; hz: number; pitch?: number }
export interface Storey { parts: Part[]; rooms: { bay: [number, number]; id: string; to: string[] }[] }

const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const DOOR = 1.2, HIGH = 2.3;
export function furnish(g: Graph, owner: string, inside: Inside, s: number): Storey {
  const ids = g.owners.get(owner)!.filter((n) => g.pieces[n].s === s), at = new Map(ids.map((n) => [`${g.pieces[n].i},${g.pieces[n].k}`, n])), parts: Part[] = [], rooms: Storey['rooms'] = [], use = inside.use.find((u) => s >= u.from && s < u.to)?.is ?? 'flats';
  let seed = hash(`${owner}/${s}`); const rnd = (): number => { seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
  const [si, sk] = inside.stair;
  for (const n of ids) {
    const p = g.pieces[n], { i, k } = p, y0 = p.y - p.hy, y1 = p.y + p.hy, stair = i === si && k === sk, hall = k === inside.hall, put = (kind: Part['kind'], x: number, y: number, z: number, hx: number, hy: number, hz: number, pitch?: number): void => { parts.push({ piece: n, kind, x, y, z, hx, hy, hz, pitch }); };
    const up = at.size && g.owners.get(owner)!.some((m) => { const q = g.pieces[m]; return q.s === s + 1 && q.i === i && q.k === k; });
    // the plate over its head; over the stair only a strip to step off on
    if (stair && up) put('plate', p.x, y1 - .1, p.z - p.hz + .3, p.hx, .1, .3); else put('plate', p.x, y1 - .1, p.z, p.hx, .1, p.hz);
    if (stair && up) { // up the left, turn on a landing, up the right
      const mid = (y0 + y1) / 2, rise = (y1 - y0) / 2, run = 2 * p.hz - .6 - 1.3, a = Math.atan2(rise, run), z = p.z - p.hz + .6 + run / 2, l = Math.hypot(rise, run) / 2;
      put('stair', p.x - p.hx / 2, y0 + rise / 2 - .08, z, p.hx / 2 - .1, .08, l, -a); put('stair', p.x + p.hx / 2, mid + rise / 2 - .08, z, p.hx / 2 - .1, .08, l, a); put('stair', p.x, mid - .08, p.z + p.hz - .65, p.hx - .02, .08, .65);
    }
    const tall = p.hy - .1, wall = (side: number, open: number): void => { // a wall on one side, with a way through `open` wide or none
      const out = side % 2 ? p.hx : p.hz, sx = side === 0 ? 1 : side === 2 ? -1 : 0, sz = side === 1 ? 1 : side === 3 ? -1 : 0, x = p.x + sx * (p.hx - .08), z = p.z + sz * (p.hz - .08), seg = (off: number, half: number, y: number, hy: number): void => put('wall', x + (sz ? off : 0), y, z + (sx ? off : 0), sx ? .08 : half, hy, sz ? .08 : half);
      if (!open) { seg(0, out, y0 + tall, tall); return; }
      const w = (out - open / 2) / 2; seg(-(open / 2 + w), w, y0 + tall, tall); seg(open / 2 + w, w, y0 + tall, tall); seg(0, open / 2, (y0 + HIGH + y0 + 2 * tall) / 2, (2 * tall - HIGH) / 2);
    };
    const street = (side: number): boolean => inside.street.some((d) => d.storey === s && d.bay[0] === i && d.bay[1] === k && d.side === side), to: string[] = [];
    for (let side = 0; side < 4; side++) {
      const q = p.side[side], [ni, nk] = [i + [1, 0, -1, 0][side], k + [0, 1, 0, -1][side]];
      if (q < 0) { wall(side, street(side) ? 2 : 0); if (street(side)) to.push('street'); continue; }
      const theirs = nk === inside.hall, mine = hall || stair, stairTo = ni === si && nk === sk;
      if (hall && theirs) { to.push(`${s}/${ni},${nk}`); continue; } // (the hall runs on)
      if (stair) { if (side === 3 || !up) { if (theirs) to.push(`${s}/${ni},${nk}`); continue; } wall(side, 0); continue; }
      if (hall && stairTo) { to.push(`${s}/${ni},${nk}`); continue; }
      if (hall) { to.push(`${s}/${ni},${nk}`); continue; } // (its wall belongs to the room)
      if (theirs) { wall(side, use === 'shop' ? 3 : DOOR); to.push(`${s}/${ni},${nk}`); put('door', p.x, y0 + 1.1, p.z, .02, .02, .02); continue; }
      if (side < 2 || stairTo) { const through = nk !== inside.hall && k !== inside.hall && Math.abs(k - inside.hall) > 1 && side === 3; if ((!stairTo && (through || Math.abs(k - inside.hall) > 1 || Math.abs(nk - inside.hall) > 1) && side === 1) || (side === 0 && nk !== inside.hall && [nk - 1, nk + 1].some((v) => ni === si && v === sk))) { wall(side, DOOR); to.push(`${s}/${ni},${nk}`); } else wall(side, 0); } else if (side === 3 || side === 1) to.push(`${s}/${ni},${nk}`);
      void mine;
    }
    if (stair) { if (up) to.push(`${s + 1}/${i},${k}`); }
    rooms.push({ bay: [i, k], id: `${s}/${i},${k}`, to });
    if (!hall && !stair) for (let n = 3 + Math.floor(rnd() * 3); n > 0; n--) { const hx = .3 + rnd() * .5, hy = .25 + rnd() * .6, hz = .3 + rnd() * .5, e = Math.floor(rnd() * 2) ? 1 : -1; put('thing', p.x + e * (p.hx - hx - .25), y0 + hy, p.z + (rnd() * 2 - 1) * (p.hz - hz - .3), hx, hy, hz); }
  }
  return { parts, rooms };
}
/** the rooms that no street door leads to. A plan with any is refused */
export function shutIn(storeys: Storey[]): string[] {
  const all = new Map(storeys.flatMap((s) => s.rooms).map((r) => [r.id, r])), near = new Map<string, Set<string>>(), link = (a: string, b: string): void => { (near.get(a) ?? near.set(a, new Set()).get(a)!).add(b); };
  for (const r of all.values()) for (const t of r.to) { link(r.id, t); link(t, r.id); }
  const seen = new Set(['street']), todo = ['street']; while (todo.length) for (const n of near.get(todo.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); todo.push(n); }
  return [...all.keys()].filter((k) => !seen.has(k));
}
