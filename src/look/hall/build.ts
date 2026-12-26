// For the places of the fourth mission: one box is a wall to stand against, a thing to see and something that stops the light, all at once.
import type { PlaceParts } from '../../../pages/one/types';
import type { Solid, Tone } from '../../core/place';
import { block } from '../../kit/grey';
import { Green } from '../green/green';
import { Shape, type Paint, type RGB, type V3 } from './paints';

export interface How { tone?: Tone; /** seen and not solid */ ghost?: boolean; /** solid and not seen */ unseen?: boolean; bevel?: number; /** his steps on it sound wet */ wet?: boolean; /** it stops no light: a pane, a rail */ clear?: boolean; top?: Paint }
export class Set4 {
  readonly solids: Solid[] = []; readonly light: PlaceParts['solids'] = []; readonly wet = new Shape();
  /** `sails`: great sheets of canvas (../green/canvas.ts), for a look's `sails` */
  constructor(readonly shape = new Shape(), readonly sails = new Green()) {}
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paint: Paint, o: How = {}): void {
    const s = block(x0, x1, y0, y1, z0, z1, o.tone ?? 'wall');
    if (!o.ghost) this.solids.push(o.wet ? { ...s, floor: 'wet' } : s);
    if (!o.unseen) this.shape.box([x0, y0, z0], [x1, y1, z1], paint, { bevel: o.bevel, top: o.top });
    if (!o.unseen && !o.clear) this.light.push({ x: s.x, y: s.y, z: s.z, hx: s.hx, hy: s.hy, hz: s.hz });
  }
  floor(x0: number, x1: number, y: number, z0: number, z1: number, paint: Paint, thick = 0.5, o: How = {}): void { this.box(x0, x1, y - thick, y, z0, z1, paint, { tone: 'floor', ...o }); }
  /** a flight up along z, from z0 at the height y; `rise` below 0 goes down */
  stair(x0: number, x1: number, y: number, z0: number, way: 1 | -1, n: number, rise: number, run: number, paint: Paint, foot = 0.6): void {
    for (let i = 0; i < n; i++) { const a = z0 + way * i * run, b = z0 + way * ((i + 1) * run + 0.01), top = y + rise * (i + 1); this.box(x0, x1, Math.min(y, y + rise * n) - foot, top, Math.min(a, b), Math.max(a, b), paint, { tone: 'floor' }); }
  }
  lamp(at: V3, colour: RGB, power: number, reach = 9): void {
    const [x, y, z] = at; this.shape.box([x - 0.09, y - 0.13, z - 0.09], [x + 0.09, y + 0.13, z + 0.09], { scan: 'plain', tint: colour, glow: 0.75 }, { bevel: 0.04 }); this.shape.lamp({ at: [x, y - 0.18, z], colour, power, reach, kind: 'lamp' });
  }
}
