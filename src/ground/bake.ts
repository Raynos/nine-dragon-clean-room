// Works the Sunny City's walking ground out of its colliders. Run by tools/ground.ts when the site is built, and by tests.
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { vec, type HandCity } from './city';
import { feel } from './feel';
import type { FlatData } from './flat-nav';

export async function bakeGround(city: HandCity): Promise<FlatData> {
  const phys = await Physics.create();
  new Place(phys, city.streets);
  // every place the story uses has to be somewhere a body can stand: feel() throws when one is not
  return feel(phys, city.bounds, [...city.places.map((p) => vec(p.spawn.at)), ...city.roles().map((r) => city.spot(r))], city.geo.anchors);
}
