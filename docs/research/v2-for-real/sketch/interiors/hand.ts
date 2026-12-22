// Rooms written by hand, as short sheets: a plan drawn in letters, who lives there, what is in it, and the one thing to find.
// The machine lays none of this out. It builds the walls and colliders from the letters, and refuses a sheet that does not work.
import { SETS, MODS, shell, type Floor, type Building, type Prop } from './gen';
export interface Sheet { plan: string; doors: string[]; homes: Record<string, { who: string; rooms: string; one: string; gives: string; tone: number; things: string }> }
/** a floor of 10 x 20 m, the outline of 24 Tung Tau Tsuen Road */
export const FLOOR9: Sheet = {
  plan: `aaakkddddd
aaakkddddd
aaakkddddd
AAAAADDDDD
AAAAADDDDD
AAAAADDDDD
AAAttDDDuu
AAAttDDDuu
cccccccSSS
cccccccSSS
GGGGGccSSS
GGGGGccSSS
GGGGGccSSS
HHHHHHJJJJ
HHHHHHJJJJ
HHHHHHJJJJ
HHHHHHJJJJ
hhhhhhJJJJ
hhhhhhjjvv
hhhhhhjjvv`,
  doors: ['cS 7 8.2-9.8', 'cA z8 1-2.2', 'Aa z3 1-2.2', 'Ak z3 3.4-4.6', 'At x3 6.2-7.4', 'cD z8 5.4-6.6', 'Dd z3 6.9-8.1', 'Du x8 6.3-7.5', 'cG x5 10.9-12.1', 'cH z13 4.9-5.95', 'cJ z13 6.1-6.95', 'Hh z17 2.4-3.6', 'Jj z18 6.4-7.6', 'jv x8 18.4-19.6', 'h> x0 18-19.2'],
  homes: {
    A: { who: 'Widow who breeds goldfish; sells the plain ones, cannot sell the black one', rooms: 'Aakt', tone: 0, one: 'The biggest tank hides the window to the next roof', gives: 'route: roof of the block behind', things: 'vat .55 3.55; vat .55 4.5; vat .55 5.45; vat .55 6.4; stool 2.6 5.1; table 3.6 5.1; altar 4.7 4 e; bed 1.05 .7; wardrobe 2.67 1.2 e; boxes .5 2.1; stove 3.7 .35; sink 4.7 1.2 e; bucket 4.75 2; toilet 4.7 6.4; basin 4.7 7.7' },
    D: { who: 'Two sisters, dentists with papers from the wrong country; surgery by day, home by night', rooms: 'Ddu', tone: 2, one: 'The appointment book lists a company man every Thursday', gives: 'story: where he will be', things: 'benchseat 9.7 4.7 e; plant 9.7 3.4; desk 7.4 7.7; chair 7 4.7; cabinet 5.3 3.9 e; cabinet 5.3 4.9 e; basin 5.3 5.7 e; bunk 8.9 .52; wardrobe 5.35 .6 e; altar 6.6 .27; table 9.3 1.9; stool 8.5 1.6; stove 5.75 2.7; toilet 9.7 6.4; bucket 9.75 7.7' },
    G: { who: 'Umbrella mender, blind, knows every step on the stair', rooms: 'G', tone: 5, one: 'Forty umbrellas on ceiling hooks; one is oiled silk', gives: 'gear: glides farther', things: 'rail 1.8 10.32; bench 2.6 12.6; stool 2.6 12; bunk .52 11.5 e; stove 3.6 10.35; boxes 4.5 12.7; bucket 3.8 12.75' },
    H: { who: 'Noodle press run by a father and three sons who do not speak', rooms: 'Hh', tone: 3, one: 'The drying room goes through the wall into the next building', gives: 'route: next block, same floor', things: 'vat .6 13.6; vat .6 14.7; press 3 13.6; steel 1.9 15.4; sacks .55 16.6; sacks 1.5 16.6; rack 5.7 16.3 e; stool 4.2 14.5; rail 2.2 18.7; rail 4.4 18.7; rail 4.9 19.7; rack 5.7 18.2 e; bunk 1.2 19.48; boxes .5 17.3' },
    J: { who: 'A girl of eleven who mends radios for money and listens to the guards for fun', rooms: 'Jjv', tone: 7, one: 'Nine radios, one tuned to the patrol', gives: 'fight: guards marked for a minute', things: 'desk 6.35 15 e; desk 6.35 16 e; shelf 9.75 14.8 e; shelf 9.75 15.9 e; shelf 9.75 17 e; tv 8.9 16.9 e; stool 7 15.5; bed 8.9 13.7; boxes 8.5 17.7; stove 6.7 19.67; toilet 9.7 19.6; bucket 9.75 18.3' },
  },
};
const size = new Map(Object.values(SETS).flat().map((i) => [i[0], i]));
export function build(sheet: Sheet): { f: Floor; faults: string[] } {
  const rows = sheet.plan.split('\n'), nx = rows[0].length, nz = rows.length, letters = [...new Set(rows.join(''))], faults: string[] = [];
  const b: Building = { id: 0, seed: 0, bx: Math.ceil(nx / 5), bz: Math.ceil(nz / 5), storeys: 13, low: 0, doors: [] }, grid = new Int16Array(nx * nz); rows.forEach((r, z) => [...r].forEach((c, x) => { grid[z * nx + x] = letters.indexOf(c); }));
  const f: Floor = { b, s: 5, nx, nz, grid, rooms: letters.map((c, id) => { const at: [number, number][] = []; grid.forEach((v, i) => { if (v === id) at.push([i % nx, Math.floor(i / nx)]); }); const xs = at.map((q) => q[0]), zs = at.map((q) => q[1]); return { id, unit: Object.values(sheet.homes).findIndex((h) => h.rooms.includes(c)), kind: c === 'S' ? 'stair' : c === 'c' ? 'corridor' : c, x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs) + 1, z1: Math.max(...zs) + 1 }; }), units: Object.entries(sheet.homes).map(([, h], id) => ({ id, trade: 'flat' as const, x0: 0, z0: 0, x1: 0, z1: 0, people: 1, age: 0, tidy: 0, tone: h.tone, door: { x: 0, z: 0, ax: 0 as const, a: 0, b: 0 } })), gaps: [], windows: [], props: [], pieces: [], core: [7, 8, 10, 13], dropped: 0, tried: 0 };
  for (const d of sheet.doors) { const [, w, r] = d.split(' '), [a, e] = r.split('-').map(Number), ax = w[0] === 'z' ? 1 : 0, line = Number(w.replace(/[xz]/, '')); f.gaps.push({ ax, x: ax ? 0 : line, z: ax ? line : 0, a, b: e, street: d[1] === '>' }); }
  shell(f);
  Object.entries(sheet.homes).forEach(([id, h]) => { for (const t of h.things.split(';')) { const [mod, x, z, e] = t.trim().split(' '), i = size.get(mod); if (!i) { faults.push(`${id}: no such thing as ${mod}`); continue; } const p: Prop = { mod: MODS.indexOf(mod), x: Number(x), y: 0, z: Number(z), w: e ? i[2] : i[1], d: e ? i[1] : i[2], h: i[3], yaw: e ? 1 : 0, room: grid[Math.floor(Number(z)) * nx + Math.floor(Number(x))], solid: true };
    if (!h.rooms.includes(letters[p.room])) faults.push(`${id}: ${mod} stands in ${letters[p.room]}`);
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = grid[Math.min(nz - 1, Math.max(0, Math.floor(p.z + cz * (p.d / 2 - .06)))) * nx + Math.min(nx - 1, Math.max(0, Math.floor(p.x + cx * (p.w / 2 - .06))))]; if (q !== p.room) { faults.push(`${id}: ${mod} ${x} ${z} goes through a wall`); break; } }
    for (const o of f.props) if (Math.abs(o.x - p.x) < (o.w + p.w) / 2 - .03 && Math.abs(o.z - p.z) < (o.d + p.d) / 2 - .03) faults.push(`${id}: ${mod} ${x} ${z} and ${MODS[o.mod]} share a place`);
    for (const g of f.gaps) { const gx = g.ax ? (g.a + g.b) / 2 : g.x, gz = g.ax ? g.z : (g.a + g.b) / 2; if (Math.abs(gx - p.x) < p.w / 2 + .35 && Math.abs(gz - p.z) < p.d / 2 + .35) faults.push(`${id}: ${mod} ${x} ${z} stands in a doorway`); }
    f.props.push(p); } });
  return { f, faults };
}
/** how alike two homes are, 0 to 1: the same things in the same numbers, on much the same floor */
export const alike = (a: { mods: number[]; area: number }, b: { mods: number[]; area: number }): number => { let both = 0; const left = [...b.mods]; for (const m of a.mods) { const i = left.indexOf(m); if (i >= 0) { both++; left.splice(i, 1); } } return (both / Math.max(1, a.mods.length + b.mods.length - both)) * (Math.min(a.area, b.area) / Math.max(a.area, b.area)); };
