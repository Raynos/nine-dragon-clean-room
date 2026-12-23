// Mission 6 opens the letter walk: from then on its stop is on the map, and one goes round the north of the New Tower's foot from bridge to bridge.
import type { Card } from '../../zone/city/district';

export const after: Card['after'] = { mission: 'm6', card: { open: true } };
