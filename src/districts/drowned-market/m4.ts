// Mission 4 opens this district: whoever has not met Madam Rain yet finds it shut, and is fetched back even if he falls in from above.
import type { Card } from '../../zone/city/district';

export const after: Card['after'] = { mission: 'm4', card: { open: true } };
