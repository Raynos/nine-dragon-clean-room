// What the Foundry's homes look like: out of their plan (../quarter.ts, ../quarter-look.ts), their boards, and the steam over the tubs and the canteen's pots.
import { steamMesh } from '../../look/parts/steam';
import { bakeNoise } from '../../look/noise';
import { signs } from '../low-road-east/signs';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { RANGE, SIGNS, TUBS, Y } from './where';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
export const load: typeof all = async (o) => {
  const l = await all(o), steam = typeof document === 'undefined' ? null : steamMesh([...TUBS.at.map((z) => ({ at: [TUBS.x, Y + TUBS.high, z] as const, high: 2.6, wide: .9, thick: .5 })), ...[122, 123.6, 125.2].map((z) => ({ at: [(RANGE.x0 + RANGE.x1) / 2, Y + 1.35, z] as const, high: 2.2, wide: .45, thick: .5 }))], l.lamps ?? [], bakeNoise());
  return { ...l, things: [...l.things ?? [], ...signs(SIGNS), ...(steam ? [steam.mesh] : [])], draw(dt, eye) { l.draw?.(dt, eye); if (steam) steam.time.value += dt; } };
};
