// Wind has one source. The forked streamer marks the real Kite Roofs column, which is
// already strong enough to carry an open umbrella from the safety net to the street.
import type { Vec } from '../../core/hook';
import { gustOf } from '../../districts/kite-roofs/air';
import { NET, STREET } from '../../districts/kite-roofs/where';
import jobs from '../parts/jobs';
import { streetLife } from '../street-life';
import { PATCH, status } from '../supply/ledger';
import { linesFor } from '../supply/timetable';
import type { Visit } from '../visit';

const lip = gustOf('lip');
export const redTail: Vec = { x:lip.x, y:NET, z:lip.z };
export const belowRace = (p: Vec): boolean => p.y >= NET-.35 && p.y < STREET-.8
  && p.x >= 161.6 && p.x <= 167.4 && p.z >= -178.4 && p.z <= -140;
export const inGust = (p: Vec): boolean => Math.hypot(p.x-lip.x,p.z-lip.z)<lip.r-.25 && p.y >= lip.y0-.1 && p.y < lip.y1;
export function returnWay(p: Vec, umbrella = true): string {
  if (!umbrella) return 'Follow the net south to the folding stair. I’ll wait up top for a rematch.';
  const aim = inGust(p) ? 'Here in the red streamers' : 'By the forked red tail to the '+(p.z>lip.z ? 'north' : 'south');
  return aim+', hold jump to open your umbrella. Drift back to the street for a rematch.';
}

/** Which sample Last Leaf can lay beside the shears. A handoff ticket can arrive before
 *  the cloth itself. Inspect the last delivery, never the order in the player's bag. */
export function sail(v: Visit): { patched: boolean; words: string } {
  const life = streetLife(v), engine = life.read('tale/engine-row/gaps');
  if (engine?.result === 'won') {
    if (engine.choice === 'edge') return { patched:true, words:'A loose sail on Engine Row. Feel that give? It leaves a longer hush between turns.' };
    if (engine.choice === 'pair') return { patched:true, words:'A balanced pair on Engine Row. The porters get a stronger, steadier draft.' };
  }
  if (life.read(PATCH)?.result === 'won') return { patched:true, words:'A clipped corner from the torn kite. Five stitches. You brought it back from Goodnight Bridge.' };
  const wind = status(life,linesFor('wind'),v.city.clock.now);
  if (wind.done === 'kite') return { patched:true, words:'Our clipped corner! The dry patch made it onto the kite at Goodnight Bridge.' };
  if (wind.done === 'awning') return { patched:false, words:'The cloth arrived wet. They stitched the corner into the shelter at Goodnight Bridge.' };
  if (wind.transit) return { patched:false, words:'The runner took our clipped corner. It’s still on the way to Goodnight Bridge.' };
  const { paid } = v.file.hero.get(jobs);
  if (Object.hasOwn(paid,'wheel-makers.sail')) return { patched:false, words:'Dry to the fold, like that sail you took down to the trial wheel.' };
  if (Object.hasOwn(paid,'sail-yard.thread')) return { patched:false, words:'Run a finger along the hem. Same fine thread you brought to the sail yard.' };
  return { patched:false, words:'' };
}
