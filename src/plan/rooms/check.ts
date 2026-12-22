// Refuses a room sheet that would not work, with the reason: a line left out, a door that is blocked or leads nowhere, furniture in
// a wall, a room too small for what happens in it, a room nobody can get to, or one much like another. The sizes are from
// docs/research/vertical-cities/interiors.md. It reads only the plan; walk.ts then walks the finished colliders.
import type { Graph } from '../../fall/graph';
import type { Plan } from '../plan';
import { at, lay, names, pieceAt, streetAt, type Laid } from './lay';
import { GIFTS, JOBS, things, way, type Flight, type Sheet, type Thing, type Way } from './sheet';
import { CEILING, FLOOR, WALL } from './solids';
import { THINGS } from './things';

export type RoomRule = 'line' | 'place' | 'plan' | 'door' | 'thing' | 'size' | 'stair' | 'lost' | 'copy';
export interface RoomFault { sheet: string; rule: RoomRule; why: string }
export interface Rooms { faults: RoomFault[]; laid: Laid[]; /** which sheet each piece of a building belongs to: what falls takes its room along */ of: Map<number, string> }

/** the least floor, in metres on the plan from wall to wall */
const LEAST = { quiet: [3, 4], one: [4, 6], group: [6, 6], boss: [12, 12] } as const;
const FIGHT = { high: 3.2, door: 2.4 }, DOOR = { wide: 1.2, high: 2.5 }, PASSAGE = 2, LOW = .9, HEAD = 2.1, STEEP = .9, STAIR = 1.5;
/** 0 to 1: how much of their furniture is the same, on much the same floor. Over this it is a copy */
export const ALIKE = .5;

