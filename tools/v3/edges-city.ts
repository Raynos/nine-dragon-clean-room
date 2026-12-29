// The column under a fall. Keep its lower floors even when they belong to another district.
// The old rail search cut the world off 25 m outside the card and stopped on a reset.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Game } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { blows } from '../../src/districts/kite-roofs/air';
import { ROPES } from '../../src/districts/kite-roofs/riggers';
import { M } from '../../src/metrics';
import { Catches, type Soft } from '../../src/move/catches';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf } from '../../src/zone/city/bodies';
import { hollowed, ROOMS } from '../../src/zone/city/cuts-now';
import { EVERY, settle, spread, withRooms, type Looks } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import { unpackLand } from '../../src/zone/city/land';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import type { Shapes } from '../../src/zone/city/shapes';
import { undress } from '../../src/zone/city/undress';
import { allHooks, ownHooks, type OwnHooks, type Row } from '../../src/zone/hooks';

export const film = process.env.CITY ?? `.vite/films/${now.file.split('/').pop()}`;
const shapes = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes' });
const hooks = import.meta.glob<OwnHooks>('../../src/districts/*/hooks.ts');
const rows = <T>(area: string): T[] => JSON.parse(readFileSync(`src/zone/city/${area}/${now.city}.json`, 'utf8'));
export interface Scene { place: Place; catches: Catches }
export async function loadCity(done: (mission: string) => boolean = () => true) {
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  settle(done);
  undress(file, EVERY);
  const built = builtCity(file, places);
  const land = unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer);
  const anchors = allHooks(rows<Row>('hooks'), await ownHooks(hooks), done);
  const ground: Solid[] = [
    ...hollowed(built.geo.solids as Solid[]),
    ...roofSolids(rows<RoofRow>('roofs'), undefined, EVERY),
    ...await bodiesOf('city'),
    ...await edgesOf(now.city),
  ];
  const softs: Soft[] = [];
  const seen = new Set<string>();
  return async (at: Vec, reach = 26): Promise<Scene> => {
    const near = (x: number, z: number, hx = 0, hz = 0) => Math.abs(at.x - x) < reach + hx && Math.abs(at.z - z) < reach + hz;
    for (const { id, open, box: { min, max } } of EVERY) {
      if (!open || seen.has(id) || min.y > at.y + reach || !near((min.x + max.x) / 2, (min.z + max.z) / 2, (max.x - min.x) / 2, (max.z - min.z) / 2)) continue;
      seen.add(id);
      const rooms = ROOMS.filter(r => r.group === id);
      ground.push(...hollowed(await bodiesOf(id), rooms));
      // The riggers' ropes, nets and ridge and the passage through the New Tower
      // depend on the look. The station door moves when the wheels start.
      const part: Pick<Looks, 'at' | 'ground' | 'solids'> | undefined = id === 'kite-roofs'
        ? await (await import('../../src/districts/kite-roofs/look')).load({ phone: false, done })
        : id === 'new-tower' ? await (await import('../../src/districts/new-tower/look')).load({ phone: false, done })
        : (await shapes[`../../src/districts/${id}/shapes.ts`]?.())?.({ phone: false });
      if (!part) continue;
      const { ground: floor, at: o = { x: 0, y: 0, z: 0 } } = withRooms(part, rooms);
      const shift = <T extends Vec>(b: T) => ({ ...b, x: b.x + o.x, y: b.y + o.y, z: b.z + o.z });
      for (const b of floor?.solids ?? []) ground.push(shift(b));
      softs.push(...(floor?.softs ?? []).map(shift));
    }
    const close = (b: Solid | Soft) => {
      const { x, y, z, hx, hy, hz } = spread(b);
      return y - hy < at.y + reach && near(x, z, hx, hz);
    };
    const phys = await Physics.create();
    const place = new Place(phys, { solids: ground.filter(close), anchors: anchors.filter(a => near(a.x, a.z)), updrafts: [...built.geo.updrafts], labels: [], spawn: at });
    for (const [id, tris] of land) {
      const { x, y, z } = cellMid(id);
      if (near(x, z, M.cellSize, M.cellSize) && y - M.cellSize < at.y + reach) phys.addStatic([], tris);
    }
    const catches = new Catches(phys, { ...built.catches, softs: softs.filter(close) });
    if (near(-64, -58.95, 1.75, .15)) {
      const { rests } = await import('../../src/districts/first-station-wheels/runs');
      const { shuts } = await import('../../src/districts/first-station/doors');
      rests(done('m12'));
      shuts({ fight: { phys } } as unknown as Game);
    }
    blows(place);
    catches.grips('riggers', ROPES);
    phys.step();
    phys.refreshQueries();
    return { place, catches };
  };
}
