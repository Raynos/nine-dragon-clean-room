// The kinds of people the street has: each look is one figure far off and one or more bodies near by, the same clothes and the
// same build, so that nobody changes as you walk up to them. Their colours are their own (clothes.ts). Data only.
import type { StreetVoiceId } from './lines';
import type { Prop } from './props';

export type Kind = 'child' | 'guard' | 'thief' | 'lion';
export interface LookSpec { sex: number; age: number; /** m */ height?: number; seed: number; voices: readonly StreetVoiceId[]; props: readonly Prop[]; hat?: boolean; long?: boolean; hair?: 'bun' | 'short' | 'bald' | 'long'; /** more of BodyParams */ more?: { headScale?: number; legRatio?: number; build?: number } }
export const LOOKS = {
  shop: { sex: 1, age: 24, seed: 211, voices: ['shop', 'station'], props: [], hat: false, hair: 'long' },
  porter: { sex: 0, age: 28, seed: 285, voices: ['porter'], props: ['pole', 'parcel', 'sticks'], hat: false, hair: 'short' },
  granny: { sex: 1, age: 76, seed: 248, voices: ['granny'], props: [], hat: false, long: true, hair: 'bun' },
  bun: { sex: 1, age: 52, seed: 322, voices: ['bun'], props: ['pan', 'ladle'], hat: false, hair: 'bun' },
  tiles: { sex: 0, age: 66, seed: 359, voices: ['tiles', 'tout'], props: [], hat: true },
  skewer: { sex: 0, age: 34, seed: 396, voices: ['skewer'], props: ['pan', 'ladle'], hat: false, hair: 'short' },
  child: { sex: 1, age: 9, height: 1.18, seed: 433, voices: [], props: [], hat: false, hair: 'short', more: { headScale: 1.16, legRatio: -0.5, build: -0.1 } },
} as const satisfies Record<string, LookSpec>;
export type LookId = keyof typeof LOOKS;
export const LOOK_IDS = Object.keys(LOOKS) as LookId[];

/**
 * The bodies there are, in the order they are made: as many as the street has of each kind. The loading screen waits for
 * the first alone, so that is one who carries something: what is in people's hands has a shader of its own.
 */
export const BODIES: Readonly<Record<'phone' | 'desktop', readonly LookId[]>> = {
  phone: ['porter', 'shop', 'granny', 'tiles', 'bun', 'skewer', 'child', 'shop', 'porter', 'child'],
  desktop: ['porter', 'shop', 'granny', 'tiles', 'bun', 'skewer', 'child', 'shop', 'porter', 'child', 'granny', 'tiles', 'shop', 'porter', 'child', 'skewer'],
};

const VOICE = Object.fromEntries(LOOK_IDS.flatMap((id) => LOOKS[id].voices.map((v) => [v, id]))) as Record<StreetVoiceId, LookId>;
/** how somebody of the street looks */
export const lookOf = (voice: StreetVoiceId | null, kind?: Kind): LookId => (kind === 'child' ? 'child' : kind === 'guard' || kind === 'thief' || !voice ? 'porter' : VOICE[voice]);
/** and somebody the street did not choose, from far off */
export function likest(sex = 0, age = 35, height = 1.7): LookId {
  if (height < 1.35) return 'child';
  let best: LookId = 'porter', least = Infinity;
  for (const id of LOOK_IDS) { const l: LookSpec = LOOKS[id], d = Math.abs(l.sex - sex) * 100 + Math.abs(l.age - age) + (id === 'child' ? 1e3 : 0); if (d < least) { least = d; best = id; } }
  return best;
}
/** may this body stand in for that look, near by, when every body of its own is taken? Only an adult of the same sex and about the same age */
export const like = (a: LookId, b: LookId): boolean => a === b || (a !== 'child' && b !== 'child' && LOOKS[a].sex === LOOKS[b].sex && Math.abs(LOOKS[a].age - LOOKS[b].age) < 30);
