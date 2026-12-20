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
  actor('ho', 'west-market:ho', { flag: 'kite-spool', say: ['ho.rest'] }, { say: ['ho.hand'] }),
  actor('fei', 'eighteen-steps:fei', { flag: 'goods-brake', say: ['fei.after'] }, { say: ['fei.solace'] }),
  actor('yee', 'eighteen-steps:workshop'),
  actor('diver', 'taiping-ward:flood-archive', { flag: 'archive-files-returned', say: ['diver.ready'] }),
  actor('fong', 'taiping-ward:clinic', { flag: 'vein-open', say: ['fong.back'] }, { say: ['fong.still'] }),
  actor('chow', 'dragon-vein:return-line', { flag: 'heat-crawlway', say: ['chow.crawl'] }, { say: ['chow.listening'] }),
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
const vein = (id: string): Where => 'dragon-vein:' + id as Where;
const ward = (id: string): Where => 'taiping-ward:' + id as Where;
const stairs = (id: string): Where => 'eighteen-steps:' + id as Where;
const market = (id: string): Where => 'west-market:' + id as Where;
export const NEGATIVE: ChapterLine[] = [
  'ling.left', 'you.knife', 'ling.second', 'you.no', 'ling.sight', 'ling.photo', 'you.glass', 'ling.plate', 'pole.bell', 'ling.bait',
];
export const SHUTTERS: ChapterLine[] = ['pole.apron', 'you.film', 'pole.bargain', 'you.key', 'pole.door', 'pole.swing'];
export const YIELD: ChapterLine[] = ['pole.yield', 'ling.fate'];

export const KEYS: ChapterLine[] = ['visor.keys','tenant.lock','visor.none','tenant.flame','you.why-stairs','tenant.soup','fei.gas','visor.beam','fei.roll'];
export const NUMBERS: ChapterLine[] = ['ling.marks','you.rent','ling.alike','you.heat','ling.blue'];
export const SCALPEL: ChapterLine[] = ['fong.pulse','fong.burn','ling.pulse','fong.knife','you.left','fong.light','ling.switch','mask.hello'];
export const CARBON: ChapterLine[] = ['fong.after','you.count','fong.paper','ling.ink','you.nine','fong.kilos','ling.stamp','you.time','ling.alarm'];

export const SIGHT: ChapterLine[] = ['you.fins','hawk.table','you.window-seat','hawk.agree','you.counted','hawk.dumplings','ling.move'];
export const WIRE: ChapterLine[] = ['you.who','hawk.ma','ling.name','hawk.client','you.wrong','hawk.coat','you.blue','hawk.chose'];

export const ORDER: ChapterLine[] = [
  'ma.cuff','ling.seal','you.weight','ma.pass','ma.ride','you.moved','ma.chalk','ling.pier','ma.welds','ling.two-welds',
  'ma.shear','you.lifts','ma.load','ling.unlock','ma.sign','ma.early','ling.order','visor.silence',
];

