import type { Find } from '../../src/life/flat';

/** things to find that nobody has written yet: for the tests and the test page alone */
const f = (name: string, on: Find['on'], shape: Find['shape'], size: Find['size'], hue: string): [string, Find] => [`test-${name.toLowerCase().replaceAll(' ', '-')}`, { name, says: '', on, shape, size, hue }];
export const TEST_FINDS: Record<string, Find> = Object.fromEntries([
  f('Tram ticket', 'shelf', 'card', [0.2, 0.12, 0.02], '#d9c79a'), f('Brass bell', 'shelf', 'cone', [0.25, 0.3, 0.25], '#c99a3a'), f('Opera poster', 'wall', 'card', [0.7, 0.9, 0.02], '#b8402f'),
  f('Glass float', 'shelf', 'ball', [0.3, 0.3, 0.3], '#4f9a8c'), f('Kite', 'wall', 'card', [0.9, 0.8, 0.05], '#2f6f9f'), f('Temple drum', 'floor', 'rod', [0.7, 0.9, 0.7], '#8a2f24'),
  f('Radio', 'shelf', 'box', [0.35, 0.22, 0.15], '#3b4a45'), f('Street sign', 'wall', 'box', [0.85, 0.3, 0.05], '#2c7a57'), f('Tea tin', 'shelf', 'rod', [0.12, 0.18, 0.12], '#c2552d'),
  f('Barber pole', 'floor', 'rod', [0.3, 1.6, 0.3], '#d8d3c8'), f('Lion head', 'floor', 'ball', [0.8, 0.8, 0.8], '#d8742f'), f('Paper fan', 'wall', 'card', [0.6, 0.4, 0.03], '#e4d6b0'),
]);
