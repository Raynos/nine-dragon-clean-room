// The low bridge's measures, in city metres: an arcade in the rock below the temple stair, a deck, the bridge over the gorge, and the northern half of the main tower's ring at 160 m, as far as the foot
// of the city's own stair up to The Well. (The card is loaded by every player at the start: nothing heavy here.)
import type { Vec } from '../../core/hook';

export type XZ = readonly [x: number, z: number];
/** a hair over the city's own platforms */ export const Y = 160.05;
const RAD = Math.PI / 180;
/** One word opens them: the card, the gap in the temple stair's railing (../temple-stair/plan.ts), and the grille at The Well's landing (../the-well/street.ts) */ export const STANDS: boolean = false;
/** Something with measures of its own: x to its right and z ahead, turned by so many degrees */
export interface Frame { readonly at: XZ; readonly turn: number }
export const by = ({ at, turn }: Frame, x: number, z: number): XZ => { const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD); return [at[0] + c * x + s * z, at[1] - s * x + c * z]; };
/** The arcade: z along it, away from the stair; x towards the gorge. Its posts stand at 0, 7.4 and 14.8 m */ export const ARCADE: Frame = { at: [-106.28, -26.13], turn: -31.26 };
/** the deck at its end; its x runs to the bridge */ export const DECK: Frame = { at: [-121.83, -11.61], turn: -28.44 };
/** the slanting piece between the deck and the bridge, and the bridge itself: their middles, x along them to the tower; half their length and half their width */
export const SLANT: Frame & { long: number; half: number } = { at: [-104.79, -4.19], turn: -19.63, long: 10.4, half: 3.1 };
export const BRIDGE = { x0: -95, x1: -47.4, z: -.7, half: 3.05 } as const;
/** The steps down from the temple stair's street at 162.5 m, in the arcade's measures: from side to side, from where to where, and how many risers */
export const STEPS = { x0: -1.65, x1: .85, z0: -1.75, z1: 2.3, top: 162.5, n: 14 } as const;
export const stepAt = (z: number): number => (z <= STEPS.z0 ? STEPS.top : z >= STEPS.z1 ? Y : STEPS.top - (Math.floor((z - STEPS.z0) / (STEPS.z1 - STEPS.z0) * (STEPS.n - 1)) + 1) * (STEPS.top - Y) / STEPS.n);
const [hx, hz] = by(ARCADE, -.4, -1.6);
/** where they leave that street */ export const HEAD = { at: { x: hx, y: STEPS.top, z: hz } satisfies Vec, facing: ARCADE.turn * RAD, wide: 2.4, high: 2.8 } as const;
/** The tower's ring: by degrees (0 looks along +z, smaller ones lie further round to the north) and metres from the tower's middle. Its edge, the fronts of its homes, its wall */
export const MIDDLE: XZ = [2, 4], RING = { edge: 33.1, front: 38.5, wall: 46.4 } as const;
export const ring = (deg: number, r: number): XZ => [MIDDLE[0] + Math.sin(deg * RAD) * r, MIDDLE[1] + Math.cos(deg * RAD) * r];
/** from the gate of the bridge to the foot of the stair up, and where the paving ends on both sides */ export const GATE = -95.6, FOOT = -213.1, FROM = -87, TO = -229;
/** the turn of whoever stands there and looks in at the tower's middle */ export const inn = (deg: number): number => deg + 180;
/** the alcoves on the northern side, where the way is widest: the gang */ export const CAMP = { deg: -194, r: 38.4 } as const;
/** stalls on the ring: degrees and metres */ export const STALLS = [[-125, 37.7], [-141, 37.7], [-107, 44.4]] as const;
/** The way round the ring: the feet of the tower's great struts stand on its inner side, the stalls on its outer one */
export const LANE: readonly XZ[] = ([[-98, 36.9], [-117.6, 36.9], [-121.5, 35.9], [-125, 35.3], [-128.4, 35.9], [-131.3, 36.9], [-135, 36.9], [-138, 35.9], [-141, 35.3], [-144, 35.6], [-148, 36.2], [-153.5, 36.9], [-164, 36.9], [-176, 36.9], [-190, 36.9], [-204, 36.9]] as const).map(([d, r]) => ring(d, r));
export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[...ring(-111, 34.1), inn(-111)], [...ring(-148, 34.1), inn(-148)], [...ring(-121, 34.1), inn(-121)], [...by(ARCADE, 1.5, 10.9), ARCADE.turn + 90]];
/** the tea counter on the deck: x, z, turn */ export const TEA = [...by(DECK, 3.1, 2.2), DECK.turn + 180] as const;
