// What only the finished page puts down with a body beside the city's floors (the posts of the travel stops, tables where they play for coins, telescopes, nets over a race), laid over the ways: those of the
// missions, and in every district those from gate to gate and to its stops. The enemies' floors and the arrow know nothing of these bodies, so somebody is led into them: Temple Street's post stood in the way of
// Kang's coffin, and no test had met it (23 December 2026). Move the thing, not the way: a post by `post` in the district's chart.json, a table by its spot, a telescope by its viewpoint.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { tableSolids } from '../../src/life/table-look';
import { SHEETS } from '../../src/mmo/hud/city-map';
import { LANE } from '../../src/one/m8/lane';
import { BACK, BESIDE, CORNER, GATE, HATS, LEG, MID, UP } from '../../src/one/m8/where';
import { WAY } from '../../src/one/m9/place';
import { GATE_AT } from '../../src/one/m9/where';
import { FALL, FALL_MARKS, STEPS, YARD, YARD_MARKS } from '../../src/one/m13/where';
import { CARDS, settle } from '../../src/zone/city/district';
import { besideOf, postAt } from '../../src/zone/city/stop-post';
import type { Ground } from '../../src/zone/grounds';
import { all as floors, gap } from './follows';

settle(() => true);
/** m: half the lane somebody needs, half that of a coffin with a bearer on each side, and how far up a body counts */ const HALF = .3, COFFIN = .75, HIGH = 1.8, /** a way longer than this between two places of a mission is no way of its own */ LONG = 160;
interface Body { what: string; x: number; y: number; z: number; hx: number; hy: number; hz: number }
/** beside every viewpoint, where a telescope finds room (src/zone/laid.ts, `scopeAt`, which feels the page's real floor; here the enemies' floors stand for it): first on his left */
const scope = (v: Vec, out: number): Vec | null => { const x = Math.sin(out), z = Math.cos(out); for (const on of [.1, -.35]) for (const side of [-1, 1]) { const s = { x: v.x - z * side * .85 + x * on, y: v.y, z: v.z + x * side * .85 + z * on }, f = floors.nearest(s, 1.2); if (f && Math.hypot(f.x - s.x, f.z - s.z) < .12 && Math.abs(f.y - v.y) < .3) return { ...s, y: f.y }; } return null; };
interface Way { of: string; at: readonly Vec[]; half?: number }
const grounds = Object.entries(import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts', { eager: true })).flatMap(([path, m]) => { const g = m.zoneNow?.() ?? m.zone, id = path.split('/').at(-2)!; return g ? [[id, g] as const] : []; }), open = CARDS.filter((c) => c.open);

const bodies: Body[] = [
  ...open.flatMap((c) => Object.keys(c.stops ?? {}).flatMap((n) => { const m = c.spots[n]; if (!m) return []; const [x, y, z] = postAt(m, besideOf(SHEETS[c.onMap ?? c.partOf ?? c.id]?.post, n, c.id)); return [{ what: `the travel post ${c.id}/${n}`, x, y: y + 1.3, z, hx: .06, hy: 1.3, hz: .06 }]; })),
  ...grounds.flatMap(([id, g]) => (g.tables ?? []).flatMap((t) => tableSolids(t.spot).map((b, i) => ({ ...b, what: `${i ? 'a stool of' : ''} the table ${t.spot.id} (${id})`.trim() })))),
  ...grounds.flatMap(([id, g]) => (g.races ?? []).flatMap(({ net, course }) => (net ? [{ what: `the net of the race ${course.id} (${id})`, x: (net.x[0] + net.x[1]) / 2, y: (net.low + net.high) / 2, z: net.z + .06, hx: (net.x[1] - net.x[0]) / 2, hy: (net.high - net.low) / 2, hz: .06 }] : []))),
];
for (const [id, g] of grounds) for (const v of g.finds?.views ?? []) { const m = (v as { at?: Vec }).at ?? CARDS.find((c) => c.id === id)?.spots[`view-${v.id}`]?.at ?? CARDS.find((c) => c.id === id)?.spots[v.id]?.at, s = m && open.some((c) => c.id === id) ? scope(m, (v.from + v.to) / 2) : null; if (s) bodies.push({ what: `the telescope at ${id}'s view ${v.id}`, x: s.x, y: s.y + .75, z: s.z, hx: .2, hy: .75, hz: .2 }); }
const from = (a: Vec, b: Vec): Vec[] | null => { const p = floors.nearest(a, 2.5) && floors.nearest(b, 2.5) ? floors.path(a, b, 60_000) : null; return Array.isArray(p) && p.length ? [a, ...p] : null; }, long = (p: readonly Vec[]): number => p.slice(1).reduce((l, v, i) => l + gap(v, p[i]!), 0);

/** the missions' own: their marks one after the other, over the floors */
const chain = (of: string, at: readonly Vec[]): Way[] => at.slice(1).flatMap((b, i) => { const a = at[i]!; if (gap(a, b) < 1.5 || gap(a, b) > LONG) return []; const p = from(a, b); return p && long(p) < LONG ? [{ of: `${of}, from ${[a.x, a.y, a.z].map(Math.round)} to ${[b.x, b.y, b.z].map(Math.round)}`, at: p }] : []; });
const leg = (x: number, z: number): Vec => LEG.to(x, UP, z), h = (n: string): Vec => HATS[n]!.at;
const own: Way[] = [
  { of: 'm8, the coffin', at: [leg(LANE.from, MID), leg(CORNER, MID), leg(CORNER, MID + LANE.end + 3)], half: COFFIN }, ...chain('m8, the men with the hats', [BESIDE.at, h('hats'), h('hats-exit')]), ...chain('m8, to the temple', [h('hats-exit'), BESIDE.at, BACK.at, GATE.at]),
  { of: 'm9, from her door to the gate', at: WAY.map((v) => GATE_AT.to(v.x, v.y, v.z)) }, ...chain('m13, out of the front door', [STEPS, FALL.to(FALL_MARKS.through!.at.x, .05, FALL_MARKS.through!.at.z)]), ...chain('m13, the pump pit', [YARD.to(YARD_MARKS.yard!.at.x, .05, YARD_MARKS.yard!.at.z), CARDS.find((c) => c.spots.gate && c.id === 'foundry')?.spots.gate?.at ?? STEPS]),
];
interface Kit { BEGINS: Readonly<Record<string, Readonly<Record<string, readonly [string, string | null, readonly [number, number, number] | undefined]>>>> }

/** in every open district: from gate to gate, and to its stops */
const districts = (): Way[] => open.flatMap((c) => {
  const ends = [...(c.ways ?? []).map((w) => ({ name: w.to, at: w.at })), ...Object.keys(c.stops ?? {}).flatMap((n) => (c.spots[n] ? [{ name: n, at: c.spots[n].at }] : []))], out: Way[] = [];
  for (const [i, a] of ends.entries()) for (const b of ends.slice(i + 1)) if (gap(a.at, b.at) > 1.5) { const p = from(a.at, b.at); if (p) out.push({ of: `${c.id}: from ${a.name} to ${b.name}`, at: p }); } return out;
});
/** how much of the lane it takes (m); 0: nothing */
const takes = (b: Body, { at, half = HALF }: Way): number => { let most = 0; for (const [i, q] of at.slice(1).entries()) {
  const p = at[i]!, dx = q.x - p.x, dz = q.z - p.z, l = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((b.x - p.x) * dx + (b.z - p.z) * dz) / l)), y = p.y + (q.y - p.y) * k; if (b.y - b.hy > y + HIGH || b.y + b.hy < y + .3) continue;
  most = Math.max(most, half - Math.hypot(Math.max(0, Math.abs(p.x + dx * k - b.x) - b.hx), Math.max(0, Math.abs(p.z + dz * k - b.z) - b.hz)));
} return most; };
const meets = (ways: readonly Way[]): string[] => bodies.flatMap((b) => { const hit = ways.map((w) => ({ w, m: takes(b, w) })).filter(({ m }) => m > .02).sort((a, c) => c.m - a.m); return hit.length ? [`${b.what} at ${[b.x, b.y - b.hy, b.z].map((v) => v.toFixed(1)).join(', ')} takes ${hit[0]!.m.toFixed(2)} m of ${hit[0]!.w.of}${hit.length > 1 ? ` and ${hit.length - 1} more` : ''}`] : []; });

