// The checks behind "no traps", on the generated colliders with the real controller. The test runs a sample of
// each at every commit; `node v2/tests/world/run-sweep.mjs` runs them all.
import { inPoly, samplePath, wellAt } from '../../src/city/geom';
import { PLAN, STORY } from '../../src/city/plan';
import type { DistrictId, Vec3 } from '../../src/city/types';
import { hash2 } from '../../src/core/rng';
import { forks } from '../../src/world/forks';
import type { KitAnchor } from '../../src/world/kit';
import { Ground } from '../../src/world/graph';
import { at, CITY, GROUND, town, vec, Walker, type Story } from './town';

export interface Found { ran: number; bad: string[] }
/** one in `every`, the same ones each time */
const picked = (n: number, every: number, salt: number): boolean => hash2(n, salt) < 1 / every;
export const SQUARE: Vec3 = [58, 260, -4];
/** The ground under a hero, nets too while they hang. */
const on = (story: Story, p: { x: number; y: number; z: number }): number | null => GROUND.under(p.x, p.y, p.z, !STORY[story].netsCut);
const homes = new Map<Story, { out: number[][]; home: Uint8Array }>();
/** the graph in a state, and which of its nodes have a way to the square */
export function known(story: Story): { out: number[][]; home: Uint8Array } {
  let k = homes.get(story);
  if (!k) { const e = GROUND.edges(STORY[story]); homes.set(story, (k = { out: e.out, home: Ground.flood(e.back, GROUND.under(...SQUARE)!) })); }
  return k;
}

/** Every hook: offered where the city says you stand, and landing where it names. */
export async function hooks(story: Story, every: number, salt = 1, only: (a: KitAnchor) => boolean = () => true, also: readonly string[] = []): Promise<Found> {
  const all = GROUND.anchors.map((a, n) => ({ a, n })).filter(({ a, n }) => a.needs.every((k) => STORY[story][k]) && !(a.net && STORY[story].netsCut) && ((picked(n, every, salt) && only(a)) || also.includes(a.id)));
  const key = (p: Vec3): number => Math.floor((p[0] + 256) / 64) * 64 + Math.floor((p[2] + 256) / 64) * 8 + Math.floor(p[1] / 64);
  all.sort((p, q) => key(p.a.from) - key(q.a.from));
  const h = new Walker(await town(story), SQUARE), bad: string[] = [];
  for (const { a } of all) {
    h.put(a.from);
    if (Math.hypot(h.hero.pos.x - a.from[0], h.hero.pos.z - a.from[2]) > 1.5 || Math.abs(h.hero.pos.y - a.from[1]) > 1) { bad.push(`${a.id}: nowhere to stand at ${at(vec(a.from))}, fell to ${at(h.hero.pos)}`); continue; }
    const r = h.hook(a);
    if (r) bad.push(`${a.id}: ${r}`);
  }
  return { ran: all.length, bad };
}

/** Streets from end to end, both ways, on foot. */
export async function streets(story: Story, pick: (id: string, n: number) => boolean): Promise<Found> {
  const h = new Walker(await town(story), SQUARE), bad: string[] = [];
  const all = PLAN.districts.flatMap((d) => d.streets).filter((s, n) => pick(s.id, n));
  for (const s of all) for (const path of [PAVED.get(s.id)!, [...PAVED.get(s.id)!].reverse()]) {
    h.put(path[0]);
    for (const p of samplePath(path, 5)) if (h.to(p, 1.8, 8)) { bad.push(`${s.id}: stuck at ${at(h.hero.pos)} short of ${at(vec(p))}`); break; }
  }
  return { ran: all.length * 2, bad };
}

const PAVED = forks(PLAN);
const WAYS = ['fall', 'glide', 'dive'] as const;
export interface Landing { where: string; pos: Vec3; node: number | null }
/** Off the rims of the Wells in eight directions, falling, gliding and diving: where you come down has a way home. */
export async function landings(story: Story, every: number, salt = 2): Promise<Found & { spots: Landing[] }> {
  const h = new Walker(await town(story), SQUARE), bad: string[] = [], spots: Landing[] = [], { home } = known(story);
  let n = 0, ran = 0;
  for (const w of PLAN.wells) for (let y = w.sections[0].y + 14; y <= w.sections[w.sections.length - 1].y - 2; y += 21) {
    const ring = wellAt(w, y)!, c = [0, 1].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length);
    for (let dir = 0; dir < 8; dir++) for (const how of WAYS) {
      if (!picked(n++, every, salt) || !CITY.kit.columns.clear(c[0], y, c[1]) || !CITY.kit.columns.clear(c[0], y + 2, c[1])) continue;
      ran++;
      const t = (dir * Math.PI) / 4, start: Vec3 = [c[0], y, c[1]], where = `${how} from ${w.id} at ${at(vec(start))} towards ${dir * 45}`;
      h.put(start, 0);
      h.stick(Math.sin(t), Math.cos(t));
      if (how === 'glide') h.pad.press('jump');
      if (how === 'dive') h.pad.tap('dodge');
      h.run(40, () => { if (h.hero.st === 'glide') h.pad.release('jump'); return h.hero.grounded; });
      h.pad.release('jump');
      const down = h.settle();
      const node = h.where(!STORY[story].netsCut), p = h.hero.pos;
      spots.push({ where, pos: [p.x, p.y, p.z], node });
      if (!down) bad.push(`${where}: never came down, at ${at(p)}`);
      else if (node === null || Math.abs(GROUND.nodes[node].at[1] - p.y) > 1.6) bad.push(`${where}: on ground the city does not know, ${at(p)}`);
      else if (!home[node]) bad.push(`${where}: no way home from ${at(p)} (${GROUND.nodes[node].id})`);
    }
  }
  return { ran, bad, spots };
}