export const WHEEL: ChapterLine[] = ['ling.no-seal', 'you.train', 'pang.hear', 'chow.split', 'ling.fork'];
export const SEAL_AIR: ChapterLine[] = ['ling.panel', 'ma.air', 'ling.picture', 'you.read', 'ma.order', 'ma.count', 'ling.lost', 'chow.holding'];
export const GATES_AIR: ChapterLine[] = ['tenant.hands', 'ling.aerial', 'tenant.hearing', 'you.read-it', 'tenant.order', 'tenant.count', 'ling.screens', 'pang.ma'];
export const TAPS: ChapterLine[] = ['pang.timetable', 'you.record', 'ling.above', 'you.two-taps', 'ling.tomorrow', 'you.whole-day', 'seven.bowls'];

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
  id: 'red-pole', name: 'Red Pole', district: 'west-market', level: 2, main: true, after: ['price-on-your-arm'], xp: 52, coins: 75,
  steps: [
    { text: 'Follow the voice in Gate Hall', goal: { do: 'go', at: market('fork'), near: 6 }, start: ['ling.psst', 'you.where'] },
    { text: 'Reach Ling by the ramp or the goldfish tanks', goal: { do: 'activity', id: 'food-deck', until: 'market-clear' },
      start: ['ling.tied','ling.ways'], xp: 32 },
    { text: 'Cut Ling free behind the fridge', goal: { do: 'use', at: market('freezer'), verb: 'Cut the red wire' }, flag: 'ling-free', xp: 12 },
    { text: 'Study the reflection', goal: { do: 'scene', at: market('freezer'), id: 'the-negative', say: NEGATIVE } },
    { text: 'Follow the freight stair down to Han', goal: { do: 'go', at: market('hall-edge'), near: 5 }, xp: 12 },
    { text: 'Confront Iron Han', goal: { do: 'scene', at: market('hall-edge'), id: 'shutters-down', say: SHUTTERS }, cast: { ling: market('sellers') } },
    { ...fight('Break Iron Han’s guard', market('han'), 62), start: ['ling.hang'] },
    { text: 'Hear Han out', goal: { do: 'scene', at: market('han'), id: 'under-the-scales', say: YIELD },
      cast: { ling: market('scales-floor') }, flag: 'han-yielded' },
    { text: 'Decide Iron Han’s fate with Ling', goal: { do: 'talk', to: 'ling', say: [{
      choose: [{ say: 'you.spare', then: ['pole.promise'], flag: 'han-spared' }, { say: 'you.finish', then: ['ling.watch'], flag: 'han-finished' }],
    }] }, flag: 'han-answered' },
    { text: 'Retrieve the plate beneath the scales', goal: { do: 'use', at: market('scales-floor'), verb: 'Lift the scale pan' }, xp: 21, end: ['ling.last'] },
    { text: 'Read the clinic stamp with Ling', goal: { do: 'talk', to: 'ling', say: ['ling.clinic', 'you.short', 'ling.down'] }, flag: 'steps-open' },
  ],
}, {
  id: 'eighteen-down', name: 'Eighteen Floors Down', district: 'eighteen-steps', level: 3, main: true, after: ['red-pole'], xp: 64, coins: 84,
  steps: [
    { text: 'Find the families at the head of the stairs', goal: { do: 'scene', at: stairs('key-bowl'), id: 'the-key-bowl', say: KEYS }, xp: 12, flag: 'stair-orders' },
    { ...fight('Break the shield wall by trolley or on foot', stairs('shield-wall'), 78), start: ['fei.cover'] },
    { text: 'Examine the numbers on the empty flat', goal: { do: 'use', at: stairs('marked'), verb: 'Touch the wet paint' }, xp: 22 },
    { text: 'Read the door with Ling', goal: { do: 'scene', at: stairs('marked'), id: 'wet-paint', say: NUMBERS },
      cast: { ling: stairs('marked') }, flag: 'ward-open' },
  ],
}, {
  id: 'the-surgeon', name: 'The Surgeon', district: 'taiping-ward', level: 4, main: true, after: ['eighteen-down'], xp: 75, coins: 92,
  steps: [
    { text: 'Follow the drill to the clinic', goal: { do: 'go', at: ward('clinic'), near: 6.5 }, start: ['ling.dentist'], xp: 21 },
    { text: 'Show Doctor Fong your arm', goal: { do: 'talk', to: 'fong', say: ['fong.queue', 'you.number', 'fong.sorry', 'you.floors'] }, flag: 'under-knife' },
    { text: 'Put your arm under the lamp', goal: { do: 'scene', at: ward('clinic'), id: 'operating-light', say: SCALPEL },
      cast: { ling: ward('desk') }, flag: 'lamp-out' },
    { ...fight('Track Red Mask in the reflected light', ward('mask'), 110) },
    { text: 'Hold the carbon sheet up to the lamp', goal: { do: 'use', at: ward('desk'), verb: 'Turn the sheet over' }, xp: 25 },
    { text: 'Read the back of the sheet', goal: { do: 'scene', at: ward('desk'), id: 'a-sheet-of-carbon', say: CARBON }, flag: 'door-weights' },
    { text: 'Tell Fong about the markings', goal: { do: 'talk', to: 'fong', say: ['ling.found','you.fong','fong.free'] }, flag: 'vein-open' },
  ],
}, {
  id: 'hawk', name: 'Hawk', district: 'dragon-vein', level: 5, main: true, after: ['the-surgeon'], xp: 92, coins: 118,
  steps: [
    { ...fight('Break the line of spotters in the valve house', vein('valve-house'), 61), start: ['ling.roster'] },
    { text: 'Find Hawk above the pipe works', goal: { do: 'scene', at: vein('works'), id: 'window-seat', say: SIGHT }, start: ['ling.works'], xp: 18 },
    { ...fight('Follow Hawk onto the red main', vein('hawk'), 130) },
    { text: 'Get Hawk’s answer on the wire', goal: { do: 'scene', at: vein('red-pipe'), id: 'on-the-wire', say: WIRE }, flag: 'hawk-names-ma' },
    { text: 'Decide what happens to the shooter', goal: { do: 'talk', to: 'ling', say: [{
      choose: [{ say: 'you.leave-hawk', then: ['hawk.witness'], flag: 'hawk-spared' },
        { say: 'you.end-hawk', then: ['ling.captured'], flag: 'hawk-finished' }],
    }] }, cast: { ling: vein('wire') }, flag: 'hawk-answered', end: ['ling.below'] },
  ],
}, {
  id: 'the-engineer', name: 'The Engineer', district: 'dragon-vein', level: 6, main: true, after: ['hawk'], xp: 48, coins: 120,
  steps: [
    { text: 'Follow Ling down to the yellow gantry', goal: { do: 'go', at: vein('ma'), near: 7.2 },
      start: ['ling.yard'], cast: { ling: vein('signatory') }, call: { m: 16, say: 'ma.calm' } },
    { text: 'Confront Chief Engineer Ma', goal: { do: 'talk', to: 'ma', say: [
      { if: 'hawk-spared', say: ['ling.hawk-live','hawk.signed'], or: ['ling.playback','hawk.ma'] }, 'ma.admit', 'you.his-name', 'ma.shan',
    ] }, flag: 'ma-confessed' },
    { text: 'Open the case with Ma', goal: { do: 'scene', at: vein('ma'), id: 'last-tuesday', say: ORDER }, flag: 'charge-fired' },
    { text: 'Hold Gauge Yard while Ling copies the order', goal: { do: 'activity', id: 'gauge-copy', until: 'gauge-held' },
      cast: { ling: vein('copier') } },
    { text: 'Check the copy with Ling', goal: { do: 'talk', to: 'ling', say: ['you.where-ma','ling.cage','ling.west','tenant.gate'] },
      flag: 'order-copied' },
  ],
}, {
  id: 'forty-thousand', name: 'Forty Thousand', district: 'dragon-vein', level: 6, main: true, alone: true, after: ['the-engineer'],
  xp: 60, coins: 125,
  steps: [
    { text: 'Get a line to Pang', goal: { do: 'scene', at: vein('copier'), id: 'the-wheel', say: WHEEL } },
    { text: 'Decide with Ling', goal: { do: 'talk', to: 'ling', say: [{
      choose: [{ say: 'you.ma-up', then: ['ling.race'], flag: 'pursue-ma' }, { say: 'you.gates', then: ['ling.riders'], flag: 'open-gates' }],
    }] }, flag: 'last-call' },
    { text: 'Get the order to the last train', goal: { do: 'activity', id: 'escape', until: 'last-train' }, cast: { ling: station('platform') } },
    { text: 'Stay by the transmitter as the train pulls out', goal: { do: 'scene', id: 'the-last-car',
      say: [...GATES_AIR, ...TAPS] }, flag: 'order-broadcast' },
  ],
}];
export const SIDES: Quest[] = [{
  id: 'empty-shoes', name: 'The Empty Shoes', district: 'eighteen-steps', level: 3, xp: 66, coins: 43,
  after: ['red-pole'],
  steps: [
    { text: 'Ask Fei about the soldier’s boots', goal: { do: 'talk', to: 'fei', say: ['fei.see','you.know-boots','fei.heel','fei.mark'] } },
    { text: 'Follow the uneven footprints to the freight stair', goal: { do: 'use', at: stairs('scuff'), verb: 'Feel the heavy heel mark' },
      end: ['you.scuff'], flag: 'heel' },
    { text: 'Find the barefoot lantern-maker', goal: { do: 'talk', to: 'yee', say: ['yee.hush','you.bare','yee.bones','yee.bundle', {
      choose: [{ say: 'you.back', then: ['yee.needles'], flag: 'hide-family' }, { say: 'you.public', then: ['yee.call'], flag: 'claim-cart' }],
    }] } },
    { text: 'Help the family leave', goal: { do: 'activity', id: 'empty-shoes', until: 'shoes-returned' } },
    { text: 'Fit Fei’s strap at the foot of the stair', goal: { do: 'use', at: stairs('brake'), verb: 'Repair the goods brake', hold: 1.1 }, flag: 'brake-strap' },
  ],
}, {
  id: 'voices-below', name: 'Voices Below the Waterline', district: 'taiping-ward', level: 4, xp: 91, coins: 48,
  after: ['eighteen-down'],
  steps: [
    { text: 'Listen to a call with Wai at the Flood Archive', goal: { do: 'talk', to: 'diver',
      say: ['diver.dry', 'you.pools', 'diver.ring', 'tenant.archive', 'diver.block', 'you.proof', 'diver.files'] } },
    { text: 'Bring back the lost patient list', goal: { do: 'activity', id: 'voices-below', until: 'archive-files-returned' } },
    { text: 'Decide where the register belongs', goal: { do: 'talk', to: 'diver', say: ['diver.record','you.sign','diver.chance', {
      choose: [{ say: 'you.clinic', then: ['diver.bed'], flag: 'archive-ward' }, { say: 'you.family', then: ['diver.paper'], flag: 'archive-family' }],
    }] } },
  ],
}, {
  id: 'borrowed-heat', name: 'Borrowed Heat', district: 'dragon-vein', level: 5, xp: 86, coins: 68,
  after: ['the-surgeon'],
  steps: [
    { text: 'Find out what Chow hears in the pipes', goal: { do: 'talk', to: 'chow',
      say: ['chow.wrong', 'you.kettle', 'chow.cold', 'chow.glove'] } },
    { text: 'Find a way to restore the nursery’s heat', goal: { do: 'activity', id: 'borrowed-heat', until: 'heat-crawlway' } },
    { text: 'Tell Chow what you did', goal: { do: 'talk', to: 'chow', say: [
      { if: 'heat-balanced', say: ['you.dials', 'chow.back'], or: ['you.heater', 'chow.coat'] }, 'chow.crawl',
    ] } },
  ],
}, {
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
}, {
  id: 'last-passenger', name: 'Last Passenger', district: 'through-tower-station', level: 2, xp: 42, coins: 24,
  after: ['price-on-your-arm'],
  steps: [
    { text: 'Ask Pang about the blue shopping bag', goal: { do: 'talk', to: 'pang', say: ['pang.missing', 'you.passenger', 'pang.camera'] } },
    { text: 'Help Mrs Lam past the ticket inspector', goal: { do: 'activity', id: 'last-passenger', until: 'station-footbridge' } },
  ],
}, {
  id: 'above-the-scales', name: 'The Kite Above the Scales', district: 'west-market', level: 2, xp: 56, coins: 34,
  after: ['price-on-your-arm'],
  steps: [
    { text: 'Meet the kite-maker on Goldfish Landing', goal: { do: 'talk', to: 'ho', say: ['ho.weather', 'you.flight', 'ho.sellers', 'ho.kite'] } },
    { text: 'Photograph the monorail for Mr Ho', goal: { do: 'activity', id: 'kite', until: 'kite-spool' } },
  ],
}];
export const CHAPTER = [...MAIN, ...SIDES];
