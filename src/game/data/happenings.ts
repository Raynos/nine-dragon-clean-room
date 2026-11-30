// Happenings: world events that strike a level for a while. The runtime implements each `effect`;
// main-quest steps can force one through WorldDirective.happening (blackout, steam_burst, typhoon).

import type { HappeningDef } from '../types';

export const HAPPENINGS: HappeningDef[] = [
  {
    id: 'blackout', name: 'Blackout', zh: '停電', levels: [3, 4], effect: 'blackout', durationSec: 150,
    desc: 'Every sign on the level dies at once. In the dark, only jiangshi eyes and your blade still glow.',
    spawn: [{ typeId: 'wired_jiangshi', count: 6 }, { typeId: 'paper_bride', count: 2 }],
    goal: { type: 'kill', archetype: 'jiangshi', count: 8, text: 'Put down the jiangshi before the lights return' },
    reward: { xp: 500, cash: 120, items: [{ id: 'talisman_vermilion', count: 1 }] },
  },
  {
    id: 'ghost_procession', name: 'Ghost Procession', zh: '鬼出巡', levels: [3], effect: 'ghost_procession', durationSec: 180,
    desc: 'Gongs in the fog. A wedding of the dead hops down Paper Offering Street, and the paper brides want a groom.',
    spawn: [{ typeId: 'paper_bride', count: 5 }, { typeId: 'wired_jiangshi', count: 3 }],
    goal: { type: 'kill', typeId: 'paper_bride', count: 5, text: 'Break up the ghost wedding' },
    reward: { xp: 520, cash: 140, items: [{ id: 'junk_paper_tag', count: 3 }] },
  },
  {
    id: 'market_rush', name: 'Midnight Rush', zh: '夜市搶購', levels: [4], effect: 'market_rush', durationSec: 150,
    desc: 'A crate of contraband neon lands in the market. Every stall-holder, thief and tough on the level goes for it.',
    spawn: [{ typeId: 'market_tough', count: 6 }],
    goal: { type: 'kill', typeId: 'market_tough', count: 6, text: 'Beat back the looters' },
    reward: { xp: 300, cash: 120, items: [{ id: 'mat_neon_tube', count: 3 }] },
  },
  {
    id: 'triad_raid', name: 'Neon Visor Raid', zh: '霓虹堂掃場', levels: [4, 6], effect: 'triad_raid', durationSec: 180,
    desc: 'Visor crews sweep the street to collect protection money. Shutters slam all the way down the avenue.',
    spawn: [{ typeId: 'visor_blade', count: 4 }, { typeId: 'visor_gunner', count: 3 }],
    goal: { type: 'kill', archetype: 'triad_blade', count: 4, text: 'Send the Visor crew packing' },
    reward: { xp: 340, cash: 150, items: [{ id: 'dumpling_har_gow', count: 3 }] },
  },
  {
    id: 'triad_raid_rail', name: 'Iron Rail Toll', zh: '鐵軌收數', levels: [7], effect: 'triad_raid', durationSec: 180,
    desc: 'The Iron Rail gang stops every train on the loop and walks the cars with a collection box and a hammer.',
    spawn: [{ typeId: 'iron_rail_cutter', count: 4 }, { typeId: 'iron_rail_breaker', count: 2 }],
    goal: { type: 'kill', typeId: 'iron_rail_cutter', count: 4, text: 'Throw the toll-takers off the train' },
    reward: { xp: 560, cash: 200, items: [{ id: 'dit_da_jow', count: 2 }] },
  },
  {
    id: 'triad_raid_carp', name: 'Golden Carp Collection', zh: '金鯉收租', levels: [1], effect: 'triad_raid', durationSec: 180,
    desc: 'Madam Xu\'s staff come ashore to collect rent from the stilt village. They bring the bill and the bouncers.',
    spawn: [{ typeId: 'carp_bouncer', count: 3 }, { typeId: 'carp_waiter', count: 3 }],
    goal: { type: 'kill', archetype: 'triad_brute', count: 3, text: 'Run the rent collectors off the stilts' },
    reward: { xp: 900, cash: 360, items: [{ id: 'mat_jade_chip', count: 2 }] },
  },
  {
    id: 'steam_burst', name: 'Steam Burst', zh: '爆氣', levels: [2], effect: 'steam_burst', durationSec: 120,
    desc: 'The pumps choke and the pipes blow. White steam fills the streets; welders come out of it with their torches lit.',
    spawn: [{ typeId: 'rust_welder', count: 4 }, { typeId: 'smelter_drone', count: 2 }],
    goal: { type: 'kill', typeId: 'rust_welder', count: 4, text: 'Cut down the welders in the steam' },
    reward: { xp: 700, cash: 260, items: [{ id: 'mat_jade_chip', count: 1 }] },
  },
  {
    id: 'typhoon', name: 'Typhoon Signal No. 10', zh: '十號風球', levels: [9], effect: 'typhoon', durationSec: 240,
    desc: 'The storm comes over the crown. Rain goes sideways, the antennas scream, and no umbrella will hold.',
    spawn: [{ typeId: 'crown_hornet', count: 4 }, { typeId: 'storm_monk', count: 3 }],
    goal: { type: 'kill', typeId: 'storm_monk', count: 3, text: 'Silence the monks calling the storm' },
    reward: { xp: 1200, cash: 500, items: [{ id: 'junk_storm_glass', count: 3 }] },
  },
  {
    id: 'lantern_festival', name: 'Lantern Festival', zh: '元宵燈會', levels: [5, 6], effect: 'lantern_festival', durationSec: 300,
    desc: 'Lanterns go up the length of the street and riddles hang under every one. Nobody fights tonight. Nearly nobody.',
    reward: { xp: 200, cash: 88, items: [{ id: 'egg_tart', count: 4 }, { id: 'tea_cloud_mist', count: 1 }] },
  },
];
