// What the city's own signs and stalls give to its baked light (tools/city-light.ts): each sign that burns in its own colour, each open stall the
// bulb under its cloth. By the same dice as the page (src/things/lamps.ts), so what is lit there is what burns. A sign keeps its number whatever a district
// hides (undress.ts), but what is hidden gives no light: if a district hides more or less, `node tools/relight.mjs`.
import type { Packed } from '../src/page/city-file';
import { drawnOf } from '../src/page/drawn';
import { cityOf } from '../src/page/pieces';
import { signLamps, stallLamps, type SignLamp, type StallLamp } from '../src/things/lamps';
import { ringThings } from '../src/things/ring';
import { Painted, type Part } from '../src/zone/city/painted';
import { undress } from '../src/zone/city/undress';

const KINDS = ['sign', 'street stall', 'market stall', 'tent'] as const;
export interface CityLamps { signs: SignLamp[]; stalls: StallLamp[]; }
export function cityLamps(file: Packed & { palette?: readonly number[] }): CityLamps {
  const f = structuredClone({ city: file.city, drawn: file.drawn }) as Packed; undress(f);
  const solids = [...cityOf(f.city).geo.solids, ...drawnOf(f.drawn).solids], all = new Painted({ drawn: f.drawn, ...(file.palette ? { palette: file.palette } : {}) }, solids, { there: () => () => true, again() {} }, [{ kinds: [...KINDS], opens: () => ({ stands() {}, near() {} }) }])['parts'];
  const parts: Part[] = KINDS.flatMap((k) => all.get(k) ?? []);
  return { signs: signLamps([...parts, ...ringThings()]), stalls: stallLamps(parts) };
}
