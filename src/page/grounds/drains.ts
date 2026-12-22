// The drains' plain ground (src/drains): dark tunnels with bad air in them, and a shaft. pages/drains has the lamp for it.
import { buildDrains } from '../../drains/ground';
import type { Ground } from '../ground';

export const grounds: Ground[] = [{ id: 'drains', name: 'Drains and a deep shaft', make: buildDrains }];
