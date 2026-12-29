import cityHours from '../../../../story/city-hours.json';
import { settledBy } from '../../city/district';
import type { Lane } from '../lanes';
import { stops } from './places';
import { CHAIR, SHEET, bell, chair, eye, round, sheet } from './work';

export default {
  name: 'White Wards', stops, work: [chair, sheet, round, bell, eye], scene: () => import('./scene'),
  open: () => settledBy().includes(cityHours.rent),
  clues: [
    { at: 'patient', word: 'Wait by sixty-two', read: (life, h) => {
      const a = life.read(CHAIR)?.choice;
      if (!a) return;
      if (h >= 22 || h < 6) return 'Even the runner has gone home. Someone has tucked her red sleeve under the blanket so the morning shift will find it.';
      return a === 'return' ? '“I send it down with a thumbprint. My boy puts his beside it and sends it back. Here. See how big he is?”'
        : '“My boy insists on trying every seat on the way down. He thinks a seat on a stair is a new invention.”';
    } },
    { at: 'steams', word: 'Feel the linen', read: life => life.read(SHEET)?.result
      ? 'The seam has gone flat. A finger follows two little stitches to the long one. “Tip has learnt to do the corner.”' : undefined },
  ],
} satisfies Lane;
