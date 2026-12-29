// The caller on a return recognises what the visitor already saw. Repairs have
// their own first line, the old cause remains visible when the gear comes back.
import type { StreetResult } from '../street-life';
import type { PublicCause } from './sites';

export type Word = [string,string];
interface Memory {
  another: Record<StreetResult,string>;
  after: Record<Exclude<StreetResult,'won'>,[string,string,string]>;
}
const porters: Memory = {
  another: {
    won:'“It was her key that woke her. It rattled all the way back up.”',
    lost:'“Only the seven came out straight. He did the two with the chalk in his teeth.”',
    left:'“Somebody still comes down with seed every morning.”',
  },
  after:{
    lost:['Try the blue-bound key','They put the key on a blue loop. The old boards are on the bench for kindling.','“Keep the one with the two. She wants it over the door.”'],
    left:['Lift the dry blanket','A blue blanket under the cage. The porter has room for one bed under the stair now.','“The bird stays where it can see her. Pull the cloth down when it rains.”'],
  },
};
const rope: Memory = {
  another: {
    won:'“We saved a short length for the parcels. That hitch still holds wet.”',
    lost:'“The chalk washed off the end by the rail. It was a two, I saw it go on.”',
    left:'“Pull the strap at the rail. A loose end catches the lift when it comes.”',
  },
  after:{
    lost:['Check the salvaged boards','The long ends are for the parcel shelf. A blue tie marks the piece she wants back.','“Keep the saw away from that number. Seventy-two was home.”'],
    left:['Check the covered bed rope','Dry blue cloth under the cage, with a lift knot small enough to clear the rail.','“That last little loop is for the seed cup.”'],
  },
};
const stories: Record<PublicCause,Memory> = {
  'on-the-cart':porters,
  'one-tap':{
    another:{
      won:'“Red for the high stair. Blue for the low. Lift together or you wet your feet.”',
      lost:'“One ring for the chain. One ring for the key they never gave us.”',
      left:'The single bucket is wearing a groove on one side. The other side still smells of fresh paint.',
    },
    after:{
      lost:['Feel the broken shackle','The cut end has a red binding. Both tins are full, all the way up here.','“The little one took the keyhole for a whistle.”'],
      left:['Balance the second draw','Two tins again. The patch on the green one holds, even tipping it uphill.','“We let the children scrub off the old line.”'],
    },
  },
  'last-boat-up':{
    another:{
      won:'“Take the soup first. The noodles swell while we talk.”',
      lost:'“That heavy one has a bell inside. Give it a shake and you can hear which house it was.”',
      left:'“Rung three is gone. Count from either end.”',
    },
    after:{
      lost:['Fan the baggage tags','Six names in six different hands. The bell has gone back to its family.','“All the names came home. Nobody wanted the cases.”'],
      left:['Test the red rung','One new rung and two red lashings. Even the painter can bring his pots down now.','“He stamped on that rung until both sandals were red.”'],
    },
  },
  'lamp-line':{
    another:{
      won:'“He nosed the last door open himself. The only one who knew the latch.”',
      lost:'Two white cuts in the paint. They turned back here to fetch another light.',
      left:'“Hold the cloth by the corners. There’s soot on both sides.”',
    },
    after:{
      lost:['Try the search lamp','A green knot on the rejoined lamp. Two searchers carried it back up from the last mark.','“That dark line in the glass still cuts the beam in two.”'],
      left:['Count the spent tins','Four cold stubs in their tins. One clean light for the next crew.','“Those little black ends are just right for writing on glass.”'],
    },
  },
  'the-knot':{
    another:{
      won:'“Two hands for each rope. We taught the last family to tie their own.”',
      lost:'A twist of red fibre is caught in the fourth hook. Someone has oiled all four.',
      left:'“The left jamb is high enough. Mind your forehead on the right.”',
    },
    after:{
      lost:['Feel the new beam','Four empty hooks above one green beam. Its twin has gone to the new lodging.','“They asked for a longer one so two families could hang doors.”'],
      left:['Check the straight edge','The plumb line meets the last cut. The new entrance stands level.','“That pale knot is the height of their little one.”'],
    },
  },
  payday:{
    another:{
      won:'“Mind the button. One bowl of rice if there’s a crest on the back.”',
      lost:'“An extra zero. The paste was still wet when the first man paid.”',
      left:'“Those last three stitches are the turns after the cage.”',
    },
    after:{
      lost:['Lift the corrected slip','One blue stroke through the extra zero. A thumb has lifted the paste for comparison.','“There’s still a copy of the old price on the back.”'],
      left:['Trace the loose thread','The bridge route is out of the lining. Only green tacking remains.','“Cloth remembers the holes, even when the thread is gone.”'],
    },
  },
  runaway:{
    another:{
      won:'“The line points down the roof. If it swings round, fetch the laundry in.”',
      lost:'“The short rope cut the other as it went.”',
      left:'“A porter found this tag in the pine needles. The wheel was twice his weight.”',
    },
    after:{
      lost:['Test the mast marker','A gold marker above the two cut ends. It answers the one the keepers raised.','“You can still see it when the white roofs vanish.”'],
      left:['Tug the sling receipt','The pine crew sent up a copy of the sling. Two turns carry the weight of the hub.','“The dark patch on the lower strap is pine sap.”'],
    },
  },
  blackout:{
    another:{
      won:'“Nobody eats alone on the scales. Hold that bowl for the next porter.”',
      lost:'“My hand on the left, his on the right. We never swapped.”',
      left:'“A ticket on every hook. Seven borrowed lights.”',
    },
    after:{
      lost:['Test the spare feed ticket','The spare feed holds. Two green straps tie the last hand-carried parcel.','“The handprints stay. Let the next foreman count them.”'],
      left:['Count the returned lamps','Seven little lamps in a row. The stallholders are back to selling after dark.','“Every other one is amber so you can count them from the rail.”'],
    },
  },
};
const freight: Memory = {
  another:{
    won:'“We used to bang the drum for soup. The cook comes up with the freight now.”',
    lost:'“The higher the gallery, the tighter you hold the other end.”',
    left:'“We borrowed one from every family above the drum.”',
  },
  after:{
    lost:['Turn the spare contact','The hall drum takes the load again. The porters bound their handprints in green.','“Go on. A single finger turns it now.”'],
    left:['Test the return reel','Seven hook lamps from the gallery. The day porter signed them in beside the drum.','“We took the last one from the dry goods door.”'],
  },
};

export function answer(id:PublicCause, result:StreetResult, fixed:boolean, hall:boolean, road:boolean,
  [word,words]: Word): [string,string,string] {
  const memory=hall?freight:road?rope:stories[id];
  return result!=='won' && fixed ? memory.after[result] : [word,words,memory.another[result]];
}
