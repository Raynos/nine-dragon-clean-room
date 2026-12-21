// The main line of the first slice, levels 1 to 6: from the covered road to the night the lift sticks. What each
// quest is for is in project/archive/v2/QUESTS.md; here is what happens, step by step.
import type { Quest } from './types';

// The box names what can be seen from where it is given, or what the last line pointed at: strangers with no marker on
// the screen go by it (tools/playtest/strangers.mjs). Boards in the streets carry the same words.

export const MAIN: readonly Quest[] = [
  {
    id: 'covered-road', name: 'The Covered Road', main: true, district: 'dragon-gate-square', level: 1, teaches: 'hook', xp: 70, coins: 10,
    steps: [
      { text: 'Walk in', goal: { do: 'scene', id: 'arrival', say: ['ma.morning', 'ma.walk'] } },
      { text: 'Follow the road to the big gate', goal: { do: 'go', at: 'dragon-gate-square:gate', near: 9 } },
      { text: 'Find the red stairs up to the rim', goal: { do: 'scene', id: 'dont-go-up-there', at: 'dragon-gate-square:first-scene', say: ['yeung.up-there', 'ling.new-here', 'ling.tease', 'yeung.stairs'] } },
      { text: 'Talk to the girl in the yellow coat', goal: { do: 'talk', to: 'ling', say: ['ling.who-for', 'courier.by-hand', 'ling.everyone', 'ling.hook'] } },
      { text: 'Throw your hook at the green mark', goal: { do: 'hook' } },
      {
        text: 'Ask Auntie Seven at the tea stall',
        goal: { do: 'talk', to: 'seven', say: ['seven.weather', 'seven.cup', { choose: [{ say: 'courier.level', then: ['seven.level'] }, { say: 'courier.maker', then: ['seven.half'] }] }, 'seven.office'] },
      },
      { text: 'See off the two boys at the tea stall', start: ['seven.company'], goal: { do: 'fight', den: 'dragon-gate-square:tea-yard', taunt: 'boy.tea' }, end: ['seven.first', 'seven.till'], xp: 90, coins: 45 },
      { text: 'See what Auntie Seven sells', goal: { do: 'shop', to: 'seven' } },
      {
        text: 'Go to the broken clock tower', cast: { ling: 'dragon-gate-square:clock-yard' },
        goal: { do: 'use', at: 'dragon-gate-square:clock-yard', verb: 'Read the note', read: 'Gone to look at a door. Through-Tower. Back by six. Ma' }, end: ['courier.gone', 'ling.train', 'ling.home'],
      },
    ],
  },
  {
    id: 'doors-that-stick', name: 'Doors That Stick', main: true, district: 'through-tower-station', level: 1, teaches: 'dodge', after: ['covered-road'], xp: 100, coins: 25,
    steps: [
      // on foot, under the running trains, with the tower in sight all the way: the first ride is quest 3's
      { text: 'Follow Train Street to the tower', cast: { yeung: 'eighteen-steps:stair-high', ling: 'eighteen-steps:stair-high-2' }, goal: { do: 'go', at: 'through-tower-station:station', near: 14 } },
      {
        text: 'Talk to the conductor in blue',
        goal: {
          do: 'talk', to: 'pang',
          say: ['pang.mind', 'pang.thinking', 'courier.ma-door', 'pang.quiet', 'pang.crowbar', 'pang.yard', { choose: [{ say: 'courier.ask', then: ['pang.distance'] }, { say: 'courier.many', then: ['pang.counted'] }] }],
        },
      },
      { text: 'Clear the Golden Carp Boys out of the Tower Yard', call: { say: 'boy.yard', m: 30 }, start: ['pang.step'], goal: { do: 'fight', den: 'through-tower-station:toll-yard', taunt: 'boy.toll' } },
      { text: 'Pick up the crowbar', goal: { do: 'use', at: 'through-tower-station:toll-yard', verb: 'Take the crowbar' }, gives: 'crowbar' },
      { text: 'Take the crowbar back to Conductor Pang, under the tracks', call: { say: 'pang.here', m: 28 }, goal: { do: 'talk', to: 'pang', say: ['pang.three', 'pang.frame', 'pang.lanterns'] }, takes: 'crowbar' },
    ],
  },
  {
    id: 'every-lantern-leans', name: 'Every Lantern Leans', main: true, district: 'west-market', level: 2, teaches: 'double jump', after: ['doors-that-stick'], xp: 130, coins: 35,
    steps: [
      { text: 'Take the train to West Market', close: { at: 'through-tower-station:platform', m: 17, text: 'Wait at the gap in the rail, under “West Market”' }, goal: { do: 'ride', line: 'monorail', to: 'west-market:station' } },
      {
        text: 'Find the lantern-maker down in the night market', call: { say: 'yee.calls', m: 34 }, gives: 'lantern',
        goal: {
          do: 'talk', to: 'yee',
          say: ['yee.row', { choose: [{ say: 'courier.straight', then: ['yee.kind', 'courier.lean'] }, { say: 'courier.lean' }] }, 'yee.same', 'yee.hung', 'yee.wind', 'yee.carry', 'yee.twice'],
        },
      },
      { text: 'Keep the lantern from the man with the pole', goal: { do: 'fight', den: 'west-market:rent-street', taunt: 'pole.rent' } },
      { text: 'Carry the lantern up Goldfish Steps, to the big goldfish', goal: { do: 'carry', to: 'west-market:quiet-height', verb: 'Hang the lantern' }, takes: 'lantern', end: ['courier.more'], flag: 'lantern-hung' },
      { text: 'Stay a minute by the goldfish', goal: { do: 'look', at: 'west-market:quiet-height', secs: 12 } },
      { text: 'Talk to Yee', cast: { yee: 'west-market:quiet-height' }, goal: { do: 'talk', to: 'yee', say: ['yee.not-old', 'yee.leave', 'yee.counting'] } },
    ],
  },
  {
    id: 'the-nineteenth-step', name: 'The Nineteenth Step', main: true, district: 'eighteen-steps', level: 3, teaches: 'sprint', after: ['every-lantern-leans'], xp: 200, coins: 45,
    steps: [
      { text: 'Take the train to Eighteen Steps', cast: { yee: 'west-market:heart' }, close: { at: 'west-market:station', m: 17, text: 'Wait at the gap in the rail, under “Trains”' }, goal: { do: 'ride', line: 'monorail', to: 'eighteen-steps:station' } },
      { text: 'Find the old man who counts the stairs', call: { say: 'yeung.aloud', m: 30 }, goal: { do: 'talk', to: 'yeung', say: ['yeung.count', 'yeung.nineteen', 'yeung.sixty', 'yeung.mine'] } },
      {
        text: 'Talk to Siu Ling',
        goal: { do: 'talk', to: 'ling', say: ['ling.believe', 'ling.glass', { choose: [{ say: 'courier.snap', then: ['ling.somebody'] }, { say: 'courier.know', then: ['ling.said'] }] }, 'ling.run'] },
      },
      { text: 'Race the Visors down the great stair', goal: { do: 'go', at: 'eighteen-steps:heart', near: 8, race: 'eighteen-steps:barber' } },
      { text: 'Keep the Visors off the glass strip', goal: { do: 'fight', den: 'eighteen-steps:heart', taunt: 'visor.no-crack' } },
      { text: 'Look at the glass strip', goal: { do: 'use', at: 'eighteen-steps:heart', verb: 'Look at the glass' }, end: ['courier.whole'] },
      { text: 'Tell Old Yeung', cast: { yeung: 'eighteen-steps:heart', ling: 'eighteen-steps:heart' }, goal: { do: 'talk', to: 'yeung', say: ['yeung.tomorrow', 'ling.well', 'yeung.walk'] } },
    ],
  },
  {
    id: 'weighing-the-kitchen', name: 'Weighing the Kitchen', main: true, district: 'taiping-ward', level: 4, teaches: 'glide', after: ['the-nineteenth-step'], xp: 300, coins: 60,
    steps: [
      { text: 'Go down the great stair, through the red gate', close: { at: 'taiping-ward:plank', m: 20, text: 'Get down to the big red pot: Mr. Ho’s kitchen' }, goal: { do: 'go', at: 'taiping-ward:heart', near: 14, leap: 'taiping-ward:plank' } },
      { text: 'Talk to Mr. Ho', goal: { do: 'talk', to: 'ho', say: ['ho.sit', 'ho.pork', 'ho.weighs', 'ho.chalk', 'ho.move', { choose: [{ say: 'courier.want', then: ['ho.pot'] }, { say: 'courier.where', then: ['ho.up'] }] }] } },
      { text: 'Drive the Painted Faces out of the court', goal: { do: 'fight', den: 'taiping-ward:heart', taunt: 'mask.closed' } },
      { text: 'Talk to Mr. Ho', goal: { do: 'talk', to: 'ho', say: ['ho.eat', 'ho.boots', 'ho.heavy'] } },
      { text: 'Read the chalk on the red door', goal: { do: 'use', at: 'taiping-ward:chalk-first', verb: 'Read the chalk', read: '208. Two beds, one stove' } },
      { text: 'Follow the chalk numbers down the street', goal: { do: 'use', at: 'taiping-ward:chalk-last', verb: 'Read the chalk', read: '19' }, end: ['courier.cot'] },
    ],
  },
  {
    id: 'rats-go-up', name: 'Rats Go Up', main: true, district: 'dragon-vein', level: 5, teaches: 'climb', after: ['weighing-the-kitchen'], xp: 330, coins: 75,
    steps: [
      {
        text: 'Follow the red pipe down and find the lineman',
        goal: { do: 'talk', to: 'chow', say: ['chow.rats', 'chow.agree', 'chow.valves', { choose: [{ say: 'courier.where-ma', then: ['chow.needle'] }, { say: 'courier.safe', then: ['chow.ask'] }] }] },
      },
      { text: 'Shut the first red wheel', goal: { do: 'use', at: 'dragon-vein:wheel-first', verb: 'Turn the wheel', hold: 1.5 }, end: ['chow.one'] },
      { text: 'Get the Visors away from the second red wheel', goal: { do: 'fight', den: 'dragon-vein:main-street' } },
      { text: 'Shut the second red wheel', goal: { do: 'use', at: 'dragon-vein:wheel-second', verb: 'Turn the wheel', hold: 1.5 }, end: ['chow.two', 'chow.man', 'chow.climb'] },
      { text: 'Climb the red pipe to the gas main', cast: { chow: 'dragon-vein:pipe-foot' }, goal: { do: 'height', as: 'dragon-vein:pipe-way' } },
      { text: 'Stop the Neon Hawk', goal: { do: 'fight', den: 'dragon-vein:pipe-top', taunt: 'hawk.nothing' }, end: ['hawk.paid', 'chow.rat'] },
    ],
  },
  {
    id: 'the-plumb-line', name: 'The Plumb Line', main: true, district: 'dragon-vein', level: 5, teaches: 'drop', after: ['rats-go-up'], xp: 220, coins: 60,
    steps: [
      { text: 'Drop down to the gauge yard', goal: { do: 'go', at: 'dragon-vein:heart', near: 10 } },
      { text: 'Deliver the parcel', goal: { do: 'talk', to: 'ma', say: ['ma.edge', 'courier.parcel', 'ma.guess'] } },
      { text: 'Hold the line', goal: { do: 'scene', id: 'plumb-line', at: 'dragon-vein:heart', say: ['ma.hold', 'ma.settle', 'ma.straight', 'ma.carries'] } },
      {
        text: 'Talk to Ma',
        goal: { do: 'talk', to: 'ma', say: [{ choose: [{ say: 'courier.bad', then: ['ma.paper'] }, { say: 'courier.surprised', then: ['ma.running'] }] }, 'ma.word', 'ma.once-more', 'courier.leans', 'ma.tell-me'] },
      },
    ],
  },
  {
    id: 'everyone-looks-up', name: 'Everyone Looks Up', main: true, alone: true, district: 'dragon-gate-square', level: 6, teaches: 'ride', after: ['the-plumb-line'], xp: 400, coins: 100,
    steps: [
      { text: 'Ride the steam up out of the Well', cast: { yeung: 'dragon-gate-square:tea-stall', ling: 'dragon-gate-square:tea-stall', pang: 'dragon-gate-square:far-rail' }, goal: { do: 'go', at: 'west-market:old-well', near: 9, up: 'dragon-vein:steam' } },
      { text: 'Take the train home to the square', goal: { do: 'ride', line: 'monorail', to: 'dragon-gate-square:station' }, end: ['pang.door'] },
      { text: 'Say hello to Auntie Seven', goal: { do: 'talk', to: 'seven', say: ['seven.less'] } },
      { text: 'Hang the line over the rim', goal: { do: 'use', at: 'dragon-gate-square:rail', verb: 'Hang the line' }, end: ['courier.throat'] },
      { text: 'Look up', goal: { do: 'scene', id: 'lift-sticks', at: 'dragon-gate-square:rail', say: ['seven.doesnt-stop', 'ma.please', 'pang.people'] } },
      { text: 'Talk to Old Yeung', goal: { do: 'talk', to: 'yeung', say: ['ling.right', 'yeung.wrong', 'seven.winch', 'courier.go', 'yeung.down-there', 'ling.come-back'] }, flag: 'lift-stuck' },
    ],
  },
];
