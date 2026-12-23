// The red bridge from the ballroom to the round gate, drawn whole from the tower's floor to the garden: planks, a lattice rail, a frame of red posts every four and a half
// metres with a paper lantern in it. The steel under it is the city's own, and so is the way over it.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted, plain, turned } from '../../look/things/make';
import { BRIDGE, Y } from './where';

/** from the ballroom's floor to the garden's edge; the frames stand where the city has painted its own */
export const SPAN = { x0: 166.7, x1: 205.9, first: 169.6, step: 4.567, frames: 8 } as const;
/** the stair from the roofs below comes up at the bridge's lower z, between these two */
export const STAIR_HEAD = { from: 170.5, to: 172.3 } as const;
const RED = painted([.66, .06, .035], { wet: .5, grime: .25 }), DEEP = painted([.36, .035, .022], { wet: .5, grime: .3 }), PLANKS: Paint = { scan: 'wood-planks', tint: [1.15, .82, .62], wet: .35, grime: .4 }, PAPER = plain([1, .6, .28], { glow: .6 }), CAP = plain([.62, .43, .16], { metal: 1, wet: .7 });
export function redBridge(s: Shape): void {
  const { x0, x1, first, step, frames } = SPAN, half = BRIDGE.wide / 2, long = x1 - x0;
  s.at([x0, Y, BRIDGE.z], 0, () => {
    const n = Math.round(long / .3); for (let i = 0; i < n; i++) s.box([i * long / n + .006, -.02, -half + .1], [(i + 1) * long / n - .006, .03, half - .1], PLANKS, { skip: 'y' });
    for (const e of [-1, 1]) {
      s.box([0, -.5, e * half - .12], [long, .1, e * half + .12], DEEP, { bevel: .02 });
      const gap = e < 0 ? [STAIR_HEAD.from - x0, STAIR_HEAD.to - x0] as const : null, runs = gap ? [[0, gap[0]], [gap[1], long]] as const : [[0, long]] as const;
      for (const [a, b] of runs) { s.box([a, .98, e * 2 - .07], [b, 1.08, e * 2 + .07], RED, { bevel: .02 }); for (const y of [.2, .72]) s.box([a, y, e * 2 - .03], [b, y + .05, e * 2 + .03], RED, { skip: 'xX' }); const m = Math.max(1, Math.round((b - a) / .38)), w = (b - a) / m; for (let i = 0; i < m; i++) { s.box([a + i * w + .02, .25, e * 2 - .02], [a + i * w + .055, .98, e * 2 + .02], RED, { skip: 'yY' }); if (i % 2) s.box([a + i * w + .05, .46, e * 2 - .015], [a + (i + 1) * w, .5, e * 2 + .015], RED, { skip: 'xX' }); } }
      s.box([first - x0 - .6, 3.36, e * 2 - .1], [long, 3.56, e * 2 + .1], RED, { bevel: .02 });
    }
    for (let i = 0; i < frames; i++) s.at([first + i * step - x0, 0, 0], 0, () => {
      for (const e of [-1, 1]) { s.box([-.12, .1, e * 2 - .12], [.12, 3.36, e * 2 + .12], RED, { bevel: .025, skip: 'yY' }); s.box([-.16, .1, e * 2 - .16], [.16, .34, e * 2 + .16], CAP, { bevel: .02, skip: 'y' }); s.quad([-.05, 2.55, e * 1.88], [.05, 2.55, e * 1.88], [.05, 3.2, e * 1.2], [-.05, 3.2, e * 1.2], DEEP); s.quad([.05, 2.55, e * 1.88], [-.05, 2.55, e * 1.88], [-.05, 3.2, e * 1.2], [.05, 3.2, e * 1.2], DEEP); }
      s.box([-.1, 3.16, -2.45], [.1, 3.38, 2.45], RED, { bevel: .02 }); s.box([-.14, 3.56, -2.6], [.14, 3.7, 2.6], DEEP, { bevel: .03 });
      s.tube([[0, 3.16, 0], [0, 2.92, 0]], .008, DEEP, 4); turned(s, [0, 2.42, 0], [[.09, 0], [.16, .06], [.2, .2], [.2, .3], [.16, .44], [.09, .5]], PAPER, 12); if (i % 2) s.lamp({ at: [0, 2.6, 0] as V3, colour: [1, .7, .42], power: 22, reach: 8, kind: 'lamp' });
    });
  });
}
