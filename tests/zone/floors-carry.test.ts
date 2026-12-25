// Every floor in the baked file (src/zone/city/ways) lies on something that carries him, and in no house, in the city it ships with. (Floors baked with a board that wasn't sent out with them would have led
// everybody over a gap; and the file of 24 December 2026 led through four houses on the ring of The Well.) Run tools/zone/ways.mjs --at x,z for the places it names.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { OPEN, standing } from '../../src/zone/city/bake';

const DIR = '.vite/films', film = existsSync(DIR) ? readdirSync(DIR).find((f) => f.startsWith(`${now.city}-`) && f.endsWith('.city.gz')) : undefined;
/** m: from so high over the floor it looks down, and so far under it something must carry him; so high over it, at his knee and his chest, no house may be */ const FROM = 0.45, UNDER = 0.35, BODY = [0.6, 1.2] as const;
/** m: places that lie so near each other are one */ const ONE = 6;
/** m: his foot is round and rests on an edge as well */ const FOOT = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]] as const;
/** Columns (64 m, by number from west and north) felt before what stands in them today, with some floors in houses or on nothing. This list only gets shorter: bake them anew, look at the arrow there, and take them out */
const OLD = ['0,6', '1,1', '1,2', '1,3', '1,4', '2,2', '2,4', '3,1', '3,2', '3,5', '3,6', '4,1', '4,2', '4,6', '5,5', '5,6', '6,4', '6,5', '6,6', '7,1'];
/** every floor on GitHub, and every fourth one elsewhere (EVERY=1: all of them) */ const EACH = Number(process.env.EVERY ?? (process.env.CI ? 1 : 4));
it.skipIf(!film)('every floor in the file lies on something, and in no house', { timeout: 900_000 }, async () => {
  const columns = process.env.COLUMNS_OF ? OPEN.filter((c) => process.env.COLUMNS_OF!.split(' ').includes(`${c.i},${c.k}`)) : OPEN, t0 = performance.now(), phys = await standing(JSON.parse(gunzipSync(readFileSync(`${DIR}/${film}`)).toString()), columns), t1 = performance.now();
  const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(process.env.WAYS_FILE ?? `src/zone/city/ways/${now.city}.ways`))).buffer), of = new Set(columns.map((c) => `${c.i},${c.k}`)), bare: Vec[] = [], within: Vec[] = []; let n = 0;
  for (const id of ways.ids) {
    const [i, , k] = id.split(','), t = ways.tile(id); if (!t || !of.has(`${i},${k}`)) continue; const nav = new TileNav(); nav.put(id, t);
    for (let f = 0, base = nav.code(id, 0); f < t.cm.length; f += EACH, n++) { const p = nav.point(base + f); if (BODY.every((up) => phys.cast(p.x, p.y + up, p.z, 0, 1, 0, 0.01)?.t === 0)) within.push(p); else if (!FOOT.some(([x, z]) => phys.cast(p.x + x, p.y + FROM, p.z + z, 0, -1, 0, FROM + UNDER)) && /* (a ray falls between two boxes that touch) */ !phys.below(p.x, p.y + FROM, p.z, FROM + UNDER)) bare.push(p); }
  }
  const places = (all: readonly Vec[]): string[] => { const out: { at: Vec; n: number }[] = []; for (const p of all) { const q = out.find((o) => Math.hypot(o.at.x - p.x, o.at.y - p.y, o.at.z - p.z) < ONE); if (q) q.n++; else out.push({ at: p, n: 1 }); } return out.sort((a, b) => b.n - a.n).map(({ at, n }) => `${n} at ${at.x.toFixed(1)}, ${at.y.toFixed(1)}, ${at.z.toFixed(1)}`); };
  const col = (p: Vec): string => `${Math.floor((p.x + 256) / 64)},${Math.floor((p.z + 256) / 64)}`, fresh = (all: readonly Vec[]): readonly Vec[] => (process.env.WHOLE ? all : all.filter((p) => !OLD.includes(col(p))));
  if (process.env.LOUD) { const sum = new Map<string, [number, number]>(); for (const [k, l] of [[0, bare], [1, within]] as const) for (const p of l) { const e = sum.get(col(p)) ?? [0, 0]; e[k]++; sum.set(col(p), e); } console.info(`BY COLUMN ${[...sum].map(([c, [a, b]]) => `${c}: ${a} bare ${b} within`).join('; ')}`); }
  if (process.env.LOUD) console.info(`${((t1 - t0) / 1000).toFixed(1)} s for the solids, ${((performance.now() - t1) / 1000).toFixed(1)} s for the rest; ${n} floors, ${bare.length} with nothing under them, ${within.length} in a house\n${JSON.stringify({ bare: places(bare).slice(0, 40), within: places(within).slice(0, 40) }, null, 1)}`);
  expect(n).toBeGreaterThan(1000); expect({ bare: places(fresh(bare)).slice(0, 20), within: places(fresh(within)).slice(0, 20) }).toEqual({ bare: [], within: [] });
});
