// The goods lift: the servants' way up is the only way into the ballroom from the road. He steps in where the trays go in, pulls the handle and holds it, the shutter
// comes down, it is dark for a moment, and he steps out of the golden doors behind the dancers. The same way back. If he walks out again before the shutter is down, it goes up without him.
// And the house's own in the garden tower's lobby, two leaves of gold, up to the long gallery (gallery.ts) and back.
import type { Matrix4 } from 'three/webgpu';
import type { Extra, Game, Mark } from '../../../pages/one/types';
import { Shape } from '../../look/parts/shape';
import type { Ground } from '../../zone/grounds';
import { YEUNG } from './gallery';
import { A, LANE, LIFT, LIFT_B, RAFT, ROCK, spot } from './plan';
import { BRONZE, GOLD } from './stone';

type At = { x: number; y: number; z: number };
type Mover = { shape: Shape; at(s: number, m: Matrix4): void };
/** one of them: its car below, the hall above, and the doors of the car (`open`: 1 when he can walk in). `shows`: what its two handles are called */
export interface Ride { readonly car: Mark; readonly hall: Mark; readonly shows: string; inCar(at: At): boolean; doors(open: () => number): Mover[] }
const GOODS: Ride = {
  car: spot((LIFT.x + LANE.x1) / 2 + .1, LIFT.z, -90, ROCK), hall: spot(A.x, A.z - 3.62, 180, A.ball), shows: 'four-towers.lift', inCar: ({ x, y, z }) => x > LIFT.x + .1 && Math.abs(z - LIFT.z) < LIFT.half + .2 && Math.abs(y - ROCK) < 1.5,
  doors(open) {
    const s = new Shape(), { half: w, high: h } = LIFT; s.box([-w, 0, -.03], [w, h, .03], { scan: 'metal-shutter', tint: [.62, .64, .6], wet: .3, grime: .7 }, { skip: 'xXY' }); s.box([-w, 0, -.05], [w, .1, .05], { scan: 'plain', tint: [.3, .3, .29], metal: .8, wet: .4, grime: .5 }, { skip: 'xX' });
    return [{ shape: s, at: (_, m) => { m.makeRotationY(-Math.PI / 2).setPosition(LIFT.x + .1, ROCK + .02 + (h - .06) * open(), LIFT.z); } }];
  },
};
const HOUSE: Ride = {
  car: spot((LIFT_B.x + LIFT_B.back) / 2 + .1, LIFT_B.z, -90, RAFT), hall: YEUNG.in, shows: 'four-towers.gallery', inCar: ({ x, y, z }) => x > LIFT_B.x + .15 && Math.abs(z - LIFT_B.z) < LIFT_B.half + .2 && Math.abs(y - RAFT) < 1.5,
  // (they slide into the wall, one to each side)
  doors: (open) => [-1, 1].map((e) => { const s = new Shape(), w = LIFT_B.half; s.box([-w / 2, 0, -.025], [w / 2, LIFT_B.high, .025], GOLD, { skip: 'yY', bevel: .008 }); for (let i = 0; i < 4; i++) s.box([-w / 2 + .14 + i * w * .23, .14, .025], [-w / 2 + .18 + i * w * .23, LIFT_B.high - .14, .034], BRONZE, { skip: 'z' }); return { shape: s, at: (_: number, m: Matrix4) => { m.makeRotationY(-Math.PI / 2).setPosition(LIFT_B.x + .13, RAFT + .014, LIFT_B.z + e * (w / 2 + w * .97 * open())); } }; }),
};
/** s: the shutter's way, and the dark */
const SHUTS = .8, DARK = .35, GOES = .7, /** no longer than this, whoever is still missing upstairs */ WAITS = 8;
const levers = ({ car, hall, shows }: Ride, name: string): NonNullable<Ground['levers']> => [
  { id: `${shows} up`, at: car.at, reach: 1.1, hold: .5, on: `Take the ${name} up`, off: `Take the ${name} up`, show: `${shows}-up` },
  { id: `${shows} down`, at: hall.at, reach: 1.5, hold: .5, on: `Take the ${name} down`, off: `Take the ${name} down`, show: `${shows}-down` },
];
/** (the handle's place is in the car, so that he has to step in for it) */
export const LEVERS: NonNullable<Ground['levers']> = [...levers(GOODS, 'goods lift'), ...levers(HOUSE, 'lift')];

export class Lift {
  /** 1: the doors are open */
  private up = 1; private want = 1; private rides: { to: Mark; from: 'car' | 'hall'; t: number; there: boolean } | null = null; private game: Game | null = null; private ready = (): boolean => true; private dark: HTMLElement | null = null;
  readonly doors: Mover[];
  constructor(private readonly o: Ride) { this.doors = o.doors(() => this.up); }
  /** the levers ask here. Never true: a lift has no other position for its handle */
  shows(name: string): boolean { const { car, hall, shows } = this.o, to = name === `${shows}-up` ? hall : name === `${shows}-down` ? car : null; if (to && this.game && !this.rides) { this.rides = { to, from: to === hall ? 'car' : 'hall', t: 0, there: false }; this.want = to === hall ? 0 : 1; } return false; }
  begin(game: Game, /** is upstairs ready for him? */ ready: () => boolean = () => true): Extra {
    this.game = game; this.ready = ready; const el = (this.dark = document.createElement('div')); el.style.cssText = `position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:1;transition:opacity ${DARK}s`; document.body.append(el);
    return { tick: (dt) => { this.tick(dt); }, stop: () => { el.remove(); this.game = this.dark = this.rides = null; this.up = this.want = 1; } };
  }
  private tick(dt: number): void {
    this.up += Math.max(-dt / SHUTS, Math.min(dt / SHUTS, this.want - this.up)); const { rides: r, game, dark } = this; if (!r || !game || !dark) return; r.t += dt;
    const shut = r.from === 'car' ? SHUTS : 0;
    if (!r.there) {
      if (r.from === 'car' && !this.o.inCar(game.hero.pos)) { this.rides = null; this.want = 1; dark.style.opacity = '0'; return; }
      if (r.t > shut) dark.style.opacity = '1';
      if (r.t > shut + DARK + .05) { r.there = true; r.t = 0; if (r.from === 'hall') this.up = this.want = 0; game.put(r.to); }
      return;
    }
    if (r.t > (r.from === 'hall' || this.ready() ? GOES : WAITS)) { dark.style.opacity = '0'; this.want = 1; this.rides = null; }
  }
}
/** the two of them */
export const lifts = (): { goods: Lift; house: Lift } => ({ goods: new Lift(GOODS), house: new Lift(HOUSE) });
