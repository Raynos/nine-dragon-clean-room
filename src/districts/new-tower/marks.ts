// What is left on the walls of Mak's round room of somebody who has lived there long: two places where doors stood before, a crack, a calendar, two hooks.
// Few things, each on the bare wall between two doors, and none where an open leaf lies. `on` sets a piece of wall by its degrees: x along it, z into the room.
import type { Paint, Shape } from '../../look/parts/shape';

type On = (deg: number, draw: () => void) => void;
const plain = (tint: [number, number, number], wet = .12, grime = .05): Paint => ({ scan: 'plain', tint, wet, grime });
const FILLED = plain([.5, .465, .39]), SEAM = plain([.3, .265, .21]), PATCH = plain([.6, .57, .5]), IRON: Paint = { scan: 'plain', tint: [.16, .14, .12], metal: .6, wet: .5, grime: .3 }, PAGE = plain([.78, .72, .58]), RED = plain([.42, .05, .035]), INK = plain([.17, .13, .1]), GOLD: Paint = { scan: 'plain', tint: [.5, .35, .12], metal: .7, wet: .6 };
/** the same number for the same place, 0 to 1 */
const dice = (n: number): number => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

export function marks(s: Shape, on: On): void {
  const flat = (x0: number, x1: number, y0: number, y1: number, z: number, by: Paint): void => s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], by, { normal: [0, 0, 1] });
  // a door walled up: other plaster, a seam that has opened here and there, three hinges and a lock filled in, the paint worn off where the hand went
  for (const [k, deg, side] of [[0, 107.5, 1], [1, 287.5, -1]] as const) on(deg, () => {
    const w = .45, h = 2.1; flat(-w, w, .16, h, .003, FILLED);
    for (const e of [-1, 1]) for (let y = .16, i = 0; y < h - .02; i++) { const l = .12 + dice(k * 50 + i + e * 9) * .3, t = .004 + dice(k * 70 + i + e * 5) * .006; if (dice(k * 90 + i + e * 3) < .82) flat(e * w - t, e * w + t, y, Math.min(h, y + l), .0045, SEAM); y += l + .012; }
    for (let x = -w, i = 0; x < w - .02; i++) { const l = .1 + dice(k * 31 + i) * .25; flat(x, Math.min(w, x + l), h - .005, h + .004, .0045, SEAM); x += l + .015; }
    for (const y of [.3, 1.1, 1.87]) flat(side * w - .035, side * w + .035, y, y + .1, .006, PATCH); flat(-side * (w - .11) - .04, -side * (w - .11) + .04, .98, 1.1, .006, PATCH);
  });
  // a crack from the dark boards down to the height of a face, with two short arms
  on(233.1, () => { const run = (x: number, y: number, n: number, lean: number, wide: number, seed: number): void => { for (let i = 0; i < n; i++) { const x1 = x + lean + (dice(seed + i) - .5) * .085, y1 = y - .05 - dice(seed + i + 40) * .06, a = wide * (1 - i / n) + .0012, b = wide * (1 - (i + 1) / n) + .0012; s.quad([x1 - b, y1, .0035], [x1 + b, y1, .0035], [x + a, y, .0035], [x - a, y, .0035], SEAM, { normal: [0, 0, 1] }); if (wide > .004 && (i === 5 || i === 9)) run(x1, y1, 5, i === 5 ? .045 : -.05, .0032, seed + i * 7); [x, y] = [x1, y1]; } }; run(-.18, 2.7, 15, .018, .0065, 11); });
  // the calendar: a tear-off block under a red card with a gold sun; this month's days, and one of them ringed
  on(80.3, () => s.at([.06, 1.36, 0], 0, () => {
    s.box([-.15, 0, 0], [.15, .46, .008], RED); s.tube([[0, .46, .006], [0, .485, .012]], .004, IRON, 5); flat(-.13, .13, .02, .275, .0115, PAGE); s.box([-.13, .02, .008], [.13, .28, .011], PAGE);
    const sun = Array.from({ length: 17 }, (_, i): [number, number] => [Math.cos(i * Math.PI / 8) * .048, .37 + Math.sin(i * Math.PI / 8) * .048]); for (let i = 0; i < 16; i++) s.quad([0, .37, .0095], [sun[i]![0], sun[i]![1], .0095], [sun[i + 1]![0], sun[i + 1]![1], .0095], [0, .37, .0095], GOLD, { normal: [0, 0, 1] });
    flat(-.055, .055, .24, .258, .0125, INK); for (let d = 0; d < 31; d++) { const x = -.105 + (d + 2) % 7 * .035, y = .205 - Math.floor((d + 2) / 7) * .037; flat(x - .008, x + .008, y - .008, y + .008, .0125, (d + 2) % 7 === 6 ? RED : INK); if (d < 17) flat(x - .013, x + .013, y - .0015, y + .0015, .0135, RED); }
    s.tube(Array.from({ length: 11 }, (_, i): [number, number, number] => [-.105 + 5 * .035 + Math.cos(i * .63) * .016, .205 - 2 * .037 + Math.sin(i * .63) * .016, .0135]), .0018, RED, 4);
  }));
  // two hooks at the height of a coat, and the wall rubbed pale below the one that was used
  on(260.3, () => { flat(-.3, -.06, .92, 1.62, .0025, PATCH); for (const x of [-.18, .2]) { s.box([x - .02, 1.66, 0], [x + .02, 1.78, .008], IRON, { bevel: .003 }); s.tube([[x, 1.74, .008], [x, 1.725, .05], [x, 1.69, .062], [x, 1.675, .05], [x, 1.685, .035]], .0065, IRON, 6, true); } });
}
