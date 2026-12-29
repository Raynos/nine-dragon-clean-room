// The two stretches of street use different axes. The stair pitches across the
// road and back, with a landing every sixteen treads. Keep every stop on foot.
import type { Vec } from '../../../core/hook';
import { at, STANDS } from '../../../districts/kitchen-line/where';
import { on } from '../../../districts/rope-street/where';
import { spot } from '../../../districts/west-market/where';

const xyz = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const road = (s: number, q: number, up = 0): Vec => xyz(...spot(s, q, up + .05));
export function stair(a: number, b: number, floor: number): Vec {
  const [x, z] = on(a, b);
  return xyz(x, floor + .05, z);
}
export const stove = (along: number, out: number): Vec => xyz(...at(STANDS[0], along, out, .02));

// The tea counters and the porters' ledge lie at a slight angle to north.
// A straight 1.84 m crossing keeps both shoulders off the last table.
export const crossing = { north:154, south:171, half:.92, slope:-.119 };
export const middle = (z:number) => -220.15 + (z-162.8)*crossing.slope;
export const tea = [153.5,159.6,164.8,171.4].map(z=>xyz(middle(z),250.15,z));
export const instruments = {
  beam:road(.24,-7.99,-.05),
  bell:road(-6.89,2.71,-.05),
  low:stair(-2.124,-1.12,232.45),
};
const face=(p:Vec,up:number)=>({...p,y:p.y+up});
export const dials = {
  beam:face(instruments.beam,1.34),
  bell:face(instruments.bell,1.09),
  low:face(instruments.low,.821),
};

/** The load turns in the depth of each landing before coming back on the other side. */
export const turns = [
  stair(-1.43, 4.82, 250),
  stair(-8.87, 4.82, 247.09), stair(-8.87, 2.03, 247.09),
  stair(-1.43, 2.03, 244.17), stair(-1.43, 4.82, 244.17),
  stair(-8.87, 4.82, 241.25), stair(-8.87, 2.03, 241.25),
  stair(-1.43, 2.03, 238.33), stair(-1.43, 4.82, 238.33),
  stair(-8.87, 4.82, 235.41), stair(-8.87, 2.03, 235.41),
  stair(-1.43, 2.03, 232.5),
];

export const stops = {
  beam: road(.29, -6.79), bench: road(7.43, -8.27), gong: road(-6.9, 1.69),
  gate: xyz(-219.66, 250.15, 181.52), porch: stair(-1.37, -1.1, 232.5),
  stove: stove(1.82, 1.02), knot: stair(.78, -4.97, 232.5),
  copper: xyz(-199.3, 110.15, 204.65),
  hook: xyz(-234.45, 250.05, 178.90), towel: xyz(-229.51, 250.05, 178.90),
  sling: turns[0], lip: turns[1], first: turns[3], second: turns[5],
  third: turns[7], fourth: turns[9], foot: turns[11],
  bind: road(5.98, -9.84), lodge: road(75.4, -5.62), radio: road(75.4, -9.78, 9.6),
  shoe: road(83.33, -11.46, 16.6), rack: road(88.79, -11.98, 16.6),
  seat: road(87.49, -13.65, 16.6),
};
