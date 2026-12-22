// The gun drone shoots what the watcher has marked, and with no watcher left it looks for itself. It does not stand off and
// fire: it comes in low along a line that is drawn on the ground, firing down it, and it passes. As it passes it is at the
// height of a man's shoulder.
import type { Vec } from '../../core/hook';
import { flat, isKind, pack, way } from '../field';
import { Flight, over } from '../flight';
import type { Blow, Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const HIGH = 3.4, LOW = 1.15, RUN = 7.5;

class GunDrone implements Mind {
  readonly look: Shown = { stance: 'hover', hot: 0 };
  readonly dogged = true;
  readonly flight: Flight;
  private side: number;
  private low = 0;
  readonly stays = true;
  constructor(private f: Foe, private b: Grip) { this.flight = new Flight(f, b, 7.5); this.side = f.id % 2 ? 1 : -1; }
  /** may it shoot: somebody told it where, or there is nobody left to tell it */
  get told(): boolean { const { f } = this; return !!f.fight.markedBy || !pack(f).some((o) => isKind(o, 'watcher')); }
  fight(): boolean {
    const { f, b, flight } = this, h = f.fight.heroGround, w = way(h, f.pos);
    this.look.hot = 0; this.low -= 1 / 60;
    b.face(f.fight.hero.pos, 5);
    if (this.low > 0) { flight.want({ ...f.pos, y: h.y + LOW }, 1.2); return true; } // its guns are hot: it hangs there
    if (w.d > 4.5 && w.d < 12 && this.told && b.ask('strafe')) return true;
    // slowly round, further off while it knows nothing
    const r = this.told ? 8 : 10, a = Math.atan2(w.x, w.z) + this.side * 0.5;
    flight.want(over(f, h.x + Math.sin(a) * r, h.z + Math.cos(a) * r, HIGH), this.told ? 7 : 3);
    return true;
  }
  aim(act: Act): boolean {
    const { f, flight } = this, h = f.fight.heroGround, { tell, dir } = act, w = way(f.pos, h), from: Vec = { x: f.pos.x, y: h.y, z: f.pos.z };
    this.b.face(h, 9);
    dir.x = Math.sin(f.facing); dir.y = 0; dir.z = Math.cos(f.facing);
    const far = Math.min(act.a.far!, w.d + 6);
    tell.at = from; tell.yaw = f.facing; tell.to = { x: from.x + dir.x * far, y: h.y, z: from.z + dir.z * far };
    flight.want(over(f, f.pos.x, f.pos.z, LOW + 0.5), 3);
    return true;
  }
  during(_act: Act, left: number): void { this.look.hot = left < 0.45 ? 1 : 0.4; if (left < 0.45) this.flight.want({ ...this.f.pos, y: this.f.fight.heroGround.y + LOW }, 4); }
  strike(act: Act): boolean {
    const { f, flight } = this, { a, tell, dir } = act, to = tell.to!, gone = (f.pos.x - tell.at.x) * dir.x + (f.pos.z - tell.at.z) * dir.z, far = flat(tell.at, to);
    this.look.hot = 1;
    flight.want({ x: to.x + dir.x * 2, y: to.y + LOW, z: to.z + dir.z * 2 }, RUN);
    // down the line, six metres in front of it, from the first moment to the last
    if (act.t >= act.shots * a.every! && gone < far - 2) {
      act.shots++; tell.flying++;
      const from = { x: f.pos.x + dir.x * 0.4, y: f.pos.y + 0.15, z: f.pos.z + dir.z * 0.4 }, d = { x: dir.x, y: -0.03, z: dir.z };
      f.fight.shots.fire({ by: f, tell, p: from, d, speed: a.speed!, far: Math.min(7, far - gone + 0.5), r: 0.14, onHero: () => { if (!act.hit) act.hit = f.fight.fighter.hurt(tell, f.damageMul(a), dir, a.knock ?? 0, false); } });
    }
    act.dashed = act.t;
    if (gone > far - 1 || act.t > 2.6) { act.over = true; this.low = 1.3; this.side = -this.side; }
    return true;
  }
  struck(b: Blow): void { this.flight.knocked(b); }
  move(): boolean { return this.flight.move(); }
}

export const kind: OwnKind = {
  id: 'gundrone', family: 'machine', name: 'Gun drone', zh: '槍機', levels: [7, 20], outline: 'A narrow body with two stub wings and a barrel under each, nose down.',
  asks: 'It fires where the watcher looks, so take the watcher first. Step off its line and cut it as it comes by.',
  hp: 0.6, speed: 7.5, keep: 8, poise: 1.5, radius: 0.5, height: 0.6,
  attacks: [{ id: 'strafe', name: 'Low pass', strike: 'dash', from: [4.5, 14], wind: 1.15, lock: 0.45, recover: 0.2, cd: 3.4, mul: 0.9, reach: 0.6, far: 17, speed: 34, shots: 14, every: 0.09, knock: 4 }],
  mind: (f, b) => new GunDrone(f, b),
};
