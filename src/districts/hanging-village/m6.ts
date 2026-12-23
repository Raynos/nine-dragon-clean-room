// Mission 6 puts this district on the station's list: whoever has not finished it finds no stop of that name, and the village shut.
import type { Card } from '../../zone/city/district';

export const after: Card['after'] = { mission: 'm6', card: { open: true } };
