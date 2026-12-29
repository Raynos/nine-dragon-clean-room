import type { Asked, Looks } from '../../zone/city/district';
import { streetLook } from '../../zone/rooms/street/look';
import { houses } from './homes';
import { opens } from './plan';
import { receiving } from './gate';
import { receivingZone } from './inspections';

const ready = streetLook(receivingZone, houses);
// A first-frame prefetch can also ask for the nearest inactive card.
// Keep the empty response out of the cache when switching saves.
export async function load({ phone, done }: Asked = { phone: false }): Promise<Looks> {
  if (!(done?.(opens) ?? receiving.open)) return { solids: [], lamps: [], ground: { solids: [] }, end() {} };
  const look = await ready({ phone });
  return { ...look, end: look.end ?? (() => {}) };
}
