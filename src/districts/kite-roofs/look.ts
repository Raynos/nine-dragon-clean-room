// The Kite Roofs as the city calls them when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts, what the wind has in blown.ts;
// the rising air itself is put into the place with his coming and taken out behind him.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { blows, type Takes } from './air';
import { blown } from './blown';
import { card } from './card';
import { great } from './great';
import { rimsOf, softsOf } from './solid';
import { silk } from './silk';
import { SixOClock } from './six';
import { bodies, stood } from './things';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), bare = typeof document === 'undefined', wind = bare ? null : blown(), sail = bare ? null : silk(), kites = bare ? null : great(phone), set = bare ? null : await stood().catch((e: unknown) => { console.warn('the Kite Roofs stand without their tanks:', e); return null; }), things = set?.things ?? [];
  /** he under his canopy, if he is about */ let flier: (() => Parameters<NonNullable<typeof sail>['draw']>[1]) | null = null;
  for (const t of things) t.castShadow = false;
  return {
    ...drawn, zone, ground: { ...drawn.ground, solids: [...drawn.ground?.solids ?? [], ...bodies(), ...rimsOf()], softs: softsOf() }, things: wind && sail && kites ? [wind.group, sail.group, kites.group, ...things] : [], draw(dt) { wind?.draw(dt); kites?.draw(dt); set?.draw(dt); sail?.draw(dt, flier?.() ?? null); }, end: () => { wind?.end(); sail?.end(); kites?.end(); },
    begin(game) { const stops = blows(game.fight.place as unknown as Takes), { fight } = game; flier = () => { for (const f of fight.foes) if (f.mind instanceof SixOClock && f.alive) return { six: f.mind, pos: f.pos, facing: f.facing }; return null; }; return { stop: () => { flier = null; stops(); } }; },
  };
}
