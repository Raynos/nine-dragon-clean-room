// Lady Sung's street as the city calls it when he comes near (src/zone/city/district.ts): what stands is in shapes.ts, what lies about in tables.ts.
import { lines, strongest } from '../../look/light/lines';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { PLAN } from './plan';
import { stands } from './tables';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const [{ prints, look, ...rest }, put] = await Promise.all([shapesOf(card.id, { phone }), stands()]), damp = lines(strongest(rest.lamps, 12).map((l) => ({ ...l, power: l.power * 0.6, wide: 0.14 })));
  return { ...rest, look: { ...look, damp }, things: [...streetThings(PLAN, prints), ...put], zone };
}
