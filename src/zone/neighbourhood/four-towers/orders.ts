import cityHours from '../../../../story/city-hours.json';
import { settledBy } from '../../city/district';
import type { Lane } from '../lanes';
import { evening, lids, LIDS, trolley, WHEELS } from './jobs';
import { minute, MINUTE } from './minute';
import { hasPass } from './pass';
import { glass, whisper, ECHO } from './secrets';
import { stops } from './stops';

export const towerHours = () => settledBy().includes(cityHours.rent);

export default {
  name: 'The Four Towers', stops, scene: () => import('./scene'), open: towerHours,
  work: [minute, lids, trolley, whisper, glass],
  clues: [
    { at: 'turn', word: 'Check the brass strip', read: life => hasPass(life)
      ? 'The kitchen pass covers the brass strip both ways, every shift. Swing a weapon or leave the strip and the house guards can stop you.' : undefined },
    { at: 'return', word: 'Read the landing marks', read: life => life.read(MINUTE)?.choice !== 'pad' && hasPass(life)
      ? 'The first stair faces south. Keep between the brass tracks until you pass the hedge. The pass works both ways.' : undefined },
    { at: 'linen', word: 'Read the amended ticket', read: life => {
      const answer = life.read(MINUTE)?.choice;
      if (answer === 'table') return 'Pui has pencilled in a place for you. Back through the striped passage, over the apron bridge and right to the long table.';
      if (answer === 'pad') return 'Yau left you a lesson at the south landing by the pantry. Listen for the drip from the spout after the last brass tread.';
    } },
    { at: 'supper', word: 'Hear the supper talk', read: (life, hour) => {
      const answer = life.read(MINUTE)?.choice;
      if (answer === 'table') return hour >= 18 || hour < 2
        ? '“Bowl at the end for you. The last pot is on the road to White Wards.”' : 'Six pairs of chopsticks. A seventh lies on the end for whoever comes by.';
      if (answer === 'pad') return 'A pair of wheels glides by. Small knots of staff wait on the stairs between deliveries.';
    } },
    { at: 'rack', word: 'Read the brass name', read: life => life.read(LIDS)?.result
      ? 'PING. Thirty years on the stove. Every new hand hears her name before they hear the order.' : undefined },
    { at: 'lead', word: 'Read the door roster', read: (life, hour) => evening(hour) || (life.read(WHEELS) && !life.read(WHEELS)?.result)
      ? undefined : 'Empty trolleys leave from five until two in the morning. Two crossings, one guard. The spare cloth hangs at the public hatch.' },
    { at: 'whisper', word: 'Listen to the rail', read: life => {
      const word = life.read(ECHO)?.choice;
      if (word) return word === 'kept' ? 'Four spoons against four bowls. They’re still laughing over what the wind said.' : '“I’ve eaten,” the rail says again, much softer this time.';
    } },
    { at: 'stair', word: 'Read the laundry list', read: life => {
      const report = life.read('event/runaway');
      if (report && !report.result) return 'The roof keepers have left their sheets. Follow the howling mast to the forecourt by the basin.';
      if (report?.result === 'won') return 'One upright blade. A corner cut from the spare white sheet for its flag.';
      if (report?.result === 'left') return report.repaired ? 'The spare white sheet holds the broken hub beside the pine.' :
        'Leave the spare sheet for the gardeners. They’ll need a sling for the hub in the morning.';
      if (report?.result) return report.repaired ? 'Two white strips cut from the old sheet for the keeper’s marker.' : 'A bandage made of ballroom linen for a keeper’s scraped hands.';
      return 'The thin sheets go up to the Mill Roofs. Look for the reel where the water carriers get off.';
    } },
  ],
} satisfies Lane;
