// The goods lift: the servants' way up is the only way into the ballroom from the road. He steps in where the trays go in, pulls the handle and holds it, the shutter
// comes down, it is dark for a moment, and he steps out of the golden doors behind the dancers. The same way back. If he walks out again before the shutter is down, it goes up without him.
import type { Matrix4 } from 'three/webgpu';
import type { Extra, Game, Mark } from '../../../pages/one/types';
import { Shape } from '../../look/parts/shape';
import type { Ground } from '../../zone/grounds';
import { A, LANE, LIFT, ROCK, spot } from './plan';

const IN = spot((LIFT.x + LANE.x1) / 2 + .1, LIFT.z, -90, ROCK), OUT = spot(A.x, A.z - 3.62, 180, A.ball);
/** s: the shutter's way, and the dark */
const SHUTS = .8, DARK = .35, GOES = .7, /** no longer than this, whoever is still missing upstairs */ WAITS = 8;
/** (the handle's place is in the car, so that he has to step in for it) */
export const LEVERS: NonNullable<Ground['levers']> = [
  { id: 'four-towers lift up', at: IN.at, reach: 1.1, hold: .5, on: 'Take the goods lift up', off: 'Take the goods lift up', show: 'four-towers.lift-up' },
  { id: 'four-towers lift down', at: OUT.at, reach: 1.5, hold: .5, on: 'Take the goods lift down', off: 'Take the goods lift down', show: 'four-towers.lift-down' },
];
const inCar = ({ x, y, z }: { x: number; y: number; z: number }): boolean => x > LIFT.x + .1 && Math.abs(z - LIFT.z) < LIFT.half + .2 && Math.abs(y - ROCK) < 1.5;

export class Lift {
  /** 1: the shutter is up */
  private up = 1; private want = 1; private rides: { to: Mark; from: 'car' | 'hall'; t: number; there: boolean } | null = null; private game: Game | null = null; private ready = (): boolean => true; private dark: HTMLElement | null = null;
  readonly shutter: { shape: Shape; at(s: number, m: Matrix4): void };
  constructor() {
    const s = new Shape(), { half: w, high: h } = LIFT; s.box([-w, 0, -.03], [w, h, .03], { scan: 'metal-shutter', tint: [.62, .64, .6], wet: .3, grime: .7 }, { skip: 'xXY' }); s.box([-w, 0, -.05], [w, .1, .05], { scan: 'plain', tint: [.3, .3, .29], metal: .8, wet: .4, grime: .5 }, { skip: 'xX' });
    this.shutter = { shape: s, at: (_, m) => { m.makeRotationY(-Math.PI / 2).setPosition(LIFT.x + .1, ROCK + .02 + (h - .06) * this.up, LIFT.z); } };
  }
  /** the levers ask here. Never true: a lift has no other position for its handle */
  shows(name: string): boolean { const to = name === 'four-towers.lift-up' ? OUT : name === 'four-towers.lift-down' ? IN : null; if (to && this.game && !this.rides) { this.rides = { to, from: to === OUT ? 'car' : 'hall', t: 0, there: false }; this.want = to === OUT ? 0 : 1; } return false; }
  begin(game: Game, /** is upstairs ready for him? */ ready: () => boolean): Extra {
    this.game = game; this.ready = ready; const el = (this.dark = document.createElement('div')); el.style.cssText = `position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:1;transition:opacity ${DARK}s`; document.body.append(el);
    return { tick: (dt) => { this.tick(dt); }, stop: () => { el.remove(); this.game = this.dark = this.rides = null; this.up = this.want = 1; } };
  }
  private tick(dt: number): void {
    this.up += Math.max(-dt / SHUTS, Math.min(dt / SHUTS, this.want - this.up)); const { rides: r, game, dark } = this; if (!r || !game || !dark) return; r.t += dt;
    const shut = r.from === 'car' ? SHUTS : 0;
    if (!r.there) {
      if (r.from === 'car' && !inCar(game.hero.pos)) { this.rides = null; this.want = 1; dark.style.opacity = '0'; return; }
      if (r.t > shut) dark.style.opacity = '1';
      if (r.t > shut + DARK + .05) { r.there = true; r.t = 0; if (r.from === 'hall') this.up = this.want = 0; game.put(r.to); }
      return;
    }
    if (r.t > (r.from === 'hall' || this.ready() ? GOES : WAITS)) { dark.style.opacity = '0'; this.want = 1; this.rides = null; }
  }
}
