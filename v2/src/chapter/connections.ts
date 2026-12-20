import type { Mover } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { BoxCol, Physics } from '../core/physics';
import type { Rides } from '../core/rides';
import { isOpenGround } from '../core/safe-ground';
import { insideRoom } from '../places/stack/backrooms';
import { DISTRICTS, GATES, ORDER, floorNear, legs, point, type District } from '../ground/atlas';
import { vec } from '../ground/city';
import { PLATFORMS } from '../ground/stack-rail';
import { M } from '../metrics';

export const CONNECTION_FLAGS = ['bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open'] as const;
const REASONS = {
  station: 'Finish the rooftop escape to reopen the station.',
  market: 'Get Pang to reopen the Market stop.',
  steps: 'Settle the fight with Iron Han to open Eighteen Steps.',
  ward: 'Follow the weight marks from Eighteen Steps to the clinic.',
  vein: 'Find the marked page in the clinic to open Dragon Vein.',
} satisfies Record<Exclude<District, 'square'>, string>;
type LockedDistrict = keyof typeof REASONS;

const rank = (district: District): number => ORDER.indexOf(district);
function stageOf(flags: readonly string[]): number {
  for (let i = CONNECTION_FLAGS.length - 1; i >= 0; i--) if (flags.includes(CONNECTION_FLAGS[i])) return i + 1;
  return 0;
}
export const districtOpen = (district: District, flags: readonly string[]): boolean => rank(district) <= stageOf(flags);
export const districtAt = (p: Vec): District | undefined => insideRoom(p)?.district ?? floorNear(p, 3)?.district;
export const lockReason = (district: LockedDistrict): string => REASONS[district];

export interface ConnectionDoor {
  readonly id: string;
  readonly at: Vec;
  readonly bounds: BoxCol;
  readonly axis: 'x' | 'z';
  readonly from: District;
  readonly to: LockedDistrict;
  readonly destination: string;
  readonly reason: string;
}

function door(id: string, at: Vec, axis: 'x' | 'z', width: number, height: number, from: District, to: LockedDistrict): ConnectionDoor {
  const bounds = { ...at, y: at.y + height / 2 - .04, hx: axis === 'x' ? .16 : width / 2, hy: height / 2 + .04, hz: axis === 'z' ? .16 : width / 2 };
  return { id, at, bounds, axis, from, to, destination: DISTRICTS[to].name, reason: lockReason(to) };
}

const WALK_DOORS = GATES.flatMap((g) => {
  const a = legs(g.from)[0], b = legs(g.to)[0];
  if (a.district === b.district) return [];
  const [from, to] = rank(a.district) < rank(b.district) ? [a.district, b.district] : [b.district, a.district];
  return [door(`${g.from}:${g.to}`, vec(g.at), g.axis, g.width + .08, Math.min(a.h, b.h, 5), from, to as LockedDistrict)];
});
const square = PLATFORMS.find((p) => p.district === 'square')!;
const [west, east, north, south] = square.floor.floor;
const PLATFORM_DOOR = door('square:platform', vec(square.towards(square.edge)), square.sideX ? 'x' : 'z',
  square.sideX ? south - north : east - west, 3.2, 'square', 'station');
const HOME = vec(point('spawn').at);

/** The walked joins and the train read the same progression on every visit. */
export class Connections {
  readonly doors: readonly ConnectionDoor[] = [...WALK_DOORS, PLATFORM_DOOR];
  private readonly bodies = new Map<string, ReturnType<Physics['addStatic']>>();
  private readonly train;
  private stage = -1;

  constructor(private readonly phys: Physics, private readonly rides: Rides, flags: readonly string[]) {
    this.train = rides.rides.find((r) => r.spec.id === 'monorail');
    const first = DISTRICTS.square.name;
    // The Square platform is accessible, and there is a train to look at while the line is closed.
    if (this.train?.spec.stops.some((s) => s.id === first)) this.train.load({ ...this.train.save(), at: first });
    this.sync(flags);
    phys.step();
  }

  isOpen(district: District): boolean { return rank(district) <= this.stage; }
  allows(p: Vec): boolean { const district = districtAt(p); return !district || this.isOpen(district); }
  get closed(): readonly ConnectionDoor[] { return this.doors.filter((d) => !this.isOpen(d.to)); }

  sync(flags: readonly string[]): void {
    const stage = stageOf(flags);
    if (stage === this.stage) return;
    this.stage = stage;
    for (const d of this.doors) {
      const body = this.bodies.get(d.id);
      if (this.isOpen(d.to)) {
        if (body) { this.phys.world.removeRigidBody(body); this.bodies.delete(d.id); }
      } else if (!body) this.bodies.set(d.id, this.phys.addStatic([d.bounds]));
    }
    for (const p of PLATFORMS) {
      const district = p.district === 'square' ? 'station' : p.district;
      this.train?.setShut(!this.isOpen(district), DISTRICTS[p.district].name, false);
    }
  }

  /** A missed hook or a glide can land beyond a doorway, so check the landing before it becomes a checkpoint. */
  enforce(hero: Mover, fallback: Vec): string | null {
    if (!hero.grounded || this.rides.carrying) return null;
    const district = districtAt(hero.pos);
    if (!district || district === 'square' || this.isOpen(district)) return null;
    const back = this.allows(fallback) && isOpenGround(this.phys, fallback.x, fallback.y, fallback.z) ? fallback : HOME;
    hero.teleport({ ...back, y: back.y + M.bodySkin });
    return lockReason(district);
  }
}
