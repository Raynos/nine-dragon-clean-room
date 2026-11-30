// Items of Nine Dragon Stack. Currency is copper cash (銅錢).
// Upgrade materials, by tier: mat_scrap (1) -> mat_neon_tube (2) -> mat_jade_chip (3) -> mat_dragon_scale (4).
// Charm values are fractions (0.05 = +5%); glide / grapple are range or speed bonuses.

import type { ItemDef, Reward } from '../types';

export const ITEMS: ItemDef[] = [
  // ------------------------------------------------ consumables
  { id: 'tea_chrysanthemum', name: 'Chrysanthemum Tea', zh: '菊花茶', kind: 'consumable', rarity: 0, value: 8, heal: 0.25, desc: 'Cools the blood. Granny Mei says it cures everything but stupidity.' },
  { id: 'egg_tart', name: 'Egg Tart', zh: '蛋撻', kind: 'consumable', rarity: 0, value: 6, heal: 0.25, desc: 'Still warm. Nobody knows how; it came out of a pocket.' },
  { id: 'bun_pineapple', name: 'Pineapple Bun', zh: '菠蘿包', kind: 'consumable', rarity: 0, value: 10, heal: 0.3, desc: 'No pineapple. Never was. A slab of cold butter inside.' },
  { id: 'dumpling_har_gow', name: 'Har Gow', zh: '蝦餃', kind: 'consumable', rarity: 0, value: 15, heal: 0.35, desc: 'Four shrimp dumplings in a bamboo basket. Thirteen pleats each, or the cook is fired.' },
  { id: 'congee_century', name: 'Century-Egg Congee', zh: '皮蛋粥', kind: 'consumable', rarity: 0, value: 22, heal: 0.4, desc: 'Rice porridge with black egg and pork. Eaten standing up, in the rain.' },
  { id: 'noodles_wonton', name: "Auntie Seven's Wonton Noodles", zh: '七姑雲吞麵', kind: 'consumable', rarity: 1, value: 28, heal: 0.45, desc: 'Shrimp wontons, fine egg noodles, a broth that took her husband thirty years.' },
  { id: 'dit_da_jow', name: 'Dit Da Jow', zh: '跌打酒', kind: 'consumable', rarity: 1, value: 40, heal: 0.5, buff: { stat: 'defense', mul: 1.15, sec: 30 }, desc: 'Bonesetter\'s liniment. Rub it in, do not drink it. People drink it.' },
  { id: 'tonic_ginseng', name: 'Ginseng Tonic', zh: '人參補湯', kind: 'consumable', rarity: 1, value: 60, heal: 0.6, desc: 'Bitter enough to restart a heart. Has done so.' },
  { id: 'tea_puer', name: "Aged Pu'er", zh: '陳年普洱', kind: 'consumable', rarity: 1, value: 45, heal: 0.3, buff: { stat: 'defense', mul: 1.2, sec: 60 }, desc: 'A tea older than the Courier. Earthy, heavy, steadying.' },
  { id: 'tea_iron_goddess', name: 'Iron Goddess Tea', zh: '鐵觀音', kind: 'consumable', rarity: 1, value: 50, heal: 0.25, buff: { stat: 'crit', mul: 1.5, sec: 60 }, desc: 'Orchid on the nose, iron on the tongue. Sharpens the eye.' },
  { id: 'tea_cloud_mist', name: 'Cloud-Mist Tea', zh: '雲霧茶', kind: 'consumable', rarity: 1, value: 40, buff: { stat: 'speed', mul: 1.2, sec: 90 }, desc: 'Master Lu\'s own leaf. Drink it and the stairs seem shorter.' },
  { id: 'wine_snake', name: 'Snake Wine', zh: '蛇酒', kind: 'consumable', rarity: 1, value: 55, buff: { stat: 'damage', mul: 1.25, sec: 60 }, desc: 'There is a snake in the bottle. It is looking at you.' },
  { id: 'talisman_vermilion', name: 'Vermilion Talisman', zh: '硃砂符', kind: 'consumable', rarity: 1, value: 50, buff: { stat: 'damage', mul: 1.3, sec: 45 }, desc: 'Burn it and the next forty-five breaths belong to Heaven. Hit hard while they last.' },
  { id: 'pill_dragon_vein', name: 'Dragon-Vein Pill', zh: '龍脈丹', kind: 'consumable', rarity: 2, value: 150, heal: 0.6, buff: { stat: 'damage', mul: 1.3, sec: 30 }, desc: 'Rolled from the dust of a lit seal. Tastes like a thunderstorm.' },

  // ------------------------------------------------ upgrade materials (tiers 1-4)
  { id: 'mat_scrap', name: 'Scrap Iron', zh: '廢鐵', kind: 'material', rarity: 0, value: 4, desc: 'Tier 1 upgrade material. Old Tie can make a blade out of a bicycle.' },
  { id: 'mat_neon_tube', name: 'Neon Tube', zh: '霓虹管', kind: 'material', rarity: 1, value: 15, desc: 'Tier 2 upgrade material. Still glowing faintly. Do not lick.' },
  { id: 'mat_jade_chip', name: 'Jade Chip', zh: '玉片', kind: 'material', rarity: 2, value: 45, desc: 'Tier 3 upgrade material. Circuit-grown jade from the city\'s old processors.' },
  { id: 'mat_dragon_scale', name: 'Dragon Scale', zh: '龍鱗', kind: 'material', rarity: 3, value: 140, desc: 'Tier 4 upgrade material. Shed by Jiulong itself. Warm to the touch.' },

  // ------------------------------------------------ trade goods (sell to the pawnshop)
  { id: 'junk_brass_button', name: 'Brass Button', zh: '銅鈕', kind: 'material', rarity: 0, value: 3, desc: 'Off a Rat Gang jacket. They buy them in bulk to look like they have tailors.' },
  { id: 'junk_visor_shard', name: 'Cracked Neon Visor', zh: '破霓虹鏡', kind: 'material', rarity: 0, value: 9, desc: 'Triad eyewear. Still shows the last thing its owner saw: you.' },
  { id: 'junk_paper_tag', name: 'Scorched Paper Tag', zh: '焦符', kind: 'material', rarity: 0, value: 12, desc: 'A spent jiangshi tag. The ink still crawls a little.' },
  { id: 'junk_rail_spike', name: 'Rail Spike', zh: '道釘', kind: 'material', rarity: 0, value: 14, desc: 'Iron Rail gang members file these into knuckle-dusters.' },
  { id: 'junk_slag_glass', name: 'Slag Glass', zh: '渣玻璃', kind: 'material', rarity: 0, value: 18, desc: 'Green-black glass from the furnace floor. Collectors on Level 8 call it "art".' },
  { id: 'junk_porcelain_shard', name: 'Porcelain Shard', zh: '瓷片', kind: 'material', rarity: 0, value: 20, desc: 'A piece of an android guard. The glaze is very good.' },
  { id: 'junk_sump_pearl', name: 'Sump Pearl', zh: '淵珠', kind: 'material', rarity: 1, value: 30, desc: 'Grown in the black water around something nobody wants to name.' },
  { id: 'junk_storm_glass', name: 'Storm Glass', zh: '雷玻璃', kind: 'material', rarity: 1, value: 36, desc: 'Fulgurite from the crown. Lightning frozen mid-thought.' },

  // ------------------------------------------------ quest items
  { id: 'q_jade_seal', name: 'Jade Seal', zh: '玉印', kind: 'quest', rarity: 3, value: 0, desc: 'The parcel you carried through the South Gate. Addressed to Granny Mei, Jade Rabbit Teahouse. Heavier than jade should be.' },
  { id: 'q_mahjong_ledger', name: 'Mahjong Ledger', zh: '麻雀數簿', kind: 'quest', rarity: 1, value: 0, desc: 'Fat Cheung\'s second set of books. Every page says "Kwan".' },
  { id: 'q_seal_rubbing', name: 'Seal Rubbing', zh: '印拓', kind: 'quest', rarity: 2, value: 0, desc: 'Master Yuen\'s rubbing of the jade seal. Hold it to a seal and it glows. Something about it is too eager.' },
  { id: 'q_golden_invitation', name: 'Golden Carp Invitation', zh: '金鯉請柬', kind: 'quest', rarity: 2, value: 0, desc: 'Gold leaf on red card. "The pleasure of your company is requested. Dress: whatever you will be buried in."' },
  { id: 'q_pagoda_key', name: 'Pagoda Root Key', zh: '塔根鑰', kind: 'quest', rarity: 3, value: 0, desc: 'Madam Xu\'s key to the server pagoda. Warm, humming, ninefold.' },
  { id: 'q_general_banner', name: "The Drowned General's Banner", zh: '將軍旗', kind: 'quest', rarity: 3, value: 0, desc: 'A rotten war banner. The character on it is 守: keep, guard, hold.' },
  { id: 'q_red_ribbon', name: "Little Pearl's Wish Ribbon", zh: '許願紅帶', kind: 'quest', rarity: 0, value: 0, desc: 'Red ribbon, chewed at one end by a sweeper. The wish is written on it in crayon.' },
  { id: 'q_offering_purse', name: 'Incense Money Purse', zh: '香油錢袋', kind: 'quest', rarity: 0, value: 0, desc: 'Tin Hau\'s offering money. Lighter than it should be.' },
  { id: 'q_broth_recipe', name: 'The Broth Book', zh: '湯譜', kind: 'quest', rarity: 1, value: 0, desc: 'A grease-stained notebook. Thirty years of a dead man\'s broth, in his handwriting.' },
  { id: 'q_songbird', name: 'Little Jade', zh: '小翠', kind: 'quest', rarity: 1, value: 0, desc: 'A clockwork white-eye in a bamboo cage. Sings the opening of "Princess Chang Ping" slightly flat.' },
  { id: 'q_pheasant_feather', name: 'Pheasant Plume', zh: '翎子', kind: 'quest', rarity: 0, value: 0, desc: 'A long opera plume, snapped off a painted-face helmet.' },
  { id: 'q_indenture', name: "Mei-Ling's Indenture", zh: '賣身契', kind: 'quest', rarity: 1, value: 0, desc: 'A contract for a girl\'s labour, signed by her grandfather, countersigned by the Golden Carp.' },
  { id: 'q_wire_spine', name: 'Jiangshi Wire Spine', zh: '殭屍線脊', kind: 'quest', rarity: 1, value: 0, desc: 'The braided copper spine that makes a jiangshi hop. Twitches when you are not looking.' },
  { id: 'q_koi', name: 'Glass Koi', zh: '琉璃錦鯉', kind: 'quest', rarity: 1, value: 0, desc: 'A living koi in a bubble of crane-drone glass. Furious about it.' },
  { id: 'q_jade_hairpin', name: "Lady Bai's Hairpin", zh: '白夫人玉簪', kind: 'quest', rarity: 2, value: 0, desc: 'Lost at cards to a porcelain captain who does not play cards.' },
  { id: 'q_last_kite', name: 'The Last Kite', zh: '末鳶', kind: 'quest', rarity: 1, value: 0, desc: 'Paper and bamboo, painted with a carp. Built to be lost to the storm.' },

  // ------------------------------------------------ charms (max 3 equipped)
  { id: 'charm_red_string', name: 'Red String', zh: '紅繩', kind: 'charm', rarity: 0, value: 40, charm: { stat: 'crit', value: 0.03 }, desc: 'Tied on the left wrist for luck. The right wrist is for the grapple.' },
  { id: 'charm_tin_hau_coin', name: 'Tin Hau Coin', zh: '天后錢', kind: 'charm', rarity: 1, value: 80, charm: { stat: 'defense', value: 0.05 }, desc: 'Blessed by the Queen of Heaven, who looks after sailors and, at a stretch, couriers.' },
  { id: 'charm_jade_rabbit', name: 'Jade Rabbit Charm', zh: '玉兔墜', kind: 'charm', rarity: 1, value: 90, charm: { stat: 'hp', value: 0.1 }, desc: 'From Granny Mei\'s counter. The rabbit on the moon pounds the elixir; this one pounds you back together.' },
  { id: 'charm_monkey_knot', name: 'Monkey Knot', zh: '猴結', kind: 'charm', rarity: 1, value: 70, charm: { stat: 'grapple', value: 0.12 }, desc: 'A climber\'s knot. Your hook reaches a little further.' },
  { id: 'charm_iron_cricket', name: 'Iron Cricket', zh: '鐵蟋蟀', kind: 'charm', rarity: 1, value: 90, charm: { stat: 'damage', value: 0.06 }, desc: 'A brass cricket from the Pit. It still chirps when you are about to win.' },
  { id: 'charm_paper_crane', name: 'Paper Crane', zh: '紙鶴', kind: 'charm', rarity: 1, value: 110, charm: { stat: 'glide', value: 0.2 }, desc: 'Folded from one of Master Lu\'s tea wrappers. The umbrella rides lighter.' },
  { id: 'charm_black_lotus', name: 'Black Lotus Implant', zh: '黑蓮植入', kind: 'charm', rarity: 2, value: 220, charm: { stat: 'lifesteal', value: 0.04 }, desc: 'Dr. Lin swears it is sterile. It is not sterile.' },
  { id: 'charm_rail_rat', name: 'Rail Rat Badge', zh: '軌鼠章', kind: 'charm', rarity: 1, value: 60, charm: { stat: 'grapple', value: 0.1 }, desc: 'Tin badge, hand-cut by Spanner. You are a Rail Rat now. There is no leaving.' },
  { id: 'charm_porcelain_heart', name: 'Porcelain Heart', zh: '瓷心', kind: 'charm', rarity: 2, value: 240, charm: { stat: 'hp', value: 0.15 }, desc: 'The core of a porcelain guard, cleaned of its orders. Beats slow and sure.' },
  { id: 'charm_typhoon_bell', name: 'Typhoon Bell', zh: '颱風鈴', kind: 'charm', rarity: 2, value: 300, charm: { stat: 'defense', value: 0.1 }, desc: 'A storm-temple bell no bigger than a thumb. It rings before the blow lands.' },
  { id: 'charm_generals_gauntlet', name: "The General's Gauntlet", zh: '將軍護手', kind: 'charm', rarity: 3, value: 600, charm: { stat: 'defense', value: 0.12 }, desc: 'Eight hundred years under black water and not a speck of rust. It was holding something.' },
  { id: 'charm_golden_fan', name: "Madam Xu's Golden Fan", zh: '徐夫人金扇', kind: 'charm', rarity: 3, value: 650, charm: { stat: 'crit', value: 0.1 }, desc: 'Ribs of gold, leaf of razor. She used it to cut deals, and throats.' },
  { id: 'charm_abbots_rosary', name: "Abbot's Rosary", zh: '方丈線珠', kind: 'charm', rarity: 3, value: 700, charm: { stat: 'lifesteal', value: 0.06 }, desc: '108 beads of fibre-optic glass, each one a little prayer of stolen light.' },
  { id: 'charm_coil_scale', name: 'Scale of the Nine Coils', zh: '九龍鱗', kind: 'charm', rarity: 3, value: 1200, charm: { stat: 'damage', value: 0.12 }, desc: 'Nine colours in one scale. When you hold it, the city holds its breath.' },
  // set rewards
  { id: 'charm_door_gods', name: 'Door-God Pair', zh: '門神對', kind: 'charm', rarity: 2, value: 200, charm: { stat: 'defense', value: 0.06 }, desc: 'Two painted generals, one on each side of you. Nothing comes through the door uninvited.' },
  { id: 'charm_thirteen_orphans', name: 'Thirteen Orphans', zh: '十三么', kind: 'charm', rarity: 2, value: 220, charm: { stat: 'crit', value: 0.06 }, desc: 'The rarest hand in mahjong. Once in a lifetime. Now, once in a while.' },
  { id: 'charm_painted_face', name: 'Painted Face', zh: '臉譜', kind: 'charm', rarity: 2, value: 220, charm: { stat: 'damage', value: 0.07 }, desc: 'Red for loyalty, black for justice, white for the treachery you will repay.' },
  { id: 'charm_five_thunders', name: 'Five Thunders Seal', zh: '五雷印', kind: 'charm', rarity: 2, value: 260, charm: { stat: 'lifesteal', value: 0.03 }, desc: 'Daoist exorcist\'s seal. Every blow takes back a little of what the dead stole.' },
  { id: 'charm_conductors_whistle', name: "Conductor's Whistle", zh: '車長哨', kind: 'charm', rarity: 2, value: 240, charm: { stat: 'grapple', value: 0.18 }, desc: 'Blow it and the city gets out of your way. The hook flies faster.' },
  { id: 'charm_furnace_heart', name: 'Furnace Heart', zh: '爐心', kind: 'charm', rarity: 2, value: 280, charm: { stat: 'hp', value: 0.12 }, desc: 'A coal that never goes out, in a cage of shift tallies.' },
  { id: 'charm_star_compass', name: 'Star Compass', zh: '星盤', kind: 'charm', rarity: 2, value: 300, charm: { stat: 'crit', value: 0.08 }, desc: 'Points at the Yellow Dragon in the centre of the sky, which is always exactly where your enemy is weakest.' },
  { id: 'charm_drowned_coin', name: "Ferryman's Coin", zh: '渡錢', kind: 'charm', rarity: 2, value: 320, charm: { stat: 'defense', value: 0.08 }, desc: 'The fare for one crossing. Keep it, and you have not crossed yet.' },
  { id: 'charm_storm_chime', name: 'Storm Chime', zh: '風雷鈴', kind: 'charm', rarity: 3, value: 400, charm: { stat: 'glide', value: 0.3 }, desc: 'Five chimes strung as one. The wind listens to it, even in a typhoon.' },

  // ------------------------------------------------ collectibles · L5 Taiping Ward: Door Gods
  { id: 'col_dg_qin', name: 'Door God: Qin Shubao', zh: '門神·秦叔寶', kind: 'collectible', set: 'set_door_gods', rarity: 1, value: 0, desc: 'Woodblock print, the white-faced general with twin maces. Peeled from the North Gate.' },
  { id: 'col_dg_yuchi', name: 'Door God: Yuchi Gong', zh: '門神·尉遲恭', kind: 'collectible', set: 'set_door_gods', rarity: 1, value: 0, desc: 'The black-faced general with the iron whip. He guarded an emperor\'s sleep.' },
  { id: 'col_dg_zhongkui', name: 'Demon Queller Zhong Kui', zh: '鍾馗', kind: 'collectible', set: 'set_door_gods', rarity: 1, value: 0, desc: 'Failed the imperial exam for being ugly. Became king of ghost-hunters out of spite.' },
  { id: 'col_dg_shentu', name: 'Door God: Shen Tu', zh: '門神·神荼', kind: 'collectible', set: 'set_door_gods', rarity: 1, value: 0, desc: 'The elder of the two peach-tree brothers who tie bad spirits up with reed rope.' },
  { id: 'col_dg_yulei', name: 'Door God: Yu Lei', zh: '門神·鬱壘', kind: 'collectible', set: 'set_door_gods', rarity: 1, value: 0, desc: 'The younger peach-tree brother. Feeds the bad spirits to tigers. Less patient.' },
  // L4 Lantern Market: Thirteen Orphans tiles
  { id: 'col_mj_east', name: 'Tile: East Wind', zh: '東風', kind: 'collectible', set: 'set_mahjong', rarity: 1, value: 0, desc: 'Bone-and-bamboo tile, worn smooth by a thousand thumbs.' },
  { id: 'col_mj_red', name: 'Tile: Red Dragon', zh: '紅中', kind: 'collectible', set: 'set_mahjong', rarity: 1, value: 0, desc: 'The red centre. Someone carved a tiny visor on it.' },
  { id: 'col_mj_green', name: 'Tile: Green Dragon', zh: '發財', kind: 'collectible', set: 'set_mahjong', rarity: 1, value: 0, desc: '"Get rich." Found where nobody did.' },
  { id: 'col_mj_white', name: 'Tile: White Dragon', zh: '白板', kind: 'collectible', set: 'set_mahjong', rarity: 1, value: 0, desc: 'A blank tile. The most honest thing in the market.' },
  { id: 'col_mj_one_circle', name: 'Tile: One of Circles', zh: '一筒', kind: 'collectible', set: 'set_mahjong', rarity: 1, value: 0, desc: 'A single coin, carved. The first and smallest step to thirteen orphans.' },
  // L6 Teahouse Terraces: Opera masks
  { id: 'col_mask_red', name: 'Red Mask (Guan Yu)', zh: '紅臉關公', kind: 'collectible', set: 'set_opera_masks', rarity: 1, value: 0, desc: 'Red for loyalty. The general who would not bend.' },
  { id: 'col_mask_black', name: 'Black Mask (Judge Bao)', zh: '黑臉包公', kind: 'collectible', set: 'set_opera_masks', rarity: 1, value: 0, desc: 'Black for justice, with a crescent moon on the brow. Judged the living by day and the dead by night.' },
  { id: 'col_mask_white', name: 'White Mask (Cao Cao)', zh: '白臉曹操', kind: 'collectible', set: 'set_opera_masks', rarity: 1, value: 0, desc: 'White for cunning. The villain everybody secretly enjoys.' },
  { id: 'col_mask_gold', name: 'Gold Mask (Immortal)', zh: '金臉神仙', kind: 'collectible', set: 'set_opera_masks', rarity: 1, value: 0, desc: 'Gold for gods and spirits. Too bright to look at under neon.' },
  { id: 'col_mask_blue', name: 'Blue Mask (Dou Erdun)', zh: '藍臉竇爾敦', kind: 'collectible', set: 'set_opera_masks', rarity: 1, value: 0, desc: 'Blue for the outlaw-hero. Stole a horse from an emperor, on principle.' },
  // L3 Ghost Alleys: Paper talismans
  { id: 'col_fu_thunder', name: 'Talisman: Five Thunders', zh: '五雷符', kind: 'collectible', set: 'set_talismans', rarity: 1, value: 0, desc: 'Summons the thunder officers. The ink is mixed with chicken blood and solder.' },
  { id: 'col_fu_stilling', name: 'Talisman: Corpse-Stilling', zh: '鎮屍符', kind: 'collectible', set: 'set_talismans', rarity: 1, value: 0, desc: 'Slap it on a jiangshi\'s forehead and it stops. Slap it on yours and nothing happens. Probably.' },
  { id: 'col_fu_house', name: 'Talisman: Peaceful House', zh: '安宅符', kind: 'collectible', set: 'set_talismans', rarity: 1, value: 0, desc: 'Pasted above coffin-home doors. Most of them are peeling.' },
  { id: 'col_fu_hungry', name: 'Talisman: Feeding the Hungry', zh: '施食符', kind: 'collectible', set: 'set_talismans', rarity: 1, value: 0, desc: 'For the ghosts nobody feeds. The paper smells faintly of roast pork.' },
  { id: 'col_fu_road', name: 'Talisman: Road Pass', zh: '路引', kind: 'collectible', set: 'set_talismans', rarity: 1, value: 0, desc: 'A passport for the dead, stamped by the city of the underworld. Valid for one journey.' },
  // L7 Rail City: Monorail tokens
  { id: 'col_tok_red', name: 'Token: Red Line', zh: '紅線籌', kind: 'collectible', set: 'set_rail_tokens', rarity: 1, value: 0, desc: 'Brass ride token, red enamel. Accepted at every gate since the city was young.' },
  { id: 'col_tok_jade', name: 'Token: Jade Line', zh: '翠線籌', kind: 'collectible', set: 'set_rail_tokens', rarity: 1, value: 0, desc: 'The Jade Line was cut thirty years ago. The token still opens the gates.' },
  { id: 'col_tok_needle', name: 'Token: Needle Express', zh: '針樓快車籌', kind: 'collectible', set: 'set_rail_tokens', rarity: 1, value: 0, desc: 'Express through the Needle Tower. Printed warning: "Do not stand on roof."' },
  { id: 'col_tok_night', name: 'Token: Night Shuttle', zh: '夜班籌', kind: 'collectible', set: 'set_rail_tokens', rarity: 1, value: 0, desc: 'For the 3 a.m. service that carries shift workers and, by rumour, the dead.' },
  { id: 'col_tok_founder', name: "Token: Founder's Day", zh: '開線紀念籌', kind: 'collectible', set: 'set_rail_tokens', rarity: 2, value: 0, desc: 'Gold-plated, from the opening of the loop. Conductor Pang\'s grandfather punched the first one.' },
  // L2 Rust Foundry: Shift tallies
  { id: 'col_tally_dawn', name: 'Tally: Dawn Shift', zh: '晨班籌', kind: 'collectible', set: 'set_shift_tallies', rarity: 1, value: 0, desc: 'A brass tally hung on the board at the start of a shift. Never collected at the end.' },
  { id: 'col_tally_ash', name: 'Tally: Ash Shift', zh: '灰班籌', kind: 'collectible', set: 'set_shift_tallies', rarity: 1, value: 0, desc: 'The ash shift shovels what the furnace leaves. A name scratched on the back: "Lo".' },
  { id: 'col_tally_ember', name: 'Tally: Ember Shift', zh: '燼班籌', kind: 'collectible', set: 'set_shift_tallies', rarity: 1, value: 0, desc: 'Still warm. The ember shift ended forty years ago.' },
  { id: 'col_tally_slag', name: 'Tally: Slag Shift', zh: '渣班籌', kind: 'collectible', set: 'set_shift_tallies', rarity: 1, value: 0, desc: 'Bent in half. Slag shift was the one nobody came back from whole.' },
  { id: 'col_tally_ghost', name: 'Tally: Ghost Shift', zh: '鬼班籌', kind: 'collectible', set: 'set_shift_tallies', rarity: 2, value: 0, desc: 'There is no ghost shift. The board has a hook for it anyway.' },
  // L8 Cloud Pavilions: Star charts
  { id: 'col_star_dragon', name: 'Star Chart: Azure Dragon', zh: '青龍星圖', kind: 'collectible', set: 'set_star_charts', rarity: 1, value: 0, desc: 'The seven mansions of the east. Spring, wood, and the dragon\'s rising horn.' },
  { id: 'col_star_tiger', name: 'Star Chart: White Tiger', zh: '白虎星圖', kind: 'collectible', set: 'set_star_charts', rarity: 1, value: 0, desc: 'The seven mansions of the west. Autumn, metal, and the hunt.' },
  { id: 'col_star_bird', name: 'Star Chart: Vermilion Bird', zh: '朱雀星圖', kind: 'collectible', set: 'set_star_charts', rarity: 1, value: 0, desc: 'The seven mansions of the south. Summer, fire, and the bird that never lands.' },
  { id: 'col_star_tortoise', name: 'Star Chart: Black Tortoise', zh: '玄武星圖', kind: 'collectible', set: 'set_star_charts', rarity: 1, value: 0, desc: 'The seven mansions of the north. Winter, water, a tortoise wound with a snake.' },
  { id: 'col_star_yellow', name: 'Star Chart: Yellow Dragon', zh: '黃龍星圖', kind: 'collectible', set: 'set_star_charts', rarity: 2, value: 0, desc: 'The centre of the sky. Astronomer Hui says it is drawn over the Dragon\'s Throat.' },
  // L1 The Sump: Letters in bottles
  { id: 'col_letter_son', name: 'Letter to a Son Up Top', zh: '寄兒書', kind: 'collectible', set: 'set_bottle_letters', rarity: 1, value: 0, desc: '"Eat properly. Do not marry the Level 8 girl. Fine, marry her, but come down at New Year."' },
  { id: 'col_letter_debt', name: 'A Debt Forgiven', zh: '免債書', kind: 'collectible', set: 'set_bottle_letters', rarity: 1, value: 0, desc: '"Old Sha, you owe me 40 cash. I am drowning anyway. Keep it. Buy your girl a ribbon."' },
  { id: 'col_letter_wedding', name: 'Table Nine, Golden Carp', zh: '九號席', kind: 'collectible', set: 'set_bottle_letters', rarity: 1, value: 0, desc: 'A wedding seating plan. Every guest at table nine has been crossed out in neat red ink.' },
  { id: 'col_letter_rollcall', name: "The Fort's Last Roll-Call", zh: '寨中點卯', kind: 'collectible', set: 'set_bottle_letters', rarity: 2, value: 0, desc: 'Eight hundred names. Beside each: present. The last line: "The General keeps the gate."' },
  { id: 'col_letter_ferry', name: 'Note for the Ferryman', zh: '留渡人', kind: 'collectible', set: 'set_bottle_letters', rarity: 1, value: 0, desc: '"I could not pay. I left my shoes on the quay. Please take them, they are good shoes."' },
  // L9 The Crown: Wind chimes
  { id: 'col_chime_copper', name: 'Copper Chime', zh: '銅風鈴', kind: 'collectible', set: 'set_wind_chimes', rarity: 1, value: 0, desc: 'Green with age. Rings a little sharp, like a warning.' },
  { id: 'col_chime_jade', name: 'Jade Chime', zh: '玉風鈴', kind: 'collectible', set: 'set_wind_chimes', rarity: 1, value: 0, desc: 'Too fine to have survived up here. It did anyway.' },
  { id: 'col_chime_glass', name: 'Glass Chime', zh: '琉璃風鈴', kind: 'collectible', set: 'set_wind_chimes', rarity: 1, value: 0, desc: 'Blown from storm glass. Inside, a thread of frozen lightning.' },
  { id: 'col_chime_iron', name: 'Iron Chime', zh: '鐵風鈴', kind: 'collectible', set: 'set_wind_chimes', rarity: 1, value: 0, desc: 'Hammered from an antenna bolt. Rings low, like a temple bell far away.' },
  { id: 'col_chime_bone', name: 'Bone Chime', zh: '骨風鈴', kind: 'collectible', set: 'set_wind_chimes', rarity: 2, value: 0, desc: 'Carved from something that once flew. The hermit will not say what.' },
];

