// The side quests of the first slice: small, nobody is beaten in any of them, and each leaves something behind that
// can be seen afterwards. Each begins by talking to somebody.
import type { Where } from './places';
import type { Quest } from './types';

export const SIDES: readonly Quest[] = [
  {
    id: 'the-cat', name: 'The Cat Who Moved House', district: 'dragon-gate-square', level: 1, after: ['covered-road'], xp: 40, coins: 15,
    steps: [
      { text: 'Talk to Auntie Seven about the cat', goal: { do: 'talk', to: 'seven', say: ['seven.cat', 'courier.why-cat', 'seven.packs', 'seven.dropped'] } },
      { text: 'Find the kitten in the low court', goal: { do: 'use', at: 'dragon-gate-square:cat-low', verb: 'Pick up the kitten' }, gives: 'kitten', end: ['courier.kitten'] },
      { text: 'Take the kitten up to its mother', goal: { do: 'carry', to: 'dragon-gate-square:cat-high', verb: 'Put it with the others' }, takes: 'kitten', end: ['courier.five'] },
      { text: 'Tell Auntie Seven', goal: { do: 'talk', to: 'seven', say: ['seven.where-cat', 'courier.high', 'seven.fish'] }, flag: 'cat-home' },
    ],
  },
  {
    id: 'the-next-one', name: 'I’ll Get the Next One', district: 'west-market', level: 2, after: ['doors-that-stick'], xp: 60, coins: 20,
    steps: [
      { text: 'Talk to the old man on the platform', goal: { do: 'talk', to: 'lau', say: ['lau.wait', 'courier.where-to', 'lau.next', 'courier.when', 'lau.spring', 'lau.mornings'] } },
      { text: 'Ask at the next station, Eighteen Steps', goal: { do: 'ride', line: 'monorail', to: 'eighteen-steps:station' } },
      {
        text: 'Talk to the woman with the timetable',
        goal: { do: 'talk', to: 'mrs', say: ['mrs.late-train', { choose: [{ say: 'courier.mr-lau', then: ['mrs.gets-off'] }, { say: 'courier.did-you', then: ['mrs.only'] }] }, 'mrs.old-fool', 'mrs.hold'] },
      },
      { text: 'Go back to West Market with her', cast: { mrs: 'west-market:station' }, goal: { do: 'ride', line: 'monorail', to: 'west-market:station' } },
      { text: 'Hold the door for her', goal: { do: 'use', at: 'west-market:station', verb: 'Hold the door', hold: 2.5 }, end: ['mrs.next', 'lau.seat'], flag: 'laus-home' },
    ],
  },
  {
    id: 'nine-dumplings', name: 'Nine Dumplings', district: 'west-market', level: 2, after: ['every-lantern-leans'], xp: 60, coins: 20,
    steps: [
      { text: 'Talk to Ping at the dumpling stall', goal: { do: 'talk', to: 'ping', say: ['ping.nine', 'ping.eight', 'ping.ginger', 'courier.ginger'] }, gives: 'dumplings' },
      {
        text: 'Take nine dumplings up to Mr. Guo', takes: 'dumplings',
        goal: {
          do: 'talk', to: 'guo',
          say: ['guo.careful', 'guo.four', 'courier.boy', 'guo.floor', 'guo.down', { choose: [{ say: 'courier.sit', then: ['guo.hot'] }, { say: 'courier.tell-ping', then: ['guo.perfect'], flag: 'guo-down' }] }],
        },
      },
      { text: 'Tell Ping about the ninth one', goal: { do: 'talk', to: 'ping', say: ['ping.well', 'courier.bowl', 'ping.ten'] }, flag: 'ten-dumplings' },
    ],
  },
  {
    id: 'one-pair', name: 'One Pair of Shoes', district: 'eighteen-steps', level: 3, after: ['the-nineteenth-step'], xp: 80, coins: 25,
    steps: [
      { text: 'Talk to Cobbler Fei', goal: { do: 'talk', to: 'fei', say: ['fei.pair', 'fei.good', 'fei.quarrel'] }, gives: 'shoes' },
      {
        text: 'Take Bo his shoe, up the great stair',
        goal: { do: 'talk', to: 'bo', say: ['bo.so', 'bo.first', { choose: [{ say: 'courier.your-left', then: ['bo.fits'] }, { say: 'courier.with-love', then: ['bo.wrong'], flag: 'shoes-mixed' }] }] },
      },
      { text: 'Take Jun his shoe, down the great stair', goal: { do: 'talk', to: 'jun', say: ['jun.first', { if: 'shoes-mixed', say: ['jun.left', 'jun.only'], or: ['jun.asks', 'jun.good'] }] }, takes: 'shoes', flag: 'shoes-given' },
      { text: 'Go back to Cobbler Fei', goal: { do: 'talk', to: 'fei', say: [{ if: 'shoes-mixed', say: ['fei.shouting'], or: ['fei.next-year'] }] } },
    ],
  },
  {
    id: 'the-tooth', name: 'The Tooth', district: 'taiping-ward', level: 4, after: ['weighing-the-kitchen'], xp: 100, coins: 30,
    steps: [
      { text: 'Talk to Dr. Fong', goal: { do: 'talk', to: 'fong', say: ['fong.patient', 'tam.yesterday', 'tam.today', 'courier.now', 'tam.hall'] } },
      { text: 'Wait by the hall lift', goal: { do: 'look', at: 'taiping-ward:hall-lift', secs: 6 }, end: ['ma.resting'] },
      { text: 'Go back to the dentist', goal: { do: 'talk', to: 'fong', say: ['courier.early', 'fong.wires', 'fong.night', 'courier.pull', 'tam.keep'] }, flag: 'tooth-stays' },
    ],
  },
  {
    id: 'hot-bath', name: 'A Hot Bath', district: 'dragon-vein', level: 5, after: ['rats-go-up'], xp: 120, coins: 30,
    steps: [
      {
        text: 'See what the shouting is about',
        goal: {
          do: 'talk', to: 'lan',
          say: ['dou.hot', 'lan.nine', 'lan.pipe', 'courier.wheel', 'lan.never', { choose: [{ say: 'courier.tonight', then: ['lan.save'], flag: 'bath-tonight' }, { say: 'courier.must', then: ['lan.know'], flag: 'bath-shut' }] }],
        },
      },
      { text: 'Go to the wheel on the split pipe', goal: { do: 'use', at: 'dragon-vein:bath-wheel', verb: 'Turn the wheel', hold: 1.5 } },
      { text: 'Look in on them', goal: { do: 'talk', to: 'lan', say: [{ if: 'bath-tonight', say: ['dou.old', 'lan.sleep'], or: ['dou.feet', 'lan.kettle'] }] }, flag: 'bath-over' },
    ],
  },
];

/** what is left to see: there while its flag is up, or always without one */
export interface Trace { at: Where; what: 'steam' | 'bench'; flag?: string }
export const TRACES: readonly Trace[] = [
  { at: 'eighteen-steps:bench', what: 'bench' },
  { at: 'dragon-vein:bath', what: 'steam', flag: 'bath-tonight' },
];
