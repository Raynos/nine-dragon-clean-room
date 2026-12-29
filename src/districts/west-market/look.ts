// West Market as the city calls it when he comes near (src/zone/city/district.ts): its first street, dressed. What is drawn and what is solid is in shapes.ts.
import type * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { bakeNoise } from '../../look/noise';
import { steamMesh } from '../../look/parts/steam';
import { folkIn } from '../../zone/rooms/open/folk';
import { KITCHENS, POTS } from './kitchens';
import { streetThings } from '../../look/street/look';
import type { Asked } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { above } from './above';
import { card } from './card';
import { TOPS, candlesOn } from './candles';
import { board, isShut, paintings } from './closed';
import { hands } from './hands';
import { hoist } from './moving';
import { PLAN } from './plan';
import { roomThings } from './room';
import { shine } from './shine';
import { NORTH_STALLS, RAIL_STALLS } from './stalls';
import { ROAD, SHELF } from './where';
import { zone } from './zone';

export { solidsOf } from './shapes';
/** what is sold, and where he and the seller stand (src/zone/open/food.ts, shops.ts) */
const counters = Object.fromEntries((['noodles', 'noodles-keeper', 'trader', 'trader-keeper', 'radio', 'radio-set'] as const).flatMap((k) => (card.spots[k] ? [[k, card.spots[k]]] : [])));
export async function load({ phone, done }: Asked) {
  const { prints, ...drawn } = await shapesOf(card.id, { phone }), [high, work, put, room] = await Promise.all([above(), hoist(), hands(), roomThings()]), things: THREE.Object3D[] = [...streetThings(PLAN, prints), ...high, ...put, ...room, work.group]; const shut = isShut(done); if (shut) things.push(...await paintings());
  const steam = typeof document === 'undefined' ? null : steamMesh(POTS, drawn.lamps ?? [], bakeNoise());
  if (steam) things.push(steam.mesh);
  return { ...drawn, look: { ...drawn.look, damp: shine(drawn.lamps ?? [], phone), ...(shut ? { movers: [board()] } : {}) }, things, candles: candlesOn([...RAIL_STALLS, ...NORTH_STALLS], phone, TOPS), zone: { ...zone, spots: { ...zone.spots, ...counters } }, begin(game: Game) {
    return { stop: folkIn(game.scene, card.id, KITCHENS.map(q => q.people)) };
  }, draw(dt: number) { work.draw(dt); if (steam) steam.time.value += dt; }, end: () => work.end() };
}
/** the shelf's height, for tests */ export const FLOOR = { road: ROAD, shelf: SHELF };
