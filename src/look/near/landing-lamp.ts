// The caged lamp over each landing of the main tower's open stairs. They hang free, 7 m from the next wall, so it is no wall lamp: a bent pipe is clamped to the outside of the
// landing's railing, on the wall's side, and holds a ship's lamp behind bars over the landing. Nothing of it is solid: nobody walks beyond the railing, and it hangs over his head.
//
// Whoever draws light takes `landingLamps(parts)`: the same list the bodies are drawn from (src/zone/city/painters/landing-lamps.ts).
import type { Paint, Shape, V3 } from '../parts/shape';

/** the middle of the main tower, city metres, and how far its stairs reach from it */
const TOWER = { x: 2, z: 4, out: 50 } as const;
/** a landing is a plate of this size, m: along the way, thick, across */
const PLATE = [1.5, .4, 2.6] as const;
/** over the landing: the lamp's glass, and the pipe's top; and from the landing's middle to the pipe, and from the pipe in to the lamp */
export const HANGS = { glass: 2.32, top: 2.72, pipe: 1.36, arm: .42 } as const;
/** a warm bulb, linear, its strongest channel 1 */ export const LIGHT: V3 = [1, .6, .27];

/** the plate of a landing, as the hook (src/zone/city/painted.ts) hands it over */
export interface Plate { no: number; x: number; y: number; z: number; l: number; h: number; w: number; yaw: number }
/** In the form of the fronts' lamps (src/fronts/lamps.ts). `at`: the glass. `out`: the way from the pipe to the landing. It shines to all sides, mostly down */
export interface LandingLamp { id: string; is: 'stair'; at: V3; colour: V3; power: number; reach: number; out: V3; side: 'both'; wide: number; high: number; floor: true; /** where the pipe stands, on the landing's height, and the turn of its +z to the landing, degrees */ foot: V3; turn: number }

export const isLanding = (p: Plate): boolean => Math.abs(p.l - PLATE[0]) < .06 && Math.abs(p.h - PLATE[1]) < .03 && Math.abs(p.w - PLATE[2]) < .06 && Math.hypot(p.x - TOWER.x, p.z - TOWER.z) < TOWER.out;
export const landingLamps = (parts: readonly Plate[]): LandingLamp[] => parts.filter(isLanding).map((p) => {
  // its own z runs across the way: of its two ends the one farther from the tower's middle is the wall's side
  const ax = Math.sin(p.yaw), az = Math.cos(p.yaw), e = ax * (p.x - TOWER.x) + az * (p.z - TOWER.z) > 0 ? 1 : -1, top = p.y + p.h / 2, at = (d: number, up: number): V3 => [p.x + ax * e * d, top + up, p.z + az * e * d];
  return { id: `landing ${p.no}`, is: 'stair', at: at(HANGS.pipe - HANGS.arm, HANGS.glass), colour: LIGHT, power: 26, reach: 5.5, out: [-ax * e, 0, -az * e], side: 'both', wide: 0, high: 0, floor: true, foot: at(HANGS.pipe, 0), turn: Math.atan2(-ax * e, -az * e) * 180 / Math.PI };
});

const IRON: Paint = { scan: 'metal-green', tint: [.5, .75, 1.5], wet: .5, grime: .7 }, CAGE: Paint = { scan: 'metal-flaking', tint: [.9, .95, 1.1], wet: .45, grime: .5, metal: .4 }, GLASS: Paint = { scan: 'plain', tint: LIGHT, glow: .85 }, CABLE: Paint = { scan: 'plain', tint: [.012, .012, .014], wet: .4 };
/** The pipe's foot at the origin, the landing towards +z. `far`: what is left of it from 18 m on */
export function landingLamp(s: Shape, far = false): void {
  const { glass, top, arm } = HANGS, ring = (r: number, y: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => [Math.sin(i / n * 6.2832) * r, y, arm + Math.cos(i / n * 6.2832) * r]);
  if (far) { s.tube([[0, .2, 0], [0, top - .1, 0], [0, top, arm]], .026, IRON, 3); s.tube([[0, glass + .1, arm], [0, glass - .1, arm]], .075, GLASS, 5, true); s.tube([[0, glass + .2, arm], [0, glass + .1, arm]], .11, IRON, 5, true); return; }
  // the pipe, bent over in five short pieces, and two clamps that hold it to the railing's plate
  const bend = Array.from({ length: 6 }, (_, i): V3 => { const a = i / 5 * Math.PI / 2; return [0, top - .2 + Math.sin(a) * .2, .2 - Math.cos(a) * .2]; });
  s.tube([[0, -.42, 0], ...bend, [0, top, arm]], .026, IRON, 8, true);
  for (const y of [.22, .92]) { s.box([-.055, y - .03, -.036], [.055, y + .03, .062], CAGE, { bevel: .006 }); for (const x of [-.04, .04]) s.tube([[x, y, -.036], [x, y, -.05]], .009, CAGE, 6, true); }
  // its cable comes up out of the stair and runs along the pipe
  s.tube([[.05, -.5, -.02], [.034, .1, -.026], [.032, 1.2, -.03], [.034, top - .35, -.028], [.04, top - .02, .12], [.035, top + .035, arm - .05]], .008, CABLE, 5);
  // the lamp: a cast cap, the thick glass, and round it a cage of six bars and three rings
  s.tube([[0, top + .02, arm], [0, top - .1, arm]], .045, IRON, 10, true); s.tube([[0, top - .1, arm], [0, top - .16, arm]], .085, IRON, 14, true); s.tube([[0, top - .16, arm], [0, glass + .1, arm]], .118, IRON, 16, true);
  s.tube([[0, glass + .1, arm], [0, glass - .07, arm]], .072, GLASS, 14, true); s.tube([[0, glass - .07, arm], [0, glass - .115, arm]], .05, GLASS, 12, true);
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 6.2832, p = (r: number, y: number): V3 => [Math.sin(a) * r, y, arm + Math.cos(a) * r]; s.tube([p(.108, glass + .11), p(.108, glass - .07), p(.075, glass - .14), p(.012, glass - .16)], .0055, CAGE, 5); }
  for (const [r, y] of [[.109, glass + .045], [.109, glass - .05], [.074, glass - .142]] as const) s.tube(ring(r, y, 14), .0055, CAGE, 5);
}
