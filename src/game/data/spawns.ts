// Where enemies live. The runtime keeps each zone topped up to `count`; `once` zones spawn a single time (elites, world bosses).
// Taiping Ward (L5) stays peaceful around the square: only Rat Alley, the Sweeper Yard and a thin street zone.
// Quest-critical elites (Rat King, Red Pole Kwan, Ossuary Elder, Lieutenant Chau, Captain Bai, Rain Widow) are spawned by their quest steps instead.

import type { SpawnZoneDef } from '../types';

export const SPAWN_ZONES: SpawnZoneDef[] = [
  // ------------------------------------------------ L5 Taiping Ward (1-3)
  { id: 'l5_streets', level: 5, place: 'streets', radius: 220, count: 4, respawnSec: 60, types: [{ typeId: 'rat_tough', weight: 2 }, { typeId: 'sweeper_bot', weight: 2 }] },
  { id: 'l5_rat_alley', level: 5, place: 'rat_alley', radius: 14, count: 7, respawnSec: 40, types: [{ typeId: 'rat_tough', weight: 3 }, { typeId: 'rat_shiv', weight: 2 }] },
  { id: 'l5_sweeper_yard', level: 5, place: 'sweeper_yard', radius: 14, count: 6, respawnSec: 40, types: [{ typeId: 'sweeper_bot', weight: 3 }, { typeId: 'sweeper_sparker', weight: 2 }] },
  { id: 'l5_sweeper_foreman', level: 5, place: 'sweeper_yard', radius: 6, count: 1, respawnSec: 600, once: true, types: [{ typeId: 'sweeper_foreman', weight: 1 }] },

  // ------------------------------------------------ L4 Lantern Market (4-6)
  { id: 'l4_streets', level: 4, place: 'streets', radius: 220, count: 16, respawnSec: 45, types: [{ typeId: 'market_tough', weight: 3 }, { typeId: 'visor_blade', weight: 2 }, { typeId: 'visor_gunner', weight: 2 }] },
  { id: 'l4_red_pole_den', level: 4, place: 'red_pole_den', radius: 14, count: 8, respawnSec: 45, types: [{ typeId: 'visor_blade', weight: 3 }, { typeId: 'visor_gunner', weight: 2 }] },
  { id: 'l4_cricket_pit', level: 4, place: 'cricket_pit', radius: 10, count: 5, respawnSec: 50, types: [{ typeId: 'pit_brawler', weight: 3 }, { typeId: 'market_tough', weight: 1 }] },
  { id: 'l4_mahjong_backroom', level: 4, place: 'mahjong', radius: 7, count: 2, respawnSec: 60, types: [{ typeId: 'visor_gunner', weight: 1 }] },
  { id: 'l4_pit_champion', level: 4, place: 'cricket_pit', radius: 4, count: 1, respawnSec: 600, once: true, types: [{ typeId: 'pit_champion', weight: 1 }] },

  // ------------------------------------------------ L6 Teahouse Terraces (4-6)
  { id: 'l6_streets', level: 6, place: 'streets', radius: 220, count: 14, respawnSec: 50, types: [{ typeId: 'visor_blade', weight: 3 }, { typeId: 'visor_gunner', weight: 2 }, { typeId: 'market_tough', weight: 1 }] },
  { id: 'l6_visor_roost', level: 6, place: 'visor_roost', radius: 14, count: 8, respawnSec: 45, types: [{ typeId: 'visor_gunner', weight: 3 }, { typeId: 'visor_blade', weight: 2 }, { typeId: 'painted_face', weight: 1 }] },
  { id: 'l6_opera_wings', level: 6, place: 'opera', radius: 16, count: 4, respawnSec: 60, types: [{ typeId: 'painted_face', weight: 2 }, { typeId: 'visor_blade', weight: 1 }] },
  { id: 'l6_roost_hawk', level: 6, place: 'visor_roost', radius: 6, count: 1, respawnSec: 600, once: true, types: [{ typeId: 'roost_hawk', weight: 1 }] },

  // ------------------------------------------------ L3 Ghost Alleys (7-9)
  { id: 'l3_streets', level: 3, place: 'streets', radius: 220, count: 18, respawnSec: 45, types: [{ typeId: 'wired_jiangshi', weight: 4 }, { typeId: 'paper_bride', weight: 1 }, { typeId: 'iron_rail_cutter', weight: 1 }] },
  { id: 'l3_coffin_row', level: 3, place: 'coffin_row', radius: 14, count: 8, respawnSec: 40, types: [{ typeId: 'wired_jiangshi', weight: 3 }, { typeId: 'paper_bride', weight: 1 }] },
  { id: 'l3_ossuary', level: 3, place: 'ossuary', radius: 14, count: 7, respawnSec: 45, types: [{ typeId: 'wired_jiangshi', weight: 2 }, { typeId: 'paper_bride', weight: 2 }] },
  { id: 'l3_ink_pool', level: 3, place: 'ink_pool', radius: 12, count: 5, respawnSec: 50, types: [{ typeId: 'wired_jiangshi', weight: 1 }, { typeId: 'paper_bride', weight: 1 }] },
  { id: 'l3_paper_street', level: 3, place: 'paper_street', radius: 16, count: 3, respawnSec: 60, types: [{ typeId: 'paper_bride', weight: 1 }] },
  { id: 'l3_coffin_matron', level: 3, place: 'coffin_row', radius: 6, count: 1, respawnSec: 600, once: true, types: [{ typeId: 'coffin_matron', weight: 1 }] },

  // ------------------------------------------------ L7 Rail City (7-9)
  { id: 'l7_streets', level: 7, place: 'streets', radius: 220, count: 18, respawnSec: 45, types: [{ typeId: 'iron_rail_cutter', weight: 3 }, { typeId: 'iron_rail_shooter', weight: 2 }, { typeId: 'signal_drone', weight: 2 }, { typeId: 'iron_rail_breaker', weight: 1 }] },
  { id: 'l7_depot', level: 7, place: 'depot', radius: 14, count: 8, respawnSec: 40, types: [{ typeId: 'iron_rail_cutter', weight: 2 }, { typeId: 'iron_rail_breaker', weight: 2 }, { typeId: 'iron_rail_shooter', weight: 1 }] },
  { id: 'l7_iron_rail_hq', level: 7, place: 'iron_rail_hq', radius: 14, count: 9, respawnSec: 45, types: [{ typeId: 'iron_rail_cutter', weight: 2 }, { typeId: 'iron_rail_shooter', weight: 2 }, { typeId: 'iron_rail_breaker', weight: 1 }] },
  { id: 'l7_needle_tower', level: 7, place: 'needle_tower', radius: 12, count: 5, respawnSec: 50, types: [{ typeId: 'signal_drone', weight: 3 }, { typeId: 'iron_rail_shooter', weight: 1 }] },
  { id: 'l7_signal_tower', level: 7, place: 'signal_tower', radius: 8, count: 4, respawnSec: 50, types: [{ typeId: 'signal_drone', weight: 1 }] },
  { id: 'l7_chop_shop_chan', level: 7, place: 'depot', radius: 6, count: 1, respawnSec: 600, once: true, types: [{ typeId: 'chop_shop_chan', weight: 1 }] },

  // ------------------------------------------------ L2 Rust Foundry (10-12)
  { id: 'l2_streets', level: 2, place: 'streets', radius: 220, count: 18, respawnSec: 45, types: [{ typeId: 'rust_welder', weight: 3 }, { typeId: 'smelter_drone', weight: 2 }, { typeId: 'furnace_enforcer', weight: 1 }] },
  { id: 'l2_scrapyard', level: 2, place: 'scrapyard', radius: 16, count: 8, respawnSec: 40, types: [{ typeId: 'scrap_mech', weight: 3 }, { typeId: 'smelter_drone', weight: 1 }] },
  { id: 'l2_slag_pit', level: 2, place: 'slag_pit', radius: 16, count: 6, respawnSec: 50, types: [{ typeId: 'rust_welder', weight: 2 }, { typeId: 'furnace_enforcer', weight: 1 }] },
  { id: 'l2_coolant_canal', level: 2, place: 'coolant_canal', radius: 14, count: 6, respawnSec: 45, types: [{ typeId: 'smelter_drone', weight: 2 }, { typeId: 'rust_welder', weight: 1 }] },
  { id: 'l2_great_furnace', level: 2, place: 'great_furnace', radius: 16, count: 6, respawnSec: 50, types: [{ typeId: 'furnace_enforcer', weight: 2 }, { typeId: 'rust_welder', weight: 2 }] },
  { id: 'l2_pump_hall', level: 2, place: 'pump_hall', radius: 14, count: 4, respawnSec: 55, types: [{ typeId: 'rust_welder', weight: 1 }] },
  { id: 'l2_slag_king', level: 2, place: 'slag_pit', radius: 6, count: 1, respawnSec: 600, once: true, types: [{ typeId: 'slag_king', weight: 1 }] },

  // ------------------------------------------------ L8 Cloud Pavilions (10-12)
  { id: 'l8_streets', level: 8, place: 'streets', radius: 220, count: 16, respawnSec: 50, types: [{ typeId: 'porcelain_guard', weight: 3 }, { typeId: 'crane_drone', weight: 2 }, { typeId: 'pavilion_enforcer', weight: 2 }] },
  { id: 'l8_barracks', level: 8, place: 'barracks', radius: 14, count: 9, respawnSec: 40, types: [{ typeId: 'porcelain_guard', weight: 3 }, { typeId: 'glaze_lancer', weight: 2 }] },
  { id: 'l8_observatory', level: 8, place: 'observatory', radius: 10, count: 5, respawnSec: 50, types: [{ typeId: 'crane_drone', weight: 1 }] },
  { id: 'l8_pagoda_root', level: 8, place: 'pagoda_root', radius: 8, count: 4, respawnSec: 55, types: [{ typeId: 'glaze_lancer', weight: 1 }, { typeId: 'crane_drone', weight: 1 }] },
  { id: 'l8_jade_garden_edge', level: 8, place: 'jade_garden', radius: 18, count: 3, respawnSec: 60, types: [{ typeId: 'crane_drone', weight: 1 }] },

  // ------------------------------------------------ L1 The Sump (13-15)
  { id: 'l1_streets', level: 1, place: 'streets', radius: 220, count: 18, respawnSec: 45, types: [{ typeId: 'drowned_one', weight: 3 }, { typeId: 'net_drowned', weight: 2 }, { typeId: 'sump_jiangshi', weight: 2 }] },
  { id: 'l1_shanty', level: 1, place: 'shanty', radius: 16, count: 8, respawnSec: 40, types: [{ typeId: 'drowned_one', weight: 2 }, { typeId: 'net_drowned', weight: 2 }] },
  { id: 'l1_drowned_shrine', level: 1, place: 'drowned_shrine', radius: 12, count: 6, respawnSec: 45, types: [{ typeId: 'drowned_one', weight: 2 }, { typeId: 'sump_jiangshi', weight: 1 }] },
  { id: 'l1_fort_gate', level: 1, place: 'fort_gate', radius: 10, count: 5, respawnSec: 50, types: [{ typeId: 'ghost_soldier', weight: 2 }, { typeId: 'ghost_bannerman', weight: 1 }] },
  { id: 'l1_fort_breach', level: 1, place: 'fort_breach', radius: 8, count: 5, respawnSec: 50, types: [{ typeId: 'ghost_soldier', weight: 1 }, { typeId: 'ghost_bannerman', weight: 1 }] },
  { id: 'l1_gangway', level: 1, place: 'gangway', radius: 8, count: 5, respawnSec: 50, types: [{ typeId: 'carp_bouncer', weight: 2 }, { typeId: 'carp_croupier', weight: 1 }, { typeId: 'carp_waiter', weight: 1 }] },

  // ------------------------------------------------ L9 The Crown (16-18, endgame 20)
  { id: 'l9_streets', level: 9, place: 'streets', radius: 220, count: 16, respawnSec: 50, types: [{ typeId: 'storm_monk', weight: 3 }, { typeId: 'crown_hornet', weight: 3 }, { typeId: 'struck_elder', weight: 1 }] },
  { id: 'l9_antenna_forest', level: 9, place: 'antenna_forest', radius: 20, count: 9, respawnSec: 40, types: [{ typeId: 'crown_hornet', weight: 3 }, { typeId: 'struck_elder', weight: 2 }, { typeId: 'storm_monk', weight: 1 }] },
  { id: 'l9_storm_temple', level: 9, place: 'storm_temple', radius: 14, count: 8, respawnSec: 45, types: [{ typeId: 'storm_monk', weight: 3 }, { typeId: 'wire_acolyte', weight: 1 }] },
  { id: 'l9_pagoda_roof', level: 9, place: 'pagoda_roof', radius: 12, count: 5, respawnSec: 50, types: [{ typeId: 'pagoda_warden', weight: 2 }, { typeId: 'wire_acolyte', weight: 2 }] },
  { id: 'l9_crown_landing', level: 9, place: 'crown_landing', radius: 10, count: 3, respawnSec: 60, types: [{ typeId: 'crown_hornet', weight: 1 }] },
  { id: 'l9_thunder_prior', level: 9, place: 'storm_temple', radius: 6, count: 1, respawnSec: 600, once: true, types: [{ typeId: 'thunder_prior', weight: 1 }] },
  // endgame (20)
  { id: 'l9_typhoon_wall', level: 9, place: 'typhoon_vista', radius: 10, count: 7, respawnSec: 45, types: [{ typeId: 'typhoon_monk', weight: 2 }, { typeId: 'tempest_drone', weight: 2 }, { typeId: 'coil_warden', weight: 1 }] },
  { id: 'l9_antenna_deep', level: 9, place: 'antenna_forest', radius: 12, count: 6, respawnSec: 50, types: [{ typeId: 'ascended_jiangshi', weight: 1 }, { typeId: 'coil_warden', weight: 2 }, { typeId: 'tempest_drone', weight: 1 }] },
  { id: 'l9_iron_kite', level: 9, place: 'typhoon_vista', radius: 8, count: 1, respawnSec: 900, once: true, types: [{ typeId: 'iron_kite', weight: 1 }] },
  { id: 'l9_hollow_emperor', level: 9, place: 'antenna_forest', radius: 8, count: 1, respawnSec: 900, once: true, types: [{ typeId: 'hollow_emperor', weight: 1 }] },
];