/** Known, and waiting for a walk of mission 3, which plays there: Red Door's post goes to [2, 1.7]. This list only gets shorter */ const KNOWN = ['the travel post red-door/stop'];
it('nothing that only the page puts down stands in the way of a mission', async () => {
  const walks = import.meta.glob<unknown>('../../tools/walks/{the-burying,goodnight,the-gate,the-count,nobody-believes-a-screen,left-arm,supper,the-cut,quiet,the-last-day,both-hands,nine-oclock,one-more-cut,six-hundred-and-eleven,the-rent}.mjs'); for (const get of Object.values(walks)) await get();
  const { BEGINS } = (await import('../../tools/zone/mission-kit.mjs' as string)) as Kit, ways = [...own, ...Object.entries(BEGINS).flatMap(([id, all]) => chain(id, Object.values(all).flatMap(([, , at]) => (at ? [{ x: at[0], y: at[1], z: at[2] }] : []))))], bad = meets(ways);
  console.log(`${bodies.length} bodies (${bodies.filter((b) => b.what.startsWith('the telescope')).length} telescopes) over ${ways.length} ways of missions ${[...new Set(ways.map((w) => w.of.split(',')[0]))].join(', ')}\n${bad.join('\n') || 'nothing in the way'}`); expect(ways.length).toBeGreaterThan(12); expect(bad).toEqual([]);
  // (and it would have met the post of the 23rd)
  const { at, facing } = CARDS.find((c) => c.id === 'temple-street')!.spots.stop!, [x, y, z] = postAt({ at, facing }, [2.9, 0]); expect(takes({ what: 'as it stood', x, y: y + 1.3, z, hx: .06, hy: 1.3, hz: .06 }, own[0]!)).toBeGreaterThan(0);
}, 60_000);
it('nor in the way from gate to gate and to the stops of a district', () => {
  const ways = districts(), all = meets(ways), bad = all.filter((b) => !KNOWN.some((k) => b.startsWith(k))); console.log(`${bodies.length} bodies over ${ways.length} ways in ${open.length} districts\n${bad.join('\n') || 'nothing in the way'}`); expect(ways.length).toBeGreaterThan(60); expect(bad).toEqual([]); expect(all.length, 'one that is known is mended: take it out of KNOWN').toBe(KNOWN.length);
}, 90_000);
