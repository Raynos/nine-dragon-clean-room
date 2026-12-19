// Brings the Sunny City onto a page: the places, joined, and their way-finder out of its file (tools/ground.ts).
import navFile from 'virtual:sunny-nav';
import { standOn } from '../game/where';
import { HandCity } from './city';
import { FlatNav, unpack } from './flat-nav';
import { SUNNY } from './sunny';

export interface Sunny { city: HandCity; nav: FlatNav }
/** null until the first District is in the list. From then on the game asks this city where everything is. */
export async function openSunny(): Promise<Sunny | null> {
  if (!SUNNY.length) return null;
  const got = fetch(navFile), city = new HandCity(SUNNY), res = await got;
  if (!res.ok) throw new Error(`no way-finder: ${res.status}`);
  const nav = new FlatNav(unpack(await res.arrayBuffer()));
  standOn(city);
  return { city, nav };
}
