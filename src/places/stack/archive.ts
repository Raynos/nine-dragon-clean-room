import type { Mover } from '../../actors/mover';
import type { Vec } from '../../core/hook';
import { type BoxCol, type Physics } from '../../core/physics';
import type { RideSpec } from '../../core/rides';
import { world } from '../../ground/atlas';
import { vec } from '../../ground/city';
import { M } from '../../metrics';
import type { Build, P3 } from '../build';

const at = (p: P3): Vec => vec(world(p));
const lower = at([0, -38, 0]).y, deckY = lower + 1.8;
export const ARCHIVE = {
  wai: at([18, -30, -71]),
  playback: at([12, -30, -72]),
  listener: at([17, -30, -74]),
  fragments: [at([12, -30, -75]), at([10, -30, -67]), at([7, -30, -75]), at([7, -30, -67])],
  entry: at([6.15, -38, -66]),
  practice: at([5.1, -38, -68.15]),
  valve: at([7.5, -38, -66]),
  crank: at([9, -38, -68]),
  west: at([8.3, -36.2, -74]),
  east: at([16.1, -36.2, -74]),
  bridge: at([12, -36.2, -74]),
  quiet: at([17.2, -36.2, -75.15]),
  awaken: at([18.3, -36.2, -73.5]),
  ledger: at([19.4, -36.2, -75.1]),
  echo: at([19.8, -38, -77.7]),
  drone: at([18.8, -38, -78.1]),
  lift: 'archive-pipe-lift',
  stops: ['Records floor', 'Flood Archive landing'],
  liftBase: at([23.45, -38, -66.2]),
  liftTop: at([23.45, -30, -66.2]),
} as const;

export function archiveLift(): RideSpec {
  const corners = [ARCHIVE.liftBase, ARCHIVE.liftTop];
  return {
    id: ARCHIVE.lift, kind: 'lift', corners,
    stops: corners.map((at, i) => ({ id: ARCHIVE.stops[i], at, doors: [0],
      gates: [{ x: 22.035, y: at.y + 1.48, z: at.z, hx: .07, hy: 1.48, hz: 1.5 }] })),
    car: {
      hx: 1.36, hz: 1.27, slide: .48,
      boxes: [
        { x: 0, y: -.09, z: 0, hx: 1.36, hy: .09, hz: 1.27 },
        { x: 1.31, y: .65, z: 0, hx: .05, hy: .65, hz: 1.27 },
        ...[-1, 1].map((s) => ({ x: 0, y: .65, z: s * 1.22, hx: 1.36, hy: .65, hz: .05 })),
      ],
      doors: [{ x: -1.31, y: .72, z: 0, hx: .05, hy: .72, hz: 1.27 }],
    },
  };
}

export type ArchiveWater = 'flooded' | 'channel' | 'dry';
interface FloodPose { x: number; y: number; z: number; west: number; east: number }
const flood: Record<ArchiveWater, FloodPose> = {
  flooded: { x: 8, y: lower + .45, z: -74, west: lower + 1.32, east: lower + .62 },
  channel: { x: 12, y: deckY, z: -74, west: lower + .85, east: lower + 1.28 },
  dry: { x: 12, y: lower + .18, z: -76.5, west: lower + 1.56, east: lower + .10 },
};
const slabWidth = 2.57, slabDepth = 1.58;
const threshold = 14.24;
const slab = (x0: number, x1: number, z0: number, z1: number, y: number, t = .2): BoxCol => ({
  x: (x0 + x1) / 2, y: y - t / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: t / 2, hz: (z1 - z0) / 2,
});
const steps = (x0: number, x1: number) => Array.from({ length: 9 }, (_, i) =>
  slab(x0, x1, -69.2 - .46 * (i + 1), -69.2 - .46 * i + .025, lower + .2 * (i + 1), .22));

