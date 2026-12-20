// Brings the Sunny City onto a page: the places, joined, and their way-finder out of its file (tools/ground.ts).
import dayFile from 'virtual:sunny.day';
import navFile from 'virtual:sunny.nav';
import stackFile from 'virtual:stack.nav';
import { StackCity } from './stack';
import { standOn } from '../game/where';
import { HandCity } from './city';
import { FlatNav, unpack } from './flat-nav';
import { putApart } from '../places/planes';
import { partsOf, unpackShade, type Shade } from './shade';
import { SUNNY } from './sunny';

export async function openStack() {
  const response = await fetch(stackFile);
  if (!response.ok) throw new Error('Cannot load the street grid (' + response.status + ')');
  const data = await response.arrayBuffer(), city = new StackCity();
  const nav = new FlatNav(unpack(data));
  standOn(city);
  return { city, nav, shade: null };
}

export interface Sunny { city: HandCity; nav: FlatNav; shade: Shade }
/** null until the first District is in the list. From then on the game asks this city where everything is. */
export async function openSunny(): Promise<Sunny | null> {
  if (!SUNNY.length) return null;
  const file = async (url: string): Promise<ArrayBuffer> => { const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`); return res.arrayBuffer(); };
  const got = Promise.all([file(navFile), file(dayFile).then(unpackShade)]), city = new HandCity(SUNNY), [flat, shade] = await got, nav = new FlatNav(unpack(flat));
  // (for the eye: what the body meets was taken from them before)
  putApart(partsOf(city), shade.apart);
  standOn(city);
  return { city, nav, shade };
}
