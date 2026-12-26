// The railings that close a gap beside a way (src/zone/city/side-rails.ts). With his real body in the real city: at each of them he runs and dodges at the edge, straight and aslant, and stays up; and with the same runs he
// falls once the piece is taken away, so they do go where it was open. If the first test is red: node tools/zone/side-rails.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { districtsOf, rowsOf } from '../../tools/zone/touched';
import { beforeAll, describe, expect, it, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { placed } from '../../src/zone/city/bake';
import { bodyOf, type Row } from '../../src/zone/city/bodies';
import { CARDS, EVERY, spread } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import type { Shapes } from '../../src/zone/city/shapes';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { undress } from '../../src/zone/city/undress';
import { solids as foot, walks } from '../../src/districts/new-tower/foot';
import { drawn, together } from '../../src/zone/city/painters/side-rails';
import { folk } from '../../src/zone/folk/folk';
import { bodiesOfRail, HIGH, NOBODYS, seenOf, sideRails, type SideRail, type V3 } from '../../src/zone/city/side-rails';

const LISTS = [`src/zone/city/side-rails/${now.city}.json`, 'tests/zone/meant-gaps.json'], DIR = '.vite/films', film = existsSync(DIR) ? readdirSync(DIR).find((f) => f.startsWith(`${now.city}-`) && f.endsWith('.city.gz')) : undefined, LIST = await sideRails(), nameOf = ({ of, line }: SideRail): string => `${of} ${line[0]!.join(' ')}`;
const BODIES = import.meta.glob<readonly Row[]>('../../src/zone/city/bodies/*/*.json', { eager: true, import: 'default' });

test('each has its bodies in the game, belongs to a district, and says why it is there', () => {
  expect(LIST.length).toBeGreaterThan(0); for (const r of LIST) {
    expect(r.of === NOBODYS || CARDS.some((c) => c.id === r.of), nameOf(r)).toBe(true); expect(r.why.length, nameOf(r)).toBeGreaterThan(15); const rows = (BODIES[`../../src/zone/city/bodies/${now.city}/${r.of}.json`] ?? []).map((b) => JSON.stringify(b)); for (const b of bodiesOfRail(r)) expect(rows, nameOf(r)).toContain(JSON.stringify(b));
  }
});
test('each row of both lists stands on a line of its own and begins with its district, or no change of it is seen', () => {
  for (const f of LISTS) { const rows = JSON.parse(readFileSync(f, 'utf8')) as { of: string }[]; expect(readFileSync(f, 'utf8').split('\n').filter((l) => /^\{"of":"[^"]+"/.test(l)), f).toHaveLength(rows.length); }
});
test('a change that lays, moves or takes out a railing, or a line of the gaps that are meant, has its district asked for gaps again', () => {
  expect(districtsOf(['src/districts/red-door/plans.ts', 'src/zone/city/bodies/878defec/ring-foot.json', 'src/zone/city/edges/878defec/hatless-street.json', 'src/zone/city/edges/878defec/kite-roofs/x.json', 'src/zone/city/dress.ts', 'docs/x.md'])).toEqual(['hatless-street', 'kite-roofs', 'red-door', 'ring-foot']);
  expect(rowsOf(['--- a/tests/zone/meant-gaps.json', '+++ b/tests/zone/meant-gaps.json', '@@ -2 +1,0 @@', '-{"of":"red-door","at":[1,2,3],"why":"x"},', '+{"of":"ring-foot","line":[]}', ' {"of":"the-well"}'])).toEqual(['red-door', 'ring-foot']);
});
test('one sees every one of them, as high as it is solid, and all of them are few triangles', () => {
  let n = 0; for (const some of together(LIST)) { const g = drawn(some).build(); g.computeBoundingBox(); const { min, max } = g.boundingBox!, ys = some.flatMap((r) => seenOf(r).flat().map((p) => p[1])); expect(max.y - Math.max(...ys)).toBeGreaterThan(HIGH - .1); expect(min.y).toBeLessThan(Math.min(...ys) + .05); n += (g.index?.count ?? g.attributes.position!.count) / 3; } expect(n / LIST.length).toBeLessThan(900);
});

test('nobody of the city\'s people stands in a railing or walks through one', () => {
  const said: string[] = [], room = .45, { stands, rounds = [] } = folk(); expect(stands.length).toBeGreaterThan(300);
  /** m on the ground plan from a place to the nearest railing on his floor */
  const off = (x: number, y: number, z: number): number => Math.min(...LIST.flatMap((r) => r.line.slice(1).map((b, i) => { const a = r.line[i]!, dx = b[0] - a[0], dz = b[2] - a[2], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))); return Math.abs(a[1] + (b[1] - a[1]) * t - y) < 1.5 ? Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z) : 1e9; })));
  for (const { id, at } of stands) if (off(at.x, at.y, at.z) < room) said.push(`${id} at ${at.x} ${at.y} ${at.z}`);
  for (const { id, along } of rounds) if (along.slice(1).some((b, i) => { const a = along[i]!, n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .2) || 1; return Array.from({ length: n + 1 }, (_, k) => k / n).some((t) => off(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t) < room); })) said.push(`${id} walks through one`);
  expect(said).toEqual([]);
});

