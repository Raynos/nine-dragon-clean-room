import type { Quest, Step } from '../quests/types';
import type { Person, PersonId } from '../quests/people';
import type { Where } from '../quests/places';
import { VOICES } from '../quests/lines';
import type { ChapterLine } from './dialogue';

function actor(id: PersonId, at: Where, ...chat: Person['chat']): Person {
  return { id, at, name: VOICES[id].name, chat };
}
export const CAST: Person[] = [
  actor('shan', 'dragon-gate-square:spawn', { say: ['shan.deal', 'you.off', 'shan.sleep'] }),
  actor('qiao', 'dragon-gate-square:qiao'),
  actor('mei', 'dragon-gate-square:mei', { flag: 'shot', say: ['mei.after'] }, { say: ['mei.clue'] }),
  actor('seven', 'dragon-gate-square:seven', { say: ['seven.before'] }),
  actor('pang', 'through-tower-station:pang'),
  actor('ling', 'west-market:ling'),
  actor('fei', 'eighteen-steps:fei'),
  actor('fong', 'taiping-ward:clinic'),
  actor('ma', 'dragon-vein:ma'),
  // The old cutscene actor is held off stage. He is not a second resident.
  actor('yeung', 'dragon-gate-square:off-stage'),
];
export const TABLE: ChapterLine[] = [
  'shan.nice', 'you.dumpling', 'shan.test', 'qiao.count', 'shan.six',
  'qiao.hand', 'you.receipt', 'qiao.ink', 'qiao.bowl', 'shan.wait', 'qiao.where',
  'shan.down', 'you.shan', 'shan.hold', 'you.press', 'shan.no', 'shan.never', 'you.day',
];
const square = (id: string): Where => 'dragon-gate-square:' + id as Where;
function fight(text: string, den: Where, xp: number): Step {
  return { text, goal: { do: 'fight', den }, xp };
}
export const DEBT: ChapterLine[] = [
  'seven.sleeve','you.seven','seven.know','you.seven-pay','seven.debt',
  'seven.girl','seven.coat','seven.chit','you.why','seven.deal',
];
export const INSPECTION: ChapterLine[] = [
  'guard.car','tenant.cover','you.price','tenant.fare','tenant.girl','tenant.window','guard.second','tenant.duck',
];
const station = (id: string): Where => 'through-tower-station:' + id as Where;
export const MAIN: Quest[] = [{
  id: 'dead-drop', name: 'Dead Drop', district: 'dragon-gate-square', level: 1, main: true, xp: 30, coins: 36,
  steps: [
    { text: 'Meet Qiao at the noodle house', goal: { do: 'use', at: square('qiao'), verb: 'Sit down with Shan' },
      start: ['shan.window', 'you.window', 'shan.strike', 'shan.late'],
      close: { at: square('qiao'), m: 16, text: 'Take the seat at Qiao’s table' } },
    { text: 'Pass the case across the table', goal: { do: 'scene', id: 'the-table', at: square('qiao'), say: TABLE }, flag: 'shot' },
    { ...fight('Hold the noodle house', square('tables'), 12), start: ['boy.alive'] },
    fight('Break the second wave at the kitchen', square('back-door'), 12),
    { text: 'Get out through the kitchen', goal: { do: 'go', at: square('kitchen'), near: 3 }, start: ['seven.kitchen'] },
    { text: 'Reach the roof over the noodle house', goal: { do: 'go', at: square('escape'), near: 5 }, start: ['seven.rail'] },
    { ...fight('Clear the rooftop ambush', square('escape'), 16), end: ['guard.reward', 'seven.find'], flag: 'bounty' },
  ],
}, {
  id: 'price-on-your-arm', name: 'Price on Your Arm', district: 'through-tower-station', level: 1, main: true, after: ['dead-drop'], xp: 25, coins: 45,
  steps: [
    { text: 'Find Seven at the tea hatch', goal: { do: 'use', at: square('seven'), verb: 'Show Seven the case' } },
    { text: 'Hide the light on your arm', goal: { do: 'scene', at: square('seven'), id: 'seven-sleeve', say: DEBT }, flag: 'seven-debt', xp: 14 },
    { text: 'Reach Through-Tower Station', goal: { do: 'ride', line: 'monorail', to: station('platform') }, start: ['seven.yard'] },
    { text: 'Enter Tower Yard through the concourse', goal: { do: 'go', at: station('yard-gate'), near: 5 }, xp: 16 },
    { ...fight('Drive the Carp off the scales', station('yard-scales'), 14), start: ['boy.first','seven.bolt'] },
    { ...fight('Break the line on the yard stair', station('yard-stair'), 14), start: ['boy.stair'] },
    { ...fight('Take the loading roof', station('yard-roof'), 17), start: ['boy.roof'], end: ['seven.track'] },
    { text: 'Show Pang the ticket on the platform', goal: { do: 'talk', to: 'pang', say: ['pang.time','you.ticket','pang.punch','pang.letter'] }, flag: 'nine-forty', xp: 10 },
    { text: 'Board the 9:40 · Carriage three', goal: { do: 'carriage', at: 'board' } },
    { text: 'Find cover in carriage three', goal: { do: 'scene', id: 'carriage-three', say: INSPECTION }, flag: 'fare-paid' },
    { text: 'Fight through the train', goal: { do: 'carriage', at: 'fight' }, xp: 26 },
    { text: 'Reach the front cab', goal: { do: 'carriage', at: 'cab' }, flag: 'market-open', end: ['pang.market'] },
    { text: 'Ride on to West Market', goal: { do: 'ride', line: 'monorail', to: 'west-market:platform' } },
  ],
}, {
  id: 'last-passenger', name: 'Last Passenger', district: 'through-tower-station', level: 2, xp: 42, coins: 24,
  after: ['price-on-your-arm'],
  steps: [
    { text: 'Ask Pang about the blue shopping bag', goal: { do: 'talk', to: 'pang', say: ['pang.missing', 'you.passenger', 'pang.camera'] } },
    { text: 'Help Mrs Lam past the ticket inspector', goal: { do: 'activity', id: 'last-passenger', until: 'station-footbridge' } },
  ],
}];
export const SIDES: Quest[] = [{
  id: 'under-paint', name: 'The Names Under the Paint', district: 'dragon-gate-square', level: 1, xp: 52, coins: 30,
  steps: [
    { text: 'Ask Mei about the yellow marks', goal: { do: 'talk', to: 'mei', say: [
      { if: 'shot', say: ['mei.after'] }, { if: 'radio-square', say: ['mei.heard'], or: ['mei.paint', 'mei.paint2'] }, 'mei.sketch',
    ] } },
    { text: 'Tune the radio above Mei’s shop', goal: { do: 'use', at: square('radio'), verb: 'Tune the rooftop set' }, flag: 'radio-square' },
    { text: 'Search behind the fuse cupboard sketch', goal: { do: 'use', at: square('fuse'), verb: 'Take the notices' }, flag: 'slips' },
    { text: 'Decide how to warn the tenants', goal: { do: 'talk', to: 'mei', say: ['mei.slips', {
      choose: [{ say: 'you.call', then: ['mei.air'], flag: 'broadcast' }, { say: 'you.private', then: ['mei.chalk'], flag: 'chalk' }],
    }] }, flag: 'fuse-door' },
  ],
}];
export const CHAPTER = [...MAIN, ...SIDES];
