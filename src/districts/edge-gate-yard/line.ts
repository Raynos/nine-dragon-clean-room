// The line that leaves the city, beside the yard's west rim: a trestle on lattice legs, so high over the bay that nobody sees their feet. It ends at the side of the city's cube,
// for nothing is drawn outside that. A platform with a siding and the gate lie beyond it: they are there only while the films of The Tenth Family play (`NOW.out`), for the train
// goes out through them (./look.ts). Nobody walks here but whoever pushes a car.
import { CUBE_HALF } from '../../core/space';
import type { Shape } from '../../look/parts/shape';
import { lamp, track } from './dressing';
import { BULB, IRON, RUST, STEEL, STONE, WARM, WATER, WHITE, WOOD, strokes } from './paint';
import { LINE, PLATFORM, RIM, SIDING, YARD } from './where';

const y = YARD - .02;
/** the trestle with its rails, from there to there. Its legs count from where the whole line begins, so that both pieces of it stand in one row */
function trestle(s: Shape, from: number, to: number): void {
  const { x } = LINE; for (const u of [-1.05, 1.05]) s.box([x + u - .16, y - .75, from], [x + u + .16, y - .12, to], IRON); track(s, x, from, to, y, 3); for (let z = from + 1; z < to - 1.2; z += 1.44) s.box([x + 1.5, y, z - .1], [x + 1.9, y + .06, z + 1.2], WOOD, { skip: 'y' });
  const w = (d: number): number => 1.1 + 3.5 * d / 96; for (let z = LINE.from + 6; z < to; z += 15.5) { if (z < from) continue; for (const u of [-1, 1]) s.tube([[x + u * 1.1, y - .7, z], [x + u * 4.6, y - 96, z]], .2, IRON, 6); for (let k = 0; k < 9; k++) { const a = .7 + k * 7, b = a + 7; s.tube([[x - w(a), y - a, z], [x + w(b), y - b, z]], .06, IRON, 4); s.tube([[x + w(a), y - a, z], [x - w(b), y - b, z]], .06, IRON, 4); s.tube([[x - w(b), y - b, z], [x + w(b), y - b, z]], .07, IRON, 4); } }
}
export function line(s: Shape): void {
  trestle(s, LINE.from, CUBE_HALF);
  // two gangways from the rim, too short to step over
  for (const z of [229.4, 232.6]) { s.box([RIM.west - 1.15, YARD - .1, z - .5], [RIM.west - .1, YARD - .02, z + .5], WOOD, { bevel: .01 }); s.tube([[RIM.west - .2, YARD - .6, z], [RIM.west - .9, YARD - .1, z]], .05, IRON, 5); }
}
/** all that lies outside the city's side */
export function beyond(s: Shape): void {
  const { x, to, gate } = LINE; trestle(s, CUBE_HALF, to);
  const p = PLATFORM; for (const [a, b] of [[p.west, x - 1.55], [x + 1.55, p.east]] as const) s.box([a, y - .3, p.north], [b, y + .03, p.south], STONE); s.box([p.west, y - .8, p.north], [p.east, y - .3, p.south], IRON); for (const a of [p.west + .6, p.east - .6]) for (const z of [p.north + 1, p.south - 1]) s.tube([[a, y - .7, z], [x + (a - x) * 1.6, y - 90, z]], .22, IRON, 6);
  // the siding, its points, and the block at its end
  track(s, SIDING.x, SIDING.to, SIDING.end, y + .02); for (const u of [-.72, .72]) s.tube([[x + u, y + .16, SIDING.from], [x + u + .7, y + .16, SIDING.from + 1.8], [SIDING.x + u - .7, y + .16, SIDING.to - 1.8], [SIDING.x + u, y + .16, SIDING.to]], .045, STEEL, 5); s.box([SIDING.x - 1.1, y, SIDING.end - .3], [SIDING.x + 1.1, y + 1.1, SIDING.end], RUST, { bevel: .03 });
  lamp(s, p.west + .9, 270, 90, 34); lamp(s, p.east - .3, 268, -90, 30);
  // the gate: two towers of stone with a lit window each, and a bridge between them with the word on it
  for (const u of [-1, 1]) { const m = x + u * 3.1; s.box([m - 1, y - .3, gate - 1.2], [m + 1, y + 8.2, gate + 1.2], STONE, { bevel: .06 }); s.box([m - 1.2, y + 8.2, gate - 1.4], [m + 1.2, y + 8.7, gate + 1.4], STONE, { bevel: .05 }); for (let k = 0; k < 3; k++) s.box([m - .35, y + 2.2 + k * 2, gate - 1.215], [m + .35, y + 3.1 + k * 2, gate - 1.2], k === 1 ? { scan: 'plain', tint: [1, .7, .4], glow: .5 } : { scan: 'plain', tint: [.03, .034, .04], wet: .6 }); }
  s.box([x - 2.2, y + 6, gate - .8], [x + 2.2, y + 7.6, gate + .8], RUST, { bevel: .04 }); s.at([x, y + 6.35, gate - .82], 180, () => strokes(s, WATER, [-.45, 0, .015], .9, .12, WHITE)); for (const u of [-1.4, 1.4]) { s.tube([[x + u, y + 6, gate - .9], [x + u, y + 5.85, gate - .9]], .12, BULB, 10, true); s.lamp({ at: [x + u, y + 5.4, gate - 1.2], colour: WARM, power: 22, reach: 10, kind: 'lamp' }); }
}
