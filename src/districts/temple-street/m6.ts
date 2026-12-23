// Mission 6 opens this street: whoever has not come so far has nothing to look for here, and its robbers would be too strong for him.
import type { Card } from '../../zone/city/district';

export const after: Card['after'] = { mission: 'm6', card: { open: true } };
