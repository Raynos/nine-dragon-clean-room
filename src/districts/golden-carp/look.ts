// The Golden Carp as the city calls it when he comes near: what stands still is in shapes.ts, the swinging in sway.ts, Kwok in src/zone/open/kwok.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { cable, parts, swinging } from './sway';
import { city, NET } from './where';
import { zone } from './zone';

export async function load({ phone = false }: Partial<Asked> = {}): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), a = city(NET.x0, NET.y - .1, NET.z0), b = city(NET.x1, NET.y, NET.z1);
  return {
    ...drawn, zone, ground: { ...drawn.ground, solids: drawn.ground?.solids ?? [], softs: [{ id: 'golden-carp-net', kind: 'net', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, hx: (b.x - a.x) / 2, hy: (b.y - a.y) / 2, hz: (b.z - a.z) / 2 }] },
    // (wound tight again, a winch does nothing to the house)
    shows(name, how) { if (cable(name) < 0) return false; if (how === 'on') parts(); return true; },
    begin: swinging,
  };
}
