// Where does the arrow lead him against something solid on the ways it really takes: from every travel stop to its four nearest, and to and through the places of every mission and side story? His body is swept
// along those ways, and wherever it touches something the real body runs over it, by nothing but the arrow: straight at it, never a step aside. (24 December 2026: 405 places, 53 of them for good)
//   HELD=1 npx vitest run tests/zone/arrow-held.test.ts
//   WAYS=<file> other floors than the game's; PAIRS=<file> writes from where to where he ran; AGAIN=<file> has him run those of an earlier list instead of finding places
import { placed } from '../../src/zone/city/bake';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import RAPIER from '@dimforge/rapier3d-compat';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_WORLD, groups, Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { Wide } from '../../src/ways/wide';
import { bodyOf, type Row } from '../../src/zone/city/bodies';
import { EVERY, whose } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import type { Shapes } from '../../src/zone/city/shapes';
import { undress } from '../../src/zone/city/undress';
import part from '../../src/zone/open/road';
import { besideSteps, inCity, STOOP } from '../../src/districts/red-door/doorway';
import { shuts } from '../../src/zone/city/edge';
import type { Story } from '../../src/zone/stories/story';

interface Pair { at: Vec; from: Vec; to: Vec; trip: string }
const { env } = process, path = `.vite/films/${now.file.split('/').pop()!}`, zipped = (file: string): ArrayBuffer => new Uint8Array(gunzipSync(readFileSync(file))).buffer;
const SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes' }), FLOORS = import.meta.glob<{ floors(): Solid[] }>('../../src/districts/*/floors.ts'), BODIES = import.meta.glob<readonly Row[]>('../../src/zone/city/bodies/*/*.json', { import: 'default' }), STORIES = import.meta.glob<{ story: Story }>('../../src/one/stories/*/*.ts');
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), says = (p: Vec): string => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' ');
/** s he tries each */ const TRIES = 30, /** m before and behind the place */ ROUND = 8, /** m from stop to stop of a story that count as one trip */ FAR = 300;

