// About 1,000 designed rooms in the city and every other floor sealed. What the plan says about them, what the check refuses, what
// one costs, and what a wreck shows of the floors nobody designed.
import { compile, solve, type Building, type Graph, type Plan } from './graph';

/** a room somebody drew: whole bays of one building, so the piece that falls takes it along. `tall`: storeys it is high */
export interface Room { id: string; in: string; storey: number; bays: [i0: number, k0: number, i1: number, k1: number]; tall?: number; for: 'quiet' | 'one enemy' | 'group'; doors: { to: string; bay: [number, number]; side: 0 | 1 | 2 | 3 }[] }
const WALL = .16, LEAST: Record<Room['for'], [number, number]> = { quiet: [3, 4], 'one enemy': [4, 6], group: [6, 6] };
export function check(plan: Plan, rooms: Room[]): { faults: string[]; g: Graph; of: Map<number, string> } {
  const { graph: g, faults } = compile(plan), out = faults.map((f) => `${f.what}: ${f.why}`), of = new Map<number, string>(), byId = new Map(rooms.map((r) => [r.id, r])), find = new Map(g.pieces.map((p, n) => [`${p.owner}/${p.s}/${p.i},${p.k}`, n]));
  for (const r of rooms) {
    const [i0, k0, i1, k1] = r.bays, b = plan.buildings.find((q) => q.id === r.in), bay = b?.bay ?? 5, w = (i1 - i0) * bay - 2 * WALL, d = (k1 - k0) * bay - 2 * WALL, [a, c] = LEAST[r.for];
    if (Math.min(w, d) < a || Math.max(w, d) < c) out.push(`${r.id}: ${w.toFixed(1)} x ${d.toFixed(1)} m clear is too small for ${r.for} (${a} x ${c})`);
    for (let s = r.storey; s < r.storey + (r.tall ?? 1); s++) for (let i = i0; i < i1; i++) for (let k = k0; k < k1; k++) { const n = find.get(`${r.in}/${s}/${i},${k}`); if (n === undefined) { out.push(`${r.id}: bay ${i},${k} of storey ${s} is not in ${r.in}`); continue; } if (of.has(n)) out.push(`${r.id}: shares a bay with ${of.get(n)}`); of.set(n, r.id); }
    for (const q of r.doors) { const n = find.get(`${r.in}/${r.storey}/${q.bay}`), nb = n === undefined ? undefined : g.pieces[n].side[q.side]; if (q.to.startsWith('street:')) { if (nb !== -1) out.push(`${r.id}: its street door is not in an outer wall`); if (!plan.streets.some((s) => s.id === q.to.slice(7))) out.push(`${r.id}: door to ${q.to}, which is not there`); } else if (!byId.has(q.to)) out.push(`${r.id}: door to ${q.to}, which nobody has drawn. No door without a room`); }
  }
  // every room is reached from a street
  const near = new Map<string, string[]>(); for (const r of rooms) for (const q of r.doors) for (const [a, b] of [[r.id, q.to], [q.to, r.id]]) near.set(a, [...(near.get(a) ?? []), b]);
  const seen = new Set<string>(), todo = plan.streets.map((s) => `street:${s.id}`); while (todo.length) { const at = todo.pop()!; if (seen.has(at)) continue; seen.add(at); todo.push(...(near.get(at) ?? [])); } for (const r of rooms) if (!seen.has(r.id)) out.push(`${r.id}: no way in from any street`);
  return { faults: out, g, of };
}
const base = (): Plan => ({ ground: () => 0, streets: [{ id: 'low lane', line: [[-30, 14, 0], [30, 14, 0]], wide: 8, on: 'ground' }], spans: [], lifts: [], buildings: [{ id: 'block', foot: [-10, -10, 10, 10], on: 'ground', storeys: 13, mat: 'concrete', doors: [{ street: 'low lane' }] }] });
const good = (): Room[] => [
  { id: 'noodle shop', in: 'block', storey: 0, bays: [0, 2, 2, 4], for: 'group', doors: [{ to: 'street:low lane', bay: [0, 3], side: 1 }] },
  { id: 'back stair', in: 'block', storey: 0, bays: [2, 2, 4, 4], tall: 9, for: 'quiet', doors: [{ to: 'noodle shop', bay: [2, 2], side: 2 }, { to: 'dentist', bay: [2, 2], side: 2 }] },
  { id: 'dentist', in: 'block', storey: 8, bays: [0, 2, 2, 4], for: 'one enemy', doors: [] },
];
export function run() {
  const out: string[] = [], say = (name: string, p: Plan, r: Room[]): void => { const { faults } = check(p, r); out.push(`${faults.length ? 'refused' : 'stands '}  ${name}${faults.slice(0, 2).map((f) => '\n          ' + f).join('')}`); };
  say('three rooms, ten sealed floors', base(), good());
  const e = (f: (r: Room[]) => void): Room[] => { const r = good(); f(r); return r; };
  say('a one-bay room with an enemy in it', base(), e((r) => { r[2].bays = [0, 2, 1, 3]; }));
  say('a door nobody drew a room for', base(), e((r) => { r[2].doors.push({ to: 'flat 12', bay: [0, 2], side: 3 }); }));
  say('a room with no way in', base(), e((r) => { r[1].doors.pop(); }));
  say('two rooms in the same bay', base(), e((r) => { r[2].storey = 0; }));
  say('a room above the roof', base(), e((r) => { r[2].storey = 13; }));
  // the city: 24 districts of 40, five blocks in each holding eight
  const buildings: Building[] = [], rooms: Room[] = [], streets: Plan['streets'] = [];
  for (let d = 0; d < 24; d++) for (let b = 0; b < 19; b++) { const id = `d${d}b${b}`, x = d * 700 + b * 30, st = `${id} lane`; streets.push({ id: st, line: [[x, 24, 0], [x + 20, 24, 0]], wide: 6, on: 'ground' }); buildings.push({ id, foot: [x, 0, x + 20, 20], on: 'ground', storeys: 13, mat: 'concrete' }); if (b < 5) for (let n = 0; n < 8; n++) rooms.push({ id: `${id}r${n}`, in: id, storey: n, bays: [0, 2, 2, 4], for: 'group', doors: [{ to: n ? `${id}r${n - 1}` : `street:${st}`, bay: [0, 3], side: 1 }] }); }
  const t = performance.now(), c = check({ ground: () => 0, buildings, streets, spans: [], lifts: [] }, rooms), ms = performance.now() - t;
  out.push(`city: ${buildings.length} blocks, ${c.g.pieces.length} pieces, ${rooms.length} rooms on ${c.of.size} bays (${(100 * c.of.size / c.g.pieces.length).toFixed(1)}%), check ${ms.toFixed(0)} ms, ${c.faults.length} faults`);
  // a blast takes the ground floor's front: which rooms are lost, without looking at any other building
  const g = check(base(), good()), dead = new Uint8Array(g.g.pieces.length); g.g.pieces.forEach((p, n) => { if (p.s === 0 && p.k >= 2) dead[n] = 1; }); let s = solve(g.g, dead); for (let n = 0; s.over.length && n < 20; n++) { for (const i of s.over) dead[i] = 1; s = solve(g.g, dead); } const lost = new Set<string>(); g.of.forEach((r, n) => { if (!s.stands[n]) lost.add(r); }); out.push(`half the ground floor blown out: ${[...s.stands].filter((v) => !v).length} of ${g.g.pieces.length} pieces fall, rooms lost: ${[...lost].join(', ')}`);
  return out.join('\n');
}
