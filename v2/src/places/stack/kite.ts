import type { Place, Updraft } from '../../core/place';
import { world } from '../../ground/atlas';
import { vec } from '../../ground/city';
import { M } from '../../metrics';

const low = -1.55, high = .32;
const canopy = vec(world([64.5, 12, -53.4]));
export const canopyHeight = (amount: number) => canopy.y + low + (high - low) * amount;
export const KITE = {
  ho: vec(world([-72.6, 6, 54])),
  rack: vec(world([-70.1, 6, 54])),
  left: vec(world([-67.3, 6, 52.2])),
  right: vec(world([-67.3, 6, 55.8])),
  latch: vec(world([-65.5, 6, 54])),
  canopy,
  timed: { ...canopy, y: canopy.y + high },
  practice: vec(world([62.18, 12, -54.12])),
  roof: vec(world([72, 80, -54.57])),
  // The roof sees across to Ho’s second kite over the uncovered bend.
  // Inside the tower the railway has a concrete roof from x=20 east.
  frame: vec(world([6, 13, 5])),
  // Keep a low diagonal on the bend. From above it is all roof and the
  // last car's red lamp disappears behind the baggage rack.
  sky: vec(world([16, 22, 25])),
  line: vec(world([73.7, 80, -56.4])),
  lip: vec(world([68.32, 81.05, -55.4])),
  land: vec(world([70, 80, -56])),
  returnLip: vec(world([65, 80, -57.5])),
  hook: 'market-kite-line',
} as const;

const air: Updraft = { x: 65, z: -52.9, r: 2.4, y0: KITE.canopy.y - 0.3, y1: KITE.roof.y + 4.5, lift: 16, keeps: 3.4 };
const descent: Updraft = { ...air, lift: 0, keeps: 0 };

export class KiteCanopy {
  private readonly body;
  private lift: number;
  private wind: Updraft | null = null;

  constructor(private readonly place: Place, raised: boolean, returning = false) {
    this.lift = raised ? 1 : 0;
    this.body = place.phys.platform([{ x: 0, y: -0.08, z: 0, hx: 1.45, hy: 0.08, hz: 2.15 }]);
    place.anchors.add([{ ...KITE.lip, id: KITE.hook, land: { ...KITE.land } }]);
    this.move();
    this.flow(returning);
  }
  get amount(): number { return this.lift; }
  get updraft(): Updraft | null { return this.wind; }

  tick(raised: boolean, returning = false): void {
    const next = raised ? Math.min(1, this.lift + M.tick * 0.65) : Math.max(0, this.lift - M.tick * 0.65);
    if (next !== this.lift) { this.lift = next; this.move(); }
    this.flow(returning);
  }
  private move(): void {
    const { x, z } = KITE.canopy;
    this.place.phys.movePlatform(this.body, x, canopyHeight(this.lift), z);
  }
  private flow(returning: boolean): void {
    const wind = this.lift < 0.98 ? null : returning ? descent : air;
    if (wind === this.wind) return;
    this.wind = wind;
    this.place.setDraft(KITE.hook, wind);
  }
}
