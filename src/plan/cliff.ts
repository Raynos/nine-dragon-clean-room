// What the plan hangs on rock, holds back or ties with ropes: shelves let into a cliff, walls that hold earth, bolts, masts, cables
// and hung things. compile.ts makes the houses, spans and halls, and calls these with what it has built so far.
import { BOLT, BROW, CONCRETE, HELD, MATS, POST, ROCK, ROPE, SOCKET, SPARE, TIP, WIND } from '../fall/materials';
import type { Graph, Grip, Piece, State } from '../fall/graph';
import { nearest, within, type Foot, type P2 } from '../fall/shape';
import type { Rule } from './compile';
import type { Cable, Hung, Mast, Plan, Shelf, Wall } from './plan';

export type New = Omit<Piece, 'on' | 'side' | 'frame'>;
/** what something may stand on: its pieces, and its height. `uneven`: a deck that slopes, or floors that climb */
export interface Host { y: number; ids: number[]; uneven: boolean }
export interface Site {
  plan: Plan; graph: Graph; pieces: Piece[]; bad: (what: string, rule: Rule, why: string) => void; layer: () => number; add: (p: New) => number;
  rests: (i: number, on: { q: number; grip: Grip | null }[]) => void; tie: (i: number, to: number) => void; isRock: (x: number, z: number) => boolean; bed: (x: number, z: number, dug: number, wide: number) => number;
  hostOf: (on: string) => Host | null; /** what is under a foot there, and how high */ footing: (on: string, f: Foot, who: string, wide?: number) => { y: number; on: number[] } | null;
  /** where a rope that leaves for `to` is tied to a building, and to what */ grab: (end: string, to: P2) => { x: number; z: number; y: number; q: number } | null; ceiling: (hall: string, at: P2) => { y: number; q: number } | null;
}
interface Shelved { s: Shelf; y: number; ids: number[] }
interface Held { w: Wall; ids: number[]; high: number; earth: keyof typeof HELD | 'rock'; tied: Set<number> }
interface Masted { m: Mast; top: { x: number; y: number; z: number }; frame: number; q: number; seat: number; load: number; px: number; pz: number; rock: boolean }

