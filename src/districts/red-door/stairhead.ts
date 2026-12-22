// The head of the stair street on the terrace: a small house at the railing, opposite the theatre. Its door leads down into the street of mission 3
// (src/one/m3), which is a place of its own; that street's way back ends before it.
import { Matrix4 } from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import type { StreetPrint } from '../../look/street/signs';
import { ALONG, spot } from '../../look/street/where';

/** the middle of its front on the ground (metres along the theatre's wall and out from it), half its width, its depth and height */
export const HEAD = { s: 18.6, q: 7.75, half: 1.25, deep: 1.7, high: 2.72 } as const;
/** it looks at the theatre */
const TURN = ALONG.turn + 180, RAD = TURN * Math.PI / 180;
const WALL: Paint = { scan: 'plaster-teal', tint: [.62, .66, .6], wet: .3, grime: .8 }, BASE: Paint = { scan: 'tile-worn', tint: [.7, .74, .7], wet: .6, grime: .7 }, FRAME: Paint = { scan: 'wood-dark', tint: [.32, .06, .05], grime: .4 }, LEAF: Paint = { scan: 'wood-planks', tint: [.5, .07, .055], wet: .4, grime: .5 };
const TIN: Paint = { scan: 'roof-tin', tint: [.6, .55, .5], wet: .9, grime: .6 }, IRON: Paint = { scan: 'metal-flaking', tint: [.5, .46, .42], wet: .8, grime: .8 }, STONE: Paint = { scan: 'paving-slabs', tint: [.9, .87, .82], wet: .7, grime: .4 }, PANE: Paint = { scan: 'plain', tint: [1, .62, .28], glow: .55 };
const WARM = [1, .72, .42] as const, DOOR = { half: .72, high: 2.05 } as const;

export function stairhead(b: Block): void {
  const s = b.walls, { half: w, deep: d, high: h } = HEAD, { half: a, high: t } = DOOR;
  s.at(spot(HEAD.s, HEAD.q), TURN, () => {
    // walls, tiled to the hip as everywhere on this hill, and a sill
    for (const e of [-1, 1]) {
      const [x0, x1] = e < 0 ? [-w, -a - .1] : [a + .1, w]; s.box([x0, 0, -.16], [x1, h, 0], WALL); s.box([x0 - (e < 0 ? .025 : 0), 0, -.16], [x1 + (e > 0 ? .025 : 0), .95, .025], BASE, { bevel: .01 });
      s.box([e < 0 ? -w : w - .14, 0, -d], [e < 0 ? -w + .14 : w, h, -.16], WALL); s.box([e < 0 ? -w - .025 : w, 0, -d], [e < 0 ? -w : w + .025, .95, -.16], BASE, { bevel: .01 });
    }
    s.box([-w, 0, -d], [w, h, -d + .14], WALL); s.box([-a - .1, t + .1, -.16], [a + .1, h, 0], WALL); s.box([-a - .16, -.05, -.16], [a + .16, .07, .3], STONE, { bevel: .02 });
    // the frame, and two leaves in the theatre's red with lit panes: there is a lamp on the stair behind them
    for (const e of [-1, 1]) {
      s.box([e < 0 ? -a - .1 : a, .07, -.18], [e < 0 ? -a : a + .1, t + .1, .05], FRAME, { bevel: .012 }); const x0 = e < 0 ? -a : .006, x1 = e < 0 ? -.006 : a;
      s.box([x0, .08, -.1], [x1, t, -.05], LEAF, { bevel: .008 }); s.box([x0 + .13, 1.12, -.05], [x1 - .13, 1.86, -.042], PANE);
      for (const y of [1.09, 1.36, 1.6, 1.86]) s.box([x0 + .1, y, -.05], [x1 - .1, y + .03, -.02], FRAME); s.box([(x0 + x1) / 2 - .015, 1.1, -.05], [(x0 + x1) / 2 + .015, 1.88, -.022], FRAME); s.box([x0 + .13, .26, -.05], [x1 - .13, .92, -.034], FRAME, { bevel: .012 });
      s.tube([[e * .075, .96, -.04], [e * .075, .98, .02], [e * .075, 1.2, .02], [e * .075, 1.22, -.04]], .012, IRON, 6);
    }
    s.box([-a - .1, t, -.18], [a + .1, t + .1, .05], FRAME, { bevel: .012 });
    // a tin roof that throws the rain over the railing, on three rafters
    for (const x of [-w + .1, 0, w - .1]) s.box([x - .035, h - .02, -d - .1], [x + .035, h + .07, .5], FRAME);
    s.quad([-w - .22, h + .2, .62], [w + .22, h + .2, .62], [w + .22, h + .05, -d - .25], [-w - .22, h + .05, -d - .25], TIN); s.quad([-w - .22, h + .05, -d - .25], [w + .22, h + .05, -d - .25], [w + .22, h + .18, .62], [-w - .22, h + .18, .62], TIN);
    s.box([-w - .22, h + .1, .6], [w + .22, h + .21, .64], IRON, { bevel: .01 });
    // the lamp over the door
    s.tube([[0, t + .36, 0], [0, t + .52, .14], [0, t + .5, .34]], .014, IRON, 6); s.box([-.12, t + .38, .24], [.12, t + .47, .46], IRON, { bevel: .03 }); s.box([-.06, t + .33, .3], [.06, t + .38, .4], { scan: 'plain', tint: [1, .75, .42], glow: 1.2 });
    s.lamp({ at: [0, t + .26, .5], colour: WARM, power: 20, reach: 7, kind: 'lamp' });
  });
}
/** "mind the step", beside the door */
export const headSigns = (): StreetPrint[] => { const [x, y, z] = spot(HEAD.s, HEAD.q), m = new Matrix4().makeRotationY(RAD); m.setPosition(x + Math.cos(RAD) * 1.03 + Math.sin(RAD) * .04, y + 1.5, z - Math.sin(RAD) * 1.03 + Math.cos(RAD) * .04); return [{ name: 'step', at: m }]; };
export const headSolid = (): Solid => { const [x, y, z] = spot(HEAD.s, HEAD.q + HEAD.deep / 2, HEAD.high / 2); return { x, y, z, hx: HEAD.half, hy: HEAD.high / 2, hz: HEAD.deep / 2, rot: { x: 0, y: Math.sin(RAD / 2), z: 0, w: Math.cos(RAD / 2) }, tone: 'wall' }; };
