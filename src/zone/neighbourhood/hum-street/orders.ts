import cityHours from '../../../../story/city-hours.json';
import { settledBy } from '../../city/district';
import type { Lane } from '../lanes';
import { blades, net } from './jobs';
import { stops } from './stops';
import { FAN, voice } from './voice';

export default {
  name: 'Hum Street', stops, work: [voice, blades, net], scene: () => import('./scene'),
  open: () => settledBy().includes(cityHours.rent),
  clues: [
    { at: 'speaker', word: 'Rest a hand on the grille', read: life => {
      const answer = life.read(FAN)?.choice;
      return answer === 'bench' ? '“Two short. Now the hook.” A dozen hands tap the answer. The curled stitch turns blue at the rinse gate.'
        : answer === 'private' ? 'Quiet here. The two needles beside the bench answer each other below your hand. Ask for the quiet way at the Night Market dye counter.'
          : 'Two quick knocks and a long one from below. A small set at the far left of the radio counter answers without a light.';
    } },
  ],
} satisfies Lane;
