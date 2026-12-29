import { stops } from '../../../districts/engine-watch/site';
import type { Lane } from '../lanes';
import type { Work } from '../work';

export const RELAY = 'job/engine/pressure', CLASP = 'secret/engine/clasp';

export const relay: Work = {
  id: RELAY, kind: 'job', name: 'The Whistle Post', again: 480, first: 'slip',
  turns: {
    slip: {
      at: 'bench', word: 'Read the stoker’s slip', manual: true,
      hint: 'Luk has signed the vent key over to the next hand. “The glove parcel needs a pressure mark before it travels west.”',
      acts: [{ label: 'Take the key', next: 'vent', load: 'key', who: 'watch-luk' }],
      later: [{
        hint: 'Tin has tied a pressure card to the empty oil tin. “Wind it back east for me. Luk left you the vent key.”',
        acts: [{ label: 'Take the key', next: 'vent', load: 'key', who: 'watch-tin' }],
      }],
    },
    vent: {
      at: 'vent', word: 'Turn the guarded vent', manual: true, hold: .56,
      hint: 'Stand on the scorched mat. Turn the shutter beside the gloves. Count the brass tabs when the whistle lifts them.',
      acts: [{ label: 'Test the whistle', next: 'stamp', load: 'reading' }],
    },
    stamp: {
      at: 'east', word: 'Stamp the card', manual: true,
      hint: 'Set the east drum to the number of raised tabs in the room. Move between the three brass plates, then stamp the card.',
      acts: [{ label: 'Send the gloves', next: 'receive', load: 'gloves' }],
      later: [{ at: 'west',
        hint: 'At the west drum, match the raised tabs by standing on the right plate. Stamp the card to return the tin.',
        acts: [{ label: 'Return the tin', next: 'receive', load: 'tin' }],
      }],
    },
    receive: {
      at: 'west', word: 'Lift the catch', manual: true, hold: .39,
      hint: 'Walk west past the tea shade. Unhook the glove parcel when the rope has paid out beside the drum.',
      acts: [{ label: 'Lift the catch', choice: 'gloves', reply: 'Kwai signs for the gloves. “Yours is under the spare sheave. Take the lit stair down and turn right.”' }],
      later: [{ at: 'east', hint: 'Through the watch, past the open door, to the east drum. Wait for the tin to come down.',
        acts: [{ label: 'Lift the catch', choice: 'tin', reply: 'Luk folds the card into his cuff. The oil tin is back on the east hook.' }],
      }],
    },
  },
};

export const clasp: Work = {
  id: CLASP, kind: 'secret', name: 'Five Copper Vanes', requires: RELAY, first: 'pin',
  turns: {
    pin: {
      at: 'clasp', word: 'Under the spare sheave', manual: true,
      hint: 'Five curls of copper on a little clasp. The back is scratched with a line for every trip up the stair.',
      acts: [{ label: 'Pin it to the brim', choice: 'copper', reply: 'The copper vanes catch the light. The white stair noses lead back up to the watch.' }],
    },
  },
};

export default {
  name: 'Roof Watch · Engine Row', stops, work: [relay, clasp],
  clues: [
    { at: 'tea', word: 'Read the rings', read: life => {
      const trip = life.read(RELAY);
      if (!trip) return 'Three dark cups, one pale lid. A signed key waits on the stoker’s bench through the open door.';
      if (trip.result && !life.read(CLASP)) return 'A copper curl under the spare sheave. Take the outside stair by the west drum, then turn right.';
      return trip.result ? 'The watch puts another cup out for you.' : 'The fingers of a work glove make good taps on a brass drum.';
    } },
  ],
} satisfies Lane;