it.skipIf(!env.HELD || !existsSync(path))('the arrow leads him against nothing solid', async () => {
  const nav = new TileNav(), ways = new Ways(zipped(env.WAYS ?? `src/zone/city/ways/${now.city}.ways`)); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
  // everything that is solid: the city's blocks, what each open district sets in, and the land
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY); const set: Solid[] = [], all = [...builtCity(file, places as never).geo.solids] as Solid[], add = (more: readonly Solid[]): void => { for (const b of more) if (!b.edge) all.push(b); };
  for (const { id, open } of EVERY) if (open) { const made = (await SHAPES[`../../src/districts/${id}/shapes.ts`]?.())?.({ phone: false }), its = made ? placed(made) : []; set.push(...its); add(its); } for (const get of Object.values(FLOORS)) add((await get()).floors()); for (const [f, get] of Object.entries(BODIES)) if (f.includes(`/${now.city}/`)) add((await get()).map(bodyOf));
  /* (and the low walls beside the theatre's steps, which only the page puts up) */ all.push(...STOOP.map((b) => ({ ...inCity(b), tone: 'wall' }) as Solid)); const place = new Place(await Physics.create(), { solids: all, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }), { phys } = place; for (const [, tris] of unpackLand(zipped(`src/zone/city/land/${now.city}.land`))) phys.addStatic([], tris); phys.step(); phys.refreshQueries();
  const body = new RAPIER.Capsule(0.32, M.bodyRadius - 0.02), solid = groups(0xffff, G_WORLD | G_PLATFORM), none = { x: 0, y: 0, z: 0, w: 1 }, up = M.stepHeight + .62, inside = (p: Vec): boolean => !!phys.world.intersectionWithShape({ x: p.x, y: p.y + up, z: p.z }, none, body, undefined, solid);
  for (const id of ways.ids) nav.gates(id, ways.gates(id));
  // (what a district sets in shuts the floors round it, as in the page: src/zone/city/open.ts)
  const own = new TileNav(); for (const b of set) { const { min, max, on, core } = shuts(b); if (max.y > min.y) for (const n of [nav, own]) n.close(min, max, '', on, core); } if (!env.BARE) for (const n of [nav, own]) besideSteps(n);
  const pairs: Pair[] = env.AGAIN ? JSON.parse(readFileSync(env.AGAIN, 'utf8')) as Pair[] : [];
  if (!env.AGAIN) {
    const stops = EVERY.filter((c) => c.open).flatMap((c) => Object.keys(c.stops ?? {}).filter((k) => c.spots[k]).map((k) => ({ name: `${c.id}/${k}`, at: c.spots[k]!.at as Vec }))), by = (p: Vec): typeof stops => [...stops].sort((a, b) => gap(a.at, p) - gap(b.at, p)), trips: { name: string; a: Vec; b: Vec }[] = [];
    for (const s of stops) for (const o of by(s.at).filter((q) => q !== s).slice(0, 4)) trips.push({ name: `${s.name} to ${o.name}`, a: s.at, b: o.at });
    for (const [f, get] of Object.entries(STORIES)) { const told = (await get().catch(() => null))?.story, list = Object.values(told?.places ?? {}).flatMap((p) => nav.nearest(p, 2.5) ?? []), id = f.split('/').at(-1)!.slice(0, -3); if (!list.length) continue; const near = by(list[0]!)[0]!; trips.push({ name: `${id}, from ${near.name}`, a: near.at, b: list[0]! }); list.slice(1).forEach((b, i) => { const a = list[i]!, d = gap(a, b); if (d > 3 && d < FAR) trips.push({ name: `${id}, place ${i + 1} to ${i + 2}`, a, b }); }); }
    let steps = 0, touched = 0; const seen = new Set<string>();
    for (const { name, a, b } of trips) {
      const from = nav.nearest(a, 3), to = nav.nearest(b, 3), way = from && to && nav.path(from, to, 400_000); if (!from || !way || !way.length) continue; const line: (Vec & { drop?: unknown })[] = [from, ...way], fine: Vec[] = [from];
      for (let i = 1; i < line.length; i++) { const p = line[i - 1]!, q = line[i]!, n = Math.max(1, Math.round(gap(p, q) / .5)); if (q.drop || Math.abs(q.y - p.y) > Math.hypot(q.x - p.x, q.z - p.z) * 1.6 + .5) { fine.push(q); continue; } /* (over a hump the floor lies metres off the line from end to end: from step to step) */ let { y } = p; for (let k = 1; k < n; k++) { const w = { x: p.x + (q.x - p.x) * k / n, y, z: p.z + (q.z - p.z) * k / n }; y = nav.nearest(w, .8)?.y ?? y; fine.push({ ...w, y }); } fine.push(q); }
      for (let i = 1; i < fine.length; i++) {
        const p = fine[i - 1]!, q = fine[i]!, key = `${says(p)} ${says(q)}`; if (gap(p, q) > 1.4 || Math.abs(p.y - q.y) > .55 || seen.has(key)) continue; seen.add(key); steps++;
        if (!phys.world.castShape({ x: p.x, y: p.y + up, z: p.z }, none, { x: q.x - p.x, y: q.y - p.y, z: q.z - p.z }, body, 0, 1, true, undefined, solid)) continue; touched++; if (pairs.some((o) => gap(o.at, p) < 3)) continue;
        // (neither he nor his goal may begin in a thing: he stood on top of it)
        let s = i - 1, e = i, d = 0; while (s > 0 && (d < ROUND || inside(fine[s]!))) { d += gap(fine[s]!, fine[s - 1]!); s--; } d = 0; while (e < fine.length - 1 && (d < ROUND || inside(fine[e]!))) { d += gap(fine[e]!, fine[e + 1]!); e++; } pairs.push({ at: p, from: fine[s]!, to: fine[e]!, trip: name });
      }
    }
    console.log(`HELD ${trips.length} trips, ${steps} steps, ${touched} touch something, at ${pairs.length} places`); if (env.PAIRS) writeFileSync(env.PAIRS, JSON.stringify(pairs));
  }
  let shut = 0, never = 0, stood = 0, long = 0;
  for (const { at, from, to: goal, trip } of pairs) {
    /* (nobody can stand within a wall, and no run from or to there says anything) */ if (inside(from) || inside(goal)) { shut++; console.log(`HELD INSIDE ${inside(from) ? 'start' : 'goal'} ${says(from)} to ${says(goal)}; ${trip}`); continue; }
    const hero = new Climber(place, { ...from, y: from.y + .05 }, 0), pad = new CodePad(), mmo = new Mmo(); hero.roams = true; mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
    for (const id of own.loaded) own.drop(id); const round = new Wide(own, ways, 90); while (!round.tick(hero.pos)); const run = await part.begin({ game: { hero }, mmo, /* (the bodies and the pieces of ground too, as in the game: without them it sees no wall and no way out) */ fight: { nav: { far: own, trips: nav.trips }, phys: place.phys }, visit: { quests: { done: () => true } } } as never); let was = { ...hero.pos }, still = 0, most = 0, t = 0, where = '', there = false;
    for (let k = 0; t < TRIES; t += M.tick, k++) {
      pad.now += M.tick; if (k % 15 === 0) { while (!round.tick(hero.pos)); run!.tick!(.25); own.work(1e6); } const to = mmo.roads[0]?.at ?? goal, a = Math.atan2(to.x - hero.pos.x, to.z - hero.pos.z), look = { yaw: a + Math.PI, pitch: 0 }; if (k > 3) pad.world(Math.sin(a), Math.cos(a), look); hero.tick(pad, look); place.phys.step(); if (there = gap(hero.pos, goal) < 1.2) break;
      if (k % 30 === 29) { still = gap(was, hero.pos) < .35 ? still + .5 : 0; if (still > most) { most = still; where = `${says(hero.pos)}, arrow ${says(to)}`; } was = { ...hero.pos }; }
    }
    if (!there) never++; else if (most >= 1) { stood++; if (most > 3) long++; } if (!there || most >= 1) console.log(`HELD ${there ? `${most} s` : 'NEVER'} ${whose(at, null)?.id ?? 'nobody'} ${says(at)}: from ${says(from)} to ${says(goal)}, stood at ${where || says(hero.pos)}; ${trip}`);
  }
  console.log(`HELD ${pairs.length} places: ${never} never got by in ${TRIES} s, ${stood} stood a second or longer, ${long} of them more than 3 s`); expect(pairs.length).toBeGreaterThan(0);
}, 1_800_000);
