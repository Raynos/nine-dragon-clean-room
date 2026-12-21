import type { Vec } from '../../core/hook';

export interface Home extends Vec {
  id: string;
  /** The long axis of this stretch of clear paving. */
  along: 'x' | 'z';
  face: number;
  coat: 'ginger' | 'soot' | 'silver' | 'calico';
}

// Physical world heights, including the shop floors below the Square.
export const HOMES: readonly Home[] = [
  { id: 'covered-road', x: -100.68, y: 250, z: -30.28, along: 'x', face: -1.04, coat: 'ginger' },
  { id: 'concourse', x: 20, y: 255, z: 36.86, along: 'x', face: -1.3, coat: 'soot' },
  { id: 'food-deck', x: -17.1, y: 248, z: 32.5, along: 'z', face: 0.52, coat: 'calico' },
  { id: 'workshop', x: 4.91, y: 240, z: 93.2, along: 'z', face: -2.45, coat: 'silver' },
  { id: 'noodle-court', x: 36.7, y: 220, z: 2.1, along: 'x', face: 1.24, coat: 'ginger' },
  { id: 'repair-stair', x: -15.8, y: 206, z: 16.6, along: 'x', face: -0.74, coat: 'soot' },
];