/** `repeats`: buildings whose rooms may be copies. The owner allows one: the empty tower */
export function checkRooms(plan: Plan, g: Graph, sheets: readonly Sheet[], repeats: ReadonlySet<string> = new Set()): Rooms {
  const faults: RoomFault[] = [], laid: Laid[] = [], of = new Map<number, string>(), find = names(g), ids = new Map<string, Laid | null>(), near = new Map<string, Set<string>>();
  const link = (a: string, b: string): void => { for (const [p, q] of [[a, b], [b, a]]) (near.get(p) ?? near.set(p, new Set()).get(p)!).add(q); };
  const shafts = new Map<number, string>(); for (const l of plan.lifts) for (const [id, n] of find) if (id.startsWith(`${l.in}/`) && id.endsWith(`/${l.bay[0]},${l.bay[1]}`)) shafts.set(n, l.id);
  for (const s of sheets) {
    if (!s.id || /[@:/|]/.test(s.id) || ids.has(s.id)) { faults.push({ sheet: s.id || '?', rule: 'line', why: ids.has(s.id) ? 'there are two of that name' : 'needs a plain name' }); continue; }
    const l = lay(s, plan, g, find); ids.set(s.id, typeof l === 'string' ? null : l); if (typeof l === 'string') { faults.push({ sheet: s.id, rule: 'place', why: l }); continue; }
    for (const n of l.pieces.flat(2)) { const other = of.get(n) ?? shafts.get(n); if (other !== undefined) { faults.push({ sheet: s.id, rule: 'place', why: `shares bay ${g.pieces[n].id} with ${other}` }); break; } of.set(n, s.id); }
    laid.push(l);
  }
  for (const l of laid) one(l);
  // ---- every space is reached from a street, on paper
  const seen = new Set<string>(['street']), todo = ['street']; for (const n of todo) for (const q of near.get(n) ?? []) if (!seen.has(q)) { seen.add(q); todo.push(q); }
  for (const l of laid) l.rows.forEach((r, f) => { for (const c of new Set(r.flat())) if (/[A-Za-z]/.test(c) && !seen.has(`${l.sheet.id}/${f}/${c}`)) { faults.push({ sheet: l.sheet.id, rule: 'lost', why: `no way from any street into space ${c}${f ? ` on plan ${f}` : ''}` }); } });
  copies();
  return { faults, laid, of };

  function one(l: Laid): void {
    const s = l.sheet, bad = (rule: RoomRule, why: string): void => { faults.push({ sheet: s.id, rule, why }); }, { all, bad: unread } = things(s.things, THINGS), ways: Way[] = [], clear = l.high - CEILING - FLOOR, spaces = new Map<string, { f: number; c: string; ways: number }>();
    l.rows.forEach((r, f) => { for (const c of new Set(r.flat())) if (/[A-Za-z]/.test(c)) { spaces.set(`${f}/${c}`, { f, c, ways: 0 }); if (parts(r, c) > 1) bad('plan', `there are two places called ${c}${f ? ` on plan ${f}` : ''}`); } }); if (l.rows[0].flat().includes('.')) bad('plan', 'its lowest plan has a hole in it');

    // every line filled in, by somebody who meant it
    for (const [k, v] of [['who', s.who], ['one', s.one], ['enter', s.enter], ['outside', s.outside]] as const) if (typeof v !== 'string' || v.trim().length < 12 || /\b(todo|tbd|xxx|lorem)\b/i.test(v)) bad('line', `'${k}' is not filled in`);
    const gift = /^(\w+): (.{6,})$/.exec(s.gives ?? ''); if (!gift || !(GIFTS as readonly string[]).includes(gift[1])) bad('line', `'gives' names one of ${GIFTS.join(', ')}, and what: '${s.gives}'`);
    if (!JOBS.includes(s.job) || s.also && (!JOBS.includes(s.also) || s.also === s.job)) bad('line', `its job is one of ${JOBS.join(', ')}`); if (s.job === 'fight' && !s.foes) bad('line', 'a fight, and nobody to fight: say how many, and in which space');
    if (!all.length) bad('line', 'nothing stands in it');

    // doors
    for (const d of s.doors) {
      const w = way(d); if (!w) { bad('door', `cannot read the door '${d.at}'`); continue; } const { a, b, ax, line, lo, hi, floor: f } = w, wide = hi - lo, long = ax === 'x' ? l.w : l.d, off = (ax === 'x' ? l.tx : l.tz) / 2, side = (o: number, v: number): string => ax === 'x' ? at(l, line + o, v, f) : at(l, v, line + o, f);
      const span = (o: number): string => { const got = new Set<string>(); for (let v = lo + .05; v < hi; v += .2) got.add(side(o, v)); got.add(side(o, hi - .05)); return [...got].join(','); }, p = span(-off), q = span(off), fits = b ? p === a && q === b || p === b && q === a : p === a && q === '' && line > long - .3 || q === a && p === '' && line < .3;
      if (!fits) { bad('door', `door '${d.at}' is not in a wall between ${a} and ${b || 'the outside'}: ${p || 'outside'} and ${q || 'outside'} are there`); continue; } ways.push(w);
      for (const c of b ? [a, b] : [a]) { const sp = spaces.get(`${f}/${c}`); if (sp) sp.ways++; }
      if (w.high > clear + .01) bad('door', `door '${d.at}' is ${w.high} m high under a ceiling of ${clear.toFixed(2)}`); const fight = s.foes && (a === s.foes.in || b === s.foes.in), shop = s.job === 'shop' && d.to?.startsWith('street:');
      if (fight || shop ? wide < FIGHT.door - .01 || w.high < DOOR.high : wide < DOOR.wide - .01 || w.high < DOOR.high) bad('door', `door '${d.at}' is ${wide.toFixed(1)} by ${w.high} m. ${fight ? 'Where people fight' : shop ? 'A shop’s front' : 'It'} needs ${fight || shop ? FIGHT.door : DOOR.wide} by ${DOOR.high}, or the camera jumps`);
      const foot: Rect = ax === 'x' ? [line - .6, lo + .05, line + .6, hi - .05] : [lo + .05, line - .6, hi - .05, line + .6]; for (const t of all) if (t.floor === f && meet(foot, rect(t))) bad('door', `${t.name} stands in the doorway '${d.at}'`);
      if (b) link(`${s.id}/${f}/${a}`, `${s.id}/${f}/${b}`); else leads(w, `${s.id}/${f}/${a}`);
    }
    function leads(w: Way, here: string): void {
      const mid = (w.lo + w.hi) / 2, inner = w.line < .3 ? .3 : (w.ax === 'x' ? l.w : l.d) - .3, here2 = w.ax === 'x' ? l.put(w.line, mid) : l.put(mid, w.line), y = l.y0 + w.floor * l.high, to = w.to!;
      if (to.startsWith('street:')) {
        const st = streetAt(plan, g, to.slice(7), here2.x, here2.z), n = w.ax === 'x' ? pieceAt(l, inner, mid, w.floor) : pieceAt(l, mid, inner, w.floor), wall = g.pieces[n].side[w.ax === 'x' ? w.line < .3 ? 2 : 0 : w.line < .3 ? 3 : 1]; if (!st) return bad('door', `door to ${to}, which is not there`);
        if (wall >= 0 && g.pieces[wall].layer === g.pieces[n].layer) return bad('door', `its door to ${to} is not in an outer wall: ${g.pieces[wall].id} is behind it`); if (st.off > st.wide / 2 + 3) return bad('door', `${to} does not pass its door: it is ${(st.off - st.wide / 2).toFixed(1)} m away`);
        if (Math.abs(st.y - y) > .5) return bad('door', `${to} is ${Math.abs(st.y - y).toFixed(1)} m ${st.y > y ? 'above' : 'below'} its door`); return link(here, 'street');
      }
      const o = ids.get(to); if (o === undefined) return bad('door', `door to ${to}, which nobody has drawn. No door without a room`); if (!o) return;
      const mate = o.sheet.doors.map(way).find((q) => { if (!q || q.to !== s.id || Math.abs(o.y0 + q.floor * o.high - y) > .1) return false; const m = (q.lo + q.hi) / 2, p = q.ax === 'x' ? o.put(q.line, m) : o.put(m, q.line); return Math.hypot(p.x - here2.x, p.z - here2.z) < .3 && Math.abs(q.hi - q.lo - w.hi + w.lo) < .1; });
      if (!mate) return bad('door', `door '${w.a}' to ${to}, which has no door there`); link(here, `${to}/${mate.floor}/${mate.a}`);
    }

    // furniture
    for (const t of unread) bad('thing', `no such thing, or no place for it: '${t}'`);
    all.forEach((t, n) => {
      const own = at(l, t.x, t.z, t.floor), r = rect(t); if (!/[A-Za-z]/.test(own)) return bad('thing', `${t.name} at ${t.x} ${t.z} stands in no space`);
      const corners = [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]] as const; if (corners.some(([x, z]) => at(l, x + Math.sign(x - t.x) * (WALL / 2 - .02), z + Math.sign(z - t.z) * (WALL / 2 - .02), t.floor) !== own) || r[0] < WALL - .02 || r[1] < WALL - .02 || r[2] > l.w - WALL + .02 || r[3] > l.d - WALL + .02) bad('thing', `${t.name} at ${t.x} ${t.z} goes through a wall`);
      if (t.high > clear) bad('thing', `${t.name} is higher than the ceiling`); for (const o of all.slice(0, n)) if (o.floor === t.floor && meet(r, rect(o))) bad('thing', `${t.name} at ${t.x} ${t.z} and ${o.name} share a place`);
      for (const q of s.flights ?? []) if (Math.floor(q.up[0]) === t.floor && meet(r, foot(q))) bad('thing', `${t.name} at ${t.x} ${t.z} is on the stairs`);
      if (s.foes && t.floor === 0 && own === s.foes.in && t.high > LOW && ![[-t.hx - .4, 0], [t.hx + .4, 0], [0, -t.hz - .4], [0, t.hz + .4]].some(([a, b]) => at(l, t.x + a, t.z + b, 0) !== own)) bad('thing', `${t.name} is ${t.high} m high in the middle of a fight: over ${LOW} m it belongs at a wall`);
    });

    // stairs: open, wide, not too steep, and with room for a head
    for (const q of s.flights ?? []) {
      const [ax, az] = q.from, [bx, bz] = q.to, run = Math.hypot(bx - ax, bz - az), rise = (q.up[1] - q.up[0]) * l.high, f = Math.floor(q.up[0]), r = foot(q); if (!(rise > 0 && run > 0) || q.up[0] < 0 || q.up[1] > l.rows.length - 1 || Math.min(Math.abs(bx - ax), Math.abs(bz - az)) > .01) { bad('stair', 'a flight goes straight along the plan, and up to one of its floors'); continue; }
      if (rise / run > STEEP) bad('stair', `a flight climbs ${rise.toFixed(1)} m in ${run.toFixed(1)}: too steep`); if (q.wide < STAIR - .01) bad('stair', `a flight is ${q.wide} m wide: ${STAIR} at least`);
      const c = at(l, ax + (bx - ax) * .1, az + (bz - az) * .1, f); if ([[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]].some(([x, z]) => at(l, x + Math.sign(ax + bx - 2 * x) * .1, z + Math.sign(az + bz - 2 * z) * .1, f) !== c)) bad('stair', `a flight goes through a wall of space ${c}`);
      for (let i = 0; i < 20; i++) { const t = (i + .5) / 20, up = (q.up[0] - f) * l.high + rise * t; if (up + HEAD < l.high - CEILING - FLOOR) continue; const x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = q.wide / 2 - .1, [u, v] = Math.abs(bx - ax) > .01 ? [0, h] : [h, 0]; if ([[x - u, z - v], [x + u, z + v]].some(([a, b]) => at(l, a, b, f + 1) !== '.')) { bad('stair', `its floor above is not open over the flight: draw '.' on plan ${f + 1} at ${x.toFixed(1)} ${z.toFixed(1)}`); break; } }
      const e = .5 / run, to = at(l, bx + (bx - ax) * e, bz + (bz - az) * e, Math.floor(q.up[1])), whole = Number.isInteger(q.up[1]); if (whole && !/[A-Za-z]/.test(to)) bad('stair', `a flight ends at ${bx} ${bz} with no floor before it`); else if (whole) { link(`${s.id}/${f}/${c}`, `${s.id}/${q.up[1]}/${to}`); for (const k of [`${f}/${c}`, `${q.up[1]}/${to}`]) { const sp = spaces.get(k); if (sp) sp.ways++; } }
      for (const o of s.flights ?? []) if (o !== q && Math.floor(o.up[0]) === f) { const m: [number, number] = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], b = foot(o), n: [number, number] = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; for (let t = 0; t <= 1; t += .1) if (at(l, m[0] + (n[0] - m[0]) * t, m[1] + (n[1] - m[1]) * t, f) !== c) { bad('stair', 'there is a wall between its flights: the middle of a stair is open, or the camera cuts'); return; } }
    }

    // sizes
    if (s.foes) {
      const { how, in: c } = s.foes, [a, b] = LEAST[how] ?? LEAST.group; if (!spaces.has(`0/${c}`)) bad('line', `they fight in space ${c}, which is not on its lowest plan`); else if (!fits(l, 0, c, a, b)) bad('size', `space ${c} is too small to fight ${how === 'one' ? 'one enemy' : `a ${how}`} in: ${a} by ${b} m`);
      const open = l.rows[1]?.flat().includes('.') ? 2 * l.high : clear; if (open < FIGHT.high) bad('size', `its ceiling is ${clear.toFixed(2)} m high: a fight needs ${FIGHT.high}`); if (ways.filter((w) => w.to).length < 2) bad('door', 'a fight with one way out: it needs two'); if (pillar(l.rows[0], c)) bad('size', `a pillar stands in the middle of space ${c}: columns go in the walls`);
    } else if (![...spaces.values()].some(({ f, c }) => fits(l, f, c, ...LEAST.quiet))) bad('size', `none of its spaces has ${LEAST.quiet[0]} by ${LEAST.quiet[1]} m of floor`);
    for (const { f, c, ways: n } of spaces.values()) if (n > 1 && !fits(l, f, c, PASSAGE, PASSAGE)) bad('size', `space ${c} is a passage less than ${PASSAGE} m wide`);
    const out = ways.filter((w) => w.to); if (!out.length) bad('door', 'has no door out'); if ((s.job === 'route' || s.also === 'route') && !out.some((w) => w.floor !== out[0].floor)) bad('door', 'a route between levels needs doors on two of its floors'); if (s.job === 'shop' && !out.some((w) => w.to!.startsWith('street:'))) bad('door', 'a shop needs a door on a street');
  }

  function copies(): void {
    const mine = laid.filter((l) => !repeats.has(l.sheet.in)).map((l) => ({ id: l.sheet.id, l, list: things(l.sheet.things, THINGS).all.map((t) => t.name).sort(), area: l.rows.flat(2).filter((c) => /[A-Za-z]/.test(c)).length * l.tx * l.tz })).sort((a, b) => a.area - b.area);
    for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length && mine[i].area / mine[j].area > ALIKE; j++) { const v = alike(mine[i], mine[j]); if (v > ALIKE) faults.push({ sheet: mine[j].id, rule: 'copy', why: `is much like ${mine[i].id}: ${v.toFixed(2)}, and ${ALIKE} is the most` }); }
    for (const k of ['who', 'one', 'enter', 'outside'] as const) { const said = new Map<string, string>(); for (const { id, l } of mine) { const t = String(l.sheet[k]).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), o = said.get(t); if (o) faults.push({ sheet: id, rule: 'copy', why: `'${k}' says the same as ${o}` }); else said.set(t, id); } }
  }
}
/** the same things in the same numbers, on much the same floor. Lists sorted by name */
export function alike(a: { list: string[]; area: number }, b: { list: string[]; area: number }): number { let both = 0; for (let i = 0, j = 0; i < a.list.length && j < b.list.length;) { if (a.list[i] === b.list[j]) { both++; i++; j++; } else if (a.list[i] < b.list[j]) i++; else j++; } return both / Math.max(1, a.list.length + b.list.length - both) * Math.min(a.area, b.area) / Math.max(a.area, b.area); }

