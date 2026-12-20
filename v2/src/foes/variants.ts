// A post or a named visit changes a fighter's moves while keeping their body and equipment.
import { KINDS, type Kind, type KindId } from './data';

interface Variant extends Partial<Omit<Kind, 'id' | 'rare'>> {
  kind: KindId;
  name: string;
  asks: string;
  /** Named visitors use the rare drop table and cannot roll a second, random rare. */
  rare?: boolean;
  reward?: string;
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
    guard: { arc: 155, through: 0.1 }, hp: 4.4, poise: 7, speed: 4.1, tint: 0xd69a31,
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
  dimming_sun: {
    kind: 'visor_blade', name: 'Dimming Sun', zh: '落日', elite: true, heavy: true, reward: 'insulated-wrap',
    asks: 'Step off the live rail, close in from the side, then jump his floor discharge.',
    hp: 4.8, poise: 6, keep: 2.6, speed: 4.4, tint: 0x246b82,
    attacks: [
      { id: 'live_rail', name: 'Live rail', strike: 'dash', from: [3, 11], wind: 1.32, recover: 1.35, cd: 4.5, mul: 1.7, reach: 1.05, speed: 19, far: 11, knock: 7, heavy: true },
      { id: 'discharge', name: 'Jump the current', strike: 'ring', from: [0, 4.5], wind: 1.3, recover: 1.25, cd: 5, mul: 1.5, reach: 4.5, low: true, knock: 6, heavy: true },
      { id: 'slash', name: 'Breaker cut', strike: 'arc', from: [0, 3.1], wind: 0.78, recover: 0.85, cd: 1.9, mul: 1, reach: 2.3, arc: 125, lunge: 1, knock: 4 },
    ],
  },
} as const satisfies Record<string, Variant>;

export type VariantId = keyof typeof VARIANTS;

/** A named guard cannot inherit the name or loot roll of a random street variant. */
export function variantKind(id: VariantId): Kind & { id: KindId } {
  const { kind, rare: _rare, reward: _reward, ...moves }: Variant = VARIANTS[id];
  return { ...KINDS[kind], ...moves, rare: undefined };
}
export const visitor = (id: VariantId): boolean => !!(VARIANTS[id] as Variant).rare;
export const rewardOf = (id: VariantId | undefined): string | undefined => id && (VARIANTS[id] as Variant).reward;
