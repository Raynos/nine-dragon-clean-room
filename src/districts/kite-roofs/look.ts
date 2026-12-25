// The Kite Roofs as the city calls them when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts, what the wind has in blown.ts;
// the rising air itself is put into the place with his coming and taken out behind him.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { blows, type Takes } from './air';
import { blown } from './blown';
import { card, RIDGE_LAMPS } from './card';
import { great } from './great';
import { POSTS, ridgeRims, ridgeSofts, ridgeSolids } from './ridge';
import { lights } from './ridge-lights';
import { rimsOf, softsOf, upperRopes } from './solid';
import { silk } from './silk';
import { SixOClock } from './six';
import { riggersRims, riggersSolids, ROPES } from './riggers';
import { bodies, stood } from './things';
import { zone } from './zone';

export async function load({ phone, done }: Pick<Asked, 'phone' | 'done'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), bare = typeof document === 'undefined', wind = bare ? null : blown(), sail = bare ? null : silk(), kites = bare ? null : great(phone), high = bare ? null : lights(!done?.(RIDGE_LAMPS.until)), set = bare ? null : await stood().catch((e: unknown) => { console.warn('the Kite Roofs stand without their tanks:', e); return null; }), things = set?.things ?? [];
  /** he under his canopy, if he is about */ let flier: (() => Parameters<NonNullable<typeof sail>['draw']>[1]) | null = null;
  for (const t of things) t.castShadow = false;
  /** which of its lamps are the ridge's, and whose post's */ const posts = (drawn.lamps ?? []).flatMap((l, i) => { const post = POSTS.findIndex((p) => l.at[1] > p.top - 2 && Math.hypot(l.at[0] - p.x - .7, l.at[2] - p.z) < .1); return post < 0 ? [] : [{ i, post, l }]; });
  return {
    ...drawn, zone, ground: { ...drawn.ground, solids: [...drawn.ground?.solids ?? [], ...bodies(), ...rimsOf(), ...upperRopes(), ...ridgeSolids(), ...ridgeRims(), ...riggersSolids(), ...riggersRims()], softs: [...softsOf(), ...ridgeSofts()] }, things: wind && sail && kites && high ? [wind.group, sail.group, kites.group, high.group, ...things] : [], draw(dt) { wind?.draw(dt); kites?.draw(dt); high?.draw(dt); set?.draw(dt); sail?.draw(dt, flier?.() ?? null); }, end: () => { wind?.end(); sail?.end(); kites?.end(); high?.end(); },
    burns(tint) { for (const { i, post, l: { colour: [r, g, b], power } } of posts) { const k = power * (high?.level(post) ?? 1); tint(i, r * k, g * k, b * k); } },
    begin(game) { const stops = blows(game.fight.place as unknown as Takes), { fight, hero: { catches } } = game; catches.grips('riggers', ROPES); flier = () => { for (const f of fight.foes) if (f.mind instanceof SixOClock && f.alive) return { six: f.mind, pos: f.pos, facing: f.facing }; return null; }; return { stop: () => { flier = null; catches.loose('riggers'); stops(); } }; },
  };
}
