// The main line of the first slice, levels 1 to 6: from the covered road to the night the lift sticks. What each
// quest is for is in docs/v2/QUESTS.md; here is what happens, step by step.
import type { Quest } from './types';

export const MAIN: readonly Quest[] = [
  {
    id: 'covered-road', name: 'The Covered Road', main: true, district: 'dragon-gate-square', level: 1, teaches: 'hook', xp: 70, coins: 10,
    steps: [
      { text: 'Walk in', goal: { do: 'scene', id: 'arrival', say: ['ma.morning', 'ma.walk'] } },
      { text: 'Follow the road into the square', goal: { do: 'go', at: 'dragon-gate-square/square', near: 18 } },
      { text: 'Find the stairs up to the rim', goal: { do: 'scene', id: 'dont-go-up-there', at: 'dragon-gate-square/rim-balcony@0.04', say: ['yeung.up-there', 'ling.new-here', 'ling.tease', 'yeung.stairs'] } },
      { text: 'Talk to the girl', goal: { do: 'talk', to: 'ling', say: ['ling.who-for', 'courier.by-hand', 'ling.everyone', 'ling.hook'] } },
      { text: 'Throw your hook up to the roofs', goal: { do: 'hook' } },
      {
        text: 'Ask Auntie Seven about the engineer',
        goal: { do: 'talk', to: 'seven', say: ['seven.weather', 'seven.cup', { choose: [{ say: 'courier.level', then: ['seven.level'] }, { say: 'courier.maker', then: ['seven.half'] }] }, 'seven.office'] },
      },
      {
        text: 'Go up to the broken clock yard', cast: { ling: 'dragon-gate-square/court-2' },
        goal: { do: 'use', at: 'dragon-gate-square/court-2', verb: 'Read the note', read: 'Gone to look at a door. Through-Tower. Back by six. Ma' }, end: ['courier.gone', 'ling.train', 'ling.home'],
      },
    ],
  },
  {
    id: 'doors-that-stick', name: 'Doors That Stick', main: true, district: 'through-tower-station', level: 1, teaches: 'dodge', after: ['covered-road'], xp: 100, coins: 25,
    steps: [
      { text: 'Take the train one stop', cast: { yeung: 'eighteen-steps/steps-up@0.22', ling: 'eighteen-steps/steps-up@0.25' }, goal: { do: 'ride', line: 'monorail', to: 'monorail/through-tower-station' } },
      {
        text: 'Talk to the conductor',
        goal: {
          do: 'talk', to: 'pang',
          say: ['pang.mind', 'pang.thinking', 'courier.ma-door', 'pang.quiet', 'pang.crowbar', 'pang.yard', { choose: [{ say: 'courier.ask', then: ['pang.distance'] }, { say: 'courier.many', then: ['pang.counted'] }] }],
        },
      },
      { text: 'Clear the Golden Carp Boys out of the tower yard', start: ['pang.step'], goal: { do: 'fight', den: 'through-tower-station/tower-yard', taunt: 'boy.toll' } },
      { text: 'Pick up the crowbar', goal: { do: 'use', at: 'through-tower-station/tower-yard', verb: 'Take the crowbar' }, gives: 'crowbar' },
      { text: 'Bring Conductor Pang his crowbar', goal: { do: 'talk', to: 'pang', say: ['pang.three', 'pang.frame', 'pang.lanterns'] }, takes: 'crowbar' },
    ],
  },
  {
    id: 'every-lantern-leans', name: 'Every Lantern Leans', main: true, district: 'west-market', level: 2, teaches: 'double jump', after: ['doors-that-stick'], xp: 130, coins: 35,
    steps: [
      { text: 'Take the train to West Market', goal: { do: 'ride', line: 'monorail', to: 'monorail/west-market' } },
      {
        text: 'Find the lantern-maker in the night market', gives: 'lantern',
        goal: {
          do: 'talk', to: 'yee',
          say: ['yee.row', { choose: [{ say: 'courier.straight', then: ['yee.kind', 'courier.lean'] }, { say: 'courier.lean' }] }, 'yee.same', 'yee.hung', 'yee.wind', 'yee.carry', 'yee.twice'],
        },
      },
      { text: 'Somebody wants the lantern. Keep it', goal: { do: 'fight', den: 'west-market/lantern-lane:0.3', taunt: 'pole.rent' } },
      { text: 'Carry the lantern up to Goldfish Steps', goal: { do: 'carry', to: 'west-market/court-2', verb: 'Hang the lantern' }, takes: 'lantern', end: ['courier.more'], flag: 'lantern-hung' },
      { text: 'Stay a minute', goal: { do: 'look', at: 'west-market/court-2', secs: 12 } },
      { text: 'Talk to Yee', cast: { yee: 'west-market/court-2' }, goal: { do: 'talk', to: 'yee', say: ['yee.not-old', 'yee.leave', 'yee.counting'] } },
    ],
  },
  {
    id: 'the-nineteenth-step', name: 'The Nineteenth Step', main: true, district: 'eighteen-steps', level: 3, teaches: 'sprint', after: ['every-lantern-leans'], xp: 200, coins: 45,
    steps: [
      { text: 'Take the train to Eighteen Steps', cast: { yee: 'west-market/night-market' }, goal: { do: 'ride', line: 'monorail', to: 'monorail/eighteen-steps' } },
      { text: 'Find the man who counts stairs', goal: { do: 'talk', to: 'yeung', say: ['yeung.count', 'yeung.nineteen', 'yeung.sixty', 'yeung.mine'] } },
      {
        text: 'Talk to Siu Ling',
        goal: { do: 'talk', to: 'ling', say: ['ling.believe', 'ling.glass', { choose: [{ say: 'courier.snap', then: ['ling.somebody'] }, { say: 'courier.know', then: ['ling.said'] }] }, 'ling.run'] },
      },
      { text: 'Beat the Visors down to the long landing', goal: { do: 'go', at: 'eighteen-steps/mid-landing', near: 16, brisk: 45 } },
      { text: 'Save the last strip', goal: { do: 'fight', den: 'eighteen-steps/mid-landing', taunt: 'visor.no-crack' } },
      { text: 'Look at the glass', goal: { do: 'use', at: 'eighteen-steps/mid-landing', verb: 'Look at the glass' }, end: ['courier.whole'] },
      { text: 'Tell Old Yeung', cast: { yeung: 'eighteen-steps/mid-landing', ling: 'eighteen-steps/mid-landing' }, goal: { do: 'talk', to: 'yeung', say: ['yeung.tomorrow', 'ling.well', 'yeung.walk'] } },
    ],
  },
  {
    id: 'weighing-the-kitchen', name: 'Weighing the Kitchen', main: true, district: 'taiping-ward', level: 4, teaches: 'glide', after: ['the-nineteenth-step'], xp: 300, coins: 60,
    steps: [
      { text: 'Glide down to Mr. Ho’s noodle court', goal: { do: 'go', at: 'taiping-ward/noodle-court', near: 14 } },
      { text: 'Talk to Mr. Ho', goal: { do: 'talk', to: 'ho', say: ['ho.sit', 'ho.pork', 'ho.weighs', 'ho.chalk', 'ho.move', { choose: [{ say: 'courier.want', then: ['ho.pot'] }, { say: 'courier.where', then: ['ho.up'] }] }] } },
      { text: 'Keep the kitchen open', goal: { do: 'fight', den: 'taiping-ward/noodle-court', taunt: 'mask.closed' } },
      { text: 'Talk to Mr. Ho', goal: { do: 'talk', to: 'ho', say: ['ho.eat', 'ho.boots', 'ho.heavy'] } },
      { text: 'Follow the chalk', goal: { do: 'use', at: 'taiping-ward/noodle-street@0.62', verb: 'Read the chalk', read: '208. Two beds, one stove' } },
      { text: 'Follow the chalk to the end', goal: { do: 'use', at: 'taiping-ward/pipe-mouth@0.3', verb: 'Read the chalk', read: '19' }, end: ['courier.cot'] },
    ],
  },
  {
    id: 'rats-go-up', name: 'Rats Go Up', main: true, district: 'dragon-vein', level: 5, teaches: 'climb', after: ['weighing-the-kitchen'], xp: 330, coins: 75,
    steps: [
      {
        text: 'Go down the Vein and find the lineman',
        goal: { do: 'talk', to: 'chow', say: ['chow.rats', 'chow.agree', 'chow.valves', { choose: [{ say: 'courier.where-ma', then: ['chow.needle'] }, { say: 'courier.safe', then: ['chow.ask'] }] }] },
      },
      { text: 'Shut the first red wheel', goal: { do: 'use', at: 'dragon-vein/trunk-street@0.16', verb: 'Turn the wheel', hold: 1.5 }, end: ['chow.one'] },
      { text: 'Shut the second red wheel', goal: { do: 'use', at: 'dragon-vein/trunk-street@0.7', verb: 'Turn the wheel', hold: 1.5 }, end: ['chow.two', 'chow.man', 'chow.climb'] },
      { text: 'Climb to the gas main', cast: { chow: 'dragon-vein/gas-main@0.1' }, goal: { do: 'height', as: 'dragon-vein/gas-main@0.3' } },
      { text: 'Stop the Neon Hawk', goal: { do: 'fight', den: 'dragon-vein/gas-main:0.5', taunt: 'hawk.nothing' }, end: ['hawk.paid', 'chow.rat'] },
    ],
  },
  {
    id: 'the-plumb-line', name: 'The Plumb Line', main: true, district: 'dragon-vein', level: 5, teaches: 'drop', after: ['rats-go-up'], xp: 220, coins: 60,
    steps: [
      { text: 'Drop down to the gauge yard', goal: { do: 'go', at: 'dragon-vein/gauge-yard', near: 10 } },
      { text: 'Deliver the parcel', goal: { do: 'talk', to: 'ma', say: ['ma.edge', 'courier.parcel', 'ma.guess'] } },
      { text: 'Hold the line', goal: { do: 'scene', id: 'plumb-line', at: 'dragon-vein/gauge-yard', say: ['ma.hold', 'ma.settle', 'ma.straight', 'ma.carries'] } },
      {
        text: 'Talk to Ma',
        goal: { do: 'talk', to: 'ma', say: [{ choose: [{ say: 'courier.bad', then: ['ma.paper'] }, { say: 'courier.surprised', then: ['ma.running'] }] }, 'ma.word', 'ma.once-more', 'courier.leans', 'ma.tell-me'] },
      },
    ],
  },
  {
    id: 'everyone-looks-up', name: 'Everyone Looks Up', main: true, district: 'dragon-gate-square', level: 6, teaches: 'ride', after: ['the-plumb-line'], xp: 400, coins: 100,
    steps: [
      { text: 'Take the train home to the square', cast: { yeung: 'dragon-gate-square/rim-terrace', ling: 'dragon-gate-square/rim-terrace', pang: 'dragon-gate-square/rim-balcony@0.9' }, goal: { do: 'ride', line: 'monorail', to: 'monorail/dragon-gate-square' }, end: ['pang.door'] },
      { text: 'Say hello to Auntie Seven', goal: { do: 'talk', to: 'seven', say: ['seven.less'] } },
      { text: 'Hang the line over the rim', goal: { do: 'use', at: 'dragon-gate-square/rim-balcony@0.1', verb: 'Hang the line' }, end: ['courier.throat'] },
      { text: 'Look up', goal: { do: 'scene', id: 'lift-sticks', at: 'dragon-gate-square/rim-balcony@0.1', say: ['seven.doesnt-stop', 'ma.please', 'pang.people'] } },
      { text: 'Talk to Old Yeung', goal: { do: 'talk', to: 'yeung', say: ['ling.right', 'yeung.wrong', 'seven.winch', 'courier.go', 'yeung.down-there', 'ling.come-back'] }, flag: 'lift-stuck' },
    ],
  },
];
