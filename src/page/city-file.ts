// The whole planned city as one packed file: fetched, unpacked and made into ground. The city's own page (pages/city) and the open zone
// in the game (src/zone/city) both read it here.
import type { CityLightFile } from '../../pages/city/hours';
import { withDrawn, type DrawnFile } from './drawn';
import { cityAt, isPacked, unpackCity } from './city-pack';
import { cityOf, type CityBuilt, type CityFile } from './pieces';
import { LANDINGS } from '../districts/north-dam/where';
import { watersOf, type CityWater } from './water';

export interface Packed { city: CityFile; drawn: DrawnFile; seen: string | null; /** its colours, 0xrrggbb, each the root of the light it gives back */ palette?: number[]; light?: CityLightFile; /** its pieces that lie in the plane of the ground, for whoever has the list (tools/zone/land.mjs) */ raised?: readonly string[] }
export interface Spot { id: string; name: string; at: readonly number[]; /** degrees */ facing: number }

/** The file, unpacked. `from`: the folder it lies in; `far`: how much of it is here, 0 to 1 */
export async function fetchCity(now: { file: string; bytes: number }, from: string, far: (k: number) => void = () => {}): Promise<Packed> {
  let answer = await fetch(cityAt(now, from)); /* (a site without the smaller one) */ if (answer.status === 404) answer = await fetch(`${from}/${now.file.split('/').pop()!}`); if (!answer.ok || !answer.body) throw new Error(`the city's file answered ${answer.status}`);
  const bytes = Number(answer.headers.get('content-length')) || now.bytes; let got = 0; const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(part, on) { got += part.length; far(Math.min(1, got / bytes)); on.enqueue(part); } });
  // (a server may have unpacked it on the way: then it starts with a brace, not with the two bytes of gzip)
  const [peek, all] = answer.body.pipeThrough(count).tee(), first = (await peek.getReader().read()).value, packed = first?.[0] === 0x1f && first[1] === 0x8b;
  const file = new Uint8Array(await new Response(packed ? all.pipeThrough(new DecompressionStream('gzip')) : all).arrayBuffer()); return isPacked(file) ? unpackCity(file) : JSON.parse(new TextDecoder().decode(file)) as Packed;
}
/** The lake behind the northern dam is one straight strip in the file, and the dam bends away from it at both ends: there its water ended in the air, and whoever swam out of it fell 120 m. These two fill it up to the wall */
const LAKE = { top: 246, half: 165 } as const, CORNERS: readonly CityWater[] = [-1, 1].map((k) => ({ c: [k * 73.2, 244, -229.4], half: [28, 2, 11], yaw: -24.1 * k, top: LAKE.top, area: 900, depth: 124, outs: [LANDINGS[k < 0 ? 0 : 1]!] }));
/** its waters, as the file has them, and those two */
export const waterOf = (file: Packed): CityWater[] => { const all = (file.city.land as { water?: CityWater[] }).water ?? []; return all.some((w) => w.top === LAKE.top && w.half[0] === LAKE.half) ? [...all.map((w) => (w.top === LAKE.top && w.half[0] === LAKE.half ? { ...w, outs: LANDINGS } : w)), ...CORNERS] : all; };
/** the ground, with these places to start from */
export function builtCity(file: Packed, places: readonly Spot[]): CityBuilt {
  file.city.spots = places.map(({ id, name, at: [x, y, z], facing }) => ({ id, name, at: { x, y: y + 0.05, z }, facing: (facing * Math.PI) / 180 }));
  return withDrawn({ ...cityOf(file.city, [], file.raised), catches: { waters: watersOf(waterOf(file)) } }, file.city, file.drawn);
}
