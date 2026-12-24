// The lift while mission 7 is played on it: the car on its rails, and whoever is on it taken along a tick at a time, as the train does it (src/rides/train.ts). He is never held on it by
// a railing: whoever steps off it is set back on its roof before he has fallen far, and it costs him nothing.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Physics } from '../../core/physics';
import type { Foe } from '../../foes/foe';
import type { Winchman } from '../../foes/kinds/winchman';
import { GridNav, type Nav, type Way } from '../../foes/nav';
import { M } from '../../metrics';
import type { Tools } from '../../zone/stories/story';
import { AtDoor } from '../m3/where';
import { JIB, jib, joint } from './jib';
import { BODY, CAR, Car, drawCar, drawJib, drawMast, glass } from './lift';
import { HEAP, LIFT_MARKS, PLANK } from './where';

/** m over and under the roof that still count as on it, and round it: there hang the walkways */ const OVER = 9, UNDER = 1.2, SIDE = 4.5, ALONG = 6.4;
/** so far under the roof he has missed it (m); so long he may stand on something beside it (s), and so long be beside it at all */ const MISSED = 4.5, STRAYS = 0.8, OFF = 2.5;

/** the ways on the car: felt once in a little world where there is nothing else, and asked wherever the car is */
class CarWays implements Nav {
  private constructor(private readonly car: Car, private readonly grid: GridNav) {}
  static async of(car: Car): Promise<CarWays> { const own = await Physics.create(); own.addStatic(BODY); own.step(); return new CarWays(car, new GridNav(own, { min: { x: -CAR.x, y: -2, z: -7 }, max: { x: CAR.x, y: 5, z: 7 } })); }
  private out(p: Way): Way { const { at } = this.car, q = at.to(p.x, 0, p.z), { y } = p; return { x: q.x, z: q.z, get y() { return at.at.y + y; }, ...(p.drop ? { drop: true } : {}) }; }
  nearest(p: Vec, r?: number): Vec | null { const q = this.grid.nearest(this.car.at.from(p), r); return q && this.out(q); }
  path(from: Vec, to: Vec): Way[] | null { const { at } = this.car; return this.grid.path(at.from(from), at.from(to))?.map((w) => this.out(w)) ?? null; }
  lineClear(from: Vec, to: Vec): boolean { const { at } = this.car; return this.grid.lineClear(at.from(from), at.from(to)); }
}

export class Lift {
  readonly car: Car; readonly at: AtDoor; ways: Nav | null = null; /** so much further up in the next tick (m) */ rises = 0;
  /** he has got on: from now on he is brought back to the roof, before that to the plank */ on = false;
  /** who else goes along */ men: readonly Foe[] = []; private held = false; private strays = 0; private off = 0; private readonly things: THREE.Object3D[] = []; private readonly arm: THREE.Object3D; private readonly mast: THREE.Object3D; private share = 1;
  constructor(t: Tools, readonly city: Game) {
    this.car = new Car(city.fight.phys); this.at = new AtDoor(city, this.car.at, LIFT_MARKS, { id: 'lift' }); const { group } = this.at; group.visible = false;
    const [body, arm, mast] = [drawCar, drawJib, drawMast].map((d) => t.props.add(d)); this.arm = arm!; this.mast = mast!; this.things.push(body!, arm!, mast!); for (const o of this.things) { o.visible = true; group.add(o); } if (typeof document !== 'undefined') for (const g of glass()) { this.things.push(g); group.add(g); }
  }
  async readies(): Promise<void> { this.ways ??= await CarWays.of(this.car); }
  /** it is there, `up` m from its foot; and the ground under him is a thing that moves, as long as somebody plays on it */
  stands(up: number): void { this.car.put(up); this.rises = 0; this.at.group.visible = true; }
  holds(): void { if (this.held) return; this.held = true; this.strays = this.off = 0; const { city } = this; city.moves = () => { this.goes(); }; city.aboard = () => this.held; }
  lets(): void { if (!this.held) return; this.held = this.on = false; this.men = []; this.rises = 0; this.city.moves = this.city.aboard = null; }
  /** nothing of it is there any more */
  leaves(): void { this.lets(); this.at.group.visible = false; this.car.stop(); }
  /** is that on it, or in the air over it? In the city's metres */
  has(p: Vec): boolean { const q = this.at.door.from(p); return Math.abs(q.x) < SIDE && Math.abs(q.z) < ALONG && q.y > -UNDER && q.y < OVER; }
  private goes(): void {
    const { car, city: { fight }, men } = this, { hero } = fight, by = this.rises; if (by > 0) {
      const him = this.has(hero.pos), mine = men.filter((f) => !f.gone && this.has(f.pos)), shots = fight.shots.live.filter((s) => this.has(s.p)); car.goes(by); const up = (p: Vec): Vec => ({ x: p.x, y: p.y + by, z: p.z });
      if (him) { hero.carry(up(hero.pos), 0); if (!hero.grounded) fight.heroGround.y += by; }
      for (const f of mine) { f.carry(up, 0); /* (where his hooks have bitten goes up as well) */ for (const b of (f.mind as Partial<Winchman> | null)?.bitten ?? []) b.y += by; } for (const s of shots) s.p = up(s.p);
    } else car.goes(0);
    this.catches();
  }
  /** a jump that went wrong: he stands on the plank again, or on the roof. On something of the city's beside the car he does not stay either */
  private catches(): void {
    const { city } = this, { hero } = city; if (hero.dead) return; const p = this.at.door.from(hero.pos), DT = M.tick;
    if (!this.on) { if (p.y < -MISSED) this.back(); return; }
    const out = Math.abs(p.x) > SIDE || Math.abs(p.z) > ALONG || p.y < -UNDER; this.off = out ? this.off + DT : 0; this.strays = out && hero.grounded ? this.strays + DT : 0;
    if (p.y < -MISSED || p.y > OVER + 6 || this.strays > STRAYS || this.off > OFF) this.back();
  }
  back(): void { const { city } = this; this.off = this.strays = 0; city.hero.fold(); if (this.on) this.at.game.put('roof'); else city.put({ at: HEAP.to(PLANK.x, PLANK.high + 0.05, PLANK.z1 + 0.5), facing: HEAP.out }); }
  /** before each picture: `k` of the way from the last tick to this one */
  shares(k: number): void { this.share = k; }
  draw(): void {
    const { group } = this.at; if (!group.visible) return; group.position.y = this.car.drawn(this.share); this.at.follow(); const k = this.share, lean = jib.leant + (jib.lean - jib.leant) * k;
    this.arm.position.set(JIB.x, joint(lean), JIB.z); this.arm.rotation.set(-lean, -(jib.was + (jib.turn - jib.was) * k), 0, 'YXZ'); this.mast.position.copy(this.arm.position);
  }
  stop(): void { this.leaves(); for (const o of this.things) o.removeFromParent(); this.at.stop(); }
}
