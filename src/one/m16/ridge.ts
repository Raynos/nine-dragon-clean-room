// Where the sixteenth mission plays on the Kite Roofs, in the city's metres: over the roofs behind the travel stop, up the footbridge to wind engine 4, along the kite ridge
// from the south to its north end, and back on the engine's deck at nine. The roofs, the ridge, the engine and the cable are the city's (districts/kite-roofs,
// steel-door); what is here is where the beats use them, and the few things the mission brings along: a lamp, a scarf, the lift.
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { over, PERCH, POSTS, RAMP, ridge as middle, ROOFS, SPAN, WALK } from '../../districts/kite-roofs/ridge';
import { ENGINE } from '../../districts/kite-roofs/where';
import { CABLE } from '../../districts/steel-door/where';
import { P, type Paint } from '../../look/hall/paints';
import type { Shape } from '../../look/parts/shape';

export const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const mark = (x: number, y: number, z: number, facing = 0): Mark => ({ at: V(x, y + 0.05, z), facing });
const PI = Math.PI;
/** the first roofs, the high one behind them, the engine's deck */ export const LOW = 404.2, HIGH = 410, DECK = ENGINE.deck;
/** the lamp that a bullet finds; where the string sweeps, and half as wide as that is; the rail with the scarf */ export const LAMP = V(178.4, LOW + 2.1, -156.4), SWEPT = V(199.4, LOW, -151.2), SCARF = V(202.8, HIGH, -149.2);
/** the six places Siu keeps, the last one first: beside the posts, on the walk's middle, on the side one comes from */ export const KEEPS: readonly Vec[] = [...POSTS].reverse().map((p) => V(middle(p.z) + 0.25, WALK + 0.02, p.z + 0.9));
/** the way across the ridge at that z, to the open side in the east */ export const across = (at: Vec): { x: number; z: number } => { const dx = middle(at.z - 1) - middle(at.z + 1), l = Math.hypot(dx, 2); return { x: 2 / l, z: dx / l }; };
/** the lift hangs at the ridge's north end, level with the boards; under the clamp on the mast he hooks on */ export const LIFT = V(186.6, WALK, -224.75), HOOKS = V(CABLE.from.x, WALK, CABLE.from.z + 0.2);
/** where she stands at nine, on the deck's south edge, and he beside her, on the side with no sword; the footbridge that goes down from there */ export const HERS = V(178.7, DECK, -171.4), HIS = Object.assign(V(179.95, DECK, -171.35), { /* (shown only to whoever is up on the deck already: he has it before his eyes) */ sees: true as const }), BRIDGE = SPAN;
export { PERCH, WALK, middle };
const along = (z: number): Vec => V(middle(z), WALK, z);
export const MARKS: Readonly<Record<string, Mark>> = { start: mark(175.7, LOW, -155.4, PI / 2), ridge: { ...mark(0, WALK, 0, PI), at: { ...along(-180.4), y: WALK + 0.05 } }, end: { ...mark(0, WALK, 0, PI), at: { ...along(-215), y: WALK + 0.05 } }, beside: { at: { ...HIS, y: DECK + 0.05 }, facing: 0 } };
const TOP = SPAN[0]!, LAST = SPAN.at(-1)!, LONG = Math.hypot(TOP.x - LAST.x, TOP.z - LAST.z), DIR = { x: (TOP.x - LAST.x) / LONG, z: (TOP.z - LAST.z) / LONG };
/** on the high roof, where the iron sets him down: a step before the footbridge's lower end, in its line: straight to its top one runs along outside the railing, and down */ export const FOOT = V(LAST.x - DIR.x * 1.2, HIGH, LAST.z - DIR.z * 1.2);
/** the footbridge's top, from its foot: straight up it, whatever the floors say. (They don't know it from there, and the arrow led him down to the street again, a dozen times) */ const UP_SPAN = { ...TOP, sees: true as const };
/** and from its top the ramp's foot, before his eyes as well: the floors led him down into the alley from there */ const UP_RAMP = { ...RAMP.foot, sees: true as const };
/** m up the footbridge from its lower end, and m beside its middle line */ const along16 = (p: Vec): { s: number; l: number } => { const x = p.x - LAST.x, z = p.z - LAST.z; return { s: x * DIR.x + z * DIR.z, l: x * DIR.z - z * DIR.x }; };
/** Is he between its railings, or right before it and so near its middle that he comes in between them? (They stand 0.7 m from it. Shown the top from 0.63 m beside it he ran down along their outside, seven times of eight) */
export const onSpan = (p: Vec): boolean => { const { s, l } = along16(p); return s > -1.7 && s < LONG + 1 && Math.abs(l) < (s > 0.2 ? 0.65 : 0.42); };
/** the way in between them: whoever stands beside the lower end goes back past the railing's end first */
const footOf = (p: Vec): Vec => { const { s, l } = along16(p), k = s < -0.5 ? 0 : Math.sign(l); /* (he sees it: asked for a way, the floors led him down into the alley) */ return Object.assign(V(FOOT.x + DIR.z * k, HIGH, FOOT.z - DIR.x * k), { sees: true as const }); };
/** the street under the iron that leads up on the first roof */ export const UNDER = V(172.4, 395.1, -155.5); /** m: so near he is under it */ export const BELOW = 2.2;
/** Where the arrow stands on that roof while he is below it: well in, past the place where the iron sets him down (175.9, -155.5). At the mark itself it lay behind him as he landed, and he ran back over the edge, 9 m down (three walks of four, 24 December 2026) */ export const ONTO = V(178.6, LOW, -154.2);
/** To a place on the roofs, for whoever isn't up there: first under the iron, for nothing else leads up; and there up to the roof. (The arrow stood at the roof itself, 9 m over the street, and he ran at the wall below it) */
export const upTo = (p: Vec, at: Vec): Vec => (p.y > LOW - 1.5 && Math.hypot(p.x - UNDER.x, p.z - UNDER.z) < 60 ? at : Math.hypot(p.x - UNDER.x, p.y - UNDER.y, p.z - UNDER.z) < BELOW ? ONTO : UNDER);
/** on the last of the low roofs, under the iron of the high one; and where that leads up to */ export const UNDER_HIGH = V(199, LOW, -150.6), OVER = V(199, HIGH, -149);
/** the irons and boards on his way, from where he is */
export function onwards(p: Vec): Vec { if (p.y > DECK - 0.8) return along(-180.4); /* (at the top of the footbridge: over the engine house's roof, and up on the deck) */ if (p.y > SPAN[0]!.y - 0.9) return UP_RAMP; if (p.y > HIGH - 1) return onSpan(p) ? UP_SPAN : footOf(p); /* (down on the street: the iron over the first roof) */ if (p.y < LOW - 1.5) return upTo(p, MARKS.start!.at); return p.x > 195.4 ? /* (at its foot the arrow lay at his own feet, and he stood there: from here it stands on the roof he hooks up to) */ (Math.hypot(p.x - UNDER_HIGH.x, p.z - UNDER_HIGH.z) < BELOW ? { ...OVER } : { ...UNDER_HIGH }) : p.x > 184 ? V(196.2, LOW, -152.4) : V(185.6, LOW, -152.6); }

