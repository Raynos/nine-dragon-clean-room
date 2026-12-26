// Over the painted cloth in the gap, before the bare porch of the studio's stair: the show's title in neon on a board of planks, bulbs round it; under it a second
// cloth, rolled up, on two ropes, and the winch that lets it down.
import type { Block } from '../../look/kit/block';
import { dyed, p, plain, WOOD } from '../../look/things/make';
import { MID } from './where';

/** the board's middle and its size: it stands just before the porch, and looks to the west, where one arrives */
export const TITLE = { x: -40.62, y: 343.98, q: -1.8, wide: 2.96, high: 1.56 } as const;
/** Good night, as the show writes it: each stroke of the two characters in a square of one, from its lower left corner */
export const LATE = [
  [[.06, .16], [.06, .8], [.31, .8], [.31, .16], [.06, .16]], [[.06, .48], [.31, .48]], [[.58, .98], [.42, .72]], [[.55, .86], [.8, .86], [.7, .69]], [[.46, .67], [.94, .67], [.94, .43], [.46, .43], [.46, .67]], [[.68, .67], [.64, .38], [.54, .2], [.38, .05]], [[.74, .42], [.74, .13], [.8, .06], [.97, .06], [.98, .22]],
] as const; export const REST = [
  [[.5, .99], [.5, .87]], [[.07, .66], [.07, .83], [.93, .83], [.93, .66]], [[.45, .74], [.24, .33], [.78, .05]], [[.72, .5], [.6, .28], [.42, .13], [.16, .03]], [[.05, .49], [.95, .49]],
] as const;

export function title(b: Block): void {
  const { x, y, q, wide, high } = TITLE, w = wide / 2, h = high / 2, s = b.walls;
  // (turned so that its own +z looks west and its +x to the square: read from where one arrives it is the right way round)
  b.at([x, y, MID + q], -90, () => {
    const STEEL = p('metal-flaking', [.3, .5, .46], { grime: .6 }), BULB = plain([1, .74, .4], { glow: .8 }), RED = plain([1, .2, .12], { glow: .95 }), DARK = plain([.05, .02, .02]);
    for (let i = 0; i < 5; i++) { const k = .82 + (i * 7 % 5) * .08, a = -h + i * high / 5; s.box([-w, a + .008, 0], [w, a + high / 5 - .008, .05 + i % 2 * .008], p('wood-planks', [.2 * k, .34 * k, .4 * k], { grime: .5, wet: .2 }), { bevel: .008 }); }
    for (const [x0, y0, x1, y1] of [[-w - .05, -h - .05, w + .05, -h + .03], [-w - .05, h - .03, w + .05, h + .05], [-w - .05, -h, -w + .03, h], [w - .03, -h, w + .05, h]] as const) s.box([x0, y0, 0], [x1, y1, .12], WOOD, { bevel: .012 });
    const row = (n: number, at: (k: number) => readonly [number, number]): void => { for (let i = 0; i < n; i++) if ((i * 5 + n) % 11) { const [u, v] = at((i + .5) / n); s.box([u - .028, v - .028, .115], [u + .028, v + .028, .17], BULB, { bevel: .02 }); } };
    row(16, (k) => [-w + k * wide, h + .01]); row(16, (k) => [-w + k * wide, -h - .01]); row(7, (k) => [-w - .01, -h + k * high]); row(7, (k) => [w + .01, -h + k * high]);
    const TALL = 1.08; for (const [u0, strokes] of [[-1.24, LATE], [.16, REST]] as const) for (const line of strokes) { const on = (z: number): [number, number, number][] => line.map(([u, v]) => [u0 + u * TALL, -TALL / 2 + v * TALL, z]); s.tube(on(.105), .022, RED, 7); s.tube(on(.07), .032, DARK, 6); }
    s.lamp({ at: [0, 0, .95], colour: [1, .3, .18], power: 26, reach: 7, kind: 'sign' });
    // the rolled cloth under it: canvas with its painted edge out, three straps, two ropes, and the bar through it
    const R = .17, low = -h - .46, CANVAS = dyed([.52, .46, .34], { grime: .45 }), PAINTED = dyed([.16, .4, .4], { grime: .3 }); s.tube([[-1.3, low, .2], [1.3, low, .2]], R, CANVAS, 16, true); s.tube([[-1.52, low, .2], [1.52, low, .2]], .035, WOOD, 8, true); s.box([-1.28, low - R - .1, .33], [1.28, low + .02, .345], PAINTED); s.box([-1.28, low - R - .14, .325], [1.28, low - R - .09, .355], WOOD);
    for (const u of [-.95, 0, .95]) s.tube(Array.from({ length: 13 }, (_, i) => [u, low + Math.sin(i / 6 * Math.PI) * (R + .012), .2 + Math.cos(i / 6 * Math.PI) * (R + .012)] as const), .014, dyed([.3, .08, .07]), 5);
    for (const u of [-1.42, 1.42]) { s.tube([[u, low, .2], [u, h + .3, .2], [u, h + .34, .1]], .012, dyed([.5, .42, .28]), 5); s.tube([[u, h + .24, .1], [u, h + .4, .1]], .06, STEEL, 10, true); }
    // the winch on the porch, to the right of the board's top: a drum with its cable, between two cheeks, and a crank
    s.box([.55, h + .05, -.34], [1.3, h + .1, .14], STEEL, { bevel: .01 }); for (const u of [.6, 1.22]) s.box([u, h + .1, -.28], [u + .04, h + .5, .08], STEEL, { bevel: .01 }); s.tube([[.64, h + .32, -.1], [1.22, h + .32, -.1]], .1, WOOD, 12, true); for (let i = 0; i < 9; i++) s.tube([[.7 + i * .055, h + .32, -.1], [.735 + i * .055, h + .32, -.1]], .128, STEEL, 12, true);
    s.tube([[1.26, h + .32, -.1], [1.34, h + .32, -.1], [1.34, h + .12, -.02], [1.44, h + .12, -.02]], .016, STEEL, 6);
  });
}
