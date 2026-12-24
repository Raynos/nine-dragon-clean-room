// The three turns below the wards as the city calls them when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts; here is what steams and turns.
import { bakeNoise } from '../../look/noise';
import { steamMesh } from '../../look/parts/steam';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { poles } from './poles';
import { things } from './props';
import { AT, STEAMS, on } from './where';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const [{ prints: _, ...drawn }, put] = await Promise.all([shapesOf(card.id, { phone }), things()]), { lamps = [] } = drawn, turning = poles();
  const steam = typeof document === 'undefined' ? null : steamMesh(STEAMS.filter((_q, i) => !phone || i % 2 === 0).map(([bay, x, y, z, wide]) => ({ at: on(bay, x, y, z), high: wide > .3 ? 2.6 : 1.1, wide, thick: wide > .3 ? .55 : .5 })), lamps, bakeNoise());
  return { ...drawn, at: AT, things: [...put, turning.mesh, ...(steam ? [steam.mesh] : [])], zone, draw(dt) { turning.draw(dt); if (steam) steam.time.value += dt; } };
}
