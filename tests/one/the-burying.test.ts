// The Burying in the city, as far as it can be said without a page: its steps are over in their order; four carry the coffin from the arcade to the burial door on Temple Street's own ground;
// every place of the fight over the hats stands free there; and the two closed places and noon's stage lie where the city leaves room. How it looks is for the walk by keys.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { card as templeStreet } from '../../src/districts/temple-street/card';
import { SHEETS } from '../../src/mmo/hud/city-map';
import { besideOf, postAt } from '../../src/zone/city/stop-post';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { shapes } from '../../src/districts/temple-street/shapes';
import { AT, toHollow } from '../../src/districts/temple-street/where';
import { Carrier } from '../../src/kit/carry';
import { Coffin } from '../../src/kit/coffin';
import { KitPad } from '../../src/kit/pad';
import { M } from '../../src/metrics';
import type { Doorway } from '../../src/one/m3/where';
import { groundOf } from '../../src/one/m8/hats';
import { LANE, laneSolids, stepSolids } from '../../src/one/m8/lane';
import * as roofs from '../../src/one/m8/roofs';
import { CORNER, HATS, LEG, MID, ROOFS_AT, TOP, UP, WALL, YARD_AT } from '../../src/one/m8/where';
import * as yard from '../../src/one/m8/yard';
import { past } from '../../src/one/stories/city/the-burying';
import { builtCity, type Packed } from '../../src/page/city-file';
import { story as book } from '../../src/zone/book';
import { EVERY } from '../../src/zone/city/district';
import { unpackLand, type Land } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import { finishes } from '../../src/zone/stories/ticks';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm8', begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 8; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };
it('its steps are over one after the other, and the flowers are put back', () => {
  const visit = begun(), t = { o: { visit } } as unknown as Tools; for (const { id } of book().get(ID)!.steps) { expect(visit.quests.step(ID)!.id).toBe(id); past(t, id); } expect(finishes(visit, ID)).toBe(true); expect(visit.quests.done(ID)).toBe(true); expect(visit.quests.chose(ID, 'flowers')).toBe('kept');
});

const path = `.vite/films/${now.file.split('/').pop()!}`; let kept: Solid[] | null = null;
const city = (): Solid[] => { if (!kept) { const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY); kept = builtCity(file, places as never).geo.solids as Solid[]; } return kept; };
/** the rock: the ledge's floor is cut out of it */ let rock: Land | null = null; const land = (): Land => { if (!rock) rock = unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer); return rock; };
const around = (at: Vec, r: number, up: number): Solid[] => city().filter((b) => Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(b.hx, b.hz) + r && Math.abs(b.y - at.y) < b.hy + up);
const turned = (door: Doorway, all: readonly Solid[]): Solid[] => { const h = door.out / 2, rot = { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }; return all.map((b) => ({ ...b, ...door.to(b.x, b.y, b.z), rot })); };
const street = async (more: readonly Solid[] = []): Promise<Place> => { const mid = LEG.to(17, UP, MID), place = new Place(await Physics.create(), { solids: [...around(mid, 45, 14), ...shapes({ phone: false }).ground.solids.filter((s) => !s.edge).map((s) => ({ ...s, x: s.x + AT.x, y: s.y + AT.y, z: s.z + AT.z })), ...more], anchors: [], updrafts: [], labels: [], spawn: mid }); for (const [id, tris] of land()) { const c = cellMid(id); if (Math.hypot(c.x - mid.x, c.y - mid.y, c.z - mid.z) < 45 + M.cellSize) place.phys.addStatic([], tris); } place.phys.step(); place.phys.refreshQueries(); return place; };

