// The whole planned city as one packed file: fetched, unpacked and made into ground. The city's own page (pages/city) and the open zone
// in the game (src/zone/city) both read it here.
import type { CityLightFile } from '../../pages/city/hours';
import { withDrawn, type DrawnFile } from './drawn';
import { cityAt, isPacked, unpackCity } from './city-pack';
import { cityOf, type CityBuilt, type CityFile } from './pieces';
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
/** its waters, as the file has them */
export const waterOf = (file: Packed): CityWater[] => (file.city.land as { water?: CityWater[] }).water ?? [];
/** the ground, with these places to start from */
export function builtCity(file: Packed, places: readonly Spot[]): CityBuilt {
  file.city.spots = places.map(({ id, name, at: [x, y, z], facing }) => ({ id, name, at: { x, y: y + 0.05, z }, facing: (facing * Math.PI) / 180 }));
  return withDrawn({ ...cityOf(file.city, [], file.raised), catches: { waters: watersOf(waterOf(file)) } }, file.city, file.drawn);
}
