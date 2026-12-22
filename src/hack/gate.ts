// The machines the box can ask, besides drones (row P17): a gate that slides up and comes down again, and a lift. A gate never
// comes down on anybody: it waits. Shut, it keeps foes on their side: they know no way through it (Gated).
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { BoxCol, Physics } from '../core/physics';
import type { Ride } from '../core/rides';
import { M } from '../metrics';
import type { Foe } from '../foes/foe';
import type { Nav, Way } from '../foes/nav';
import type { Machine } from './box';

/** how long a gate takes, up or down (s) */
const SLIDES = 1;
export class Gate {
  /** how far up it is, 0 to 1 */
  far = 0;
  open = false;
  private readonly body: ReturnType<Physics['addStatic']>;
  constructor(phys: Physics, readonly box: BoxCol) { this.body = phys.addStatic([box]); }
  /** nobody gets through */
  get shut(): boolean { return this.far < 0.6; }
  private under(p: Vec): boolean { const { box: b } = this, r = M.bodyRadius + 0.15; return Math.abs(p.x - b.x) < b.hx + r && Math.abs(p.z - b.z) < b.hz + r && p.y < b.y + b.hy; }
  tick(fight: Fight): void {
    if (!this.open && this.far > 0 && (this.under(fight.hero.pos) || fight.foes.some((f) => f.alive && this.under(f.pos)))) return;
    this.far = Math.min(1, Math.max(0, this.far + (this.open ? M.tick : -M.tick) / SLIDES));
    this.body.collider(0).setEnabled(this.shut);
  }
  /** does the straight way between these two go through it? */
  between(a: Vec, b: Vec): boolean {
    const { box: g } = this;
    if (Math.min(a.y, b.y) > g.y + g.hy) return false;
    let t0 = 0, t1 = 1;
    for (const [p, d, c, h] of [[a.x, b.x - a.x, g.x, g.hx], [a.z, b.z - a.z, g.z, g.hz]] as const) {
      if (Math.abs(d) < 1e-9) { if (Math.abs(p - c) > h) return false; continue; }
      const u = (c - h - p) / d, v = (c + h - p) / d;
      t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
    }
    return t0 <= t1;
  }
}
/** the ground's own ways, less those through a gate that is shut */
export class Gated implements Nav {
  constructor(private readonly nav: Nav, private readonly gates: readonly Gate[]) {}
  private free(a: Vec, b: Vec): boolean { return !this.gates.some((g) => g.shut && g.between(a, b)); }
  nearest(p: Vec, r?: number): Vec | null { return this.nav.nearest(p, r); }
  lineClear(a: Vec, b: Vec): boolean { return this.free(a, b) && this.nav.lineClear(a, b); }
  path(a: Vec, b: Vec, most?: number): Way[] | null {
    const way = this.nav.path(a, b, most);
    return way && way.every((w, i) => this.free(i ? way[i - 1] : a, w)) ? way : null;
  }
}

/** a lock he has to stand at; after that the gate obeys from anywhere he sees its eye */
export function gate(g: Gate, eye: Vec, lock?: { at: Vec; hold: number; text: string }): Machine {
  let first = !!lock;
  return {
    id: 'gate',
    get at() { return first ? lock!.at : eye; },
    get text() { return first ? lock!.text : g.open ? 'Shut the gate' : 'Open the gate'; },
    get hold() { return first ? lock!.hold : undefined; },
    get reach() { return first ? 2 : undefined; },
    // (who has stood five seconds at a lock has paid for it)
    get rest() { return first ? 1.5 : undefined; },
    ready: () => g.far === (g.open ? 1 : 0),
    obeys: () => { first = false; g.open = !g.open; },
  };
}
/** a lift that answers to nobody until it has been asked; from then on it comes, waits and goes as any lift does */
export function lift(ride: Ride, eye: () => Vec, hero: () => Vec): Machine {
  let his = false;
  ride.setShut(true);
  return {
    id: 'lift', text: 'Call the lift',
    get at() { return eye(); },
    ready: () => !his,
    obeys: () => {
      his = true; ride.setShut(false);
      const h = hero(), stops = [...ride.spec.stops].sort((a, b) => Math.abs(a.at.y - h.y) - Math.abs(b.at.y - h.y));
      ride.send(stops[0].id);
    },
  };
}
/** a lift moves only him (src/core/rides.ts): whoever else stands in the car goes with it too */
export function carries(ride: Ride, foes: readonly Foe[]): void {
  for (const { pose, prev } of ride.cars) if (pose !== prev) for (const f of foes) {
    if (f.gone || Math.abs(f.pos.x - prev.x) > ride.spec.car.hx || Math.abs(f.pos.z - prev.z) > ride.spec.car.hz || Math.abs(f.pos.y - prev.y) > 0.6) continue;
    f.carry((p) => ({ x: p.x + pose.x - prev.x, y: p.y + pose.y - prev.y, z: p.z + pose.z - prev.z }), 0);
  }
}
