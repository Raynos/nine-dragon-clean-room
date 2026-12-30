// Seen from the well, almost nothing separates one more tower from
// several storeys of flats directly behind it. At the upper terraces
// parallax reveals two streets below the high ground.
import { Rng } from '../../../core/rng';
import type { Offshore } from '../ferry';

export const HIP = -.75;
const TAU = 2 * Math.PI;
const axis = Math.atan2(.97, -.24);

export function skyline(): Offshore[] {
  const lots: Offshore[] = [], dice = new Rng('across the harbour');
  function parcel(a: number, r: number, turn: number, seed: number) {
    const plot = { x: Math.cos(a) * r, z: Math.sin(a) * r, turn, seed, pier: -1 };
    let base = 0;
    return (high: number, wide: number, deep: number, part = -1) => {
      if (part === HIP) {
        // Run the roof's local Z towards the city. Even a lens 900 m
        // up and 700 m out must stay behind its far sloping end.
        const approach = Math.abs(Math.cos(a - turn)) * r - 700 + deep / 2;
        high = Math.max(high, .39 * deep * (901 - base) / approach);
        lots.push({ ...plot, base, high, wide: deep, deep: wide, turn: turn + Math.PI / 2, part, both: true });
      } else lots.push({ ...plot, base, high, wide, deep, part });
      base += high;
    };
  }

  const beacon = parcel(axis, 2140, axis - .32, .939);
  beacon(363, 83, 83); beacon(112, 60, 60); beacon(55, 34, 34); beacon(59, 5, 5);

  // Several blocks pay for the same tram stop. A run of hotels or
  // offices gives way to little factories, schools and older flats.
  const length = TAU / 32;
  for (let i = 0; i < 32; i++) {
    const start = -Math.PI + i * length, a = start + length * .5;
    const turn = a + dice.range(-.74,.74);
    const bend = 68 * Math.sin(5*a+.2) + 43 * Math.sin(9*a);
    const centre = .55 + .29 * Math.sin(6*a) + .24 * Math.sin(11*a+.35);
    const rear = dice.int(4, 7), tall = centre > .48;
    const width = length * 2380 / rear;
    for (let j = 0; j < rear; j++) {
      const theta = start + (j + dice.range(.39, .61)) * length / rear;
      const metres = 2390 + bend + dice.range(-54, 42);
      const site = parcel(theta, metres, turn, dice.next());
      const deep = dice.range(39, 84), wide = Math.min(84, width * dice.range(.54, .91));
      const floors = tall
        ? 21 + centre * (37 + 28 * dice.next()) + dice.range(-23, 14)
        : 10 + dice.range(5, 32);
      const high = Math.floor(floors) * 3.4;
      site(high, wide, deep);
      if (high < 145 || dice.chance(.23)) continue;
      const hip = dice.chance(.46), ratio = hip ? .94 : dice.range(.52,.91);
      const crown = wide * ratio, span = deep * ratio;
      site(dice.range(11, 34), crown, span, hip ? HIP : -1);
      if (high > 215 && dice.chance(.32)) site(dice.range(23, 61), 3, 3);
    }
    // Long, low blocks on the nearer street tie the bases together.
    const n = dice.int(3, 4);
    for (let j = 0; j < n; j++) {
      const way = start + (j + dice.range(.44,.56)) * length / n;
      if (Math.abs(way - axis) < .045) continue;
      const build = parcel(way, 2125 + bend * .36 + dice.range(-41, 47), turn, dice.next());
      build(dice.int(10, 32) * 3.4, 2125 * length / n * dice.range(.78, .98), dice.range(53, 122));
    }
  }
  return lots;
}

// Low streets along the tramway. Each terrace follows its own straight
// building line. Shift the junctions, keep the lanes open between rows
// and leave an occasional yard beneath a much wider works roof.
export function terracesBelow(): Offshore[] {
  const lots: Offshore[] = [], dice = new Rng('old tram road');
  const wedge = TAU / 64;
  for (let i = 0; i < 64; i++) {
    const a = -Math.PI + (i+.5) * wedge;
    const bend = Math.sin(a*5+.2)*36 + Math.sin(a*9)*21;
    const turn = a + dice.range(-.63,.63), c = Math.cos(turn), s = Math.sin(turn);
    const r = dice.range(2091,2120) + bend;
    const x = Math.cos(a)*r, z = Math.sin(a)*r;
    const slope = Math.sin(a*3)*.12 + .22;
    for (const row of [-1,0,1]) {
      const works = dice.chance(slope);
      const units = works ? 2 : dice.int(3,5);
      const spacing = r*wedge/units;
      const across = row * dice.range(175,202) + (row > 0 ? 25 : 0);
      const start = dice.range(-16,16), deep = dice.range(97,153);
      const storey = works ? dice.int(4,7) : dice.int(7,13);
      const paint = dice.next();
      for (let j = 0; j < units; j++) {
        if (row === 0 && dice.chance(.20)) continue;
        const along = start + (j-(units-1)*.5)*spacing;
        const front = across + dice.range(-6,6);
        const high = (storey + dice.int(0,4)) * 3.32;
        const h = { x: x + c*front - s*along, z: z + s*front + c*along, turn,
          wide: spacing*dice.range(.85,1.02), deep: deep*dice.range(.78,1), seed: (paint+j*.022)%1, pier: -1 };
        lots.push({ ...h, high, base: 0 });
        if (dice.chance(works ? .38 : .16)) {
          lots.push({ ...h, high: dice.range(3,7), base: high,
            wide: h.wide*dice.range(.22,.68), deep: h.deep*.34 });
        }
      }
    }
  }
  return lots;
}
