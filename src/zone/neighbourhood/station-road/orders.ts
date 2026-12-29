import type { Lane } from '../lanes';
import { stops } from './stops';
import { stub, STUB } from './stub';

export default {
  name: 'Station Road', stops, work: [stub], scene: () => import('./scene'),
  clues: [
    { at: 'hatch', word: 'Check the supper tin', read: (life, hour) => {
      const end = life.read(STUB);
      if (end?.result !== 'won') return;
      if (end.choice === 'punch') return 'Two punched crescents. The seats beside the window are reserved for the clinic. A runner takes the evening programme down Hum Stair.';
      return hour >= 20 && hour < 21
        ? 'Lap divides the cake. The third slice has already gone. Somebody has brought two mandarins instead.'
        : 'A clean tin drying on its side. At six past eight this evening the waiting hatch becomes a supper table.';
    } },
  ],
} satisfies Lane;
