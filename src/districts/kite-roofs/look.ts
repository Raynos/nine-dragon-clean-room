// The Kite Roofs as the city calls them when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts, what the wind has in blown.ts;
// the rising air itself is put into the place with his coming and taken out behind him.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { blows, type Takes } from './air';
import { blown } from './blown';
import { card } from './card';
import { softsOf } from './solid';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), wind = typeof document === 'undefined' ? null : blown();
  return {
    ...drawn, zone, ground: { ...drawn.ground, solids: drawn.ground?.solids ?? [], softs: softsOf() }, things: wind ? [wind.group] : [], draw: (dt) => wind?.draw(dt), end: () => wind?.end(),
    begin(game) { const stops = blows(game.fight.place as unknown as Takes); return { stop: stops }; },
  };
}
