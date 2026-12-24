// Each camp of an open district can be reached on foot from where he gets up in it: over the floors that were felt for the city that is out now
// (src/zone/city/ways, tools/zone/ways.mjs), with the same finder that shows enemies their way. A wall set before a gang shows here once they are felt anew.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { CARDS, EVERY, settle, whose } from '../../src/zone/city/district';
import type { Ground } from '../../src/zone/grounds';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { pointsOf } from '../../src/zone/works';
import type { Vec } from '../../src/core/hook';
import type { Way } from '../../src/zone/open/errand';

// (those that open only after a mission as well: a gang of Riverside slept through all of this, for only what is open from the start was looked at)
settle(() => true);
const { city } = JSON.parse(readFileSync('pages/city/now.json', 'utf8')) as { city: string };
const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${city}.ways`))).buffer), nav = new TileNav();
for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
/** (not through look.ts: that fetches pictures) */
/** Districts that lay a floor of their own on the way: the felt floors are the city's alone and end there, so he starts behind it. That the floor holds is for the district's own test.
 *  Hum Street: the grating over the gap in its gallery (tests/look/hum-street.test.ts) */
const BEHIND: Readonly<Record<string, string>> = { 'hum-street': 'stair' };
const zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts'), open = CARDS.filter((c) => c.open && `../../src/districts/${c.id}/zone.ts` in zones);
test('there are open districts to walk', () => { expect(open.length).toBeGreaterThan(1); });
/** Gangs he climbs to over a stair on which the felt floors have a gap, though the stair holds: the real body goes up it in the real city.
 *  Hanging Village: the patrol on the second street's fourth floor (tests/districts/hanging-village-climb.test.ts)
 *  The Mill Roofs: the lofts, down the iron stair between the slabs (tools/walks/mill-roofs.mjs, round and gang) */
const CLIMBED: readonly string[] = ['hanging-village.patrol', 'mill-roofs.ropes'];
for (const card of open) test(`${card.id}: he gets to each of its camps on foot`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = made.zone ?? made.zoneNow?.(), { spots } = card, from = (spots[BEHIND[card.id] ?? 'rise'] ?? spots.start ?? spots.stop ?? Object.values(spots)[0])!.at;
  // (`roof`: a gang with ways of its own, where the felt ones don't reach. That he gets there is for the district's own test)
  for (const { id, mark, bands } of (zone?.camps ?? []).filter((c) => !c.roof && !CLIMBED.includes(c.id))) for (const [name, to] of [['its mark', mark], ...bands[0]!.map((f, i) => [`its foe ${i + 1}`, f.at] as const)] as const) {
    const way = nav.path(from, to, 400_000), end = way?.at(-1) as { x: number; y: number; z: number } | { at: { x: number; y: number; z: number } } | undefined, p = end && 'at' in end ? end.at : end;
    expect(p ? Math.hypot(p.x - to.x, p.z - to.z) < 2 && Math.abs(p.y - to.y) < 1.2 : null, `${id}, ${name}`).toBe(true);
  }
}, 60_000);
/** Places on a floor that the district lays itself, where the felt ones end. The warm wall: south of the city's hall (tests/zone/chains.test.ts walks there).
 *  Kite Roofs: the wind engine and the ridge, where one comes by the wind or an iron (tests/districts/kite-roofs.test.ts flies there from the street, kite-roofs-edges.test.ts walks on).
 *  Goodnight Bridge: the net under the edge, down four steps in the railing (tests/districts/goodnight-bridge.test.ts).
 *  Under the Last Roof: the stove on the eighth floor, up by belts, boards and rams (tests/districts/last-roof.test.ts goes there with the real body, tools/walks/last-roof.mjs by keys).
 *  Kite makers: the yard's roof, up over the boards beside it (tools/walks/kite-makers.mjs, climb).
 *  The Mill Roofs: the pigeons' lofts, down the iron stair (tools/walks/mill-roofs.mjs, round).
 *  Engine Row: the deck, by the board lift (tests/districts/engine-row.test.ts, tools/walks/engine-row.mjs).
 *  The washers' bank: the top of the drying tower, up its winding steps (tools/walks/wash-steps.mjs, tower and work) */
const LAID: readonly string[] = ['first-station.pipe, place 2', /* (tests/districts/letter-walk.test.ts) */ 'letter-walk.letter, place 1', 'letter-walk.letter, place 2', 'kite-roofs.kite, place 2', 'goodnight-bridge.robe, place 1', 'engine-row.pin, place 2', 'kite-makers.tail, place 2', 'last-roof.coal, place 1', 'last-roof.coal, place 2', 'mill-roofs.corn, place 2', 'wash-steps.dry, place 2', ...Array.from({ length: 8 }, (_, i) => `kite-roofs.warning, place ${i + 1}`)];
/** the districts he can be in: each place of a contract that is no fight is on the way too, and near enough to use */
for (const card of open) test(`${card.id}: he gets to every place of its other contracts`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = made.zone ?? made.zoneNow?.(), { spots } = card, from = (spots[BEHIND[card.id] ?? 'rise'] ?? spots.start ?? spots.stop ?? Object.values(spots)[0])!.at;
  for (const { id, work } of zone?.jobs ?? []) for (const [i, to] of (work ? [...pointsOf(work), ...(work.kind === 'hold' ? work.from : [])] : []).entries()) { if (LAID.includes(`${id}, place ${i + 1}`)) continue;
    const end = nav.path(from, to, 400_000)?.at(-1) as { x: number; y: number; z: number } | undefined; expect(end ? Math.hypot(end.x - to.x, end.z - to.z) < 1.4 && Math.abs(end.y - to.y) < 1.2 : null, `${id}, place ${i + 1}`).toBe(true);
  }
}, 60_000);
for (const card of open) test(`${card.id}: he gets to every place of its rare ones`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = made.zone ?? made.zoneNow?.(), { spots } = card, starts = [spots.rise, spots[BEHIND[card.id] ?? 'rise'], spots.start ?? spots.stop ?? Object.values(spots)[0]].flatMap((q) => (q ? [q.at] : []));
  for (const r of zone?.rares ?? []) for (const [name, to] of Object.entries(r.spots)) {
    // (`roof`: as for a camp, it has ways of its own where the felt ones don't reach. That he gets there is for the district's own test; here, that it stands in its box)
    if (r.roof) { const { min, max } = r.roof; expect(to.x > min.x && to.x < max.x && to.y > min.y && to.y < max.y && to.z > min.z && to.z < max.z, `${r.id}, ${name}, in its box`).toBe(true); continue; }
    const there = starts.some((from) => { const end = nav.path(from, to, 400_000)?.at(-1) as { x: number; y: number; z: number } | undefined; return !!end && Math.hypot(end.x - to.x, end.z - to.z) < 1.4 && Math.abs(end.y - to.y) < 1.2; }); expect(there, `${r.id}, ${name}`).toBe(true);
  }
}, 60_000);
/** the floor under a foot, felt or not: at most this far off, up or down as well */
const NEAR = 1.2;
/** A gang without floors is missing on the day its district opens (it happened to Porters' Row) */
// (each test run looks at the open ones only, so that nobody's new camp behind a closed door stops everybody else; `POSTS=all`, which tools/zone/new-city.mjs says, at all)
for (const card of EVERY.filter((c) => (process.env.POSTS === 'all' || (c.open && !c.waits)) && `../../src/districts/${c.id}/zone.ts` in zones)) test(`${card.id}: there is a floor felt under every post of its gangs`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = made.zone ?? made.zoneNow?.(), bare: string[] = [];
  for (const { id, mark, bands, roof } of zone?.camps ?? []) for (const [name, p] of [['its mark', mark], ...bands.flatMap((b, n) => b.map((f, i) => [`band ${n + 1}, foe ${i + 1}`, f.at] as const))] as const) {
    const f = roof ? p.x > roof.min.x && p.x < roof.max.x && p.y > roof.min.y && p.y < roof.max.y && p.z > roof.min.z && p.z < roof.max.z : nav.nearest(p, NEAR); if (!f) bare.push(`${id}, ${name}: ${p.x}, ${p.y}, ${p.z}`);
  }
  expect(bare).toEqual([]);
});
/** A contract is only worked at in its own street's ground: a step over its line nothing is offered, though its mark shines there (a kite, a coil and a bar of soap could not be handed over until
 *  24 December 2026). These two runs still have a point over the line */
const OVER: readonly string[] = [];
test('each place of a contract lies in the ground of its own street', async () => {
  const out: string[] = [], all = EVERY.filter((c) => c.open);
  for (const card of open) { const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = made.zone ?? made.zoneNow?.();
    for (const { id, work, in: far } of zone?.jobs ?? []) if (work && !far) pointsOf(work).forEach((p, i) => { const is = whose(p, card.id, all)?.id, n = `${id}, place ${i + 1}`; if (is !== card.id && !OVER.includes(n)) out.push(`${n}: ${is}`); }); }
  expect(out).toEqual([]);
}, 60_000);
/** what an open district's ground says, and where he starts in it */
const grounds = async (): Promise<{ id: string; zone: Ground; from: Vec; spots: Ground['spots'] }[]> => (await Promise.all(open.map(async (card) => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = made.zone ?? made.zoneNow?.(), { spots } = card; return zone ? [{ id: card.id, zone, from: (spots[BEHIND[card.id] ?? 'rise'] ?? spots.start ?? spots.stop ?? Object.values(spots)[0])!.at, spots: { ...spots, ...zone.spots } }] : [];
}))).flat();
/** how he comes there on foot, or null */
const walks = (from: Vec, to: Vec): true | null => { const end = nav.path(from, to, 400_000)?.at(-1) as Vec | undefined; return end && Math.hypot(end.x - to.x, end.z - to.z) < 1.8 && Math.abs(end.y - to.y) < 1.2 ? true : null; };
test('he gets to each board where contracts hang', async () => {
  const out = (await grounds()).filter(({ zone, from }) => zone.board && !walks(from, zone.board)).map(({ id }) => id); expect(out).toEqual([]);
}, 60_000);
/** (the hot tea of the Night Market was to be brought to a street that was no longer there, until 24 December 2026) */
const ERRANDS = Object.values(import.meta.glob<readonly Way[]>('../../districts/*/errands.json', { eager: true, import: 'default' })).flat();
test('both ends of each errand lie in open streets of today, in their own ground, with a way from one to the other', async () => {
  const all = await grounds(), cards = EVERY.filter((c) => c.open), out: string[] = []; expect(ERRANDS.length).toBeGreaterThan(0);
  for (const { id, take, give } of ERRANDS) {
    const ends = [take, give].map((e) => { const g = all.find((x) => x.id === e.place), at = typeof e.from === 'string' ? g?.spots?.[e.from]?.at : e.from; if (!g) out.push(`${id}: ${e.place} is no open street`); else if (!at) out.push(`${id}: ${e.place} has no spot ${String(e.from)}`); else if (whose(at, g.id, cards)?.id !== g.id) out.push(`${id}: its end lies outside ${g.id}`); return g && at ? { at, g } : null; });
    const [a, b] = ends; if (a && !walks(a.g.from, a.at)) out.push(`${id}: no way to where it is taken`); if (a && b && !walks(a.at, b.at)) out.push(`${id}: no way to where it is given`);
  }
  expect(out).toEqual([]);
}, 60_000);
test('a contract that is done or goes on in another street finds it open, and itself there', async () => {
  const all = await grounds(), jobs = new Set(all.flatMap(({ zone }) => zone.jobs.map((j) => j.id))), out: string[] = [];
  for (const { zone } of all) for (const { id, in: far, chain } of zone.jobs) {
    if (far && !all.find((x) => x.id === far)?.zone.jobs.some((j) => j.id === id)) out.push(`${id}: not to be done in ${far}`);
    for (const t of chain?.through ?? []) if (!all.some((x) => x.id === t)) out.push(`${id}: leads through ${t}, which is no open street`);
    for (const n of [chain?.after, chain?.next].flat()) if (n && !jobs.has(n)) out.push(`${id}: ${n} hangs nowhere`);
  }
  expect(out).toEqual([]);
}, 60_000);
