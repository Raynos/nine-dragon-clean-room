// What closes the deep street of the test ground: tower behind tower, each paler than the one before it, full of small warm windows, and
// daylight only in a slit at the very top. From 90 m on nobody sees a cage or a pipe, so a house is a few boxes and its windows.
import type { Paint, Shape } from '../parts/shape';
import { dice, type RGB } from './street';

const PAINTS: readonly [string, RGB][] = [['concrete-stained', [1, 1.05, 1.1]], ['concrete-cast', [.95, 1, 1.1]], ['plaster-mossy', [.9, .95, .95]], ['concrete-boards', [1, 1.05, 1.1]], ['concrete-stained', [1.3, 1.3, 1.3]]];
const WARM: readonly RGB[] = [[1.5, .92, .46], [1.5, 1, .55], [1.45, 1.08, .7], [1.5, .8, .36], [.8, 1.15, 1.4]];

/** One far tower: where the middle of its front stands, how wide and how high it is. The list comes from whoever asks. */
export interface Far { x: number; z: number; wide: number; high: number; seed: number }
export const farCity = (s: Shape, towers: readonly Far[], through: number): void => { for (const f of towers) s.at([f.x, 0, f.z], 0, () => farTower(s, { ...f, through })); };

/** A tower of homes seen from far off, facing +z, its middle at x = 0. `through`: how much brighter its windows burn, to come through the air. */
export function farTower(s: Shape, o: { wide: number; high: number; seed: number; through: number }): void {
  const r = dice(o.seed * 97 + 5), h = o.wide / 2;
  for (let x = -h; x < h - .1;) {
    let w = 2.4 + r() * 1.8; if (h - x - w < 1.6) w = h - x;
    const skin = PAINTS[Math.floor(r() * PAINTS.length)]!, shade = .8 + r() * .6, paint: Paint = { scan: skin[0], tint: [skin[1][0] * shade, skin[1][1] * shade, skin[1][2] * shade], wet: .6, grime: .8 }, out = r() * 2.2, top = o.high * (.86 + r() * .14), floor = 2.6 + r() * .5;
    s.box([x, 0, -4], [x + w, top, out], paint, { skip: 'yz' });
    for (let y = 3 + r(); y < top - 2; y += floor) {
      const hung = r() < .4, z = hung ? out + .4 + r() * .9 : out, a = x + (hung ? r() * w * .25 : 0), b = x + w - (hung ? r() * w * .25 : 0);
      if (hung) { s.box([a, y, out], [b, y + floor * .82, z], { ...paint, tint: [paint.tint![0] * .8, paint.tint![1] * .85, paint.tint![2] * .85] }, { skip: 'z' }); s.quad([a - .15, y + floor * .82, z + .3], [b + .15, y + floor * .82, z + .3], [b + .15, y + floor * .92, out], [a - .15, y + floor * .92, out], { scan: 'metal-sheet', tint: [.8, .85, .9], wet: .9, grime: .8 }); }
      const n = b - a > 2.2 ? 2 : 1, step = (b - a) / n;
      for (let i = 0; i < n; i++) {
        // (no two in a row: each home has its own sill, and some have bricked theirs up)
        if (r() < .12) continue; const lit = r() < .34, wide = step * (.3 + r() * .4), at: [number, number, number] = [a + step * i + (step - wide) * (.2 + r() * .6), y + .3 + r() * .65, z + .02], tall = .8 + r() * .6;
        s.pane({ at, wide, tall, room: Math.floor(r() * 8), lit: lit ? (.7 + r() * 1.3) * o.through : 0, colour: WARM[Math.floor(r() * WARM.length)]! });
        // a curtain drawn over a part of it, with the lamp behind
        if (lit && r() < .4) { const c = wide * (.3 + r() * .4), x0 = r() < .5 ? at[0] : at[0] + wide - c; s.quad([x0, at[1], z + .05], [x0 + c, at[1], z + .05], [x0 + c, at[1] + tall, z + .05], [x0, at[1] + tall, z + .05], { scan: 'plain', tint: [.55, .3, .14], glow: .05 }); }
      }
    }
    x += w;
  }
}
