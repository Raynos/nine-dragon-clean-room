import hours from '../../../../story/city-hours.json';
import { settledBy } from '../../city/district';
import type { Lane } from '../lanes';
import { stops } from './stops';
import { work } from './workshop';

export default {
  name: 'The New Tower', stops, work,
  open: () => settledBy().includes(hours.rent),
  scene: () => import('./scene'),
} satisfies Lane;
