// A post or a named visit changes a fighter's moves while keeping their body and equipment.
import { KINDS, type Kind, type KindId } from './data';
import { Collector, Marshal } from './elites';
import { Conductor, NextWeek } from './rares';
import type { OwnKind } from './mind';

interface Variant extends Partial<Omit<Kind, 'id' | 'rare'>> {
  kind: KindId;
  name: string;
  asks: string;
  /** Named visitors use the rare drop table and cannot roll a second, random rare. */
  rare?: boolean;
  reward?: string;
  /** fights in a way of its own (elites.ts) */
  mind?: OwnKind['mind'];
}

export const VARIANTS = {
  collector: {
    kind: 'cleaver_boy', name: 'Carp Collector', zh: '金鯉收帳人',
    asks: 'Parry the hook as he steps in. Hold Cut to lift him off his feet.',
    hp: 1.15, speed: 4.3, poise: 2.6,
    attacks: [
      { id: 'hook', name: 'Shutter hook', strike: 'arc', from: [0, 3.3], wind: 1.05, recover: 1.1, cd: 2.2, mul: 0.85, reach: 2.1, lunge: 1.35, arc: 95, knock: 3 },
      { id: 'chop', name: 'Low chop', strike: 'arc', from: [0, 2.4], wind: 0.78, recover: 0.92, cd: 1.6, mul: 0.8, reach: 2.15, lunge: 0.5, arc: 105, low: true, knock: 3 },
    ],
  },
  toll_collector: {
    kind: 'red_pole', name: 'Toll Collector', zh: '攔路虎',
    asks: 'The plated arm stops a light cut. Break his guard or step behind the charge.',
    mind: (f, b) => new Collector(f, b), guard: undefined, hp: 4.4, poise: 7, speed: 4.1, tint: 0xd69a31,
    attacks: [
      { id: 'toll_rush', name: 'Armoured charge', strike: 'dash', from: [3.2, 9], wind: 1.25, recover: 1.35, cd: 5, mul: 1.65, reach: 0.84, speed: 15, far: 9, heavy: true, knock: 8 },
      { id: 'hook', name: 'Brass hook', strike: 'arc', from: [0, 3.3], wind: 0.85, recover: 0.55, cd: 2.6, mul: 1.15, reach: 2.4, arc: 115, lunge: 1, knock: 6 },
      { id: 'slam', name: 'Stamp the ground', strike: 'ring', from: [0, 4.1], wind: 1.3, recover: 1.6, cd: 4, mul: 1.85, reach: 4.2, knock: 9, heavy: true, low: true },
    ],
  },
  red_thread: {
    kind: 'rope_dart', name: 'Red Thread', zh: '紅線娘', rare: true, reward: 'braided-grip',
    asks: 'Cut the taut thread as it glints. She loses her footing while the line reels in.',
    hp: 2.85, poise: 4, tint: 0xca3356, keep: 6.5, speed: 5.25,
    attacks: [
      { id: 'thread', name: 'Cut the thread', strike: 'pull', from: [2.5, 14], wind: 1.28, recover: 1.05, cd: 3, mul: 0.7, reach: 0.27, speed: 38, far: 15, then: 'reap', sever: true },
      { id: 'reap', name: 'Reap', strike: 'arc', from: [0, 2.9], wind: 0.68, recover: 0.9, cd: 2.1, mul: 1.25, reach: 2.45, arc: 120, lunge: 0.55, knock: 5 },
      { id: 'silk_step', name: 'Silk step', strike: 'leap', from: [3, 9], wind: 1.1, recover: 0.9, cd: 5, mul: 1, reach: 1.75, knock: 4 },
    ],
  },
  rail_captain: {
    kind: 'visor_blade', name: 'Rail Captain', zh: '鐵道長', elite: true, heavy: true,
    asks: 'Clear the marked lane and cut her back while she brakes.',
    hp: 4.1, poise: 6.5, speed: 4.7, keep: 2.8, tint: 0xf5b74e,
    attacks: [
      { id: 'shield_train', name: 'Shield rush', strike: 'dash', from: [3, 12], wind: 1.3, lock: 0.55, recover: 1.65, cd: 4.2, mul: 1.75, reach: 1.1, speed: 19, far: 12, knock: 9, heavy: true },
      { id: 'slash', name: 'Signal sweep', strike: 'arc', from: [0, 3.4], wind: 0.85, recover: 0.95, cd: 1.75, mul: 1.05, reach: 2.8, arc: 145, lunge: 0.65, knock: 5 },
    ],
  },
  night_porter: {
    kind: 'cleaver_boy', name: 'Night Porter', zh: '夜更搬運工', rare: true, reward: 'conductor-coat',
    asks: 'The second whistle sends a luggage trolley down the stripe. Dodge sideways.',
    hp: 2.75, poise: 4, keep: 4.3, speed: 4.85, tint: 0x5f85c3,
    attacks: [
      { id: 'whistle', name: 'First whistle', strike: 'arc', from: [1.5, 13], wind: 0.64, recover: 0.08, cd: 4, mul: 0, reach: 2, arc: 45, feint: true, then: 'trolley' },
      { id: 'trolley', name: 'Second whistle', strike: 'dash', from: [0, 15], wind: 1.25, lock: 0.56, recover: 1.2, cd: 6, mul: 1.55, reach: 1, speed: 21, far: 15, knock: 7, heavy: true, phantom: true, chained: true },
      { id: 'chop', name: 'Ticket punch', strike: 'arc', from: [0, 2.9], wind: 0.65, recover: 0.85, cd: 1.5, mul: 0.9, reach: 2.25, lunge: 0.68, arc: 90, knock: 3 },
    ],
  },
  brass_butcher: {
    kind: 'red_pole', name: 'Brass Butcher', zh: '銅刀屠夫',
    asks: 'Wait through the raised cleaver. Parry the second, low swing or vault the counter.',
    hp: 5.1, poise: 7.5, keep: 2.6, speed: 4.45, tint: 0xce783d,
    attacks: [
      { id: 'feint', name: 'False chop', strike: 'arc', from: [0, 4.6], wind: 0.66, recover: 0.22, cd: 4.6, mul: 0, reach: 3.3, arc: 68, feint: true, then: 'backhand' },
      { id: 'backhand', name: 'Cleaver return', strike: 'arc', from: [0, 4.6], wind: 0.74, recover: 1.45, cd: 4, mul: 1.3, reach: 3.15, lunge: 1.5, arc: 165, low: true, knock: 6, chained: true },
      { id: 'hook', name: 'Market hook', strike: 'arc', from: [0, 3.1], wind: 0.88, recover: 0.8, cd: 2, mul: 1.15, reach: 2.8, lunge: 0.5, arc: 105, knock: 5 },
    ],
  },
  glass_eel: {
    kind: 'rope_dart', name: 'Glass Eel', zh: '琉璃鰻', rare: true, reward: 'arc-bolt',
    asks: 'Watch the ripples gather at your feet. Jump when the circle fills.',
    hp: 3.1, poise: 4, keep: 6.5, speed: 5.7, tint: 0x5dc6de,
    attacks: [
      { id: 'ripple', name: 'Tank surge', strike: 'ring', from: [0, 15], wind: 1.45, recover: 1.2, cd: 4, mul: 1.55, reach: 3.6, knock: 5, low: true, heavy: true, ground: true, element: 'shock' },
      { id: 'dart', name: 'Glass line', strike: 'pull', from: [3, 13], wind: 0.9, recover: 0.68, cd: 3, mul: 0.6, reach: 0.18, speed: 30, far: 14 },
      { id: 'reap', name: 'Tail flick', strike: 'arc', from: [0, 3], wind: 0.67, recover: 0.9, cd: 1.9, mul: 1.05, reach: 2.45, arc: 105, lunge: 0.6, knock: 4 },
    ],
  },
  stair_marshal: {
    kind: 'visor_blade', name: 'Stair Marshal', zh: '階衛統領', elite: true, heavy: true,
    asks: 'A shield wall closes the lane. Slip into the gap at his feet, or reverse behind him.',
    mind: (f, b) => new Marshal(f, b), guard: undefined, hp: 5.4, poise: 7, speed: 4.3, keep: 3.5, tint: 0xe48d35,
    attacks: [
      { id: 'shield_line', name: 'Shield wall', strike: 'arc', from: [1.5, 6], wind: 1.4, recover: 1.1, cd: 4.4, mul: 1.9, reach: 5.8, inside: 1.9, arc: 145, knock: 9, heavy: true },
      { id: 'lunge', name: 'Marching thrust', strike: 'arc', from: [2.4, 5.5], wind: 0.92, recover: 1.1, cd: 3, mul: 1.18, reach: 2.4, arc: 67, lunge: 3.2, knock: 6 },
      { id: 'slash', name: 'Guard cut', strike: 'arc', from: [0, 3], wind: 0.72, recover: 0.8, cd: 2.2, mul: 1.1, reach: 2.5, arc: 130, lunge: 0.5, knock: 4 },
    ],
  },
  bell_runner: {
    kind: 'painted_knife', name: 'Bell Runner', zh: '走鈴人', rare: true, reward: 'light-boots',
    asks: 'Listen for the chain above. Parry as the runner lands and counter before they slip away.',
    hp: 3.2, poise: 4, keep: 3.4, speed: 6.2, tint: 0xf0bd61,
    attacks: [
      { id: 'bell', name: 'Chain bell', strike: 'leap', from: [2.4, 9], wind: 1.32, recover: 1.15, cd: 4, mul: 1.25, reach: 2.3, knock: 6 },
      { id: 'lunge', name: 'Bell cord', strike: 'arc', from: [0, 4.5], wind: 0.8, recover: 0.85, cd: 1.9, mul: 1, reach: 2.2, arc: 85, lunge: 2.5, knock: 3 },
    ],
  },
  masked_orderly: {
    kind: 'lantern_smoker', name: 'Masked Orderly', zh: '面具護工', elite: true, heavy: true,
    asks: 'Leave his smoke before he drives the lantern down. The mark holds still once he jumps.',
    hp: 4.95, poise: 7, keep: 4.5, speed: 4.7, tint: 0x83ba99,
    attacks: [
      { id: 'fog', name: 'Ether screen', strike: 'smoke', from: [1, 14], wind: 1.15, recover: 0.65, cd: 6, mul: 0, reach: 3.3 },
      { id: 'ward_drop', name: 'Lantern dive', strike: 'leap', from: [2.8, 10.5], wind: 1.4, recover: 1.3, cd: 3.4, mul: 1.65, reach: 2.6, knock: 7, heavy: true },
      { id: 'staff', name: 'Lantern swing', strike: 'arc', from: [0, 3.4], wind: 0.88, recover: 0.82, cd: 2.3, mul: 1.12, reach: 2.9, lunge: 0.52, arc: 110, knock: 4 },
    ],
  },
  pale_sister: {
    kind: 'painted_knife', name: 'Pale Sister', zh: '白衣姊', rare: true, reward: 'sister-lens',
    asks: 'Break the mirror drone that lights her flank. Its broken link leaves her exposed.',
    hp: 3.6, poise: 5, speed: 5.65, keep: 3.2, tint: 0xe0d0f9,
    attacks: [
      { id: 'mirror_step', name: 'Mirror cut', strike: 'dash', from: [2.8, 10.5], wind: 1.2, lock: 0.45, recover: 0.76, cd: 3.5, mul: 1.18, reach: 0.82, speed: 20, far: 10, knock: 3 },
      { id: 'stab', name: 'Blind side', strike: 'arc', from: [0, 3.6], wind: 0.66, recover: 0.82, cd: 1.55, mul: 1.1, reach: 2.4, arc: 80, lunge: 1.2, knock: 4 },
    ],
  },
  drone: {
    kind: 'lookout', name: 'Mirror Drone', zh: '鏡眼機',
    asks: 'Break the illuminated lens before it marks you and cuts your next hook line.',
    hp: 0.54, poise: 1.5, speed: 4.2, keep: 5, tint: 0x9ddfff,
    attacks: [
      { id: 'scan', name: 'Lens lock', strike: 'mark', from: [0, 18], wind: 1.55, recover: 0.72, cd: 6, mul: 0, reach: 0.2 },
      { id: 'pulse', name: 'Mirror pulse', strike: 'shot', from: [0, 15], wind: 0.88, recover: 0.75, cd: 3.2, mul: 0.6, reach: 0.12, speed: 26, far: 19, knock: 2, element: 'shock' },
    ],
  },
  archive_drone: {
    kind: 'lookout', name: 'Archive survey drone', zh: '水庫探照機', elite: true,
    asks: 'Leave the searchlight cone before it turns down into a dive.',
    hp: 3.6, poise: 4.4, speed: 4.8, keep: 4.4, tint: 0xa9dbea,
    attacks: [
      { id: 'scan', name: 'Searchlight sweep', strike: 'mark', from: [0, 13], wind: 1.27, recover: .3, cd: 4.7, mul: 0, reach: .2, then: 'dive' },
      { id: 'dive', name: 'Survey dive', strike: 'leap', from: [0, 12], wind: 1.28, recover: 1.35, cd: 4.5, mul: 1.45, reach: 2.35, heavy: true, knock: 6, chained: true },
      { id: 'pulse', name: 'Lens pulse', strike: 'shot', from: [2, 13], wind: .95, recover: .9, cd: 2.8, mul: .85, reach: .12, speed: 27, far: 16, knock: 2, element: 'shock' },
    ],
  },
  pressure_chief: {
    kind: 'red_pole', name: 'Pressure Chief', zh: '壓力總管',
    asks: 'Sidestep the vent marker. Jump the next pulse as his hammer strikes the deck.',
    hp: 5.8, poise: 8, speed: 4.5, keep: 3, tint: 0xd45b2c,
    attacks: [
      { id: 'vent', name: 'Vent hammer', strike: 'ring', from: [1.5, 11], wind: 1.52, recover: 0.4, cd: 5, mul: 1.7, reach: 2.75, knock: 8, heavy: true, ground: true, then: 'slam', element: 'heat' },
      { id: 'slam', name: 'Return pressure', strike: 'ring', from: [0, 5.6], wind: 1.26, recover: 1.28, cd: 4, mul: 1.55, reach: 5.6, knock: 8, heavy: true, low: true, chained: true },
      { id: 'hook', name: 'Wrench', strike: 'arc', from: [0, 3.3], wind: 0.9, recover: 0.8, cd: 2, mul: 1.1, reach: 2.7, arc: 115, lunge: 0.7, knock: 4 },
    ],
  },
  blue_rupture: {
    kind: 'visor_gunner', name: 'Blue Rupture', zh: '藍焰破口', rare: true, reward: 'heat-guard',
    asks: 'The line frosts before discharge. Open the bypass valve to stun the gunner.',
    hp: 3.6, poise: 5, speed: 5.15, keep: 5.5, tint: 0x7eaeff,
    attacks: [
      { id: 'freeze', name: 'Open the bypass', strike: 'ring', from: [0, 16], wind: 2.55, lock: 1.05, recover: 1.64, cd: 5, mul: 2, reach: 4.3, knock: 9, ground: true, heavy: true },
      { id: 'burst', name: 'Coolant jet', strike: 'shot', from: [3, 19], wind: 0.9, recover: 0.68, cd: 2.6, mul: 0.85, reach: 0.13, speed: 28, far: 23, shots: 3, every: 0.16, sweep: 10, knock: 4 },
      { id: 'butt', name: 'Pressure cap', strike: 'arc', from: [0, 3], wind: 0.72, recover: 0.85, cd: 1.9, mul: 1, reach: 2.5, arc: 105, lunge: 0.6, knock: 4 },
    ],
  },
  grenadier: {
    kind: 'visor_gunner', name: 'Visor Grenadier', zh: '霓虹擲彈兵',
    asks: 'Leave the circle after the fuse lights. Cover blocks the blast.',
    hp: 1.1, poise: 2.7, speed: 4.5, keep: 8.8, tint: 0xffa031,
    attacks: [
      { id: 'grenade', name: 'Fuse lit', strike: 'ring', from: [3, 18], wind: 1.42, recover: 0.9, cd: 3.1, mul: 1.55, reach: 2.8, knock: 6, heavy: true, ground: true, element: 'heat' },
      ...KINDS.visor_gunner.attacks.filter((a) => a.id === 'butt'),
    ],
  },
  sniper: {
    kind: 'visor_gunner', name: 'Balcony Marksman', zh: '高臺狙擊手',
    asks: 'Move across the red line when it thickens. A pillar will stop the shot.',
    hp: 0.84, poise: 2.1, speed: 4.4, keep: 15, tint: 0xde3353,
    attacks: [
      { id: 'scope', name: 'Sight line', strike: 'shot', from: [4, 34], wind: 1.62, lock: 0.46, recover: 1.1, cd: 3.5, mul: 1.8, reach: 0.09, speed: 70, far: 38, knock: 6, heavy: true },
      ...KINDS.visor_gunner.attacks.filter((a) => a.id === 'butt'),
    ],
  },
  dimming_sun: {
    kind: 'visor_blade', name: 'Dimming Sun', zh: '落日', elite: true, heavy: true, reward: 'insulated-wrap',
    asks: 'Step off the live rail, close in from the side, then jump his floor discharge.',
    hp: 4.8, poise: 6, keep: 2.6, speed: 4.4, tint: 0x246b82,
    attacks: [
      { id: 'live_rail', name: 'Live rail', strike: 'dash', from: [3, 11], wind: 1.32, recover: 1.35, cd: 4.5, mul: 1.7, reach: 1.05, speed: 19, far: 11, knock: 7, heavy: true, element: 'shock' },
      { id: 'discharge', name: 'Jump the current', strike: 'ring', from: [0, 4.5], wind: 1.3, recover: 1.25, cd: 5, mul: 1.5, reach: 4.5, low: true, knock: 6, heavy: true, element: 'shock' },
      { id: 'slash', name: 'Breaker cut', strike: 'arc', from: [0, 3.1], wind: 0.78, recover: 0.85, cd: 1.9, mul: 1, reach: 2.3, arc: 125, lunge: 1, knock: 4 },
    ],
  },
  next_week: {
    kind: 'cleaver_boy', name: 'Next Week', zh: '下禮拜', rare: true, guard: undefined, mind: (f, b) => new NextWeek(f, b),
    asks: 'He has breath for three bags. Knock them back or go round them, and be there when he stops.',
    hp: 4.8, poise: 6, speed: 6.4, keep: 9, tint: 0x9c8a5a,
    attacks: [
      { id: 'bag', name: 'Somebody\'s bag', strike: 'shot', from: [2, 15], wind: 0.55, lock: 0.18, recover: 0.2, cd: 1.5, mul: 1.55, reach: 0.26, speed: 15, far: 18, knock: 4 },
      { id: 'strap', name: 'Carrying strap', strike: 'arc', from: [0, 3.2], wind: 0.7, recover: 0.9, cd: 1.6, mul: 1.4, reach: 2.4, arc: 130, lunge: 0.8, knock: 4 },
    ],
  },
  conductor: {
    kind: 'cleaver_boy', name: 'The Conductor', zh: '車掌', rare: true, guard: undefined, mind: (f, b) => new Conductor(f, b),
    asks: 'Every hole in your ticket brings his train nearer. Block the punch, and beat him before it comes.',
    hp: 6.5, poise: 5, speed: 4.6, keep: 1.7, tint: 0x2f4a68,
    attacks: [
      { id: 'punch', name: 'Ticket punch', strike: 'arc', from: [0, 2.3], wind: 0.7, recover: 0.55, cd: 1.5, mul: 0.55, reach: 2.05, arc: 80, lunge: 0.7, knock: 1 },
      { id: 'bag', name: 'Money bag', strike: 'arc', from: [0, 3], wind: 1.05, recover: 1.1, cd: 5, mul: 1.1, reach: 2.5, arc: 130, lunge: 0.6, knock: 4 },
    ],
  },
} as const satisfies Record<string, Variant>;

export type VariantId = keyof typeof VARIANTS;
export const droneVariant = (id: VariantId | undefined): boolean => id === 'drone' || id === 'archive_drone';

/** A named guard cannot inherit the name or loot roll of a random street variant. */
export function variantKind(id: VariantId): Kind & { id: KindId } {
  const { kind, rare: _rare, reward: _reward, mind: _mind, ...moves }: Variant = VARIANTS[id];
  return { ...KINDS[kind], ...moves, rare: undefined };
}
export const visitor = (id: VariantId): boolean => !!(VARIANTS[id] as Variant).rare;
export const mindFor = (id: VariantId | undefined): OwnKind['mind'] | undefined => id && (VARIANTS[id] as Variant).mind;
export const rewardOf = (id: VariantId | undefined): string | undefined => id && (VARIANTS[id] as Variant).reward;