export const COLLECTIBLE_SETS: { id: string; name: string; zh: string; items: string[]; reward: Reward }[] = [
  {
    id: 'set_door_gods', name: 'Door Gods of Taiping', zh: '太平門神',
    items: ['col_dg_qin', 'col_dg_yuchi', 'col_dg_zhongkui', 'col_dg_shentu', 'col_dg_yulei'],
    reward: { xp: 300, cash: 150, items: [{ id: 'charm_door_gods', count: 1 }] },
  },
  {
    id: 'set_mahjong', name: 'Thirteen Orphans', zh: '十三么',
    items: ['col_mj_east', 'col_mj_red', 'col_mj_green', 'col_mj_white', 'col_mj_one_circle'],
    reward: { xp: 500, cash: 260, items: [{ id: 'charm_thirteen_orphans', count: 1 }] },
  },
  {
    id: 'set_opera_masks', name: 'Painted Faces', zh: '臉譜',
    items: ['col_mask_red', 'col_mask_black', 'col_mask_white', 'col_mask_gold', 'col_mask_blue'],
    reward: { xp: 600, cash: 300, items: [{ id: 'charm_painted_face', count: 1 }] },
  },
  {
    id: 'set_talismans', name: 'Five Talismans', zh: '五符',
    items: ['col_fu_thunder', 'col_fu_stilling', 'col_fu_house', 'col_fu_hungry', 'col_fu_road'],
    reward: { xp: 850, cash: 420, items: [{ id: 'charm_five_thunders', count: 1 }] },
  },
  {
    id: 'set_rail_tokens', name: 'Monorail Tokens', zh: '車籌',
    items: ['col_tok_red', 'col_tok_jade', 'col_tok_needle', 'col_tok_night', 'col_tok_founder'],
    reward: { xp: 900, cash: 450, items: [{ id: 'charm_conductors_whistle', count: 1 }] },
  },
  {
    id: 'set_shift_tallies', name: 'Furnace Shift Tallies', zh: '爐班籌',
    items: ['col_tally_dawn', 'col_tally_ash', 'col_tally_ember', 'col_tally_slag', 'col_tally_ghost'],
    reward: { xp: 1200, cash: 600, items: [{ id: 'charm_furnace_heart', count: 1 }] },
  },
  {
    id: 'set_star_charts', name: 'Charts of the Four Symbols', zh: '四象星圖',
    items: ['col_star_dragon', 'col_star_tiger', 'col_star_bird', 'col_star_tortoise', 'col_star_yellow'],
    reward: { xp: 1250, cash: 650, items: [{ id: 'charm_star_compass', count: 1 }] },
  },
  {
    id: 'set_bottle_letters', name: 'Letters in Bottles', zh: '漂流信',
    items: ['col_letter_son', 'col_letter_debt', 'col_letter_wedding', 'col_letter_rollcall', 'col_letter_ferry'],
    reward: { xp: 1600, cash: 800, items: [{ id: 'charm_drowned_coin', count: 1 }] },
  },
  {
    id: 'set_wind_chimes', name: 'Wind Chimes of the Crown', zh: '冠上風鈴',
    items: ['col_chime_copper', 'col_chime_jade', 'col_chime_glass', 'col_chime_iron', 'col_chime_bone'],
    reward: { xp: 2000, cash: 1000, items: [{ id: 'charm_storm_chime', count: 1 }] },
  },
];
