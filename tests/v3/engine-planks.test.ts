// Exercise an actual rebake. Looking up a route in yesterday's file masked all three pinches.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { card } from '../../src/districts/hanging-village/card';
import { lanes } from '../../src/districts/hanging-village/floors';
import { shapes } from '../../src/districts/hanging-village/shapes';
import { ground } from '../../src/districts/village-wheel/shapes';
import { FOOT, LOW, ROW_END } from '../../src/districts/village-wheel/where';
import { KitPad } from '../../src/kit/pad';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bakeColumn } from '../../src/ways/bake';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { bodiesOf } from '../../src/zone/city/bodies';
import { EVERY, spread } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';

const city = process.env.CITY ?? `.vite/films/${now.file.split('/').pop()}`;
const station = card.spots.stop!.at, basket = { x: ROW_END.x, y: LOW, z: FOOT.z };

it('the shipped village floor connects the stop and the wheel in both directions', () => {
  const bytes = gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`));
  const ways = new Ways(new Uint8Array(bytes).buffer), nav = new TileNav();
  const id = '1,5,2';
  nav.put(id, ways.tile(id)!);
  expect(nav.path(station, basket)).not.toBeNull();
  expect(nav.path(basket, station)).not.toBeNull();
});

it.skipIf(!existsSync(city))('walks the new ways from the Hanging Village stop to the basket and back', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(city)).toString()) as Packed;
  undress(file, EVERY);
  const geo = builtCity(file, places).geo;
  const solids = [...(geo.solids as Solid[]), ...ground(), ...shapes({ phone: false }).ground.solids,
    ...await bodiesOf('hanging-village'), ...await bodiesOf('village-wheel')].filter(s => {
    const v = spread(s);
    return Math.abs(v.x + 175) < 9 + v.hx && Math.abs(v.y - 334) < 4 + v.hy && Math.abs(v.z + 108) < 26 + v.hz;
  });
  const place = new Place(await Physics.create(), { ...geo, solids, spawn: station });
  const { phys } = place, nav = new TileNav();
  try {
    phys.step();
    phys.refreshQueries();
    for (const [id, tile] of bakeColumn(phys, 1, 2, 5, 5, lanes)) nav.put(id, tile);
    for (const [from, to] of [[station, basket], [basket, station]] as const) {
      const path = nav.path(from, to);
      expect(path).not.toBeNull();
      const hero = new Climber(place, { ...from, y: from.y + .06 }, 0);
      const pad = new KitPad(), look = { yaw: Math.PI, pitch: 0 };
      hero.roams = true;
      const step = () => { pad.now += M.tick; hero.tick(pad, look); phys.step(); };
      for (let i = 0; i < 30; i++) step();
      for (const q of [...path!, to]) {
        let previous = Infinity;
        for (let i = 0; i < 260; i++) {
          const d = pad.to(hero.pos, q.x, q.z, look);
          if (d < .18 || (d < .42 && d > previous)) break;
          previous = d;
          step();
        }
        expect(Math.hypot(q.x - hero.pos.x, q.z - hero.pos.z)).toBeLessThan(.52);
        expect(hero.pos.y).toBeGreaterThan(333.34);
      }
      expect(hero.jumps).toBe(0);
      expect(hero.grounded).toBe(true);
      phys.removeBody(hero.cap.body);
    }
  } finally { phys.world.free(); }
}, 60_000);