/** A player who finds a step does not work looks for another way, this many times. */
const TRIES = 10;
/** From a spot back to the square, every step of it played. `broken`: steps on the way that the graph has and the hero cannot make. */
export async function homeward(story: Story, from: readonly { where: string; pos: Vec3 }[]): Promise<Found & { broken: string[]; straight: number }> {
  const h = new Walker(await town(story), SQUARE), { out } = known(story), goal = GROUND.under(...SQUARE)!, bad: string[] = [], broken = new Set<string>();
  let straight = 0;
  for (const { where, pos } of from) {
    const not = new Set<string>();
    h.put(pos);
    let last = '';
    for (let n = 0; ; n++) {
      h.settle(5);
      const node = h.where(!STORY[story].netsCut), p = h.hero.pos;
      if (node !== null && Math.abs(GROUND.nodes[node].at[1] - p.y) > 1.6) { bad.push(`${where}: on or in ground the city does not know, ${at(p)}${last && `, after ${last}`}`); break; }
      const way = node === null ? null : Ground.way(out, node, goal, not);
      if (!way) { bad.push(`${where}: no way left from ${at(p)}${last && ` after ${n} broken steps, the last ${last}`}`); break; }
      const r = h.follow(way);
      if (!r) { if (!n) straight++; break; }
      last = r.why; broken.add(r.why);
      if (n >= TRIES) { bad.push(`${where}: gave up at ${at(h.hero.pos)} after ${n + 1} broken steps, the last ${last}`); break; }
      not.add(`${way[r.step - 1]} ${way[r.step]}`);
    }
  }
  return { ran: from.length, bad, broken: [...broken], straight };
}

export const STATES = Object.keys(STORY) as Story[];
/** Ground a hero can come to that has no way to the square, but for the sealed crack and the ways the story has shut. */
export function trapped(story: Story): Found {
  const { out, home } = known(story), shut = new Set(PLAN.links.filter((l) => !l.needs.every((n) => STORY[story][n])).map((l) => l.id)), bad: string[] = [];
  GROUND.nodes.forEach((n, k) => { if (!home[k] && n.kind !== 'slot' && !shut.has(n.id) && !(n.kind === 'net' && STORY[story].netsCut)) bad.push(`${n.id} at ${at(vec(n.at))}`); });
  return { ran: out.length, bad };
}
/** The Districts of levels 1 to 6, in the story's order. */
export const SLICE: readonly DistrictId[] = ['dragon-gate-square', 'through-tower-station', 'west-market', 'eighteen-steps', 'taiping-ward', 'dragon-vein'];
export const inDistrict = (id: DistrictId, p: Vec3): boolean => PLAN.districts.find((d) => d.id === id)!.volumes.some((v) => p[1] >= v.y0 && p[1] <= v.y1 && inPoly(v.poly, p[0], p[2]));
/** Ground picked over a District, every kind a hero can stand on, the same each time. */
export function spread(id: DistrictId, n: number): { where: string; pos: Vec3 }[] {
  const all = GROUND.nodes.map((g, k) => ({ g, k })).filter(({ g }) => g.kind !== 'slot' && g.kind !== 'net' && (g.id.startsWith(`${id}/`) || ((g.kind === 'ledge' || g.kind === 'piece') && inDistrict(id, g.at))));
  return all.sort((a, b) => hash2(a.k, 7) - hash2(b.k, 7)).slice(0, n).map(({ g }) => ({ where: `${id} (${g.id})`, pos: g.at }));
}
/** Where the walks home start: over the Throat's floor, over the first slice, from the lowest landing in each Well and from others. */
export function starts(story: Story, l: readonly Landing[], slice: readonly DistrictId[], others: number): { where: string; pos: Vec3 }[] {
  const low = PLAN.wells.flatMap((w) => l.filter((s) => s.where.includes(` ${w.id} `)).sort((a, b) => a.pos[1] - b.pos[1]).slice(0, 1));
  return [...spread('throats-foot', 60).filter((s) => s.pos[1] < 12).slice(0, 20), ...slice.flatMap((d) => spread(d, 12)), ...low, ...l.filter((_, n) => others && n % Math.max(1, Math.floor(l.length / others)) === 0)];
}
export type Say = (line: string) => void;
/** One state of the story: the whole city, or the first slice alone. Returns how much is wrong. */
export async function sweep(story: Story, every: number, say: Say, only: readonly DistrictId[] | null = null): Promise<number> {
  let total = 0;
  const here = (p: Vec3): boolean => !only || only.some((d) => inDistrict(d, p));
  const tell = (name: string, f: Found, t: number, more = ''): void => {
    total += f.bad.length;
    say(`## ${story}, ${name}: ${f.bad.length} bad of ${f.ran}${more} (${((performance.now() - t) / 1000).toFixed(0)} s)`);
    for (const b of f.bad) say(`${story} | ${name} | ${b}`);
  };
  let t = performance.now();
  tell('ground with no way home', trapped(story), t);
  t = performance.now();
  tell('streets walked', await streets(story, (id, n) => picked(n, every, 3) && (!only || only.some((d) => id.startsWith(`${d}/`)))), t);
  t = performance.now();
  tell('hooks thrown', await hooks(story, every, 1, (a) => here(a.from) || here(a.land)), t);
  t = performance.now();
  const l = await landings(story, only ? 4 : every);
  tell('landings off the Well rims', l, t);
  t = performance.now();
  const walked = await homeward(story, starts(story, l.spots, SLICE, only ? 0 : 30));
  tell('walked home', walked, t, `, ${walked.straight} by the first way they tried`);
  for (const b of walked.broken) say(`${story} | broken step | ${b}`);
  return total;
}
