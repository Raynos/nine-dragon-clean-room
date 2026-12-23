// Mission 6 opens the row: from then on its stop is on the map, with the map's own warning that its people are of level 19 and 20.
import type { Card } from '../../zone/city/district';

export const after: Card['after'] = { mission: 'm6', card: { open: true } };
