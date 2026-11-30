// Shops, priced in copper cash. Each is opened by an NPC's dialogue ({ type: 'shop' }).

import type { ShopDef } from '../types';

export const SHOPS: ShopDef[] = [
  {
    id: 'shop_jade_rabbit', name: 'Jade Rabbit Teahouse',
    stock: [
      { item: 'tea_chrysanthemum', price: 10 },
      { item: 'egg_tart', price: 8 },
      { item: 'bun_pineapple', price: 12 },
      { item: 'tea_puer', price: 55, minLevel: 3 },
      { item: 'tea_iron_goddess', price: 65, minLevel: 6 },
    ],
  },
  {
    id: 'shop_pawn', name: 'Taiping Pawnshop',
    stock: [
      { item: 'tea_chrysanthemum', price: 12 },
      { item: 'mat_scrap', price: 6 },
      { item: 'mat_neon_tube', price: 22, minLevel: 4 },
      { item: 'charm_red_string', price: 60 },
      { item: 'charm_monkey_knot', price: 120, minLevel: 3 },
      { item: 'charm_tin_hau_coin', price: 160, minLevel: 5 },
    ],
  },
  {
    id: 'shop_bonesetter', name: "Dr. Fong's Bonesetter",
    stock: [
      { item: 'dit_da_jow', price: 45 },
      { item: 'congee_century', price: 25 },
      { item: 'tonic_ginseng', price: 75, minLevel: 3 },
    ],
  },
  {
    id: 'shop_noodle', name: "Auntie Seven's Noodles",
    stock: [
      { item: 'dumpling_har_gow', price: 18 },
      { item: 'bun_pineapple', price: 12 },
      { item: 'congee_century', price: 26 },
      { item: 'noodles_wonton', price: 34 },
    ],
  },
  {
    id: 'shop_talisman', name: 'Altar of Wires',
    stock: [
      { item: 'talisman_vermilion', price: 60 },
      { item: 'tea_chrysanthemum', price: 12 },
      { item: 'wine_snake', price: 70 },
      { item: 'charm_red_string', price: 55 },
    ],
  },
  {
    id: 'shop_black_lotus', name: 'Black Lotus Clinic',
    stock: [
      { item: 'charm_monkey_knot', price: 110 },
      { item: 'charm_iron_cricket', price: 180 },
      { item: 'charm_paper_crane', price: 220 },
      { item: 'charm_black_lotus', price: 420, minLevel: 8 },
      { item: 'charm_porcelain_heart', price: 460, minLevel: 11 },
      { item: 'tonic_ginseng', price: 80 },
    ],
  },
  {
    id: 'shop_magpie', name: "Magpie's Scrap Heap",
    stock: [
      { item: 'mat_scrap', price: 5 },
      { item: 'mat_neon_tube', price: 20 },
      { item: 'mat_jade_chip', price: 70, minLevel: 10 },
      { item: 'congee_century', price: 28 },
    ],
  },
  {
    id: 'shop_glass', name: 'Glass Teahouse',
    stock: [
      { item: 'tea_puer', price: 60 },
      { item: 'tea_iron_goddess', price: 70 },
      { item: 'tea_cloud_mist', price: 55 },
      { item: 'mat_jade_chip', price: 75 },
      { item: 'charm_typhoon_bell', price: 600, minLevel: 12 },
    ],
  },
  {
    id: 'shop_stilt', name: "Grandmother Sha's Stall",
    stock: [
      { item: 'congee_century', price: 30 },
      { item: 'wine_snake', price: 75 },
      { item: 'tonic_ginseng', price: 85 },
      { item: 'mat_jade_chip', price: 70 },
      { item: 'mat_dragon_scale', price: 260, minLevel: 15 },
    ],
  },
  {
    id: 'shop_lineman', name: "Lineman Chow's Locker",
    stock: [
      { item: 'tonic_ginseng', price: 90 },
      { item: 'pill_dragon_vein', price: 220 },
      { item: 'mat_jade_chip', price: 75 },
      { item: 'mat_dragon_scale', price: 240 },
    ],
  },
];
