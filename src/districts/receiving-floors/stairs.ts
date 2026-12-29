// Every stair is two flights of ten real treads. A perforated screen
// separates the half-landing from the service lane behind it. That lane
// passes both stairs and outside every flat, even beside the largest mat.
import { BRASS, DARK, STEEL, painted } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { STOREY, levels } from './plan';

export const MOUTH = 12.22, TURN = MOUTH + 3.1, END = TURN + 1.7, HALF = 1.75;
const tread = painted([.56, .533, .41], { grime: .25, wet: .16 });
const edge = painted([.196, .325, .353], { wet: .34 });
const stripe = painted([.82, .57, .224], { grime: .25 });
const rise = STOREY / 20;

function flight(f: Frame, returning: boolean) {
  const x = returning ? .84 : -.84, y = returning ? STOREY / 2 : 0;
  const start = returning ? TURN : MOUTH, run = returning ? -.31 : .31;
  f.handrail({ low: [x, y, -start], high: [x, y + STOREY / 2, -start - 10 * run], steps: 10, width: 1.55 }, BRASS);
  for (let i = 0; i < 10; i++) {
    const h = y + (i + 1) * rise, a = -start - i * run, b = a - run;
    f.block([x - .81, h - .214, Math.min(a, b)], [x + .81, h, Math.max(a, b)], DARK, true, false, tread);
    f.s.box([x - .734, h, a - .04 - .17 * run], [x + .734, h + .004, a + .04 - .17 * run],
      i === 0 || i === 9 ? stripe : STEEL, { skip: 'y' });
  }
}

// The rear of this enclosure is visible all the way from the old spiral.
// Its slots let a player on the outer run recognise the half-landing.
function screen(f: Frame, x: number, z: number, angle: number, width: number) {
  const { s } = f;
  s.at([x, 0, z], angle, () => {
    for (const y of [0, STOREY / 2, STOREY - .09])
      s.box([0, y, -.05], [width, y + .09, .05], edge, { skip: 'xX' });
    const n = Math.ceil(width / .249);
    for (let i = 0; i <= n; i++) {
      const u = .05 + (width - .1) * i / n;
      s.box([u - .045, .09, -.04], [u + .045, STOREY - .09, .04], i % 4 ? DARK : edge, { skip: 'yY' });
    }
    if (!f.phone) for (const h of [.815, 2.515])
      s.box([.04, h, -.046], [width - .04, h + .038, .046], BRASS);
  });
}
export function stairs(f: Frame, i: number): void {
  // A physical barrier behind each lattice. The divider between flights
  // stops before the half landing, leaving the entire turn unobstructed.
  for (const x of [-HALF + .05, HALF - .05]) {
    f.solid([x - .05, 0, -END], [x + .05, STOREY, -MOUTH]);
    screen(f, x, -MOUTH, 90, END - MOUTH);
  }
  f.solid([-HALF, 0, -END], [HALF, STOREY, -END + .1]);
  screen(f, -HALF, -END + .05, 0, 2 * HALF);
  f.block([-.05, 0, -TURN], [.05, STOREY, -MOUTH], edge, false, false);
  if (!i) f.rail([0, 0, -MOUTH - .1], [HALF, 1.12, -MOUTH], edge, 'z', 2.3);
  if (i === levels.length - 1) {
    f.rail([-HALF, 0, -MOUTH - .1], [0, 1.12, -MOUTH], edge, 'z', 2.3);
    return;
  }
  flight(f, false);
  flight(f, true);
  f.block([-HALF, STOREY / 2 - .22, -END], [HALF, STOREY / 2, -TURN], DARK, true, true, tread);
  f.s.box([-.76, 2.68, -END + .09], [.76, 2.809, -END + .182], edge);
  for (let k = 0; k <= i; k++) {
    const x = .208 * (k - i / 2);
    f.s.box([x - .057, 2.707, -END + .182], [x + .057, 2.787, -END + .208], BRASS, { skip: 'z' });
  }
}