describe.skipIf(!existsSync(path))('on the city\u2019s own ground', () => {
  it('four carry him from the arcade to the burial door', { timeout: 60_000 }, async () => {
    const place = await street([...turned(LEG, laneSolids()), ...turned(WALL, stepSolids())]), from = LEG.to(LANE.from, UP, MID), coffin = new Coffin(place, from, LEG.out + Math.PI / 2), hero = new Carrier(place, from), pad = new KitPad(), look = { yaw: 0, pitch: 0 };
    const way: [number, number][] = [[LANE.beam, MID], [CORNER - 4, MID - 0.3], [CORNER - 0.9, MID - 0.5], [CORNER, MID + 1.2], [CORNER, MID + 5], [CORNER, MID + LANE.end + 2]]; let at = 0, t = 0, slipped = false, over = false, stuck = '';
    for (; t < 120 && !over; t += M.tick) {
      const p = LEG.from({ x: coffin.x, y: from.y, z: coffin.z }); if (Math.hypot(way[at]![0] - p.x, way[at]![1] - p.z) < 0.5 && at < way.length - 1) at++; const to = LEG.to(way[at]![0], UP, way[at]![1]); pad.to(coffin, to.x, to.z, look);
      if (!slipped && p.x > LANE.slip) { slipped = true; coffin.slipNow(3); } if (coffin.slip && coffin.slip.t > 0.35) pad.press('parry'); else pad.release('parry'); if (Math.abs(p.x - (LANE.beam - 1.2)) < 2.6) pad.press('interact'); else pad.release('interact');
      pad.now += M.tick; coffin.tick(hero as never, pad as never, look); over = p.x > CORNER - 3 && p.z - MID > LANE.end; stuck = `${p.x.toFixed(1)} ${p.z.toFixed(1)} way ${at}`;
    }
    console.log('BURYING', t.toFixed(0), 's, knocks', coffin.knocks, 'downs', coffin.downs, 'at', stuck, 'high', (coffin.bearers[0]!.at.y - LEG.at.y).toFixed(2)); expect(over, stuck).toBe(true); expect(coffin.downs).toBe(0); expect(coffin.bearers[0]!.at.y - LEG.at.y).toBeCloseTo(TOP, 1);
  });
  it('the post of the travel stop, which only the page puts up, stands beside the way of the coffin', () => {
    const [x, y, z] = postAt(templeStreet.spots.stop!, besideOf(SHEETS['temple-street']?.post, 'stop', 'temple-street')), p = LEG.from({ x, y, z }), way = [[LANE.from, MID], [CORNER, MID], [CORNER, MID + LANE.end + 3]] as const;
    for (const [i, [bx, bz]] of way.slice(1).entries()) { const [ax, az] = way[i]!, l = Math.hypot(bx - ax, bz - az), k = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / l ** 2)); expect(Math.hypot(p.x - ax - k * (bx - ax), p.z - az - k * (bz - az))).toBeGreaterThan(2.2); }
  });
  it('whoever cuts the corner before the door knocks on the column and still gets round it, though he only ever pushes on', { timeout: 60_000 }, async () => {
    const place = await street([...turned(LEG, laneSolids()), ...turned(WALL, stepSolids())]);
    for (const cut of [-0.6, -1.2]) {
      const from = LEG.to(24, UP, MID), coffin = new Coffin(place, from, LEG.out + Math.PI / 2), hero = new Carrier(place, from), pad = new KitPad(), look = { yaw: 0, pitch: 0 }, way: [number, number][] = [[CORNER - 4, MID - 0.3], [CORNER - 0.9 + cut, MID - 0.5], [CORNER + cut, MID + 1.2], [CORNER + cut, MID + 5], [CORNER, MID + LANE.end + 3]]; let at = 0, t = 0, over = false, stuck = '';
      for (; t < 40 && !over; t += M.tick) { const p = LEG.from({ x: coffin.x, y: from.y, z: coffin.z }); if (Math.hypot(way[at]![0] - p.x, way[at]![1] - p.z) < 0.7 && at < way.length - 1) at++; const to = LEG.to(way[at]![0], UP, way[at]![1]); pad.to(coffin, to.x, to.z, look); pad.now += M.tick; coffin.tick(hero as never, pad as never, look); over = p.x > CORNER - 3 && p.z - MID > LANE.end; stuck = `${cut}: ${p.x.toFixed(1)} ${(p.z - MID).toFixed(1)}`; }
      expect(over, stuck).toBe(true); expect(coffin.knocks).toBeGreaterThan(0); expect(coffin.downs).toBe(0);
    }
  });
  it('every place of the fight over the hats has ground under it and room round it', { timeout: 60_000 }, async () => {
    const { phys } = await street(), wrong: string[] = []; phys.refreshQueries(); expect(groundOf(HATS)).not.toBeNull();
    for (const [name, { at }] of Object.entries(HATS)) { const d = phys.cast(at.x, at.y + 1, at.z, 0, -1, 0, 3), low = d ? at.y + 1 - d.t : NaN; if (!(Math.abs(low - at.y) < 0.2)) wrong.push(`${name}: the ground is ${(low - at.y).toFixed(2)} m off`); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (phys.cast(at.x, at.y + 1, at.z, Math.cos(a), 0, Math.sin(a), 0.38)) { const { q, s } = toHollow(at); wrong.push(`${name} at ${q.toFixed(1)}, ${s.toFixed(1)} has a wall ${i * 45} degrees round`); break; } } }
    expect(wrong).toEqual([]);
  });
  it('nothing of the city reaches into the yard, or on to the roofs', { timeout: 60_000 }, () => {
    for (const [name, door, { min, max }] of [['yard', YARD_AT, yard.BOX], ['roofs', ROOFS_AT, roofs.BOX]] as const) { const mid = door.to((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2), hit = around(mid, 0, (max.y - min.y) / 2).filter((b) => { const r = Math.hypot(b.hx, b.hz); return Math.abs(b.x - mid.x) < (max.x - min.x) / 2 + r && Math.abs(b.z - mid.z) < (max.z - min.z) / 2 + r; }), all = city().filter((b) => { const r = Math.hypot(b.hx, b.hz); return Math.abs(b.x - mid.x) < (max.x - min.x) / 2 + r && Math.abs(b.z - mid.z) < (max.z - min.z) / 2 + r && /* (its slabs may end just under this floor) */ b.y + b.hy > door.to(0, 0, 0).y + 0.02 && b.y - b.hy < mid.y + (max.y - min.y) / 2; }); void hit; for (const [, { verts: v, idx }] of land()) for (let i = 0; i < idx.length; i += 3) { const in_ = (['x', 'y', 'z'] as const).every((k, n) => { const c = [v[idx[i]! * 3 + n]!, v[idx[i + 1]! * 3 + n]!, v[idx[i + 2]! * 3 + n]!], low = k === 'y' ? door.to(0, 0, 0).y + 0.02 : mid[k] - (max[k] - min[k]) / 2, high = mid[k] + (max[k] - min[k]) / 2; return Math.max(...c) > low && Math.min(...c) < high; }); expect(in_, `${name}: the rock`).toBe(false); } expect(all.slice(0, 4).map((b) => [b.x, b.y, b.z, b.hx, b.hy, b.hz].map((n) => n.toFixed(1)).join(' ')), `${name}: ${all.length}`).toEqual([]); }
  });
});
