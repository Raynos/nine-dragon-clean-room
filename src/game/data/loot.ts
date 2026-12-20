// Loot tables, rolled once per kill. Cash is scaled by enemy level by the engine; item rolls are independent.

import type { LootTableDef } from '../types';

export const LOOT_TABLES: LootTableDef[] = [
  // ---- 1-3
  {
    id: 'loot_rat', cash: [3, 8],
    rolls: [
      { item: 'egg_tart', chance: 0.08 },
      { item: 'bun_pineapple', chance: 0.06 },
      { item: 'mat_scrap', chance: 0.12 },
      { item: 'junk_brass_button', chance: 0.2, min: 1, max: 3 },
      { item: 'q_offering_purse', chance: 0.2 },
    ],
  },
  {
    id: 'loot_sweeper', cash: [2, 6],
    rolls: [
      { item: 'tea_chrysanthemum', chance: 0.05 },
      { item: 'mat_scrap', chance: 0.25, min: 1, max: 2 },
      { item: 'junk_brass_button', chance: 0.1 },
      { item: 'q_red_ribbon', chance: 0.25 },
    ],
  },
  // ---- 4-6
  {
    id: 'loot_visor', cash: [8, 16],
    rolls: [
      { item: 'dumpling_har_gow', chance: 0.08 },
      { item: 'tea_chrysanthemum', chance: 0.06 },
      { item: 'mat_scrap', chance: 0.2, min: 1, max: 2 },
      { item: 'mat_neon_tube', chance: 0.12 },
      { item: 'junk_visor_shard', chance: 0.25 },
      { item: 'q_pheasant_feather', chance: 0.18 },
    ],
  },
  {
    id: 'loot_market', cash: [6, 14],
    rolls: [
      { item: 'dumpling_har_gow', chance: 0.1 },
      { item: 'bun_pineapple', chance: 0.1 },
      { item: 'mat_scrap', chance: 0.15 },
      { item: 'mat_neon_tube', chance: 0.08 },
      { item: 'junk_visor_shard', chance: 0.1 },
    ],
  },
  // ---- 7-9
  {
    id: 'loot_ghost', cash: [12, 22],
    rolls: [
      { item: 'congee_century', chance: 0.06 },
      { item: 'talisman_vermilion', chance: 0.05 },
      { item: 'mat_neon_tube', chance: 0.15 },
      { item: 'junk_paper_tag', chance: 0.3, min: 1, max: 2 },
      { item: 'q_wire_spine', chance: 0.15 },
    ],
  },
  {
    id: 'loot_rail', cash: [14, 26],
    rolls: [
      { item: 'dumpling_har_gow', chance: 0.08 },
      { item: 'dit_da_jow', chance: 0.05 },
      { item: 'mat_scrap', chance: 0.2, min: 1, max: 3 },
      { item: 'mat_neon_tube', chance: 0.18 },
      { item: 'junk_rail_spike', chance: 0.25 },
    ],
  },
  // ---- 10-12
  {
    id: 'loot_foundry', cash: [20, 34],
    rolls: [
      { item: 'congee_century', chance: 0.06 },
      { item: 'tonic_ginseng', chance: 0.03 },
      { item: 'mat_scrap', chance: 0.25, min: 1, max: 3 },
      { item: 'mat_neon_tube', chance: 0.12 },
      { item: 'mat_jade_chip', chance: 0.08 },
      { item: 'junk_slag_glass', chance: 0.3 },
    ],
  },
  {
    id: 'loot_cloud', cash: [22, 38],
    rolls: [
      { item: 'tea_puer', chance: 0.06 },
      { item: 'tea_iron_goddess', chance: 0.04 },
      { item: 'mat_jade_chip', chance: 0.12 },
      { item: 'junk_porcelain_shard', chance: 0.2 },
      { item: 'q_koi', chance: 0.25 },
    ],
  },
  {
    id: 'loot_porcelain', cash: [22, 38],
    rolls: [
      { item: 'tonic_ginseng', chance: 0.04 },
      { item: 'mat_jade_chip', chance: 0.15 },
      { item: 'junk_porcelain_shard', chance: 0.35, min: 1, max: 2 },
    ],
  },
  // ---- 13-15
  {
    id: 'loot_sump', cash: [28, 46],
    rolls: [
      { item: 'congee_century', chance: 0.07 },
      { item: 'tonic_ginseng', chance: 0.05 },
      { item: 'mat_jade_chip', chance: 0.14 },
      { item: 'junk_sump_pearl', chance: 0.3 },
    ],
  },
  {
    id: 'loot_carp', cash: [34, 60],
    rolls: [
      { item: 'noodles_wonton', chance: 0.08 },
      { item: 'wine_snake', chance: 0.05 },
      { item: 'mat_jade_chip', chance: 0.16 },
      { item: 'junk_sump_pearl', chance: 0.15 },
    ],
  },
  // ---- 16-18
  {
    id: 'loot_crown', cash: [40, 70],
    rolls: [
      { item: 'tonic_ginseng', chance: 0.06 },
      { item: 'pill_dragon_vein', chance: 0.03 },
      { item: 'mat_jade_chip', chance: 0.12 },
      { item: 'mat_dragon_scale', chance: 0.05 },
      { item: 'junk_storm_glass', chance: 0.3 },
    ],
  },
  // ---- 20
  {
    id: 'loot_endgame', cash: [60, 100],
    rolls: [
      { item: 'tonic_ginseng', chance: 0.1 },
      { item: 'pill_dragon_vein', chance: 0.08 },
      { item: 'mat_dragon_scale', chance: 0.15 },
      { item: 'junk_storm_glass', chance: 0.3, min: 1, max: 2 },
    ],
  },
  // ---- elites, world bosses, bosses
  {
    id: 'loot_elite_low', cash: [40, 80],
    rolls: [
      { item: 'tonic_ginseng', chance: 0.5 },
      { item: 'mat_scrap', chance: 1, min: 2, max: 5 },
      { item: 'mat_neon_tube', chance: 0.6, min: 1, max: 3 },
      { item: 'charm_red_string', chance: 0.05 },
      { item: 'charm_monkey_knot', chance: 0.05 },
    ],
  },
  {
    id: 'loot_elite_mid', cash: [100, 180],
    rolls: [
      { item: 'tonic_ginseng', chance: 0.6 },
      { item: 'mat_jade_chip', chance: 0.7, min: 1, max: 3 },
      { item: 'charm_paper_crane', chance: 0.05 },
      { item: 'charm_porcelain_heart', chance: 0.05 },
    ],
  },
  {
    id: 'loot_elite_high', cash: [200, 320],
    rolls: [
      { item: 'pill_dragon_vein', chance: 0.5 },
      { item: 'mat_jade_chip', chance: 0.6, min: 2, max: 4 },
      { item: 'mat_dragon_scale', chance: 0.5, min: 1, max: 2 },
      { item: 'charm_typhoon_bell', chance: 0.05 },
    ],
  },
  {
    id: 'loot_world_boss', cash: [500, 800],
    rolls: [
      { item: 'pill_dragon_vein', chance: 1, min: 2, max: 3 },
      { item: 'mat_dragon_scale', chance: 1, min: 3, max: 5 },
      { item: 'charm_typhoon_bell', chance: 0.15 },
      { item: 'charm_coil_scale', chance: 0.08 },
    ],
  },
  {
    id: 'loot_boss_general', cash: [300, 400],
    rolls: [
      { item: 'q_general_banner', chance: 1 },
      { item: 'charm_generals_gauntlet', chance: 1 },
      { item: 'mat_jade_chip', chance: 1, min: 3, max: 5 },
      { item: 'mat_dragon_scale', chance: 1, min: 1, max: 2 },
    ],
  },
  {
    id: 'loot_boss_madam', cash: [600, 900],
    rolls: [
      { item: 'charm_golden_fan', chance: 1 },
      { item: 'mat_jade_chip', chance: 1, min: 3, max: 5 },
      { item: 'mat_dragon_scale', chance: 1, min: 1, max: 2 },
      { item: 'wine_snake', chance: 1, min: 2, max: 3 },
    ],
  },
  {
    id: 'loot_boss_abbot', cash: [600, 900],
    rolls: [
      { item: 'charm_abbots_rosary', chance: 1 },
      { item: 'mat_dragon_scale', chance: 1, min: 2, max: 3 },
      { item: 'pill_dragon_vein', chance: 1, min: 1, max: 2 },
    ],
  },
  {
    id: 'loot_boss_dragon', cash: [1500, 2000],
    rolls: [
      { item: 'charm_coil_scale', chance: 1 },
      { item: 'mat_dragon_scale', chance: 1, min: 4, max: 6 },
      { item: 'pill_dragon_vein', chance: 1, min: 3, max: 3 },
    ],
  },
];
