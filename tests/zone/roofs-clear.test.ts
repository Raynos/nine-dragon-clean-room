// Nothing that the rule for the plain city's bare roofs puts down (src/zone/city/roofs.ts) stands where a mission or a side story uses that roof: where he lands, leaps off, meets somebody, goes on or is set
// back; nor in his way between two such places. The rule and the enemies' floors know nothing of each other: on the bridge over Station Road a hut stood between his landing in mission 13 and the edge he leaps
// from, and he was led into its wall (24 December 2026). What is found here goes into LANDED in src/zone/city/roofs.ts, not out of the list of things: a new bake would bring it back.
import { expect, it, vi } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { Doorway } from '../../src/one/m3/where';
import { CLEARED as SIX } from '../../src/one/m6/where';
import { EDGES } from '../../src/one/m13/where';
import { CLEARED as TWENTY } from '../../src/one/m20/where';
import { EVERY } from '../../src/zone/city/district';
import { KINDS, standing, thing, type RoofRow } from '../../src/zone/city/roofs';
import { all as floors, gap } from './follows';

vi.mock('../../src/zone/city/files', () => ({ roofsFile: () => null }));
const files = import.meta.glob<readonly RoofRow[]>('../../src/zone/city/roofs/*.json', { eager: true, import: 'default' }), rows = standing(files[`../../src/zone/city/roofs/${now.city}.json`]!, EVERY);
/** each of its boxes that a body meets, flat and turned as it is */
interface Stands { what: string; x: number; z: number; low: number; top: number; hx: number; hz: number; c: number; s: number }
/** (missions 6 and 20 take what stands on their roof out of the city while they are played) */ const taken = (b: Solid): boolean => [...SIX, TWENTY].some(({ min, max }) => b.x > min.x && b.x < max.x && b.y > min.y && b.y < max.y && b.z > min.z && b.z < max.z);
const boxes = (all: readonly RoofRow[]): Stands[] => all.flatMap((r) => thing(r, () => 0).filter((b) => !taken(b)).map((b) => { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w); return { what: `${KINDS[r[0]]!.name} at ${r.slice(1, 4).join(', ')}`, x: b.x, z: b.z, low: b.y - b.hy, top: b.y + b.hy, hx: b.hx, hz: b.hz, c: Math.cos(yaw), s: Math.sin(yaw) }; }));
const things = boxes(rows);
/** m from that place to the thing, on the plan */
const off = (t: Stands, x: number, z: number): number => { const dx = x - t.x, dz = z - t.z; return Math.hypot(Math.max(0, Math.abs(dx * t.c - dz * t.s) - t.hx), Math.max(0, Math.abs(dx * t.s + dz * t.c) - t.hz)); };
/** m: his body and a hand's width; the lane he needs on his way; a step he gets over; how high he is */ const ROOM = .6, LANE = .35, STEP = .45, HIGH = 1.8, /** a way longer than this between two places of one story is no way of its own */ LONG = 120;
const near = new Map<string, Stands[]>(); for (const t of things) { const r = Math.hypot(t.hx, t.hz) + 1; for (let i = Math.floor((t.x - r) / 16); i <= Math.floor((t.x + r) / 16); i++) for (let k = Math.floor((t.z - r) / 16); k <= Math.floor((t.z + r) / 16); k++) { const id = `${i} ${k}`; near.set(id, [...near.get(id) ?? [], t]); } }
const meets = ({ x, y, z }: Vec, r: number): string[] => (near.get(`${Math.floor(x / 16)} ${Math.floor(z / 16)}`) ?? []).filter((t) => t.top > y + STEP && t.low < y + HIGH && off(t, x, z) < r).map((t) => t.what);

