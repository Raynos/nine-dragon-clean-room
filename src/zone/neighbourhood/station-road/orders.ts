import type { Lane } from '../lanes';
import { board, punch, PUNCH, slip } from './jobs';
import { stops } from './stops';
import { answer, stub, STUB } from './stub';

export default {
  name: 'Station Road', stops, work: [stub,board,slip,punch], scene: () => import('./scene'),
  clues: [
    { at: 'hatch', word: 'Check the supper tin', read: (life, hour) => {
      const end = life.read(STUB);
      if (end?.result !== 'won') return;
      if (end.choice === 'punch') return 'Two punched crescents. The seats beside the window are reserved for the clinic. A runner takes the evening programme down Hum Stair.';
      return hour >= 20 && hour < 21
        ? 'Lap divides the cake. The third slice has already gone. Somebody has brought two mandarins instead.'
        : 'A clean tin drying on its side. At six past eight this evening the waiting hatch becomes a supper table.';
    } },
    { at: 'hook', word: 'Follow the punch marks', read: life => life.read(PUNCH)?.result ? undefined
      : 'Three punches rise up the wall like a ladder. Look up over the end of the name sign. A hook gleams on the lip of the station roof.' },
    { at: 'seats', word: 'Check the waiting list', read: life => {
      const { tower } = answer(life);
      if(tower==='table')return '“Keep the original here. Yuen’s new table takes the copy.” Kai rings two empty squares on the chart.';
      if(tower==='shelf')return '“Saan left the tags. We can collect the whole lot upstairs.” Two empty loops under the board.';
    } },
    { at: 'stair', word: 'Trace the punched steps', read: life => answer(life).family==='punch'
      ? 'Two crescents. The through fare. Down past the foot of the stair, take the steel walk north to the two needles on the umbrella landing.' : undefined },
    { at: 'reply', word: 'Read the late programme', read: life => {
      const { family } = answer(life);
      if(family==='hatch')return 'The radio comes on. “To our pastry cook and the man with the pasting brush. A table for two until twelve past.” Someone in the next shop whistles.';
      if(family==='punch')return 'Three crumbs are folded into the programme. A red loop marks tonight’s item. “Six minutes for the people on opposite shifts.”';
    } },
  ],
} satisfies Lane;
