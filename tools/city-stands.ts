// Does he stand at every place of pages/city in this city? tools/city-next.mjs asks before it changes the page's city.
import { Physics } from '../src/core/physics';
import { Place } from '../src/core/place';
import type { Vec } from '../src/core/hook';
import { CellStream } from '../src/core/stream';
import { M } from '../src/metrics';
import { Hands } from '../tests/move/hands';
import { Cells } from '../src/page/cells';
import { withDrawn, type DrawnFile } from '../src/page/drawn';
import { cityOf, type CityFile } from '../src/page/pieces';

/** the places where he does not stand after two seconds within 0.6 m of the spot, each with what happened */
export async function fallsFrom(city: CityFile, drawn: DrawnFile, places: readonly { id: string; at: readonly number[] }[]): Promise<string[]> {
  const built = withDrawn(cityOf(city), city, drawn), phys = await Physics.create(), place = new Place(phys), cells = new Cells(built), out: string[] = [];
  const stream = new CellStream(place, { has: (id) => cells.has(id), load: async (id) => cells.solid(id) }), { hero, pad, look } = new Hands(place, { x: 0, y: 600, z: 0 });
  for (const { id, at: [x, y, z] } of places) {
    const at: Vec = { x, y: y + 0.05, z }; hero.teleport(at, 0); hero.vital.hp = hero.vital.max;
    for (let i = 0, late = 0; i < 120 && late < 600;) { for (let k = 0; k < 4; k++) await null; stream.tick(hero.pos, hero.vel, hero); if (stream.holds(hero.pos, hero.vel)) late++; else { hero.tick(pad, look); i++; } phys.step(); }
    const off = Math.hypot(hero.pos.x - at.x, hero.pos.y - at.y, hero.pos.z - at.z); if (!hero.grounded || hero.dead || off > 0.6) out.push(`${id}: ${hero.dead ? 'dead' : hero.grounded ? 'stands' : 'hangs in the air'} ${off.toFixed(1)} m off, after ${(120 * M.tick).toFixed(0)} s`);
  }
  return out;
}