test('the whole ring in the tower is one draw, so its own time stays what it was', () => { expect(together(LIST).filter((l) => l.some((r) => r.of === NOBODYS)).length).toBe(1); });

/** before each straight piece of it, near and a step farther back, straight out and aslant */
interface Run { from: V3; dx: number; dz: number }
function runs({ line, on, from }: SideRail): Run[] {
  return line.slice(1).flatMap((b, i) => {
    const a = line[i]!, long = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / long, uz = (b[2] - a[2]) / long; let ox = uz, oz = -ux; if ((on[0] - a[0]) * ox + (on[1] - a[2]) * oz > 0) { ox = -ox; oz = -oz; }
    const many = Math.max(3, Math.round(Math.min(long, 3) / .5 + Math.max(0, long - 3) * (process.env.DENSE ? 3 : 1))); return Array.from({ length: many }, (_, k) => (k + .5) / many).flatMap((t) => [0, -.5, .5, ...long < 1 ? /* (into a narrow slit he comes from along the railing) */ [-1, 1] : []].flatMap((turn) => [.75, 1.1, ...long < 1 || from !== undefined ? /* (a dodge needs its run, and the bench before a wall stands off it) */ [1.6, 2.1, 2.6] : []].map((back) => { const dx = ox * Math.cos(turn) - oz * Math.sin(turn), dz = ox * Math.sin(turn) + oz * Math.cos(turn); return { from: [a[0] + (b[0] - a[0]) * t - dx * back, from ?? a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - dz * back] as V3, dx, dz }; })));
  });
}
/** can he get there from his side, or does something stand between, or so close that he has no room there? (the next railing's own body threw him out over the edge, and an air conditioner's) */
function free({ phys }: Place, [ox, oz]: SideRail['on'], [x, y, z]: V3): boolean { const far = Math.hypot(x - ox, z - oz), dx = (x - ox) / (far || 1), dz = (z - oz) / (far || 1); return !phys.cast(ox, y + .8, oz, dx, 0, dz, far) && [0, 1, 2, 3, 4, 5, 6, 7].every((k) => [.4, .8].every((h) => !phys.cast(x, y + h, z, Math.cos(k * Math.PI / 4), 0, Math.sin(k * Math.PI / 4), .28))); }
/** how far below the place he last stood on he gets, or null: there is no floor to run from. He roams, as in the open game: nothing unseen holds him then, only what stands there */
function falls(place: Place, { on, ledge, line }: SideRail, { from: [x, y, z], dx, dz }: Run, dodge: boolean): number | null {
  const down = place.phys.cast(x, y + .9, z, 0, -1, 0, 2.2)?.t; if (down === undefined || !free(place, on, [x, y, z])) return null;
  const foot = y + .9 - down; /* (he runs from the floor, not from inside a box: whoever has jumped onto a table beside it may go over) */ if (foot - y > .2 || (place.phys.cast(x, y + 1.7, z, 0, -1, 0, 1.7)?.t ?? 9) < 1.5) return null; const h = new Climber(place, { x, y: foot + .05, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; h.roams = true; let low = 0, stood = foot, last = { x, z };
  for (let t = 0, n = 0; t < 1.7; t += M.tick, n++) { pad.now += M.tick; if (n > 8) pad.world(dx, dz, look); if (dodge && n === 10) pad.press('dodge'); if (n === 15) pad.release('dodge'); h.tick(pad, look); place.phys.step(); if (h.grounded) { stood = h.pos.y; last = { x: h.pos.x, z: h.pos.z }; } low = Math.max(low, stood - h.pos.y); if (low > 3) break; }
  /* (a dodge down a flight of steps is none, and where he last stood 3.2 m off this railing it is another one's: he had run on up the stair, or down it) */ if (low > 2 && (Math.min(...line.slice(1).map((b, i) => { const a = line[i]!, u = b[0] - a[0], v = b[2] - a[2], t = Math.min(1, Math.max(0, ((last.x - a[0]) * u + (last.z - a[2]) * v) / (u * u + v * v))); return Math.hypot(a[0] + u * t - last.x, a[2] + v * t - last.z); })) > 3.2 || place.phys.cast(h.pos.x, h.pos.y, h.pos.z, 0, -1, 0, 5))) low = 0;
  /* (out on the ledge counts as fallen) */ if (ledge && h.pos.y > y - .6 && h.pos.x > ledge[0] && h.pos.x < ledge[2] && h.pos.z > ledge[1] && h.pos.z < ledge[3]) low = Math.max(low, 9);
  place.phys.removeCapsule(h.cap); place.phys.step(); return low;
}
describe.skipIf(!film)('with his real body', () => {
  const only = process.env.ONLY, SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes' }), FLOORS = import.meta.glob<{ floors(): Solid[] }>('../../src/districts/*/floors.ts'), AWAY = 14;
  /** all that is solid in the city, read once for all of them: its blocks, what each district sets in, and the bodies. (Of it only what stands within AWAY of a place is taken: whole columns of the city took four minutes) */ let all: Solid[] = []; const land = film ? unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer) : [], /** the bodies of these railings, which each place sets up by itself */ rails = new Set(LIST.flatMap((r) => bodiesOfRail(r).map((b) => JSON.stringify(b))));
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(`${DIR}/${film}`)).toString()) as Packed; undress(file, EVERY); all = [...builtCity(file, places as never).geo.solids as Solid[], .../* (what stands on roofs and terraces: air conditioners are steps) */ roofSolids(JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[], undefined, EVERY), ...Object.entries(BODIES).filter(([f]) => f.includes(`/${now.city}/`)).flatMap(([, rows]) => rows.filter((b) => !rails.has(JSON.stringify(b))).map(bodyOf))];
    /* (only the districts within 40 m of a railing: all of them took over two minutes on a full machine) */ const near = (b: { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } }): boolean => LIST.some((r) => r.line.some(([x, y, z]) => x > b.min.x - 40 && x < b.max.x + 40 && y > b.min.y - 40 && y < b.max.y + 40 && z > b.min.z - 40 && z < b.max.z + 40));
    for (const { id, open, box } of EVERY) if (open && near(box)) { const made = (await SHAPES[`../../src/districts/${id}/shapes.ts`]?.())?.({ phone: false }); all.push(.../* (it has no floors.ts, and without its railings he walked off the bridge beside the Sunken Court) */ id === 'new-tower' ? foot(true, walks()).filter((b) => !b.edge) : [], ...(await FLOORS[`../../src/districts/${id}/floors.ts`]?.())?.floors() ?? [], ...made ? placed(made) : []); }
  }, 300_000);
  for (const some of together(LIST).filter((l) => !only || l.some((r) => r.of === only))) it(`${[...new Set(some.map((r) => r.of))].join(', ')} at ${some[0]!.line[0]!.join(' ')}`, async () => {
    const pts = some.flatMap((r) => r.line), close = (x: number, y: number, z: number, hx = 0, hy = 0, hz = 0): boolean => pts.some((p) => Math.abs(p[0] - x) < hx + AWAY && Math.abs(p[1] - y) < hy + AWAY && Math.abs(p[2] - z) < hz + AWAY);
    const place = new Place(await Physics.create(), { solids: all.filter((b) => { const { hx, hy, hz } = spread(b); return close(b.x, b.y, b.z, hx, hy, hz); }), anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }), { phys } = place, out: string[] = [], never: string[] = [], half = M.cellSize / 2; for (const [id, tris] of land) { const { x, y, z } = cellMid(id); if (close(x, y, z, half, half, half)) phys.addStatic([], tris); }
    /** each railing's own bodies, in hand, so that it can be taken away alone */ const bodies = new Map(some.map((r) => [r, phys.addStatic(bodiesOfRail(r).map(bodyOf))])); phys.step(); phys.refreshQueries();
    for (const r of some) {
      const all = runs(r), tried = all.flatMap((q) => [false, true].map((dodge) => ({ q, dodge, low: falls(place, r, q, dodge) }))); expect(tried.filter((t) => t.low !== null).length, `${nameOf(r)}: no floor to run from`).toBeGreaterThan(2);
      for (const { q, dodge, low } of tried) if (low !== null && low > 2) out.push(`${nameOf(r)}: from ${q.from.map((v) => v.toFixed(2)).join(' ')}${dodge ? ', a dodge' : ''}, ${low.toFixed(1)} m`);
      // (and without it)
      const own = bodies.get(r)!; own.setEnabled(false); phys.step(); phys.refreshQueries(); if (all.some((q) => [false, true].some((dodge) => (falls(place, r, q, dodge) ?? 0) > 2)) === !!r.slit) never.push(`${nameOf(r)}: ${r.slit ? 'called a slit, and he falls through' : 'he does not fall without it either'}`); own.setEnabled(true); phys.step(); phys.refreshQueries();
    }
    expect(out).toEqual([]); expect(never).toEqual([]);
  }, 300_000);
});
