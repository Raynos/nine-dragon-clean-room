// Enemy roster of Nine Dragon Stack, by level band (see LEVELS in core/constants.ts).
// Normal types sit around 1x; elites ~4x hp; bosses ~25x hp / 1.6x damage.
// Every non-boss type carries a rare variant: renamed, retinted, tougher, better loot.

import type { EnemyTypeDef } from '../types';

export const ENEMY_TYPES: EnemyTypeDef[] = [
  // ------------------------------------------------ 1-3 · Taiping Ward (L5): Rat Gang and rogue sweepers
  {
    id: 'rat_tough', archetype: 'thug', name: 'Rat Gang Tough', zh: '鼠幫打仔',
    minLevel: 1, maxLevel: 3, hpMul: 1.0, dmgMul: 0.9, poise: 0.1, xpMul: 1, lootTable: 'loot_rat',
    rare: { name: 'Rat Gang Big Brother', zh: '鼠幫大佬', hpMul: 1.6, dmgMul: 1.3, tint: '#c8a24a', chance: 0.06 },
  },
  {
    id: 'rat_shiv', archetype: 'thug', name: 'Rat Gang Shiv', zh: '鼠幫刀仔',
    minLevel: 1, maxLevel: 3, hpMul: 0.75, dmgMul: 1.15, poise: 0.05, xpMul: 1, lootTable: 'loot_rat',
    rare: { name: 'Quicksilver Shiv', zh: '水銀刀仔', hpMul: 1.4, dmgMul: 1.4, tint: '#9fd8e8', chance: 0.06 },
  },
  {
    id: 'sweeper_bot', archetype: 'sweeper', name: 'Rogue Sweeper', zh: '失控掃街機',
    minLevel: 1, maxLevel: 3, hpMul: 0.9, dmgMul: 0.85, poise: 0.2, xpMul: 1, lootTable: 'loot_sweeper',
    rare: { name: 'Gilded Sweeper', zh: '鍍金掃街機', hpMul: 1.6, dmgMul: 1.2, tint: '#e8c14a', chance: 0.05 },
  },
  {
    id: 'sweeper_sparker', archetype: 'sweeper', name: 'Sparking Sweeper', zh: '漏電掃街機',
    minLevel: 2, maxLevel: 3, hpMul: 0.8, dmgMul: 1.1, poise: 0.15, xpMul: 1.05, lootTable: 'loot_sweeper',
    rare: { name: 'Blue-Arc Sweeper', zh: '藍弧掃街機', hpMul: 1.5, dmgMul: 1.4, tint: '#4ab0ff', chance: 0.05 },
  },
  {
    id: 'rat_king', archetype: 'thug', name: 'Rat King Lo', zh: '鼠王老羅', elite: true,
    minLevel: 3, maxLevel: 3, hpMul: 4.0, dmgMul: 1.4, poise: 0.5, xpMul: 4, lootTable: 'loot_elite_low',
    rare: { name: 'Rat King Lo, Twice-Crowned', zh: '雙冠鼠王', hpMul: 5.0, dmgMul: 1.6, tint: '#b8862a', chance: 0.05 },
  },
  {
    id: 'sweeper_foreman', archetype: 'sweeper', name: 'Foreman Unit 9', zh: '九號工頭機', elite: true,
    minLevel: 3, maxLevel: 3, hpMul: 4.0, dmgMul: 1.3, poise: 0.6, xpMul: 4, lootTable: 'loot_elite_low',
    rare: { name: 'Foreman Unit 0', zh: '零號工頭機', hpMul: 5.0, dmgMul: 1.5, tint: '#f2f2f2', chance: 0.05 },
  },

  // ------------------------------------------------ 4-6 · Lantern Market (L4) and Teahouse Terraces (L6): the Neon Visors
  {
    id: 'visor_blade', archetype: 'triad_blade', name: 'Neon Visor Blade', zh: '霓虹堂刀手',
    minLevel: 4, maxLevel: 6, hpMul: 0.95, dmgMul: 1.05, poise: 0.15, xpMul: 1, lootTable: 'loot_visor',
    rare: { name: 'Pink-Visor Duelist', zh: '粉鏡劍客', hpMul: 1.6, dmgMul: 1.4, tint: '#ff4fa3', chance: 0.06 },
  },
  {
    id: 'visor_gunner', archetype: 'triad_gunner', name: 'Neon Visor Gunner', zh: '霓虹堂槍手',
    minLevel: 4, maxLevel: 6, hpMul: 0.75, dmgMul: 1.0, poise: 0.1, xpMul: 1, lootTable: 'loot_visor',
    rare: { name: 'Green-Visor Marksman', zh: '綠鏡神槍', hpMul: 1.4, dmgMul: 1.5, tint: '#39ff88', chance: 0.06 },
  },
  {
    id: 'market_tough', archetype: 'thug', name: 'Market Tough', zh: '夜市惡霸',
    minLevel: 4, maxLevel: 6, hpMul: 1.1, dmgMul: 0.95, poise: 0.25, xpMul: 1, lootTable: 'loot_market',
    rare: { name: 'Cleaver Boss', zh: '菜刀大佬', hpMul: 1.7, dmgMul: 1.3, tint: '#d0402a', chance: 0.06 },
  },
  {
    id: 'pit_brawler', archetype: 'thug', name: 'Pit Brawler', zh: '鬥場拳手',
    minLevel: 5, maxLevel: 6, hpMul: 1.2, dmgMul: 1.0, poise: 0.3, xpMul: 1.05, lootTable: 'loot_market',
    rare: { name: 'Golden Glove', zh: '金拳套', hpMul: 1.8, dmgMul: 1.3, tint: '#f0b030', chance: 0.06 },
  },
  {
    id: 'painted_face', archetype: 'triad_blade', name: 'Painted-Face Assassin', zh: '花臉刺客',
    minLevel: 5, maxLevel: 6, hpMul: 0.9, dmgMul: 1.2, poise: 0.15, xpMul: 1.1, lootTable: 'loot_visor',
    rare: { name: 'White-Face Cao', zh: '白臉曹', hpMul: 1.5, dmgMul: 1.5, tint: '#f4f0e8', chance: 0.05 },
  },
  {
    id: 'red_pole_kwan', archetype: 'triad_brute', name: 'Red Pole Kwan', zh: '紅棍關', elite: true,
    minLevel: 6, maxLevel: 6, hpMul: 4.2, dmgMul: 1.5, poise: 0.7, xpMul: 4, lootTable: 'loot_elite_low',
    rare: { name: 'Kwan of the Double Pole', zh: '雙棍關', hpMul: 5.0, dmgMul: 1.7, tint: '#ff2a2a', chance: 0.04 },
  },
  {
    id: 'pit_champion', archetype: 'thug', name: 'Iron Cricket Ma', zh: '鐵蟋蟀馬', elite: true,
    minLevel: 6, maxLevel: 6, hpMul: 4.0, dmgMul: 1.4, poise: 0.65, xpMul: 4, lootTable: 'loot_elite_low',
    rare: { name: 'Ma, Undefeated Since Tuesday', zh: '週二不敗馬', hpMul: 4.8, dmgMul: 1.6, tint: '#8a6a2a', chance: 0.05 },
  },
  {
    id: 'roost_hawk', archetype: 'triad_gunner', name: 'Neon Hawk Lok', zh: '霓虹鷹樂', elite: true,
    minLevel: 6, maxLevel: 6, hpMul: 3.8, dmgMul: 1.5, poise: 0.5, xpMul: 4, lootTable: 'loot_elite_low',
    rare: { name: 'Lok of the Violet Lens', zh: '紫鏡鷹樂', hpMul: 4.6, dmgMul: 1.7, tint: '#a040ff', chance: 0.05 },
  },

  // ------------------------------------------------ 7-9 · Ghost Alleys (L3) and Rail City (L7): jiangshi and the Iron Rail gang
  {
    id: 'wired_jiangshi', archetype: 'jiangshi', name: 'Wired Jiangshi', zh: '電殭屍',
    minLevel: 7, maxLevel: 9, hpMul: 1.0, dmgMul: 1.0, poise: 0.35, xpMul: 1, lootTable: 'loot_ghost',
    rare: { name: 'Jade-Tag Jiangshi', zh: '玉符殭屍', hpMul: 1.7, dmgMul: 1.3, tint: '#5fe0a0', chance: 0.06 },
  },
  {
    id: 'paper_bride', archetype: 'jiangshi', name: 'Paper-Bride Jiangshi', zh: '紙嫁殭屍',
    minLevel: 8, maxLevel: 9, hpMul: 0.85, dmgMul: 1.2, poise: 0.2, xpMul: 1.05, lootTable: 'loot_ghost',
    rare: { name: 'Red Veil', zh: '紅蓋頭', hpMul: 1.5, dmgMul: 1.5, tint: '#e0203a', chance: 0.06 },
  },
  {
    id: 'iron_rail_cutter', archetype: 'triad_blade', name: 'Iron Rail Cutter', zh: '鐵軌刀手',
    minLevel: 7, maxLevel: 9, hpMul: 0.95, dmgMul: 1.1, poise: 0.15, xpMul: 1, lootTable: 'loot_rail',
    rare: { name: 'Third-Rail Cutter', zh: '三軌刀手', hpMul: 1.6, dmgMul: 1.4, tint: '#ffd23a', chance: 0.06 },
  },
  {
    id: 'iron_rail_shooter', archetype: 'triad_gunner', name: 'Iron Rail Shooter', zh: '鐵軌槍手',
    minLevel: 7, maxLevel: 9, hpMul: 0.8, dmgMul: 1.05, poise: 0.1, xpMul: 1, lootTable: 'loot_rail',
    rare: { name: 'Timetable Sniper', zh: '準點狙手', hpMul: 1.4, dmgMul: 1.6, tint: '#ff8a2a', chance: 0.06 },
  },
  {
    id: 'iron_rail_breaker', archetype: 'triad_brute', name: 'Iron Rail Breaker', zh: '鐵軌錘手',
    minLevel: 8, maxLevel: 9, hpMul: 1.35, dmgMul: 1.15, poise: 0.6, xpMul: 1.2, lootTable: 'loot_rail',
    rare: { name: 'Buffer-Stop Wong', zh: '車擋黃', hpMul: 2.0, dmgMul: 1.4, tint: '#b03030', chance: 0.05 },
  },
  {
    id: 'signal_drone', archetype: 'drone', name: 'Signal Drone', zh: '信號無人機',
    minLevel: 7, maxLevel: 9, hpMul: 0.7, dmgMul: 0.9, poise: 0.0, xpMul: 0.9, lootTable: 'loot_rail',
    rare: { name: 'Red-Light Drone', zh: '紅燈無人機', hpMul: 1.3, dmgMul: 1.3, tint: '#ff3030', chance: 0.07 },
  },
  {
    id: 'coffin_matron', archetype: 'jiangshi', name: 'Matron of Coffin Row', zh: '棺材巷婆', elite: true,
    minLevel: 8, maxLevel: 8, hpMul: 4.0, dmgMul: 1.4, poise: 0.6, xpMul: 4, lootTable: 'loot_elite_low',
    rare: { name: 'The Matron in Mourning White', zh: '素服棺婆', hpMul: 4.8, dmgMul: 1.6, tint: '#e8e8f0', chance: 0.05 },
  },
  {
    id: 'ossuary_elder', archetype: 'jiangshi_elder', name: 'Elder of the Ossuary', zh: '骨殖老屍', elite: true,
    minLevel: 9, maxLevel: 9, hpMul: 4.5, dmgMul: 1.5, poise: 0.85, xpMul: 5, lootTable: 'loot_elite_low',
    rare: { name: 'Elder of the Thousand Bones', zh: '千骨老屍', hpMul: 5.5, dmgMul: 1.7, tint: '#d8c8a0', chance: 0.04 },
  },
  {
    id: 'iron_rail_lieutenant', archetype: 'triad_brute', name: 'Lieutenant Chau "Coupling"', zh: '鐵軌堂主周', elite: true,
    minLevel: 9, maxLevel: 9, hpMul: 4.5, dmgMul: 1.5, poise: 0.8, xpMul: 5, lootTable: 'loot_elite_low',
    rare: { name: 'Chau of the Last Train', zh: '尾班周', hpMul: 5.4, dmgMul: 1.7, tint: '#ffb000', chance: 0.04 },
  },
  {
    id: 'chop_shop_chan', archetype: 'triad_gunner', name: 'Chop-Shop Chan', zh: '拆車陳', elite: true,
    minLevel: 9, maxLevel: 9, hpMul: 3.8, dmgMul: 1.5, poise: 0.5, xpMul: 4, lootTable: 'loot_elite_low',
    rare: { name: 'Chan with the Chrome Arm', zh: '鉻臂陳', hpMul: 4.6, dmgMul: 1.7, tint: '#c0d0e0', chance: 0.05 },
  },

  // ------------------------------------------------ 10-12 · Rust Foundry (L2) and Cloud Pavilions (L8)
  {
    id: 'rust_welder', archetype: 'welder', name: 'Rust Welder', zh: '鏽焊工',
    minLevel: 10, maxLevel: 12, hpMul: 1.1, dmgMul: 1.1, poise: 0.45, xpMul: 1, lootTable: 'loot_foundry',
    rare: { name: 'White-Flame Welder', zh: '白焰焊工', hpMul: 1.7, dmgMul: 1.4, tint: '#e8f4ff', chance: 0.06 },
  },
  {
    id: 'scrap_mech', archetype: 'welder', name: 'Scavenger Mech', zh: '拾荒機甲',
    minLevel: 10, maxLevel: 11, hpMul: 1.3, dmgMul: 0.9, poise: 0.55, xpMul: 1.05, lootTable: 'loot_foundry',
    rare: { name: 'Magpie Mech', zh: '喜鵲機甲', hpMul: 1.9, dmgMul: 1.2, tint: '#2a3a6a', chance: 0.06 },
  },
  {
    id: 'smelter_drone', archetype: 'drone', name: 'Smelter Drone', zh: '熔爐無人機',
    minLevel: 10, maxLevel: 12, hpMul: 0.75, dmgMul: 1.0, poise: 0.0, xpMul: 0.9, lootTable: 'loot_foundry',
    rare: { name: 'Molten Drone', zh: '熔金無人機', hpMul: 1.3, dmgMul: 1.4, tint: '#ff7a1a', chance: 0.07 },
  },
  {
    id: 'furnace_enforcer', archetype: 'triad_brute', name: 'Furnace Enforcer', zh: '爐霸',
    minLevel: 10, maxLevel: 12, hpMul: 1.35, dmgMul: 1.15, poise: 0.6, xpMul: 1.2, lootTable: 'loot_foundry',
    rare: { name: 'Cinder Tyrant', zh: '燼霸', hpMul: 2.0, dmgMul: 1.4, tint: '#ff5020', chance: 0.05 },
  },
  {
    id: 'porcelain_guard', archetype: 'guard', name: 'Porcelain Guard', zh: '白瓷衛',
    minLevel: 10, maxLevel: 12, hpMul: 1.15, dmgMul: 1.0, poise: 0.5, xpMul: 1.05, lootTable: 'loot_porcelain',
    rare: { name: 'Celadon Guard', zh: '青瓷衛', hpMul: 1.8, dmgMul: 1.3, tint: '#8fc8b0', chance: 0.06 },
  },
  {
    id: 'glaze_lancer', archetype: 'guard', name: 'Glaze Lancer', zh: '釉槍衛',
    minLevel: 11, maxLevel: 12, hpMul: 1.0, dmgMul: 1.2, poise: 0.45, xpMul: 1.1, lootTable: 'loot_porcelain',
    rare: { name: 'Blue-and-White Lancer', zh: '青花槍衛', hpMul: 1.7, dmgMul: 1.5, tint: '#2a5ab0', chance: 0.05 },
  },
  {
    id: 'crane_drone', archetype: 'drone', name: 'Crane Drone', zh: '鶴形無人機',
    minLevel: 10, maxLevel: 12, hpMul: 0.8, dmgMul: 0.95, poise: 0.0, xpMul: 0.95, lootTable: 'loot_cloud',
    rare: { name: 'Red-Crowned Crane', zh: '丹頂鶴機', hpMul: 1.4, dmgMul: 1.3, tint: '#d02a2a', chance: 0.07 },
  },
  {
    id: 'pavilion_enforcer', archetype: 'triad_brute', name: 'Pavilion Enforcer', zh: '雲閣打手',
    minLevel: 10, maxLevel: 12, hpMul: 1.3, dmgMul: 1.1, poise: 0.6, xpMul: 1.15, lootTable: 'loot_cloud',
    rare: { name: 'Silk-Glove Enforcer', zh: '絲手套打手', hpMul: 1.9, dmgMul: 1.4, tint: '#f0e0ff', chance: 0.05 },
  },
  {
    id: 'slag_king', archetype: 'welder', name: 'The Slag King', zh: '渣王', elite: true,
    minLevel: 12, maxLevel: 12, hpMul: 4.5, dmgMul: 1.5, poise: 0.9, xpMul: 5, lootTable: 'loot_elite_mid',
    rare: { name: 'The Slag King, White Hot', zh: '白熱渣王', hpMul: 5.4, dmgMul: 1.7, tint: '#fff0c0', chance: 0.04 },
  },
  {
    id: 'porcelain_captain', archetype: 'guard', name: 'Porcelain Captain Bai', zh: '白瓷校尉', elite: true,
    minLevel: 12, maxLevel: 12, hpMul: 4.2, dmgMul: 1.4, poise: 0.85, xpMul: 5, lootTable: 'loot_elite_mid',
    rare: { name: 'Captain Bai, Kintsugi', zh: '金繕校尉', hpMul: 5.0, dmgMul: 1.6, tint: '#e0b040', chance: 0.04 },
  },

  // ------------------------------------------------ 13-15 · The Sump (L1): drowned, fort ghosts, Golden Carp staff
  {
    id: 'drowned_one', archetype: 'drowned', name: 'Drowned One', zh: '水鬼',
    minLevel: 13, maxLevel: 15, hpMul: 1.0, dmgMul: 1.0, poise: 0.3, xpMul: 1, lootTable: 'loot_sump',
    rare: { name: 'Pearl-Eyed Drowned', zh: '珠眼水鬼', hpMul: 1.7, dmgMul: 1.3, tint: '#e8f0ff', chance: 0.06 },
  },
  {
    id: 'net_drowned', archetype: 'drowned', name: 'Net-Wrapped Drowned', zh: '纏網水鬼',
    minLevel: 13, maxLevel: 15, hpMul: 1.25, dmgMul: 0.95, poise: 0.45, xpMul: 1.1, lootTable: 'loot_sump',
    rare: { name: 'Eel-Net Drowned', zh: '鰻網水鬼', hpMul: 1.9, dmgMul: 1.3, tint: '#3a8a6a', chance: 0.06 },
  },
  {
    id: 'sump_jiangshi', archetype: 'jiangshi', name: 'Bloated Jiangshi', zh: '浮屍',
    minLevel: 13, maxLevel: 15, hpMul: 1.2, dmgMul: 1.05, poise: 0.4, xpMul: 1.05, lootTable: 'loot_sump',
    rare: { name: 'Lantern-Belly', zh: '燈肚浮屍', hpMul: 1.8, dmgMul: 1.3, tint: '#ffcc66', chance: 0.06 },
  },
  {
    id: 'ghost_soldier', archetype: 'guard', name: 'Ghost Garrison', zh: '鬼兵',
    minLevel: 13, maxLevel: 15, hpMul: 1.1, dmgMul: 1.05, poise: 0.5, xpMul: 1.05, lootTable: 'loot_sump',
    rare: { name: 'Ghost Standard-Bearer', zh: '鬼旗兵', hpMul: 1.8, dmgMul: 1.3, tint: '#8a9ab8', chance: 0.05 },
  },
  {
    id: 'ghost_bannerman', archetype: 'jiangshi', name: 'Hopping Bannerman', zh: '跳屍旗手',
    minLevel: 13, maxLevel: 15, hpMul: 1.0, dmgMul: 1.15, poise: 0.35, xpMul: 1.05, lootTable: 'loot_sump',
    rare: { name: 'Bannerman of the Lost Company', zh: '亡營旗手', hpMul: 1.7, dmgMul: 1.4, tint: '#6a7a50', chance: 0.05 },
  },
  {
    id: 'carp_waiter', archetype: 'triad_blade', name: 'Golden Carp Waiter', zh: '金鯉侍應',
    minLevel: 13, maxLevel: 15, hpMul: 0.95, dmgMul: 1.15, poise: 0.15, xpMul: 1, lootTable: 'loot_carp',
    rare: { name: 'Head Waiter', zh: '金鯉領班', hpMul: 1.6, dmgMul: 1.5, tint: '#ffd700', chance: 0.06 },
  },
  {
    id: 'carp_croupier', archetype: 'triad_gunner', name: 'Golden Carp Croupier', zh: '金鯉荷官',
    minLevel: 13, maxLevel: 15, hpMul: 0.8, dmgMul: 1.1, poise: 0.1, xpMul: 1, lootTable: 'loot_carp',
    rare: { name: 'High-Table Croupier', zh: '貴賓荷官', hpMul: 1.4, dmgMul: 1.6, tint: '#c02040', chance: 0.06 },
  },
  {
    id: 'carp_bouncer', archetype: 'triad_brute', name: 'Golden Carp Bouncer', zh: '金鯉保鏢',
    minLevel: 13, maxLevel: 15, hpMul: 1.4, dmgMul: 1.15, poise: 0.65, xpMul: 1.2, lootTable: 'loot_carp',
    rare: { name: 'Gold-Tooth Bouncer', zh: '金牙保鏢', hpMul: 2.0, dmgMul: 1.4, tint: '#e0a020', chance: 0.05 },
  },
  {
    id: 'rain_widow', archetype: 'drowned', name: 'The Rain Widow', zh: '雨寡婦', elite: true,
    minLevel: 15, maxLevel: 15, hpMul: 4.2, dmgMul: 1.5, poise: 0.7, xpMul: 5, lootTable: 'loot_elite_mid',
    rare: { name: 'The Rain Widow, Unweeping', zh: '無淚雨寡婦', hpMul: 5.0, dmgMul: 1.7, tint: '#7090c0', chance: 0.04 },
  },
  {
    id: 'drowned_general', archetype: 'boss_general', name: 'The Drowned General', zh: '沉寨將軍', boss: true,
    minLevel: 15, maxLevel: 15, hpMul: 25, dmgMul: 1.6, poise: 0.95, xpMul: 15, lootTable: 'loot_boss_general',
  },
  {
    id: 'madam_xu', archetype: 'boss_madam', name: 'Madam Xu of the Golden Carp', zh: '金鯉徐夫人', boss: true,
    minLevel: 15, maxLevel: 15, hpMul: 24, dmgMul: 1.65, poise: 0.9, xpMul: 15, lootTable: 'loot_boss_madam',
  },

  // ------------------------------------------------ 16-18 · The Crown (L9) and the server pagoda
  {
    id: 'storm_monk', archetype: 'monk', name: 'Storm Monk', zh: '風雷僧',
    minLevel: 16, maxLevel: 18, hpMul: 1.0, dmgMul: 1.15, poise: 0.3, xpMul: 1, lootTable: 'loot_crown',
    rare: { name: 'Thunder-Vow Monk', zh: '雷誓僧', hpMul: 1.6, dmgMul: 1.5, tint: '#80c0ff', chance: 0.06 },
  },
  {
    id: 'crown_hornet', archetype: 'drone', name: 'Crown Hornet', zh: '冠蜂',
    minLevel: 16, maxLevel: 18, hpMul: 0.75, dmgMul: 1.05, poise: 0.0, xpMul: 0.9, lootTable: 'loot_crown',
    rare: { name: 'Queen Hornet', zh: '蜂后', hpMul: 1.4, dmgMul: 1.4, tint: '#ffe040', chance: 0.07 },
  },
  {
    id: 'pagoda_warden', archetype: 'guard', name: 'Pagoda Warden', zh: '塔衛',
    minLevel: 16, maxLevel: 18, hpMul: 1.2, dmgMul: 1.05, poise: 0.55, xpMul: 1.1, lootTable: 'loot_crown',
    rare: { name: 'Warden of the Ninth Floor', zh: '九層塔衛', hpMul: 1.8, dmgMul: 1.4, tint: '#30ffd0', chance: 0.05 },
  },
  {
    id: 'wire_acolyte', archetype: 'monk', name: 'Acolyte of Wires', zh: '線僧',
    minLevel: 16, maxLevel: 18, hpMul: 0.9, dmgMul: 1.2, poise: 0.25, xpMul: 1, lootTable: 'loot_crown',
    rare: { name: 'Fibre-Saint', zh: '光纖聖僧', hpMul: 1.5, dmgMul: 1.5, tint: '#40ffff', chance: 0.06 },
  },
  {
    id: 'struck_elder', archetype: 'jiangshi_elder', name: 'Lightning-Struck Elder', zh: '雷劈老屍',
    minLevel: 16, maxLevel: 18, hpMul: 1.4, dmgMul: 1.2, poise: 0.75, xpMul: 1.4, lootTable: 'loot_crown',
    rare: { name: 'Elder Who Ate the Storm', zh: '吞雷老屍', hpMul: 2.0, dmgMul: 1.5, tint: '#c0a0ff', chance: 0.05 },
  },
  {
    id: 'thunder_prior', archetype: 'monk', name: 'Thunder Prior Hong', zh: '雷院主洪', elite: true,
    minLevel: 18, maxLevel: 18, hpMul: 4.2, dmgMul: 1.5, poise: 0.7, xpMul: 5, lootTable: 'loot_elite_high',
    rare: { name: 'Hong of the Split Sky', zh: '裂天洪', hpMul: 5.0, dmgMul: 1.7, tint: '#ffffff', chance: 0.04 },
  },
  {
    id: 'abbot_of_wires', archetype: 'boss_abbot', name: 'The Abbot of Wires', zh: '線院方丈', boss: true,
    minLevel: 18, maxLevel: 18, hpMul: 26, dmgMul: 1.6, poise: 0.95, xpMul: 18, lootTable: 'loot_boss_abbot',
  },

  // ------------------------------------------------ 20 · endgame on the Crown
  {
    id: 'typhoon_monk', archetype: 'monk', name: 'Typhoon-Eye Monk', zh: '風眼僧',
    minLevel: 20, maxLevel: 20, hpMul: 1.15, dmgMul: 1.25, poise: 0.4, xpMul: 1.2, lootTable: 'loot_endgame',
    rare: { name: 'Monk of the Still Eye', zh: '靜眼僧', hpMul: 1.8, dmgMul: 1.5, tint: '#d0f0ff', chance: 0.06 },
  },
  {
    id: 'coil_warden', archetype: 'guard', name: 'Coil Warden', zh: '盤龍衛',
    minLevel: 20, maxLevel: 20, hpMul: 1.3, dmgMul: 1.15, poise: 0.6, xpMul: 1.25, lootTable: 'loot_endgame',
    rare: { name: 'Gold-Scale Warden', zh: '金鱗衛', hpMul: 1.9, dmgMul: 1.4, tint: '#ffcc33', chance: 0.05 },
  },
  {
    id: 'tempest_drone', archetype: 'drone', name: 'Tempest Drone', zh: '颶風無人機',
    minLevel: 20, maxLevel: 20, hpMul: 0.9, dmgMul: 1.2, poise: 0.1, xpMul: 1.1, lootTable: 'loot_endgame',
    rare: { name: 'Black-Cloud Drone', zh: '烏雲無人機', hpMul: 1.5, dmgMul: 1.5, tint: '#202838', chance: 0.07 },
  },
  {
    id: 'ascended_jiangshi', archetype: 'jiangshi_elder', name: 'Ascended Jiangshi', zh: '飛升殭屍',
    minLevel: 20, maxLevel: 20, hpMul: 1.4, dmgMul: 1.3, poise: 0.8, xpMul: 1.5, lootTable: 'loot_endgame',
    rare: { name: 'Jiangshi of the Nine Coils', zh: '九蟠殭屍', hpMul: 2.0, dmgMul: 1.6, tint: '#ff4060', chance: 0.05 },
  },
  {
    id: 'iron_kite', archetype: 'drone', name: 'The Iron Kite', zh: '鐵鳶', elite: true,
    minLevel: 20, maxLevel: 20, hpMul: 9, dmgMul: 1.6, poise: 0.9, xpMul: 10, lootTable: 'loot_world_boss',
    rare: { name: 'The Iron Kite, Storm-Strung', zh: '弦風鐵鳶', hpMul: 10.5, dmgMul: 1.8, tint: '#90a0ff', chance: 0.04 },
  },
  {
    id: 'hollow_emperor', archetype: 'jiangshi_elder', name: 'The Hollow Emperor', zh: '空帝', elite: true,
    minLevel: 20, maxLevel: 20, hpMul: 10, dmgMul: 1.6, poise: 0.95, xpMul: 10, lootTable: 'loot_world_boss',
    rare: { name: 'The Hollow Emperor, Crowned in Rain', zh: '雨冕空帝', hpMul: 11.5, dmgMul: 1.8, tint: '#ffe080', chance: 0.04 },
  },
  {
    id: 'dragon_of_nine_coils', archetype: 'boss_dragon', name: 'Dragon of Nine Coils', zh: '九龍', boss: true,
    minLevel: 20, maxLevel: 20, hpMul: 32, dmgMul: 1.7, poise: 1, xpMul: 30, lootTable: 'loot_boss_dragon',
  },
];