type Rect = [x0: number, z0: number, x1: number, z1: number];
const rect = (t: Thing): Rect => [t.x - t.hx, t.z - t.hz, t.x + t.hx, t.z + t.hz];
const meet = (a: Rect, b: Rect): boolean => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > .03 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > .03;
function foot(q: Flight): Rect { const h = q.wide / 2, along = Math.abs(q.to[0] - q.from[0]) > Math.abs(q.to[1] - q.from[1]); return [Math.min(q.from[0], q.to[0]) - (along ? 0 : h), Math.min(q.from[1], q.to[1]) - (along ? h : 0), Math.max(q.from[0], q.to[0]) + (along ? 0 : h), Math.max(q.from[1], q.to[1]) + (along ? h : 0)]; }
/** letters joined side by side, from one of them on */
function patch(rows: string[][], i: number, k: number, seen: Set<number>): [number, number][] { const c = rows[k][i], nx = rows[0].length, out: [number, number][] = [[i, k]]; seen.add(k * nx + i); for (const [a, b] of out) for (const [x, z] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (rows[z]?.[x] === c && !seen.has(z * nx + x)) { seen.add(z * nx + x); out.push([x, z]); } return out; }
function parts(rows: string[][], c: string): number { const seen = new Set<number>(), nx = rows[0].length; let n = 0; rows.forEach((r, k) => r.forEach((q, i) => { if (q === c && !seen.has(k * nx + i)) { n++; patch(rows, i, k, seen); } })); return n; }
/** solid letters with space c all round them */
function pillar(rows: string[][], c: string): boolean { const seen = new Set<number>(), nx = rows[0].length; return rows.some((r, k) => r.some((q, i) => q === '#' && !seen.has(k * nx + i) && patch(rows, i, k, seen).every(([a, b]) => [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]].every(([x, z]) => rows[z]?.[x] === '#' || rows[z]?.[x] === c)))); }
/** is there a clear rectangle of a by b metres in it, either way round? */
function fits(l: Laid, f: number, c: string, a: number, b: number): boolean { const rows = l.rows[f]; return [[a, b], [b, a]].some(([w, d]) => { const n = Math.round(w / l.tx), m = Math.round(d / l.tz); for (let k = 0; k + m <= l.nz; k++) next: for (let i = 0; i + n <= l.nx; i++) { for (let z = k; z < k + m; z++) for (let x = i; x < i + n; x++) if (rows[z][x] !== c) continue next; return true; } return false; }); }
