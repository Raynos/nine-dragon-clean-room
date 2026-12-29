import type { Lane } from '../lanes';
import { audience, AUDIENCE } from './audience';
import { fallen, open } from './conditions';
import { fitting, FIT, understudy, LINES } from './jobs';
import { programme, PROGRAMME } from './programme';
import { stops } from './stops';

export default {
  name:'Red Door', stops, open, scene:()=>import('./scene'),
  work:[audience, understudy, fitting, programme],
  clues:[
    { at:'rail', word:'Read the tie on the rail', read(life) {
      if (!fallen()) return;
      const result=life.read(AUDIENCE)?.choice;
      if (result==='lids') return 'A curl of green onion stuck to the brass. The three lids have a second set in the low kitchen by the paper moon.';
      if (result==='screen') return 'A spool of red thread on the tie. The other half is in the paint yard, holding up the kitchen screen.';
    } },
    { at:'wicket', word:'Try the punch line again', read(life,hour) {
      if(fallen()||!life.read(AUDIENCE)?.choice)return;
      if(hour<6||hour>=22)return 'A spoon left on the cutting board. A small note says the waiter will be back at six.';
      return life.read(AUDIENCE)?.choice==='lids'?'A lid rocks. Two voices up the wall shout “Open your spoon!”':
        '“Waiter!” A laugh runs down the stair before the rain has even got into the soup.';
    } },
    { at:'trunk', word:'Read the note on the lid', read(life) {
      if(!life.read(PROGRAMME)?.result)return;
      return life.read(LINES)?.result ? 'Someone has left one bedroom slipper behind. The new boy’s name is on the sole, backwards.' :
        'The names of the cast face into the tin. A smudge of wet blue leads to Po’s pots over the way.';
    } },
    { at:'case', word:'Trace the brush marks', read(life) {
      if(life.read(FIT)&&!life.read(FIT)?.result)return;
      const paper=life.read(PROGRAMME);
      if(!paper)return 'Two small rings in the paint. Stand at the east rail by the case and look up through both holes.';
      if(!paper.result)return fallen()?'A trunk scratched below a tree. Try the grove in the low paint yard.':
        'A cage hangs below two long marks. Go down the stair below Red Door. Count the two long streets. Stop at the bars.';
    } },
  ],
} satisfies Lane;
