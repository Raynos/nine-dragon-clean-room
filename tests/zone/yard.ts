// A plain test ground seen from the side: a quay, a cable car over a gap, a street on the far side. No real city, no
// real people. It is there to close and open again in any moment, so it says the same as a world would.
import type { Vec } from '../../src/core/hook';
import { Book } from '../../src/zone/book';
import { comeBack, type Back, type Ground } from '../../src/zone/comeback';
import type { World } from '../../src/zone/goals';
import { Keeper } from '../../src/zone/keeper';
import type { Quest } from '../../src/zone/quest';
import { newStory, readStory } from '../../src/zone/quests';
import { PARTS } from '../../src/zone/all-parts';
import type { AnyPart, Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';

export const PLACES: Readonly<Record<string, Vec>> = {
  quay: { x: 0, y: 0, z: 0 }, 'near-stop': { x: 30, y: 6, z: 0 }, 'far-stop': { x: 130, y: 26, z: 0 }, 'far-street': { x: 152, y: 26, z: 0 }, gate: { x: 176, y: 26, z: 0 },
};
const FROM = PLACES['near-stop'], TO = PLACES['far-stop'], WAY = Math.hypot(TO.x - FROM.x, TO.y - FROM.y);
const WALK = 6, CAR = 4, WAIT = 8, BLOW = 1.1, SIX = 6;
const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
/** walkable: the near side slopes up to the stop, the far side is level */
const floorAt = (x: number): number | null => (x >= -8 && x <= 30 ? Math.max(0, Math.min(6, (x - 6) / 24 * 6)) : x >= 130 && x <= 184 ? 26 : null);

export class Yard implements Ground {
  readonly start = PLACES.quay;
  pos: Vec = { ...this.start };
  /** along its way (m), and which way it goes */
  along = 0; way = 1; private wait = WAIT;
  /** where he stands on the car, or null */
  local: Vec | null = null;
  foes = SIX; fighting = false; private blow = BLOW;
  readonly visit: Visit;
  readonly keeper: Keeper;
  readonly back: Back;

  constructor(shelf: Shelf | null, quests: readonly Quest[], slot = '1', page?: ConstructorParameters<typeof Keeper>[1], readonly book = new Book(quests, ['m2', 'm18', 'm19'])) {
    const parts: AnyPart[] = PARTS.map((p) => (p.id === 'story' ? { ...p, fresh: newStory, read: (raw: unknown) => readStory(raw, book) } : p));
    this.visit = new Visit(new City(shelf, 'test', parts), shelf, slot, parts, book);
    this.keeper = new Keeper(this.visit, page);
    this.back = comeBack(this.visit.spot, this);
    this.pos = { ...this.back.at };
    // (whoever's goal is past does not come again)
    if (quests.some((q) => q.steps.some((x) => x.goal.foes === 'car-guards' && this.visit.quests.past(q.id, x.id)))) this.foes = 0;
    else this.foes -= this.visit.won.fallen['car-guards']?.length ?? 0;
    if (this.back.how === 'ride') { this.local = { ...this.visit.spot.ride!.at }; }
  }
  // ---------------------------------------------------------------- what a world says
  place(name: string): Vec | null { return PLACES[name] ?? null; }
  shape(): string { return 'plain'; }
  floor(p: Vec, r: number): Vec | null { const y = floorAt(p.x); return y !== null && Math.abs(y - p.y) <= r ? { x: p.x, y, z: 0 } : null; }
  ride(id: string, along: number, at: Vec): Vec | null { if (id !== 'car') return null; this.along = Math.max(0, Math.min(WAY, along)); this.wait = 0; return this.onCar(at); }
  get car(): Vec { const k = this.along / WAY; return { x: FROM.x + (TO.x - FROM.x) * k, y: FROM.y + (TO.y - FROM.y) * k, z: 0 }; }
  private onCar(l: Vec): Vec { const c = this.car; return { x: c.x + l.x, y: c.y + l.y, z: 0 }; }
  get street(): string { return Object.entries(PLACES).sort(([, a], [, b]) => dist(a, this.pos) - dist(b, this.pos))[0][0]; }
  facts(dt: number): World {
    return {
      dt, level: this.visit.earner.person.level, calm: !this.fighting,
      near: (p, r, dy = r) => { const at = PLACES[p]; return !!at && Math.abs(at.x - this.pos.x) <= r && Math.abs(at.y - this.pos.y) <= dy; },
      beaten: (f) => f === 'car-guards' && this.foes === 0, aboard: (r) => r === 'car' && this.local !== null,
    };
  }

  // ---------------------------------------------------------------- one tick
  /** `walk`: -1 left, 1 right. `option`: what he answers when he is asked */
  tick(dt: number, walk = 0): void {
    const { visit } = this;
    visit.city.tick(dt);
    if (this.wait > 0) this.wait -= dt;
    else { this.along += this.way * CAR * dt; if (this.along >= WAY || this.along <= 0) { this.along = Math.max(0, Math.min(WAY, this.along)); this.way = this.along > 0 ? -1 : 1; this.wait = WAIT; } }
    const on = visit.quests.live().find((l) => l.step.goal.do === 'beat');
    this.fighting = !!on && this.local !== null && this.foes > 0 && this.along > 2 && this.along < WAY - 2;
    if (this.fighting && (this.blow -= dt) <= 0) { this.blow = BLOW; visit.fell('car-guards', --this.foes); visit.earner.missionFoe(on!.quest); this.keeper.soon(); }
    if (this.local) {
      this.local.x = Math.max(-3, Math.min(3, this.local.x + walk * WALK * dt));
      this.pos = this.onCar(this.local);
      // off at a stop, on foot, when nobody is after him
      if (!this.fighting && Math.abs(this.local.x) > 2.9 && (this.along <= 0 && walk < 0 || this.along >= WAY && walk > 0)) { this.local = null; this.pos.y = floorAt(this.pos.x) ?? this.pos.y; }
    } else {
      const x = this.pos.x + walk * WALK * dt, y = floorAt(x);
      if (y !== null) this.pos = { x, y, z: 0 };
      else if (dist(this.pos, this.car) < 2) this.local = { x: this.pos.x - this.car.x, y: 0, z: 0 };
    }
    visit.tick(this.facts(dt));
    // (told only while it is calm: out of a fight he comes back to where he stood before it. On the car the car is told)
    if (!this.fighting) visit.stands(this.street, this.pos, this.shape(), this.local && { id: 'car', at: { ...this.local }, along: this.along });
    else if (visit.spot.ride) visit.spot.ride.along = this.along;
    this.keeper.tick(dt);
  }
  /** what he would do next by himself */
  auto(dt: number, option: string): void {
    const now = this.visit.quests.tracked();
    if (!now) { this.tick(dt); return; }
    const { quest, step } = now, g = step.goal, to = g.do === 'ride' || g.do === 'beat' ? (this.local ? null : FROM) : PLACES[g.at as string];
    if (to && Math.abs(to.x - this.pos.x) <= 1.5) {
      if (g.do === 'choose') this.visit.quests.choose(quest.id, step.id, option); else this.visit.quests.did(quest.id, step.id);
      if (g.do !== 'ride') { this.tick(dt); return; }
    }
    this.tick(dt, g.do === 'ride' ? 1 : to ? Math.sign(to.x - this.pos.x) : 0);
  }
}