export function cliffs(site: Site) {
  const { plan, graph, pieces, bad, layer, add, rests } = site, shelves = new Map<string, Shelved>(), walls: Held[] = [], beside: { frame: number; on: number; x: number; z: number }[] = [], masts = new Map<string, Masted>();
  const own = (mat: string): number => mat === 'steel' || mat === 'truss' ? .8 : mat === 'timber' ? .7 : CONCRETE;
  const plain = (p: Partial<New> & Pick<New, 'id' | 'kind' | 'owner' | 'mat' | 'layer' | 'x' | 'y' | 'z' | 'hx' | 'hy' | 'hz'>): New => ({ yaw: 0, tilt: 0, dead: 0, live: 0, max: Infinity, span: 0, over: 0, ground: false, bed: Infinity, i: 0, k: 0, s: 0, ...p });
  const frameOf = (owner: string, seats: number[], max: number): number => graph.frames.push({ owner, ids: [], seats, max }) - 1;
  const join = (frame: number, i: number, share?: number[]): void => { const f = graph.frames[frame]; f.ids.push(i); pieces[i].frame = frame; if (share) pieces[i].share = share; rests(i, f.seats.map((q) => ({ q, grip: null }))); };
  /** a bar between two points, as one piece */
  const bar = (a: readonly number[], b: readonly number[], thick: number): Pick<New, 'x' | 'y' | 'z' | 'hx' | 'hy' | 'hz' | 'yaw' | 'tilt'> => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], run = Math.hypot(dx, dz); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: Math.hypot(run, dy) / 2, hy: thick / 2, hz: thick / 2, yaw: run > 1e-6 ? Math.atan2(-dz, dx) : 0, tilt: Math.atan2(dy, run) }; };

  // ---- shelves: a beam let in and a strut or a rope for each length, and a deck over them
  function shelf(s: Shelf): void {
    const m = MATS[s.mat], [a, b] = s.line, whole = Math.hypot(b[0] - a[0], b[1] - a[1]), inn = s.in ?? 2.5, host = s.on ? site.hostOf(s.on) : null; if (whole < 1.5) return bad(s.id, 'size', 'it has no length');
    if (!s.on === (s.y === undefined)) return bad(s.id, 'shelf', 'it is let into rock at a height, or into the floor of a building: say one of them'); if (s.on && !host) return bad(s.id, 'rest', `is let into ${s.on}, which is not there`);
    const ux = (b[0] - a[0]) / whole, uz = (b[1] - a[1]) / whole, y = host ? host.y : s.y!, n = Math.max(1, Math.round(whole / (s.bay ?? 5))), step = whole / n, thick = Math.max(.3, s.thick), l0 = layer(), l1 = layer(), l2 = layer(), up = s.held === 'rope'; if (!up && s.thick < .3) return bad(s.id, 'post', 'its struts are ropes'); const back = host ? 0 : inn, ids: number[] = [];
    // which side is the rock, or the building: the one that is there
    const mid: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], solid = (x: number, z: number): boolean => host ? host.ids.some((q) => within(pieces[q], [x, z], .05)) : plan.ground(x, z) >= y - .5, side = [1, -1].find((q) => solid(mid[0] - uz * q * -inn, mid[1] + ux * q * -inn) && (host || !solid(mid[0] - uz * q * s.out, mid[1] + ux * q * s.out)));
    if (!side) return bad(s.id, 'shelf', host ? `its line is not along the side of ${s.on}` : `there is no face of rock along it at ${y.toFixed(0)} m`); const ox = -uz * side, oz = ux * side; // (outward, away from the rock)
    if (s.out > m.over && !(s.off >= s.out / 2)) return bad(s.id, 'shelf', `sticks out ${s.out} m with its ${up ? 'ropes' : 'struts'} only ${s.off} m ${up ? 'above' : 'below'}: half as much at least`);
    // each length: its strut stands four fifths of the way out, so it carries 5/8 of an even load. What it leans on is pulled as hard as that leans
    const reach = s.out * .8, long = Math.hypot(reach, s.off), sin = s.off / long, bar1 = up ? ROPE.pull * SPARE * 2 * Math.PI / 4 * s.thick ** 2 : 2 * m.post * s.thick ** 2 * Math.min(1, (POST.stout * s.thick / long) ** 2), pull = host ? 20 * SPARE * step * 3 : BOLT.beam * inn * SPARE;
    if (!up && long / s.thick > POST.stop) bad(s.id, 'post', `its struts are ${long.toFixed(1)} m long and ${s.thick} m thick: over ${POST.stop} to 1`);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) * step, x = a[0] + ux * t, z = a[1] + uz * t, seats: number[] = [], where = `${x.toFixed(0)}, ${z.toFixed(0)}`, foot = y + (up ? s.off : -s.off);
      if (host) { const f = { x: x - ox * .5, z: z - oz * .5 }, hold = host.ids.find((q) => within(pieces[q], [f.x, f.z], .1)), low = pieces.findIndex((p) => p.kind === 'bay' && Math.abs(p.y - foot) <= p.hy + .01 && within(p, [f.x, f.z], .1)); if (hold === undefined || low < 0) { bad(s.id, 'rest', `finds no wall for its ${up ? 'ropes' : 'struts'} at ${where}`); continue; } seats.push(hold, low); }
      else {
        const at = (d: number): number => plan.ground(x + ox * d, z + oz * d); if (at(-inn) < y - .5 || !site.isRock(x - ox * inn, z - oz * inn)) { bad(s.id, 'earth', `there is no rock for its beams at ${where}`); continue; } if (at(-1.5) < foot - .1) { bad(s.id, 'earth', `there is no rock for its ${up ? 'ropes' : 'struts'} at ${where}, ${foot.toFixed(0)} m up`); continue; }
        seats.push(add(plain({ id: `${s.id}/rock/${i}`, kind: 'rock', owner: s.id, mat: 'rock', layer: l0, x: x - ox * (inn + .5), y: y - 1, z: z - oz * (inn + .5), hx: step / 2, hy: 1, hz: .5, yaw: Math.atan2(-uz, ux), ground: true, i })));
      }
      const f = frameOf(s.id, seats, Math.min(bar1 * sin, pull * s.off / reach) / .625), steel = s.held === 'rope' ? 'steel' : s.mat, share = seats.map((_, j) => seats.length < 2 ? 1 : j ? .625 : .375);
      graph.frames[f].out = s.out; if (host) { const h = pieces[seats[0]], arm = s.out / 2 + Math.min(h.hx, h.hz); beside.push({ frame: f, on: seats[0], x: ox * arm, z: oz * arm }); }
      const beam = add(plain({ id: `${s.id}/beam/${i}`, kind: 'arch', owner: s.id, mat: s.mat, layer: l1, ...bar([x - ox * inn, y - .5 - thick / 2, z - oz * inn], [x + ox * s.out, y - .5 - thick / 2, z + oz * s.out], thick), dead: 2 * own(s.mat) * thick ** 2 * (s.out + inn), i })), prop = add(plain({ id: `${s.id}/${s.held}/${i}`, kind: 'arch', owner: s.id, mat: steel, layer: l1, ...bar([x, foot, z], [x + ox * reach, y - .5 - thick / 2, z + oz * reach], s.thick), dead: 2 * own(steel) * s.thick ** 2 * long, i }));
      join(f, beam, share); join(f, prop, share);
      const p = add(plain({ id: `${s.id}/${i}`, kind: 'deck', owner: s.id, mat: s.mat, layer: l2, x: x + ox * (s.out - back) / 2, y: y - .25, z: z + oz * (s.out - back) / 2, hx: step / 2, hy: .25, hz: (s.out + back) / 2, yaw: Math.atan2(-uz, ux), dead: m.dead * step * (s.out + back), live: .5 * step * (s.out + back), max: m.max * step * (s.out + back), span: Math.min(m.span, m.thin * .5), i }));
      rests(p, [{ q: beam, grip: null }]); ids.push(p);
    }
    ids.forEach((p, i) => { if (pieces[p].i + 1 === pieces[ids[i + 1]]?.i) { pieces[p].side[0] = ids[i + 1]; pieces[ids[i + 1]].side[2] = p; } }); shelves.set(s.id, { s, y, ids });
  }

  // ---- walls that hold earth, bolts through a bad cliff, and dams
  function wall(w: Wall): void {
    const me: Held = { w, ids: [], high: 0, earth: 'rock', tied: new Set() }, l = layer(); walls.push(me); let len = 0; for (let i = 0; i + 1 < w.line.length; i++) len += Math.hypot(w.line[i + 1][0] - w.line[i][0], w.line[i + 1][1] - w.line[i][1]); if (len < 1) return bad(w.id, 'size', 'it has no length');
    const rank = { rock: 0, dense: 1, soil: 2, fill: 3 };
    for (let i = 0; i + 1 < w.line.length; i++) {
      const [ax, az] = w.line[i], [bx, bz] = w.line[i + 1], long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 5)), ux = (bx - ax) / long, uz = (bz - az) / long; if (long < .1) continue;
      for (let j = 0; j < n; j++) {
        const t = (j + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, d = w.thick / 2 + 1, g = [d, -d].map((v) => plan.ground(x - uz * v, z + ux * v)), low = Math.min(...g), top = w.holds === 'water' ? Math.min(...g) + (w.high ?? 0) : Math.max(...g), high = top - low, up = g[0] > g[1] ? d : -d;
        if (high < 1) { bad(w.id, 'wall', `holds nothing at ${x.toFixed(0)}, ${z.toFixed(0)}: the ground is the same on both sides`); return; }
        if (w.holds !== 'water') { let deep = 0; for (const e of plan.earth?.(x - uz * up, z + ux * up) ?? []) { if (deep >= high) break; if (rank[e.is] > rank[me.earth as keyof typeof rank]) me.earth = e.is; deep += e.deep; } } else me.earth = 'water';
        me.high = Math.max(me.high, high); me.ids.push(add(plain({ id: `${w.id}/${me.ids.length}`, kind: 'post', owner: w.id, mat: w.mat, layer: l, x, y: low + high / 2, z, hx: long / n / 2, hy: high / 2, hz: w.thick / 2, yaw: Math.atan2(-uz, ux), dead: CONCRETE * w.thick * high * long / n, ground: true, i: me.ids.length })));
      }
    }
    if (w.holds === 'water') { // all of a dam goes, or none of it
      const f = frameOf(w.id, [], Infinity); for (const i of me.ids) { graph.frames[f].ids.push(i); pieces[i].frame = f; }
      const p = w.line[0], q = w.line[w.line.length - 1], m = w.line[w.line.length >> 1], chord = Math.hypot(q[0] - p[0], q[1] - p[1]), rise = nearest([p, q], m).d, r = rise > .02 * chord ? chord ** 2 / 8 / rise + rise / 2 : Infinity, ring = me.high * r / w.thick, take = MATS[w.mat].post / SPARE, weight = CONCRETE * w.thick * me.high;
      if (ring > take && (weight * w.thick / 2 < TIP * me.high ** 3 / 6 || weight * HELD.slides < HELD.spare * me.high ** 2 / 2)) bad(w.id, 'wall', r === Infinity ? `the water tips it or shoves it along: ${me.high.toFixed(0)} m high on ${w.thick} m. Make it thicker, or curve it between two cliffs` : `the water presses it at ${ring.toFixed(0)} t/m², over ${take}`);
      else if (ring <= take) for (const [e, o] of [[p, m], [q, m]]) { const dx = e[0] - o[0], dz = e[1] - o[1], d = Math.hypot(dx, dz), y = Math.max(...me.ids.map((i) => pieces[i].y + pieces[i].hy)); if (plan.ground(e[0] + dx / d * w.thick, e[1] + dz / d * w.thick) < y - 5 || !site.isRock(e[0] + dx / d * w.thick, e[1] + dz / d * w.thick)) bad(w.id, 'wall', `its end at ${e[0].toFixed(0)}, ${e[1].toFixed(0)} leans on no rock`); }
    }
  }
  /** the wall that stands between two places, and which piece of it */
  function between(a: P2, b: P2, is: (h: Held) => boolean): { h: Held; q: number } | null {
    for (const h of walls) if (is(h)) for (const q of h.ids) { const p = pieces[q], c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = ([x, z]: P2): P2 => [(x - p.x) * c - (z - p.z) * s, (x - p.x) * s + (z - p.z) * c], [u0, v0] = at(a), [u1, v1] = at(b); if (Math.sign(v0) === Math.sign(v1)) continue; const u = u0 + (u1 - u0) * v0 / (v0 - v1); if (Math.abs(u) <= p.hx + .05) return { h, q }; }
    return null;
  }
  const holdsEarth = (h: Held): boolean => h.earth !== 'rock' && h.earth !== 'water', bolted = (h: Held): boolean => h.earth === 'rock' && !!h.w.bolts;
  /** does a wall hold the earth under this piece against a face that way? Then the piece needs it */
  function held(p: number | null, a: P2, b: P2): boolean { const w = between(a, b, holdsEarth); if (!w) return false; if (p !== null) { site.tie(p, w.q); w.h.tied.add(p); } return true; }
  function press(st: State): void { for (const b of beside) graph.pulls.push({ on: b.on, frame: b.frame, x: b.x * st.frameLoad[b.frame], z: b.z * st.frameLoad[b.frame] }); for (const h of walls) if (holdsEarth(h)) {
    const { weigh, side } = HELD[h.earth as 'soil'], q = Math.max(0, ...[...h.tied].map((i) => st.load[i] / (4 * pieces[i].hx * pieces[i].hz))), H = h.high, shove = side * (weigh * H * H / 2 + q * H), turn = side * (weigh * H ** 3 / 6 + q * H * H / 2), weight = CONCRETE * h.w.thick * H, need = HELD.spare;
    if (h.w.bolts) { const p = pieces[h.ids[h.ids.length >> 1]], s = Math.sin(p.yaw), c = Math.cos(p.yaw), rock = [1, -1].some((v) => { const d = v * h.w.bolts! * .8, x = p.x + s * d, z = p.z + c * d, y = plan.ground(x, z); if (y < p.y) return false; let top = y; for (const e of plan.earth?.(x, z) ?? [{ is: 'rock', deep: Infinity }]) { if (e.is === 'rock' && top - e.deep <= p.y && top >= p.y - .5) return true; top -= e.deep; } return false; }); if (!rock) { bad(h.w.id, 'wall', `its bolts end in ${h.earth}: only rock holds them`); continue; } if (side * (weigh * H + q) * need > BOLT.wall) bad(h.w.id, 'wall', `its bolts pull out: ${(side * (weigh * H + q)).toFixed(1)} t on each m², over ${(BOLT.wall / need).toFixed(1)}`); continue; }
    if (weight * h.w.thick / 2 < need * turn) bad(h.w.id, 'wall', `the ${h.earth} tips it over: ${H.toFixed(0)} m high on ${h.w.thick} m`); else if (weight * HELD.slides < need * shove) bad(h.w.id, 'wall', `the ${h.earth} shoves it along: ${shove.toFixed(0)} t on each metre`);
  } }

  /** feet near a cliff's edge: does the rock under them slide out? Returns true when a wall of bolts came to hold a foot that needs it */
  function brow(st: State): boolean {
    let tied = false; const said = new Set<string>();
    for (const [n, p] of pieces.entries()) {
      if (!p.ground || p.kind === 'rock' && !st.load[n] || p.kind === 'deck' || !st.stands[n] || p.kind === 'bay' && p.side.every((q) => q >= 0) || said.has(p.owner) || walls.some((w) => w.w.id === p.owner)) continue; const y = p.y - p.hy - (graph.sunk.get(p.owner) ?? 0), quick = [10, 25, 45].some((r) => [0, 1, 2, 3, 4, 5, 6, 7].some((a) => plan.ground(p.x + r * Math.cos(a * Math.PI / 4), p.z + r * Math.sin(a * Math.PI / 4)) < y - 5)); if (!quick) continue;
      const load = st.load[n] / (4 * p.hx * p.hz) + (p.kind === 'rock' ? ROCK * 2 * p.hy : 0); // (the wall of a hall carries its roof, and the hill on itself)
      for (let a = 0; a < 8 && !said.has(p.owner); a++) {
        const cx = Math.cos(a * Math.PI / 4), cz = Math.sin(a * Math.PI / 4), g: number[] = [], edge = Math.min(p.hx / Math.max(1e-6, Math.abs(cx * Math.cos(p.yaw) - cz * Math.sin(p.yaw))), p.hz / Math.max(1e-6, Math.abs(cx * Math.sin(p.yaw) + cz * Math.cos(p.yaw)))), slope = Math.tan(BROW.steep);
        for (let r = 0; r <= BROW.far; r += BROW.feel) g.push(Math.min(y, plan.ground(p.x + cx * r, p.z + cz * r)));
        for (let j = 1; j < g.length; j++) { // the plane that comes out at the foot of the drop there
          const r = j * BROW.feel, drop = y - g[j]; if (drop < 3) continue; const back = r - drop / slope, over = Math.min(edge - back, 2 * edge); if (over <= .1) continue;
          let w = load * over; for (let i = Math.max(0, Math.ceil(back / BROW.feel)); i < j; i++) w += ROCK * BROW.feel * Math.max(0, g[i] - (g[j] + (r - i * BROW.feel) * slope)); if (back < 0) w += ROCK * -back * drop / 2;
          const grip = w * (Math.sin(BROW.steep) - Math.cos(BROW.steep)) * Math.sin(BROW.steep) / drop; if (grip <= BROW.sound) continue;
          const b = between([p.x, p.z], [p.x + cx * (r + 3), p.z + cz * (r + 3)], bolted); if (b && grip <= BROW.bolted) { for (const i of graph.owners.get(p.owner) ?? []) { const o = pieces[i]; if (o.ground && !o.ties?.includes(b.q) && (o.x - p.x) * cx + (o.z - p.z) * cz >= Math.min(0, back)) { site.tie(i, b.q); tied = true; } } continue; }
          said.add(p.owner); bad(p.owner, 'brow', `${p.id} stands too near the edge of a ${drop.toFixed(0)} m drop: its rock must grip at ${grip.toFixed(0)} t/m², over ${b ? BROW.bolted : BROW.sound}. Set it back, sink its foot${b ? '' : ' or bolt the cliff'}`); break;
        }
      }
    }
    return tied;
  }

  // ---- masts, cables and hung things
  function mast(m: Mast): void {
    const mat = MATS[m.mat], f = (x: number, z: number): Foot => ({ x, z, hx: m.wide / 2, hz: m.wide / 2, yaw: 0 }), [x, z] = m.at, feet: P2[] = m.legs ? [0, 1, 2].map((i) => [x + m.legs! * Math.cos(i * Math.PI * 2 / 3), z + m.legs! * Math.sin(i * Math.PI * 2 / 3)]) : [[x, z]], base = feet.map(([a, b]) => site.footing(m.on, f(a, b), m.id)); if (base.some((b) => !b)) return bad(m.id, 'rest', `finds nothing under it on ${m.on}`);
    if (!m.legs && m.high / m.wide > POST.stop) bad(m.id, 'post', `is ${m.high} m tall and ${m.wide} m thick: over ${POST.stop} to 1`);
    const top = { x, y: Math.max(...base.map((b) => b!.y)) + m.high, z }, seats = [...new Set(base.flatMap((b) => b!.on))], l = layer(), long = Math.hypot(m.high, m.legs ?? 0), area = m.wide ** 2, hollow = own(m.mat) * (m.legs ? 1 : .4), frame = frameOf(m.id, seats, feet.length * mat.post * area * Math.min(1, (POST.stout * m.wide / long) ** 2) * m.high / long); let last = -1;
    feet.forEach(([a, b], i) => { const n = Math.max(1, Math.ceil(long / 6)), y0 = base[i]!.y, at = (u: number): number[] => [a + (x - a) * u, y0 + (top.y - y0) * u, b + (z - b) * u]; for (let j = 0; j < n; j++) { last = add(plain({ id: `${m.id}/leg${i}/${j}`, kind: 'post', owner: m.id, mat: m.mat, layer: l, ...bar(at(j / n), at((j + 1) / n), m.wide), dead: hollow * area * long / n, i, k: j })); join(frame, last, seats.map(() => 1 / seats.length)); } });
    if (m.head) { const h = add(plain({ id: `${m.id}/head`, kind: 'post', owner: m.id, mat: m.mat, layer: l, x, y: top.y + 1, z, hx: Math.max(1, m.wide), hy: 1, hz: Math.max(1, m.wide), dead: m.head })); join(frame, h, seats.map(() => 1 / seats.length)); }
    masts.set(m.id, { m, top, frame, q: last, seat: seats[0], load: feet.length * hollow * area * long + (m.head ?? 0), px: 0, pz: 0, rock: m.on === 'ground' && site.isRock(x, z) });
  }
  function stout(): void { for (const { m, load, px, pz, rock } of masts.values()) {
    const turn = TIP * (WIND * ((m.side ?? 0) * m.high + m.wide * m.high ** 2 / 2 * (m.legs ? 3 : 1)) + Math.hypot(px, pz) * m.high), what = `${turn.toFixed(0)} tonne-metres of wind${px || pz ? ' and rope' : ''}`;
    if (m.legs) { const lift = turn / (1.5 * m.legs) - load / 3; if (lift > (rock ? BOLT.leg : 0)) bad(m.id, 'tips', `${what} pull a leg up with ${lift.toFixed(0)} t, and ${rock ? `rock holds ${BOLT.leg}` : 'nothing but rock holds that'}`); continue; }
    const sunk = m.sunk ?? 0, hold = load * m.wide / 2 + (rock ? SOCKET * m.wide * sunk ** 2 / 4 : 0), bend = (m.mat === 'steel' ? 480 : 130) * m.wide ** 3; if (hold < turn) bad(m.id, 'tips', `${what} tip it over: its foot holds ${hold.toFixed(0)}${rock ? '. Sink it deeper' : ''}`); else if (bend < turn) bad(m.id, 'bend', `${what} snap it: it takes ${bend.toFixed(0)}`);
  } }
  function cable(c: Cable): void {
    const place = (e: Cable['from'], to: P2): { x: number; y: number; z: number; q: number; mast?: Masted; rock?: boolean } | null => {
      if (typeof e !== 'string') { const [x, z, y] = e; if (!site.isRock(x, z) || plan.ground(x, z) < y - 1) { bad(c.id, 'end', `there is no rock to tie it to at ${x}, ${z}, ${y} m up`); return null; } return { x, y, z, rock: true, q: add(plain({ id: `${c.id}/rock/${x},${z}`, kind: 'rock', owner: c.id, mat: 'rock', layer: layer(), x, y: y - 1, z, hx: 1, hy: 1, hz: 1, ground: true })) }; }
      const m = /^mast:(.+)$/.exec(e); if (m) { const t = masts.get(m[1]); if (!t) { bad(c.id, 'end', `is tied to ${e}, which is not there`); return null; } return { ...t.top, q: t.q, mast: t }; } const g = site.grab(e, to); if (!g) bad(c.id, 'end', `is tied to ${e}, which is not there`); return g;
    };
    const mid = (e: Cable['from'], o: P2): P2 => typeof e !== 'string' ? [e[0], e[1]] : e.startsWith('mast:') ? [masts.get(e.slice(5))?.top.x ?? o[0], masts.get(e.slice(5))?.top.z ?? o[1]] : ((b) => b ? [b.x, b.z] as P2 : o)(site.grab(e, o)), a = place(c.from, mid(c.to, [0, 0])), b = place(c.to, mid(c.from, [0, 0])); if (!a || !b) return;
    const run = Math.hypot(b.x - a.x, b.z - a.z), long = Math.hypot(run, b.y - a.y), sag = c.sag ?? long / 20, area = c.ropes * Math.PI / 4 * c.thick ** 2, each = ROPE.weigh * area, weight = each * long, take = ROPE.pull * area; if (run < 1 || !(sag > 0) || !(c.ropes >= 1)) return bad(c.id, 'size', 'it has no length, no sag or no rope');
    const level = (each * run * run / 8 + (c.load ?? 0) * run / 4) / sag, pull = level * Math.hypot(1, Math.abs(b.y - a.y) / run + 4 * sag / run); if (pull > take) bad(c.id, 'load', `is pulled with ${pull.toFixed(0)} t, over the ${take.toFixed(0)} its ${c.ropes} ropes may take. Let it hang deeper, or give it more`);
    const l = layer(), f = frameOf(c.id, [a.q, b.q], SPARE * (weight + (c.load ?? 0)) + 1), n = Math.max(4, Math.ceil(long / 12)), at = (u: number): number[] => [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - 4 * sag * u * (1 - u), a.z + (b.z - a.z) * u]; for (let i = 0; i < n; i++) { const u = (i + .5) / n; join(f, add(plain({ id: `${c.id}/${i}`, kind: 'post', owner: c.id, mat: 'steel', layer: l, ...bar(at(i / n), at((i + 1) / n), c.thick), dead: (weight + (c.load ?? 0)) / n, i })), [1 - u, u]); }
    for (const [e, o] of [[a, b], [b, a]] as const) { const x = level * (o.x - e.x) / run, z = level * (o.z - e.z) / run; if (e.rock) { if (pull > BOLT.cable) bad(c.id, 'earth', `pulls ${pull.toFixed(0)} t out of the rock, over ${BOLT.cable}`); } else if (e.mast) { e.mast.px += x; e.mast.pz += z; if (!e.mast.rock && pieces[e.mast.seat].kind === 'bay') graph.pulls.push({ on: e.mast.seat, frame: f, x, z, y: e.y }); } else { graph.pulls.push({ on: e.q, frame: f, x, z, y: e.y }); const p = pieces[e.q], hold = 20 * 4 * p.hx * p.hz; if (level * SPARE > hold) bad(c.id, 'end', `pulls ${p.id} out with ${level.toFixed(0)} t: it holds ${(hold / SPARE).toFixed(0)}`); } }
  }
  function hang(h: Hung): void {
    const hall = /^hall:(.+)$/.exec(h.under)?.[1], host = hall ? null : site.hostOf(h.under), c = hall ? site.ceiling(hall, h.at) : null, over = host?.ids.find((q) => within(pieces[q], h.at)), q = c?.q ?? over, y = c?.y ?? (over === undefined ? 0 : host!.uneven ? pieces[over].y - pieces[over].hy : host!.y); if (q === undefined) return bad(h.id, 'rest', `hangs under ${h.under}, which is not over it`);
    const f = frameOf(h.id, [q], SPARE * h.weight + 1), l = layer(), [w, high, d] = h.size, foot = y - h.drop, pull = ROPE.pull * h.ropes * Math.PI / 4 * .03 ** 2; if (h.weight > pull) bad(h.id, 'load', `weighs ${h.weight} t on ${h.ropes} ropes that may take ${pull.toFixed(0)}`);
    for (let i = 0; i < h.ropes; i++) { const a = (i + .5) * 2 * Math.PI / h.ropes, x = h.at[0] + w / 2.2 * Math.cos(a) * (h.ropes > 1 ? 1 : 0), z = h.at[1] + d / 2.2 * Math.sin(a) * (h.ropes > 1 ? 1 : 0); join(f, add(plain({ id: `${h.id}/rope/${i}`, kind: 'post', owner: h.id, mat: 'steel', layer: l, x, y: y - h.drop / 2, z, hx: .05, hy: h.drop / 2, hz: .05, dead: .02 * h.drop, i }))); }
    join(f, add(plain({ id: `${h.id}/it`, kind: 'post', owner: h.id, mat: 'steel', layer: l, x: h.at[0], y: foot - high / 2, z: h.at[1], hx: w / 2, hy: high / 2, hz: d / 2, dead: h.weight }))); if (foot - high < plan.ground(...h.at) && !hall) bad(h.id, 'size', 'hangs into the ground');
  }
  return { shelves, shelf, wall, held, press, brow, mast, stout, cable, hang };
}