// Bake the permanent footings with the district. Registering these only
// when the puzzle starts leaves navigation cells inside the stairs and
// under the decks, where there is not enough room to stand.
export function archiveFloors(b: Build) {
  const fixed = [
    slab(6.18, 9.5, -77.45, -73.18, deckY),
    slab(14.5, 20.7, -77.45, -73.18, deckY),
    ...steps(6.45, 8.9), ...steps(16.55, 19.05),
    slab(21.99, 25.01, -67.72, -64.68, lower - .15),
    { x: 25, y: lower + 5, z: -66.2, hx: .09, hy: 5.1, hz: 1.49 },
    ...[-67.69, -64.71].map((z) => ({ x: 23.5, y: lower + 5, z, hx: 1.5, hy: 5.1, hz: .07 })),
  ];
  for(const {x,y,z,hx,hy,hz} of fixed)
    b.box('metal', [x-hx,x+hx], [y-hy,y+hy], [z-hz,z+hz], {ghost:true});
}

export class ArchiveHardware {
  private readonly filing;
  private readonly shutter;
  private pose: FloodPose;
  private opened = false;
  private interpolation = 1;
  private target: ArchiveWater;
  private from: FloodPose;

  constructor(private readonly phys: Physics, water: ArchiveWater) {
    this.target = water;
    this.pose = this.from = { ...flood[water] };
    this.shutter = phys.addStatic([{ x: threshold, y: lower + 3.3, z: -72, hx: .115, hy: 3.3, hz: 7.98 }]).collider(0);
    this.filing = phys.platform([{ x: 0, y: -.095, z: 0, hx: slabWidth, hy: .095, hz: slabDepth }]);
    this.place();
  }
  get settled(): boolean { return this.interpolation === 1; }
  get state() { return { west: this.pose.west, east: this.pose.east, filing: { x: this.pose.x, y: this.pose.y, z: this.pose.z }, progress: this.interpolation }; }

  onFiling(p: Vec): boolean {
    return Math.abs(p.y - this.pose.y) < .19 && Math.abs(p.x - this.pose.x) < slabWidth - .17 &&
      Math.abs(p.z - this.pose.z) < slabDepth - .17;
  }

  bridgePart(p: Vec): 'west' | 'east' | 'filing' | null {
    if (this.target !== 'channel' || !this.settled || Math.abs(p.y - deckY) >= .19 ||
        Math.abs(p.z - this.pose.z) >= slabDepth - .17 || p.x < 6.18 || p.x > 20.7) return null;
    if (this.onFiling(p)) return 'filing';
    return p.x < this.pose.x ? 'west' : 'east';
  }

  set(water: ArchiveWater, opened: boolean): void {
    if (this.target !== water) {
      this.target = water;
      this.from = this.pose;
      this.interpolation = 0;
    }
    this.opened = opened;
    this.gate();
  }
  move(hero: Mover): void {
    if (this.settled) return;
    const before = this.pose, next = flood[this.target];
    this.interpolation = Math.min(1, this.interpolation + M.tick * .34);
    const k = this.interpolation ** 2 * (3 - 2 * this.interpolation), a = this.from;
    const mix = (from: number, to: number) => from + (to - from) * k;
    const h = hero.pos, riding = hero.grounded && this.onFiling(h);
    this.pose = { x: mix(a.x, next.x), y: mix(a.y, next.y), z: mix(a.z, next.z),
      west: mix(a.west, next.west), east: mix(a.east, next.east) };
    this.place();
    this.gate();
    if (riding) {
      let x = h.x + this.pose.x - before.x;
      if (this.shutter.isEnabled() && h.x < threshold) x = Math.min(x, threshold - .115 - M.bodyRadius - M.bodySkin);
      hero.carry({ x, y: h.y + this.pose.y - before.y, z: h.z + this.pose.z - before.z }, 0);
    }
  }
  private gate(): void {
    const locked = !this.opened || (!this.settled && this.target === 'channel');
    if (this.shutter.isEnabled() !== locked) this.shutter.setEnabled(locked);
  }
  private place(): void { this.phys.movePlatform(this.filing, this.pose.x, this.pose.y, this.pose.z); }
  submerged(p: Vec): boolean {
    if (p.x < 4.25 || p.x > 21.7 || p.z < -79.65 || p.z > -69.35 || p.y > deckY) return false;
    // The two handrails mark dry stair wells protected from both reservoirs.
    if (p.z > -73.4 && (p.x > 6.3 && p.x < 9.03 || p.x > 16.4 && p.x < 19.2)) return false;
    const surface = p.x < threshold ? this.pose.west : this.pose.east;
    return p.y < surface - .65;
  }
}
