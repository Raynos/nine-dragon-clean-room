import { stops } from '../../../districts/meal-rail/site';
import type { Lane } from '../lanes';
import type { Work } from '../work';

export const BOWL = 'tale/well/bowl', BALANCE = 'job/well/spoon', TILE = 'secret/well/old-plan';

export const bowl: Work = {
  id: BOWL, name: 'The Bowl That Came Back Full', kind: 'side', first: 'order',
  turns: {
    order: {
      at: 'cook', word: 'One extra bowl',
      hint: 'Six suppers went out. Five empty bowls and one hot one came back. Wing taps the chipped rim. “No one turns down my broth.”',
      acts: [{ label: 'Follow the full bowl', note: 'Work the brake under the big lantern.', next: 'brake', load: 'hot', who: 'meal-siu' }],
    },
    brake: {
      at: 'brake', word: 'Set the brake', direct: true, hold: .66,
      hint: 'Hold the striped brake under the big lantern. The pawl catches the load for you.',
      acts: [{ label: 'Lock', next: 'inspect', load: 'latched', reply: 'A spoon is dripping over the south rail. Look down.' }],
    },
    inspect: {
      at: 'treadle', word: 'Check the latch', hint: 'A slip is tied inside the lid. “Let them sleep.” The cable twitches each time the spoon taps the iron below.',
      acts: [{ label: 'Follow the spoon', note: 'Back towards the kitchen. Take the brass-edged stair down outside the rail.', next: 'pin' }],
    },
    pin: {
      at: 'bearing', word: 'Turn the bearing', manual: true,
      hint: 'Take the outside stair by the kitchen. Under the lantern, turn the wheel until its brass slot lines up with the pin.',
      acts: [{ label: 'Seat the pin', next: 'listen', load: 'quiet', reply: 'The groove holds. Six short tugs from the east shutter.' }],
    },
    listen: {
      at: 'vent', word: 'Read the shift tags', hint: 'Six pairs of work shoes, all still wet. A hand slips a strip of felt through the vent. “We came off the night shift an hour ago.”',
      acts: [{ label: 'Try the felt', note: 'Test the return from inside the vine shelter.', next: 'felt', load: 'patch', who: 'meal-long' }],
    },
    felt: {
      at: 'bedside', word: 'Muffle the bell', direct: true, hold: .52, hint: 'Fit the felt inside the vine shelter beyond the eastern pier.',
      acts: [{ label: 'Fit', next: 'choose', load: 'proof', reply: 'The bell is silent. Long offers a spare bunk in the back room.' }],
    },
    choose: {
      at: 'brake', word: 'Set the meal line',
      hint: 'Siu can raise the cable, or keep the low run and move six beds behind the insulated wall. Both ways get supper through.',
      acts: [
        { label: 'Raise the return', note: 'Keep the sleepers here. Open the dry high hatch. No passenger service.', choice: 'felt', reply: 'The new high line runs quietly on felt. The sleepers stay.' },
        { label: 'Eat together', note: 'Set out the common bench and open the low cradle to riders. Move the night shift behind the wall.', choice: 'meal', reply: 'Six beds move indoors. A bench opens under the lantern.' },
      ],
    },
  },
};

export const balance: Work = {
  id: BALANCE, kind: 'job', name: 'A Spoon for the Crossing', requires: BOWL, again: 480, first: 'weigh',
  turns: {
    weigh: {
      at: 'plate', word: 'Two unequal loads',
      hint: 'Wing has a parcel of dry spoons and one deep bowl. A stamped spoon hangs above the scale for the first steady run.',
      acts: [{ label: 'Take the light end', next: 'level', load: 'spoons', who: 'meal-wing' }],
    },
    level: {
      at: 'treadle', word: 'Balance the line', manual: true,
      hint: 'At the foot brake, slide the smaller load out until the pointer rests on the double stripe.',
      acts: [{ label: 'Latch it', next: 'catch', load: 'level', reply: 'The pointer holds. Collect both at the east hatch.' }],
    },
    catch: {
      at: 'vent', word: 'Unhook the load', hint: 'Unhook the two bundles at the louvred shutter.',
      manual: true, hold: .36,
      acts: [{ label: 'Unhook', choice: 'spoon', reply: 'Not a drop spilt. The stamped spoon rides on your carrier.' }],
    },
  },
};

const plan: Work = {
  id: TILE, kind: 'secret', name: 'The Third Chip', first: 'staple',
  turns: {
    staple: {
      at: 'chair', word: 'Turn the broken rim',
      hint: 'Two staples cross a chip shaped like a stair. On the underside, someone scratched a wheel and three short lines.',
      acts: [{ label: 'Take a rubbing', next: 'tile', load: 'rubbing' }],
    },
    tile: {
      at: 'tile', word: 'Fit the rubbing', hint: 'A broken tile below the stair has five raised bars. The third is loose. A draught comes through the joint.',
      acts: [
        { label: 'Turn the outer bars', tryAgain: 'Both are mortared in. Only the middle one moves.' },
        { label: 'Turn the third bar', choice: 'toll', reply: 'An old plan points across The Well to the west toll box.' },
      ],
    },
  },
};

export default {
  name: 'Meal Rail · The Well', stops, work: [bowl, balance, plan],
  clues: [
    { at: 'east', word: 'Count the tags', read: (life, hour) => {
      const choice = life.read(BOWL)?.choice;
      if (!choice) return 'Five crossed slips and one clean. Try the cook west of the big lantern.';
      if (hour < 5 || hour >= 21) return choice === 'felt' ? 'Long left a dry towel at the high hatch. Listen for the wooden runners.' : 'Six stools from Kitchen Line. The last one is for the night porter.';
      return choice === 'felt' ? 'Quiet side. The folded felt came from Kitchen Line.' : 'The work shoes have gone. Six clean bowls dry on the new bench.';
    } },
    { at: 'sling', word: 'Read the tally', read: (life) => life.read(TILE)?.choice
      ? 'The old toll box sits on the western lip of The Well, level with the meal bridge.'
      : 'Someone marked the third tile. The matching chip is on a bowl by the chair upstairs.' },
    { at: 'brake', word: 'Check the order book', read: (life) => {
      const s = life.read(BOWL);
      if (!s) return 'The striped flag caught another hot supper. Take the rim to Wing at the west counter.';
      if (!s.result) return undefined;
      return s.choice === 'felt' ? 'Quiet run. Follow the felt ties under the dry hatch.' : 'Meals together. Board the empty carrier east of this brake.';
    } },
  ],
} satisfies Lane;
