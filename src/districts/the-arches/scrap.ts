// Scrap in heaps, and the drums it is melted in: on the roof over the arches, and at the foot of the stair below them (../foundry-stair).
import type { Paint, Shape } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { turned } from '../../look/things/make';

/** x, z, how wide, how high, and what is in it */ export interface Heap { x: number; z: number; r: number; high: number; of: 'copper' | 'iron' | 'tin'; seed: number }
const RUST: Paint = { scan: 'metal-flaking', tint: [.82, .42, .24], metal: .2, wet: .6, grime: .8 }, FIRE: Paint = { scan: 'plain', tint: [1, .36, .07], glow: 1.1 };
const COPPER: readonly Paint[] = [{ scan: 'metal-sheet', tint: [1.25, .5, .24], metal: .8, wet: .7 }, { scan: 'metal-sheet', tint: [1.05, .62, .3], metal: .8, wet: .6 }, { scan: 'metal-green', tint: [.5, .95, .75], metal: .3, wet: .5, grime: .6 }], IRON: readonly Paint[] = [RUST, { scan: 'metal-flaking', tint: [.5, .5, .52], metal: .5, wet: .7, grime: .7 }, { scan: 'metal-sheet', tint: [.42, .3, .24], metal: .4, wet: .6, grime: 1 }], TIN: readonly Paint[] = [{ scan: 'roof-tin', tint: [.95, .98, 1.02], metal: .6, wet: .8 }, { scan: 'metal-sheet', tint: [.8, .82, .86], metal: .7, wet: .7 }, { scan: 'plain', tint: [.62, .1, .06], wet: .8 }];
/** a heap of scrap: a cone of pipes, plates, coils and drums, the large ones below */
export function heap(s: Shape, { x, z, r, high, of, seed }: Heap, Y: number): void {
  const d = dice(seed * 71 + 5), paints = of === 'copper' ? COPPER : of === 'iron' ? IRON : TIN, some = (): Paint => paints[Math.floor(d() * paints.length)]!;
  s.at([x, Y, z], 0, () => {
    turned(s, [0, 0, 0], [[r * .96, 0], [r * .8, high * .22], [r * .5, high * .55], [r * .2, high * .82], [0, high * .86]], { ...paints[0]!, grime: 1, wet: .4 }, 11);
    for (let i = 0; i < 85; i++) {
      const t = d() ** 1.3, a = d() * Math.PI * 2, q = r * (1 - t) * (.82 + d() * .22), y = high * t * .92 + .04, big = (1 - t * .5) * r * .42, kind = d(), px = Math.cos(a) * q, pz = Math.sin(a) * q, turn = d() * 360;
      if (kind < .4) { const b = a + (d() - .5) * 2.4, l = big * (.7 + d()); s.tube([[px, y, pz], [px + Math.cos(b) * l, Math.max(.03, y + (d() - .6) * l * .8), pz + Math.sin(b) * l]], .02 + d() * .045, some(), 6, true); }
      else if (kind < .76) s.at([px, y, pz], turn, () => { const w = big * (.3 + d() * .5), h = .02 + d() * .1; s.box([-w, -h, -w * .6], [w, h, w * .6], some(), { bevel: .008 }); });
      else { const c = .1 + d() * .13; for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 9 }, (_, j) => [px + Math.cos(j / 8 * 6.283) * c, y + .03 + k * .045, pz + Math.sin(j / 8 * 6.283) * c] as const), .02, some(), 4); }
    }
  });
}
/** a drum with holes in its side and fire in it, a grate and a ladle on top */
export function drum(s: Shape, [x, z]: readonly [number, number], seed: number, Y: number): void {
  const d = dice(seed + 40); s.at([x, Y, z], d() * 360, () => {
    turned(s, [0, 0, 0], [[.3, 0], [.31, .04], [.29, .3], [.315, .32], [.29, .34], [.29, .62], [.315, .64], [.29, .66], [.3, .94], [.27, .95], [.26, .84], [0, .82]], RUST, 18); turned(s, [0, .83, 0], [[.255, 0], [.16, .035], [0, .05]], FIRE, 12);
    for (let i = 0; i < 9; i++) { const a = i * 40 * Math.PI / 180; s.at([Math.sin(a) * .296, .14 + (i % 3) * .085, Math.cos(a) * .296], i * 40, () => s.box([-.035, -.025, -.01], [.035, .025, .012], FIRE)); }
    for (const k of [-.15, 0, .15]) s.tube([[-.3, .965, k], [.3, .965, k]], .012, RUST, 4); turned(s, [.02, .97, 0], [[0, 0], [.13, 0], [.17, .13], [.18, .14], [.15, .135], [0, .1]], IRON[1]!, 12); turned(s, [.02, 1.06, 0], [[0, 0], [.145, 0], [0, .012]], FIRE, 12); s.tube([[.17, 1.1, 0], [.62, 1.2, .05]], .014, IRON[1]!, 5);
    s.lamp({ at: [0, 1.5, 0], colour: [1, .4, .12], power: 62, reach: 8, kind: 'lamp' });
  });
}