/** To her on the deck at nine: from the street under the iron, then over the roofs and up the footbridge. (Her place alone lay 26 m over the street, and he stood under it for five minutes) */
export const toHer = (p: Vec): Vec => { const up = upTo(p, HIS); return up !== HIS || p.y > DECK - 0.8 ? up : onwards(p); };

const IRON: Paint = { scan: 'metal-flaking', tint: [0.3, 0.31, 0.33], wet: 0.2, grime: 0.7 }, GREEN: Paint = { scan: 'metal-green', tint: [0.42, 0.55, 0.5], wet: 0.2, grime: 0.6 };
/** the post the lamp hangs on; a red scarf on a rail, with nobody near it */
export function left(s: Shape): void {
  s.tube([[LAMP.x, LOW, LAMP.z], [LAMP.x, LOW + 2.5, LAMP.z], [LAMP.x + 0.35, LOW + 2.62, LAMP.z]], 0.035, IRON, 8); s.tube([[LAMP.x + 0.33, LOW + 2.62, LAMP.z], [LAMP.x + 0.33, LOW + 2.5, LAMP.z]], 0.012, P.iron, 4);
  const { x, y, z } = SCARF; s.tube([[x - 1.2, y + 1.05, z], [x + 1.2, y + 1.05, z]], 0.025, P.iron, 6); for (const k of [-1.2, 1.2]) s.tube([[x + k, y, z], [x + k, y + 1.05, z]], 0.025, P.iron, 6);
  const RED: Paint = { scan: 'plain', tint: [0.62, 0.05, 0.04] }; s.tube([[x, y + 1.08, z - 0.03], [x + 0.02, y + 1.1, z + 0.05], [x + 0.08, y + 0.85, z + 0.09], [x + 0.2, y + 0.36, z + 0.12]], 0.065, RED, 8); s.tube([[x, y + 1.08, z - 0.03], [x - 0.05, y + 0.8, z - 0.1], [x - 0.1, y + 0.52, z - 0.08]], 0.06, RED, 8);
}
/** half as wide as the cabin; how high it is */ const HALF = 0.95, HEAD = 2.35;
/** the lift, empty, its door to the walk open; the gallows it hangs from; and its wire, drawn in for the night on a drum */
export function lift(s: Shape): void {
  s.box([-HALF, -0.1, -HALF], [HALF, 0, HALF], P.planks); s.box([-HALF, HEAD, -HALF], [HALF, HEAD + 0.1, HALF], GREEN, { bevel: 0.02 }); s.box([-HALF, 0, -HALF], [HALF, HEAD, -HALF + 0.05], GREEN);
  for (const k of [-1, 1]) { const a = k * HALF, b = k * (HALF - 0.05), x = [Math.min(a, b), Math.max(a, b)] as const; s.box([x[0], 0, -HALF], [x[1], 0.95, HALF], GREEN); s.box([x[0], 2.05, -HALF], [x[1], HEAD, HALF], GREEN); for (const z of [-0.88, 0, 0.9]) s.box([x[0], 0.95, z - 0.05], [x[1], 2.05, z + 0.05], GREEN); }
  // (its door is folded back to one side, and says where it goes)
  s.box([-HALF, 0, HALF - 0.02], [-HALF + 0.1, HEAD, HALF + 0.06], GREEN); s.box([HALF - 0.42, 0, HALF], [HALF, HEAD, HALF + 0.06], GREEN, { bevel: 0.01 }); s.lamp({ at: [0, 2.1, 0], colour: [1, 0.8, 0.5], power: 5, reach: 4, kind: 'lamp' });
  for (const k of [-1, 1]) { s.tube([[k * 1.45, -0.02, 1.35], [k * 1.45, 3.7, 1.35]], 0.075, IRON, 8); s.tube([[k * 1.45, 2.4, 1.35], [k * 1.45, 3.6, 0.2]], 0.045, IRON, 6); s.tube([[k * 1.45, 3.7, 1.35], [k * 1.45, 3.7, -0.4]], 0.07, IRON, 8); } s.tube([[-1.45, 3.7, 0], [1.45, 3.7, 0]], 0.08, IRON, 8); s.tube([[0, HEAD + 0.1, 0], [0, 3.62, 0]], 0.025, P.iron, 6);
  s.tube([[1.3, 0.62, 1.35], [1.72, 0.62, 1.35]], 0.22, { scan: 'plain', tint: [0.09, 0.09, 0.1] }, 16, true); for (const x of [1.3, 1.72]) s.tube([[x, 0.62, 1.35], [x + 0.03, 0.62, 1.35]], 0.3, IRON, 18, true); s.tube([[1.51, 0.84, 1.35], [1.45, 3.7, 0.9], [0, 3.72, 0]], 0.014, P.iron, 4);
}
/** its floor and three walls, for whoever steps in */
export const liftSolids = (): Solid[] => { const { x, y, z } = LIFT, b = (dx: number, dy: number, dz: number, hx: number, hy: number, hz: number, tone: 'floor' | 'wall' = 'wall'): Solid => ({ tone, x: x + dx, y: y + dy, z: z + dz, hx, hy, hz }); return [b(0, -0.1, 0.15, HALF, 0.1, HALF + 0.2, 'floor'), b(0, HEAD / 2, -HALF, HALF, HEAD / 2, 0.06), b(-HALF, HEAD / 2, 0, 0.06, HEAD / 2, HALF), b(HALF, HEAD / 2, 0, 0.06, HEAD / 2, HALF)]; };
export { over, ROOFS };
