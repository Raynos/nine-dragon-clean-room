import { workAtFive } from '../neighbourhood/engine-row/hands';
import type { Part } from '../open';

// The city-wide quest book has its own lifetime. Only the occupied district
// reads the gust and accepts hands on the sight, screw and tray.
export default {
  id: 'breath', places: ['engine-row'], begin: workAtFive,
} satisfies Part;