/** every place in there, however deep, with its name */
function places(x: unknown, name: string, out: [string, Vec][] = [], seen = new Set<unknown>()): [string, Vec][] {
  if (!x || typeof x !== 'object' || seen.has(x) || seen.size > 4000) return out; seen.add(x); const v = x as Partial<Vec>;
  if ([v.x, v.y, v.z].every((n) => typeof n === 'number' && Number.isFinite(n))) { out.push([name, { x: v.x!, y: v.y!, z: v.z! }]); return out; }
  if (x instanceof Map) for (const [k, q] of x) places(q, `${name}.${String(k)}`, out, seen); else for (const [k, q] of Object.entries(x)) places(q, `${name}.${k}`, out, seen); return out;
}
interface Kit { BEGINS: Readonly<Record<string, Readonly<Record<string, readonly [string, string | null, readonly [number, number, number] | undefined]>>>> }
/** by story: its places in the city's metres */
async function all(): Promise<Map<string, [string, Vec][]>> {
  const out = new Map<string, [string, Vec][]>();
  // the missions' own files of places: those told in a door's metres stand beside that door by name (FALL and FALL_MARKS)
  for (const [path, get] of Object.entries(import.meta.glob<Record<string, unknown>>(['../../src/one/m*/*.ts', '../../src/one/m*.ts']))) {
    const m: Record<string, unknown> = await get().catch(() => ({})), id = path.split('/one/')[1]!.replace('.ts', ''), doors = Object.entries(m).filter((e): e is [string, Doorway] => e[1] instanceof Doorway), list: [string, Vec][] = [];
    for (const [name, x] of Object.entries(m)) { if (x instanceof Doorway) { list.push([name, x.at]); continue; } const door = doors.filter(([d]) => name.startsWith(d.replace(/_AT$/, '')) && name !== d).sort((a, b) => b[0].length - a[0].length)[0]?.[1]; list.push(...places(x, name).map(([n, v]) => [n, door ? door.to(v.x, v.y, v.z) : v] as [string, Vec])); }
    out.set(id, list);
  }
  for (const [path, get] of Object.entries(import.meta.glob<{ story?: { inside?: boolean } }>('../../src/one/stories/*/*.ts'))) { const { story } = await get().catch(() => ({ story: undefined })); if (story && story.inside !== false) out.set(path.split('/').slice(-2).join('/').replace('.ts', ''), places(story, 'story')); }
  for (const get of Object.values(import.meta.glob<unknown>('../../tools/walks/*.mjs'))) await get().catch(() => null);
  for (const [id, of] of Object.entries(((await import('../../tools/zone/mission-kit.mjs' as string)) as Kit).BEGINS)) out.set(`${id}, goes on`, Object.entries(of).flatMap(([n, [, , at]]) => (at ? [[n, { x: at[0], y: at[1], z: at[2] }] as [string, Vec]] : [])));
  return out;
}
it('no hut, tank or parapet stands where a mission or a side story needs the roof, or in his way there', async () => {
  const stories = await all(), bad = new Map<string, string>(), told = (what: string, of: string): void => { if (!bad.has(what)) bad.set(what, of); }, count = [...stories.values()].reduce((n, l) => n + l.length, 0); let ways = 0;
  for (const [id, list] of stories) {
    for (const [name, p] of list) for (const what of meets(p, ROOM)) told(what, `${id}: ${name}`);
    for (const [i, [name, b]] of list.entries()) {
      const a = list[i - 1]; if (!a || gap(a[1], b) < 1.5 || gap(a[1], b) > LONG || !floors.nearest(a[1], 2) || !floors.nearest(b, 2)) continue; const path = floors.path(a[1], b, 30_000); if (!Array.isArray(path) || !path.length) continue; ways++;
      let p = a[1]; for (const q of path) { const l = gap(p, q), n = Math.ceil(l / .4); for (let k = 0; k <= n; k++) { const at = { x: p.x + (q.x - p.x) * k / n, y: p.y + (q.y - p.y) * k / n, z: p.z + (q.z - p.z) * k / n }; for (const what of meets(at, LANE)) told(what, `${id}: on the way from ${a[0]} to ${name}`); } p = q; }
    }
  }
  console.log(`${stories.size} files, ${things.length} boxes of ${rows.length} things, ${count} places and ${ways} ways\n${[...bad].map(([w, of]) => `${w}   ${of}`).join('\n') || 'none in the way'}`);
  expect(count).toBeGreaterThan(300); expect(ways).toBeGreaterThan(100); expect([...bad].map(([w, of]) => `${w}   ${of}`)).toEqual([]);
}, 110_000);
it('and it would have met the hut and the parapet of the 24th', () => {
  const [hut, wall] = [boxes([[0, 118.5, 211, -11.5, 206, 472]]), boxes([[17, 121.67, 211, -9.27, 26, 151, 3.7]])], stood = { x: 119, z: -13.8 }, edge = EDGES[3]!, k = (n: number): [number, number] => [stood.x + (edge.x - stood.x) * n, stood.z + (edge.z - stood.z) * n];
  expect(Math.min(...[0, .1, .2, .3, .4, .5].flatMap((n) => hut.map((t) => off(t, ...k(n)))))).toBe(0); expect(Math.min(...wall.map((t) => off(t, edge.x, edge.z)))).toBeLessThan(ROOM); expect(standing([[0, 118.5, 211, -11.5, 206, 472], [17, 121.67, 211, -9.27, 26, 151, 3.7]], EVERY)).toEqual([]);
});
