// The main line of the first slice, levels 1 to 6: from the covered road to the night the lift sticks. What each
// quest is for is in docs/v2/QUESTS.md; here is what happens, step by step.
import type { Quest } from './types';

export const MAIN: readonly Quest[] = [
  {
    id: 'covered-road', name: 'The Covered Road', main: true, district: 'dragon-gate-square', level: 1, teaches: 'hook', xp: 70, coins: 10,
    steps: [
      { text: 'Walk in', goal: { do: 'scene', id: 'arrival', say: ['ma.morning', 'ma.walk'] } },
      { text: 'Follow the road into the square', goal: { do: 'go', at: 'dragon-gate-square:heart', near: 18 } },
      { text: 'Find the stairs up to the rim', goal: { do: 'scene', id: 'dont-go-up-there', at: 'dragon-gate-square:first-scene', say: ['yeung.up-there', 'ling.new-here', 'ling.tease', 'yeung.stairs'] } },
      { text: 'Talk to the girl', goal: { do: 'talk', to: 'ling', say: ['ling.who-for', 'courier.by-hand', 'ling.everyone', 'ling.hook'] } },
      { text: 'Throw your hook up to the roofs', goal: { do: 'hook' } },
      {
        text: 'Ask Auntie Seven about the engineer',
        goal: { do: 'talk', to: 'seven', say: ['seven.weather', 'seven.cup', { choose: [{ say: 'courier.level', then: ['seven.level'] }, { say: 'courier.maker', then: ['seven.half'] }] }, 'seven.office'] },
      },
      { text: 'See off the Golden Carp Boys', start: ['seven.company'], goal: { do: 'fight', den: 'dragon-gate-square:tea-yard', taunt: 'boy.tea' }, end: ['seven.first', 'seven.till'], xp: 90, coins: 45 },
      { text: 'See what Auntie Seven sells', goal: { do: 'shop', to: 'seven' } },
      {
        text: 'Go to the broken clock', cast: { ling: 'dragon-gate-square:clock-yard' },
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
        text: 'Talk to the conductor',
        goal: {
          do: 'talk', to: 'pang',
          say: ['pang.mind', 'pang.thinking', 'courier.ma-door', 'pang.quiet', 'pang.crowbar', 'pang.yard', { choose: [{ say: 'courier.ask', then: ['pang.distance'] }, { say: 'courier.many', then: ['pang.counted'] }] }],
        },
      },
      { text: 'Clear the Golden Carp Boys out of the tower yard', start: ['pang.step'], goal: { do: 'fight', den: 'through-tower-station:toll-yard', taunt: 'boy.toll' } },
      { text: 'Pick up the crowbar', goal: { do: 'use', at: 'through-tower-station:toll-yard', verb: 'Take the crowbar' }, gives: 'crowbar' },
      { text: 'Bring Conductor Pang his crowbar', goal: { do: 'talk', to: 'pang', say: ['pang.three', 'pang.frame', 'pang.lanterns'] }, takes: 'crowbar' },
    ],
  },
  {
    id: 'every-lantern-leans', name: 'Every Lantern Leans', main: true, district: 'west-market', level: 2, teaches: 'double jump', after: ['doors-that-stick'], xp: 130, coins: 35,
    steps: [
      { text: 'Take the train to West Market', goal: { do: 'ride', line: 'monorail', to: 'west-market:station' } },
      {
        text: 'Find the lantern-maker in the night market', gives: 'lantern',
        goal: {
          do: 'talk', to: 'yee',
          say: ['yee.row', { choose: [{ say: 'courier.straight', then: ['yee.kind', 'courier.lean'] }, { say: 'courier.lean' }] }, 'yee.same', 'yee.hung', 'yee.wind', 'yee.carry', 'yee.twice'],
        },
      },
      { text: 'Somebody wants the lantern. Keep it', goal: { do: 'fight', den: 'west-market:rent-street', taunt: 'pole.rent' } },
      { text: 'Carry the lantern up to Goldfish Steps', goal: { do: 'carry', to: 'west-market:quiet-height', verb: 'Hang the lantern' }, takes: 'lantern', end: ['courier.more'], flag: 'lantern-hung' },
      { text: 'Stay a minute', goal: { do: 'look', at: 'west-market:quiet-height', secs: 12 } },
      { text: 'Talk to Yee', cast: { yee: 'west-market:quiet-height' }, goal: { do: 'talk', to: 'yee', say: ['yee.not-old', 'yee.leave', 'yee.counting'] } },
    ],
  },
  {
    id: 'the-nineteenth-step', name: 'The Nineteenth Step', main: true, district: 'eighteen-steps', level: 3, teaches: 'sprint', after: ['every-lantern-leans'], xp: 200, coins: 45,
    steps: [
      { text: 'Take the train to Eighteen Steps', cast: { yee: 'west-market:heart' }, goal: { do: 'ride', line: 'monorail', to: 'eighteen-steps:station' } },
      { text: 'Find the man who counts stairs', goal: { do: 'talk', to: 'yeung', say: ['yeung.count', 'yeung.nineteen', 'yeung.sixty', 'yeung.mine'] } },
      {
        text: 'Talk to Siu Ling',
        goal: { do: 'talk', to: 'ling', say: ['ling.believe', 'ling.glass', { choose: [{ say: 'courier.snap', then: ['ling.somebody'] }, { say: 'courier.know', then: ['ling.said'] }] }, 'ling.run'] },
      },
      { text: 'Beat the Visors down to the long landing', goal: { do: 'go', at: 'eighteen-steps:heart', near: 8, race: 'eighteen-steps:barber' } },
      { text: 'Save the last strip', goal: { do: 'fight', den: 'eighteen-steps:heart', taunt: 'visor.no-crack' } },
      { text: 'Look at the glass', goal: { do: 'use', at: 'eighteen-steps:heart', verb: 'Look at the glass' }, end: ['courier.whole'] },
      { text: 'Tell Old Yeung', cast: { yeung: 'eighteen-steps:heart', ling: 'eighteen-steps:heart' }, goal: { do: 'talk', to: 'yeung', say: ['yeung.tomorrow', 'ling.well', 'yeung.walk'] } },
    ],
  },
  {
    id: 'weighing-the-kitchen', name: 'Weighing the Kitchen', main: true, district: 'taiping-ward', level: 4, teaches: 'glide', after: ['the-nineteenth-step'], xp: 300, coins: 60,
    steps: [
      { text: 'Glide down to Mr. Ho’s noodle court', goal: { do: 'go', at: 'taiping-ward:heart', near: 14, leap: 'taiping-ward:plank' } },
      { text: 'Talk to Mr. Ho', goal: { do: 'talk', to: 'ho', say: ['ho.sit', 'ho.pork', 'ho.weighs', 'ho.chalk', 'ho.move', { choose: [{ say: 'courier.want', then: ['ho.pot'] }, { say: 'courier.where', then: ['ho.up'] }] }] } },
      { text: 'Keep the kitchen open', goal: { do: 'fight', den: 'taiping-ward:heart', taunt: 'mask.closed' } },
      { text: 'Talk to Mr. Ho', goal: { do: 'talk', to: 'ho', say: ['ho.eat', 'ho.boots', 'ho.heavy'] } },
      { text: 'Follow the chalk', goal: { do: 'use', at: 'taiping-ward:chalk-first', verb: 'Read the chalk', read: '208. Two beds, one stove' } },
      { text: 'Follow the chalk to the end', goal: { do: 'use', at: 'taiping-ward:chalk-last', verb: 'Read the chalk', read: '19' }, end: ['courier.cot'] },
    ],
  },
  {
    id: 'rats-go-up', name: 'Rats Go Up', main: true, district: 'dragon-vein', level: 5, teaches: 'climb', after: ['weighing-the-kitchen'], xp: 330, coins: 75,
    steps: [
      {
        text: 'Go down the Vein and find the lineman',
        goal: { do: 'talk', to: 'chow', say: ['chow.rats', 'chow.agree', 'chow.valves', { choose: [{ say: 'courier.where-ma', then: ['chow.needle'] }, { say: 'courier.safe', then: ['chow.ask'] }] }] },
      },
      { text: 'Shut the first red wheel', goal: { do: 'use', at: 'dragon-vein:wheel-first', verb: 'Turn the wheel', hold: 1.5 }, end: ['chow.one'] },
      { text: 'Shut the second red wheel', goal: { do: 'use', at: 'dragon-vein:wheel-second', verb: 'Turn the wheel', hold: 1.5 }, end: ['chow.two', 'chow.man', 'chow.climb'] },
      { text: 'Climb to the gas main', cast: { chow: 'dragon-vein:pipe-foot' }, goal: { do: 'height', as: 'dragon-vein:pipe-way' } },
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
    id: 'everyone-looks-up', name: 'Everyone Looks Up', main: true, district: 'dragon-gate-square', level: 6, teaches: 'ride', after: ['the-plumb-line'], xp: 400, coins: 100,
    steps: [
      { text: 'Take the train home to the square', cast: { yeung: 'dragon-gate-square:tea-stall', ling: 'dragon-gate-square:tea-stall', pang: 'dragon-gate-square:far-rail' }, goal: { do: 'ride', line: 'monorail', to: 'dragon-gate-square:station' }, end: ['pang.door'] },
      { text: 'Say hello to Auntie Seven', goal: { do: 'talk', to: 'seven', say: ['seven.less'] } },
      { text: 'Hang the line over the rim', goal: { do: 'use', at: 'dragon-gate-square:rail', verb: 'Hang the line' }, end: ['courier.throat'] },
      { text: 'Look up', goal: { do: 'scene', id: 'lift-sticks', at: 'dragon-gate-square:rail', say: ['seven.doesnt-stop', 'ma.please', 'pang.people'] } },
      { text: 'Talk to Old Yeung', goal: { do: 'talk', to: 'yeung', say: ['ling.right', 'yeung.wrong', 'seven.winch', 'courier.go', 'yeung.down-there', 'ling.come-back'] }, flag: 'lift-stuck' },
    ],
  },
];
