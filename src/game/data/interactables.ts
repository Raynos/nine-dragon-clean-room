// World objects the player can use. Locked ones wait for a quest step's WorldDirective.enable.
// Special ids the runtime handles: seal_1..seal_9, door_fort / door_restaurant / door_pagoda, dock_1..dock_9, bounty_board,
// lever_signal, lever_damper, tap_rat_1..3, valve_1..3.

import type { InteractableDef } from '../types';

export const INTERACTABLES: InteractableDef[] = [
  // ------------------------------------------------ the nine Dragon Seals (龍印)
  { id: 'seal_5', kind: 'seal', place: 'heart_pavilion', prompt: 'Press the jade seal into the Dragon Seal', locked: true, once: true },
  { id: 'seal_4', kind: 'seal', place: 'market_cross', dz: -6, prompt: 'Relight the Dragon Seal', locked: true, once: true },
  { id: 'seal_6', kind: 'seal', place: 'opera', dy: 4, prompt: 'Reach into the dragon headdress', locked: true, once: true },
  { id: 'seal_3', kind: 'seal', place: 'ossuary', dx: -4, prompt: 'Relight the Dragon Seal', locked: true, once: true },
  { id: 'seal_7', kind: 'seal', place: 'needle_tower', dy: 14, prompt: 'Relight the Dragon Seal on the track', locked: true, once: true },
  { id: 'seal_2', kind: 'seal', place: 'great_furnace', dz: 6, prompt: 'Pull the seal from the damper and relight it', locked: true, once: true },
  { id: 'seal_8', kind: 'seal', place: 'jade_garden', dz: -4, prompt: 'Relight the Dragon Seal under the moon bridge', locked: true, once: true },
  { id: 'seal_1', kind: 'seal', place: 'fort_gate', prompt: 'Set the sump seal back in the fort gate', locked: true, once: true },
  { id: 'seal_9', kind: 'seal', place: 'pagoda_roof', dx: 4, prompt: 'Light the ninth seal', locked: true, once: true },

  // ------------------------------------------------ dungeon doors, dock, bounty board
  { id: 'door_fort', kind: 'door', place: 'fort_breach', prompt: 'Squeeze through the breach', locked: true },
  { id: 'door_restaurant', kind: 'door', place: 'gangway', dz: 4, prompt: 'Show your invitation and board the Golden Carp', locked: true },
  { id: 'door_pagoda', kind: 'door', place: 'pagoda_roof', prompt: 'Turn the root key in the pagoda roof hatch', locked: true },
  // Docks are not `locked`: the engine refuses them until the dragonLine ability is owned (see Rpg.canInteract).
  { id: 'dock_1', kind: 'dock', place: 'dock_1', prompt: 'Call the Dragon Line' },
  { id: 'dock_2', kind: 'dock', place: 'dock_2', prompt: 'Call the Dragon Line' },
  { id: 'dock_3', kind: 'dock', place: 'dock_3', prompt: 'Call the Dragon Line' },
  { id: 'dock_4', kind: 'dock', place: 'dock_4', prompt: 'Call the Dragon Line' },
  { id: 'dock_5', kind: 'dock', place: 'dock_5', prompt: 'Call the Dragon Line' },
  { id: 'dock_6', kind: 'dock', place: 'dock_6', prompt: 'Call the Dragon Line' },
  { id: 'dock_7', kind: 'dock', place: 'dock_7', prompt: 'Call the Dragon Line' },
  { id: 'dock_8', kind: 'dock', place: 'dock_8', prompt: 'Call the Dragon Line' },
  { id: 'dock_9', kind: 'dock', place: 'dock_9', prompt: 'Call the Dragon Line' },
  { id: 'bounty_board', kind: 'board', place: 'bounty_wall', prompt: 'Read the bounty notices' },

  // ------------------------------------------------ levers, valves, terminals, bells
  { id: 'tap_rat_1', kind: 'lever', place: 'rat_alley', dx: -6, dz: 3, prompt: 'Rip the wire-tap off the dragon vein', locked: true, once: true },
  { id: 'tap_rat_2', kind: 'lever', place: 'rat_alley', dx: 5, dz: -5, dy: 3, prompt: 'Rip the wire-tap off the dragon vein', locked: true, once: true },
  { id: 'tap_rat_3', kind: 'lever', place: 'rat_alley', dx: 10, dz: 6, prompt: 'Rip the wire-tap off the dragon vein', locked: true, once: true },
  { id: 'lever_signal', kind: 'lever', place: 'signal_tower', dy: 6, prompt: 'Throw the great brass lever', locked: true, once: true },
  { id: 'lever_damper', kind: 'lever', place: 'great_furnace', dx: -6, dy: 4, prompt: 'Heave the furnace damper open', locked: true, once: true },
  { id: 'valve_1', kind: 'lever', place: 'pump_hall', dx: -8, prompt: 'Turn the pressure valve', locked: true, once: true },
  { id: 'valve_2', kind: 'lever', place: 'pump_hall', dx: 6, dz: -6, dy: 5, prompt: 'Turn the pressure valve', locked: true, once: true },
  { id: 'valve_3', kind: 'lever', place: 'pump_hall', dx: 4, dz: 8, prompt: 'Turn the pressure valve', locked: true, once: true },
  { id: 'switch_bokbok', kind: 'terminal', place: 'sweeper_yard', dx: 5, dz: 4, prompt: "Hold Bok-Bok's reset button", locked: true, once: true },
  { id: 'terminal_signal', kind: 'terminal', place: 'signal_tower', dx: 3, dz: 7.5, prompt: 'Clear the jammed signal board', locked: true, once: true },
  { id: 'terminal_armillary', kind: 'terminal', place: 'observatory', prompt: 'Re-align the armillary sphere', locked: true, once: true },
  { id: 'terminal_mast', kind: 'terminal', place: 'crown_landing', dx: -6, dy: 8, prompt: 'Reset the relay mast', locked: true, once: true },
  { id: 'bell_tin_hau', kind: 'bell', place: 'shrine', dx: 3, prompt: 'Ring the temple bell' },
  { id: 'bell_antenna', kind: 'bell', place: 'antenna_forest', dy: 12, prompt: 'Strike the mast bell', locked: true, once: true },
  { id: 'bell_temple', kind: 'bell', place: 'storm_temple', prompt: 'Strike the storm bell', locked: true, once: true },
  { id: 'bell_typhoon', kind: 'bell', place: 'typhoon_vista', dx: 4, prompt: 'Strike the bell at the edge of the storm', locked: true, once: true },

  // ------------------------------------------------ shrines (heal)
  { id: 'shrine_tin_hau', kind: 'shrine', place: 'shrine', prompt: 'Light incense for Tin Hau' },
  { id: 'shrine_earth_god', kind: 'shrine', place: 'noodle', dx: 6, dz: 3, prompt: 'Bow to the Earth God' },
  { id: 'shrine_terrace', kind: 'shrine', place: 'bird_garden', dx: -6, prompt: 'Pour tea for the garden spirit' },
  { id: 'shrine_paper', kind: 'shrine', place: 'priest', dx: 4, prompt: 'Burn joss paper at the altar' },
  { id: 'shrine_rail', kind: 'shrine', place: 'station_south', dx: -6, prompt: "Touch the conductors' shrine" },
  { id: 'shrine_furnace', kind: 'shrine', place: 'great_furnace', dx: 10, dz: 8, prompt: 'Offer ash to the Furnace God' },
  { id: 'shrine_jade', kind: 'shrine', place: 'jade_garden', dx: 8, dz: 6, prompt: 'Rest by the koi pond' },
  { id: 'shrine_drowned', kind: 'shrine', place: 'drowned_shrine', prompt: 'Kneel in the rain' },
  { id: 'shrine_storm', kind: 'shrine', place: 'storm_temple', dx: -6, prompt: 'Pray to the Thunder God' },

  // ------------------------------------------------ quest caches (unlocked by their quests)
  { id: 'safe_mahjong', kind: 'chest', place: 'mahjong', dx: 3, dz: -4, prompt: "Crack Fat Cheung's back-room safe", locked: true, once: true, loot: [{ itemId: 'q_mahjong_ledger', count: 1 }, { cash: 60, count: 1 }] },
  { id: 'cache_broth', kind: 'chest', place: 'red_pole_den', dx: -6, dz: 4, prompt: 'Search the den strongbox', locked: true, once: true, loot: [{ itemId: 'q_broth_recipe', count: 1 }] },
  { id: 'cage_songbird', kind: 'cache', place: 'visor_roost', dx: 6, dy: 0.5, prompt: 'Unhook the birdcage', locked: true, once: true, loot: [{ itemId: 'q_songbird', count: 1 }] },
  { id: 'cache_indenture', kind: 'chest', place: 'visor_roost', dx: -5, dz: 5, prompt: "Open the Visors' paper chest", locked: true, once: true, loot: [{ itemId: 'q_indenture', count: 1 }, { cash: 80, count: 1 }] },
  { id: 'coffin_kam', kind: 'chest', place: 'coffin_row', dx: 4, dz: -6, dy: 3, prompt: "Settle Old Kam back in his coffin", locked: true, once: true },
  { id: 'cache_hairpin', kind: 'chest', place: 'barracks', dx: 6, dz: -4, prompt: "Search the captain's footlocker", locked: true, once: true, loot: [{ itemId: 'q_jade_hairpin', count: 1 }] },
  { id: 'cache_kite', kind: 'cache', place: 'typhoon_vista', dx: -4, dz: 3, prompt: 'Let the last kite go', locked: true, once: true },

  // ------------------------------------------------ chests and caches (one-time loot)
  { id: 'cache_banyan_roots', kind: 'cache', place: 'wishing_tree', dx: 3, dy: 6, prompt: 'Search the hollow in the banyan', once: true, loot: [{ cash: 40, count: 1 }, { itemId: 'charm_red_string', count: 1 }] },
  { id: 'chest_rat_stash', kind: 'chest', place: 'rat_alley', dx: -12, dz: -6, prompt: "Open the Rat Gang's stash", once: true, loot: [{ cash: 60, count: 1 }, { itemId: 'dumpling_har_gow', count: 3 }] },
  { id: 'chest_teahouse_attic', kind: 'chest', place: 'teahouse', dx: -3, dy: 10, prompt: 'Open the trunk on the teahouse roof', once: true, loot: [{ itemId: 'charm_jade_rabbit', count: 1 }, { itemId: 'tea_puer', count: 2 }] },
  { id: 'cache_lantern_roof', kind: 'cache', place: 'market_cross', dx: 12, dy: 12, prompt: 'Search the lantern roof', once: true, loot: [{ cash: 90, count: 1 }, { itemId: 'mat_neon_tube', count: 3 }] },
  { id: 'chest_mahjong_kitty', kind: 'chest', place: 'mahjong', dx: -4, dz: 6, prompt: 'Empty the house kitty', once: true, loot: [{ cash: 150, count: 1 }] },
  { id: 'cache_stage_rafters', kind: 'cache', place: 'opera', dz: -14, dy: 10.6, prompt: 'Search the stage rafters', once: true, loot: [{ itemId: 'charm_paper_crane', count: 1 }, { cash: 80, count: 1 }] },
  { id: 'chest_roost_strongbox', kind: 'chest', place: 'visor_roost', dx: 2, dz: -8, prompt: 'Open the roost strongbox', once: true, loot: [{ cash: 120, count: 1 }, { itemId: 'mat_neon_tube', count: 4 }] },
  { id: 'cache_paper_mansion', kind: 'cache', place: 'paper_street', dx: -8, dz: 4, prompt: 'Look inside the paper mansion', once: true, loot: [{ cash: 140, count: 1 }, { itemId: 'talisman_vermilion', count: 2 }] },
  { id: 'chest_ossuary_urn', kind: 'chest', place: 'ossuary', dx: 6, dz: 6, prompt: 'Open the bone urn', once: true, loot: [{ itemId: 'mat_neon_tube', count: 5 }, { itemId: 'tonic_ginseng', count: 2 }] },
  { id: 'cache_needle_ledge', kind: 'cache', place: 'needle_tower', dx: 8.6, dy: 19.2, prompt: 'Search the high ledge', once: true, loot: [{ cash: 200, count: 1 }, { itemId: 'charm_monkey_knot', count: 1 }] },
  { id: 'chest_depot_lockbox', kind: 'chest', place: 'depot', dx: -8, dz: -4, prompt: "Open Chan's lockbox", once: true, loot: [{ cash: 180, count: 1 }, { itemId: 'dit_da_jow', count: 3 }] },
  { id: 'chest_slag_strongbox', kind: 'chest', place: 'slag_pit', dx: 8, dz: 8, prompt: 'Open the cooled strongbox', once: true, loot: [{ itemId: 'mat_jade_chip', count: 3 }, { cash: 220, count: 1 }] },
  { id: 'cache_canal_pipe', kind: 'cache', place: 'coolant_canal', dx: -6, dy: 6, prompt: 'Reach into the overflow pipe', once: true, loot: [{ itemId: 'tonic_ginseng', count: 3 }, { cash: 160, count: 1 }] },
  { id: 'cache_moon_bridge', kind: 'cache', place: 'jade_garden', dz: -4, dy: 3.2, prompt: 'Search under the moon bridge', once: true, loot: [{ itemId: 'tea_iron_goddess', count: 3 }, { cash: 240, count: 1 }] },
  { id: 'chest_barracks_armoury', kind: 'chest', place: 'barracks', dx: -8, dz: 6, prompt: 'Break open the armoury chest', once: true, loot: [{ itemId: 'charm_porcelain_heart', count: 1 }, { itemId: 'mat_jade_chip', count: 2 }] },
  { id: 'chest_shanty_stilts', kind: 'chest', place: 'shanty', dx: 10, dz: -6, dy: -2, prompt: 'Haul up the sunken chest', once: true, loot: [{ cash: 300, count: 1 }, { itemId: 'junk_sump_pearl', count: 4 }] },
  { id: 'cache_shrine_offerings', kind: 'cache', place: 'drowned_shrine', dx: -5, dz: 5, prompt: 'Take the untouched offerings', once: true, loot: [{ itemId: 'congee_century', count: 3 }, { itemId: 'mat_jade_chip', count: 3 }] },
  { id: 'cache_antenna_nest', kind: 'cache', place: 'antenna_forest', dx: 8, dy: 20, prompt: 'Search the dish at the top of the mast', once: true, loot: [{ itemId: 'mat_dragon_scale', count: 2 }, { cash: 400, count: 1 }] },
  { id: 'chest_temple_reliquary', kind: 'chest', place: 'storm_temple', dx: 6, dz: -6, prompt: 'Open the reliquary', once: true, loot: [{ itemId: 'charm_typhoon_bell', count: 1 }, { itemId: 'pill_dragon_vein', count: 2 }] },
  { id: 'chest_typhoon_wall', kind: 'chest', place: 'typhoon_vista', dx: 6, dz: 6, prompt: 'Pry open the storm-sealed chest', once: true, loot: [{ itemId: 'mat_dragon_scale', count: 4 }, { cash: 800, count: 1 }] },

  // ------------------------------------------------ collectibles · L5 Door Gods (on the gates and doors of Taiping)
  { id: 'cl_dg_qin', kind: 'scroll', place: 'gate_north', dx: -6, dy: 3, prompt: 'Peel the door-god print', collectible: 'col_dg_qin', once: true },
  { id: 'cl_dg_yuchi', kind: 'scroll', place: 'gate_north', dx: 6, dy: 3, prompt: 'Peel the door-god print', collectible: 'col_dg_yuchi', once: true },
  { id: 'cl_dg_zhongkui', kind: 'scroll', place: 'bonesetter', dx: 3, dy: 2, prompt: 'Take the Zhong Kui print from the clinic door', collectible: 'col_dg_zhongkui', once: true },
  { id: 'cl_dg_shentu', kind: 'scroll', place: 'gate_east', dz: -6, dy: 3, prompt: 'Peel the door-god print', collectible: 'col_dg_shentu', once: true },
  { id: 'cl_dg_yulei', kind: 'scroll', place: 'gate_west', dz: 6, dy: 3, prompt: 'Peel the door-god print', collectible: 'col_dg_yulei', once: true },
  // L4 Mahjong tiles
  { id: 'cl_mj_east', kind: 'cache', place: 'mahjong', dx: -6, dz: -3, prompt: 'Pick up the dropped tile', collectible: 'col_mj_east', once: true },
  { id: 'cl_mj_red', kind: 'cache', place: 'red_pole_den', dx: 8, dz: -8, prompt: 'Pick up the tile', collectible: 'col_mj_red', once: true },
  { id: 'cl_mj_green', kind: 'cache', place: 'cricket_pit', dx: -7, dy: 2, prompt: 'Pick up the tile from the benches', collectible: 'col_mj_green', once: true },
  { id: 'cl_mj_white', kind: 'cache', place: 'fortune', dx: 3, prompt: "Take the tile from the Seer's bowl", collectible: 'col_mj_white', once: true },
  { id: 'cl_mj_one_circle', kind: 'cache', place: 'dock_4', dx: -4, dz: 3, prompt: 'Pick up the tile by the rim', collectible: 'col_mj_one_circle', once: true },
  // L6 Opera masks
  { id: 'cl_mask_red', kind: 'cache', place: 'opera', dx: -10, dz: -6, prompt: 'Take the mask from the costume rack', collectible: 'col_mask_red', once: true },
  { id: 'cl_mask_black', kind: 'cache', place: 'calligrapher', dx: 4, dy: 2, prompt: 'Take the mask from the studio wall', collectible: 'col_mask_black', once: true },
  { id: 'cl_mask_white', kind: 'cache', place: 'visor_roost', dx: -10, dy: 0, prompt: 'Take the mask from the roost', collectible: 'col_mask_white', once: true },
  { id: 'cl_mask_gold', kind: 'cache', place: 'cablecar_6', dx: 4, dy: 8, prompt: 'Take the mask from the pylon', collectible: 'col_mask_gold', once: true },
  { id: 'cl_mask_blue', kind: 'cache', place: 'bird_garden', dx: 6, dz: 6, prompt: 'Take the mask from the birdcage', collectible: 'col_mask_blue', once: true },
  // L3 Talismans
  { id: 'cl_fu_thunder', kind: 'scroll', place: 'priest', dx: -4, dy: 2, prompt: 'Take the talisman', collectible: 'col_fu_thunder', once: true },
  { id: 'cl_fu_stilling', kind: 'scroll', place: 'coffin_row', dx: -8, dy: 6, prompt: 'Take the talisman from the coffin drawer', collectible: 'col_fu_stilling', once: true },
  { id: 'cl_fu_house', kind: 'scroll', place: 'paper_street', dx: 10, dy: 3, prompt: 'Take the talisman from the lintel', collectible: 'col_fu_house', once: true },
  { id: 'cl_fu_hungry', kind: 'scroll', place: 'ink_pool', dx: 6, dz: -4, prompt: 'Take the talisman from the drowned shrine', collectible: 'col_fu_hungry', once: true },
  { id: 'cl_fu_road', kind: 'scroll', place: 'black_clinic', dz: 4, dy: 2, prompt: 'Take the talisman pinned over the operating chair', collectible: 'col_fu_road', once: true },
  // L7 Monorail tokens
  { id: 'cl_tok_red', kind: 'cache', place: 'station_south', dx: 6, dy: 0, prompt: 'Pick up the token on the platform', collectible: 'col_tok_red', once: true },
  { id: 'cl_tok_jade', kind: 'cache', place: 'depot', dx: 10, dz: 8, prompt: 'Pry the token out of the old Jade Line car', collectible: 'col_tok_jade', once: true },
  { id: 'cl_tok_needle', kind: 'cache', place: 'needle_tower', dx: -6, dy: 0.2, prompt: 'Pick up the token from the gantry', collectible: 'col_tok_needle', once: true },
  { id: 'cl_tok_night', kind: 'cache', place: 'station_north', dx: -6, dy: 0, prompt: 'Pick up the token from the night bench', collectible: 'col_tok_night', once: true },
  { id: 'cl_tok_founder', kind: 'cache', place: 'signal_tower', dz: -4, dy: 18.2, prompt: 'Take the token from the top of the tower', collectible: 'col_tok_founder', once: true },
  // L2 Shift tallies
  { id: 'cl_tally_dawn', kind: 'cache', place: 'pump_hall', dx: -10, dz: -6, prompt: 'Take the tally from the shift board', collectible: 'col_tally_dawn', once: true },
  { id: 'cl_tally_ash', kind: 'cache', place: 'great_furnace', dx: 4, dy: 8, prompt: 'Take the tally from the catwalk', collectible: 'col_tally_ash', once: true },
  { id: 'cl_tally_ember', kind: 'cache', place: 'scrapyard', dx: -8, dy: 6, prompt: 'Dig the tally out of the scrap', collectible: 'col_tally_ember', once: true },
  { id: 'cl_tally_slag', kind: 'cache', place: 'slag_pit', dx: -8, dz: 4, prompt: 'Pick the tally out of the slag', collectible: 'col_tally_slag', once: true },
  { id: 'cl_tally_ghost', kind: 'cache', place: 'coolant_canal', dx: 6, dz: 4, dy: -2, prompt: 'Fish the tally out of the coolant', collectible: 'col_tally_ghost', once: true },
  // L8 Star charts
  { id: 'cl_star_dragon', kind: 'scroll', place: 'observatory', dx: 4, dz: 4, prompt: 'Take the star chart', collectible: 'col_star_dragon', once: true },
  { id: 'cl_star_tiger', kind: 'scroll', place: 'barracks', dx: 10, dy: 4, prompt: 'Take the star chart', collectible: 'col_star_tiger', once: true },
  { id: 'cl_star_bird', kind: 'scroll', place: 'glass_teahouse', dx: -4, dy: 3, prompt: 'Take the star chart', collectible: 'col_star_bird', once: true },
  { id: 'cl_star_tortoise', kind: 'scroll', place: 'archive', dx: 5, dz: -3, prompt: 'Take the star chart', collectible: 'col_star_tortoise', once: true },
  { id: 'cl_star_yellow', kind: 'scroll', place: 'pagoda_root', dy: 6, prompt: 'Take the star chart from the humming root', collectible: 'col_star_yellow', once: true },
  // L1 Letters in bottles
  { id: 'cl_letter_son', kind: 'scroll', place: 'sump_dock', dx: -6, dz: 4, prompt: 'Uncork the bottle', collectible: 'col_letter_son', once: true },
  { id: 'cl_letter_debt', kind: 'scroll', place: 'shanty', dx: -8, dz: 6, prompt: 'Uncork the bottle', collectible: 'col_letter_debt', once: true },
  { id: 'cl_letter_wedding', kind: 'scroll', place: 'gangway', dx: -5, dz: -3, prompt: 'Uncork the bottle', collectible: 'col_letter_wedding', once: true },
  { id: 'cl_letter_rollcall', kind: 'scroll', place: 'fort_gate', dx: 6, dz: 4, prompt: 'Uncork the bottle', collectible: 'col_letter_rollcall', once: true },
  { id: 'cl_letter_ferry', kind: 'scroll', place: 'ferryman', dx: 3, dz: -2, prompt: 'Uncork the bottle', collectible: 'col_letter_ferry', once: true },
  // L9 Wind chimes
  { id: 'cl_chime_copper', kind: 'cache', place: 'crown_landing', dx: 4, dy: 3, prompt: 'Unhook the wind chime', collectible: 'col_chime_copper', once: true },
  { id: 'cl_chime_jade', kind: 'cache', place: 'storm_temple', dx: -8, dy: 5, prompt: 'Unhook the wind chime', collectible: 'col_chime_jade', once: true },
  { id: 'cl_chime_glass', kind: 'cache', place: 'antenna_forest', dx: -10, dy: 15, prompt: 'Unhook the wind chime', collectible: 'col_chime_glass', once: true },
  { id: 'cl_chime_iron', kind: 'cache', place: 'pagoda_roof', dx: -6, dz: 6, prompt: 'Unhook the wind chime', collectible: 'col_chime_iron', once: true },
  { id: 'cl_chime_bone', kind: 'cache', place: 'typhoon_vista', dx: 2, dy: 4, prompt: 'Unhook the wind chime', collectible: 'col_chime_bone', once: true },
];
