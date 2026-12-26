// Which stalls are open, what each sells, and the lamps under their sheets as a plain list, for whoever works out the city's light (src/look/light). Nothing is lit here.
import type { Part } from '../zone/city/painted';
import type { Kind } from '../page/kinds';
import type { V3 } from '../look/parts/shape';
import { NAMES, type Trade } from './goods';
import { saysAt } from './signs';

/** m over the middle of a stall's largest box: where its lamp hangs */
const HANGS: Partial<Record<Kind, number>> = { 'street stall': 1.34, 'market stall': 1.75, tent: 1.36 };
const dice = (no: number, by: number): number => { let h = Math.imul(no + 1, 0x9e3779b1) ^ Math.imul(by, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
/** what the stall with this number sells. Nothing: it is shut, as about one in four is; under the market's roofs hardly any. There no two within 6 m sell the same: the rule is tried out on the city's own rows */
export const sellsAt = (no: number, kind?: Kind): Trade | undefined => (dice(no, 3) < (kind === 'market stall' ? .06 : .25) ? undefined : NAMES[kind === 'market stall' ? (Math.floor(no / 2) + Math.floor((no + 69) / 84) * 3) % NAMES.length : Math.floor(dice(no, 5) * NAMES.length)]);
/** In about every third open tent the lamp hangs so close to the canvas that it shines through: most tents turn their backs to the stairs, and from there one would see none of their lamps. (The same lamps as in the list below, none more) */
export const shinesThrough = (no: number, kind?: Kind): boolean => kind === 'tent' && sellsAt(no, kind) !== undefined && dice(no, 6) < .36;
export const LIGHT: V3 = [1, .62, .3];

/** In the form of the fronts' lamps (src/fronts/lamps.ts). `out` has no length: it shines to all sides, down more than up, for the sheet is over it */
export interface StallLamp { id: string; is: 'stall'; at: V3; colour: V3; power: number; reach: number; out: V3; side: 'both'; wide: number; high: number; floor: true }
export const stallLamps = (parts: readonly Part[]): StallLamp[] => parts.flatMap((p) => { const up = HANGS[p.kind]; return up === undefined || !sellsAt(p.no, p.kind) ? [] : [{ id: `stall ${p.no}`, is: 'stall', at: [p.x, p.y + up, p.z], colour: LIGHT, power: 18, reach: 5, out: [0, 0, 0], side: 'both', wide: 0, high: 0, floor: true }]; });

/** The lamps of the city's own signs, one a sign that burns: a neon board in its own colour, a light box warmer. They take the place of those `tools/city-light.ts` puts before every sign in one colour (LAMPS[4]) */
export interface SignLamp extends Omit<StallLamp, 'is' | 'floor'> { is: 'sign'; floor: false }
export const signLamps = (parts: readonly Part[]): SignLamp[] => parts.flatMap((p) => {
  if (p.kind !== 'sign') return []; const { style, on } = saysAt(p.no, p.l, p.h); if (!on) return []; const c = [p.tint >> 16, (p.tint >> 8) & 255, p.tint & 255].map((v) => (v / 255) ** 2.2), neon = style === 'neon', colour = c.map((v, i) => (neon ? v : v * .3 + LIGHT[i]! * .7)), most = Math.max(...colour);
  return [{ id: `sign ${p.no}`, is: 'sign' as const, at: [p.x, p.y, p.z] as V3, colour: colour.map((v) => v / most) as unknown as V3, power: 4 * Math.min(2, Math.max(.5, Math.sqrt(p.l * p.h))), reach: 10, out: [0, 0, 0] as V3, side: 'both' as const, wide: p.l, high: p.h, floor: false as const }];
});

/** Where whoever sells stands: behind the counter of every open stall, for whoever sets people there. `at`: the floor under their feet; `facing`: degrees, 0 looks along +z, 90 along +x; `top`: m, the
 *  counter over that floor; `roof`: m, the cloth over it, at its lowest. The form is drawn so that this place is free of its own things (stall.ts, back.ts) */
export interface Seller { id: string; no: number; kind: Kind; sells: Trade; at: V3; facing: number; top: number; roof: number }
const BEHIND: Partial<Record<Kind, { z: (w: number) => number; foot: (h: number) => number; top: number; roof: number }>> = { 'street stall': { z: () => .56, foot: () => -.625, top: .93, roof: 2.05 }, 'market stall': { z: () => 1, foot: () => -.55, top: .83, roof: 2.2 }, tent: { z: (w) => w * .1, foot: (h) => -h / 2, top: .88, roof: 2.6 } };
export const stallSellers = (parts: readonly Part[]): Seller[] => parts.flatMap((p) => {
  const b = BEHIND[p.kind], sells = b && sellsAt(p.no, p.kind); if (!b || !sells) return []; const z = b.z(p.w), deg = (p.yaw * 180 / Math.PI + 180) % 360;
  return [{ id: `stall ${p.no}`, no: p.no, kind: p.kind, sells, at: [p.x + Math.sin(p.yaw) * z, p.y + b.foot(p.h), p.z + Math.cos(p.yaw) * z] as V3, facing: deg < 0 ? deg + 360 : deg, top: b.top, roof: b.roof }];
});
