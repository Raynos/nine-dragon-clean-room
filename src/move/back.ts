// Dying is quick. The picture is black as he hits, and he stands again near where he left the ground, not where he fell.
// Nothing is taken from him: coins, finds, the mission's step and beaten foes are not this file's, and it never asks for them.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { findOpenGround, isOpenGround, onPlatform } from '../core/safe-ground';
import { M } from '../metrics';
import type { Climber } from './climber';
import { fits, type Lip } from './feel-walls';
import { N } from './numbers';
import { menOf, Room } from './room';

interface Spot { at: Vec; facing: number; /** metres of floor all round him before a deadly edge */ room: number }
/** how often a spot is looked at (s), how many are kept, and how far apart (m) */
const EVERY = 0.2, KEEP = 24, APART = 1.2;
const ROOMS = [1.3, 0.6] as const;
const WAYS = Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)] as const);

export class Back {
  /** 0 clear to 1 black: what the page lays over the picture */
  black = 0;
  deaths = 0;
  /** where he last stood on his own feet, and his health then */
  readonly left = { at: { x: 0, y: 0, z: 0 }, hp: 0 };
  /** seconds from the blow to his legs again, last time */
  took = 0;
  onBack: (() => void) | null = null;
  /** where he goes back to when a ride has moved on: the ride, or its next stop (src/move/cars.ts). Null: the ground knows */
  aboard: (() => { at: Vec; facing: number } | null) | null = null;
  /** whose men leave him room when he is back on fixed ground: set by whoever has a fight on it */
  fight: Fight | null = null;
  private readonly room: Room;
  private readonly spots: Spot[] = [];
  /** where his hands last pulled him up to: he can stand there, even if there is no open ground */
  private pulled: Vec | null = null;
  /** he came back hanging, and has found no floor since: the next time it is his last true spot, or he would die there for ever */
  private hung = false;
  private t = 0;
  private dead = -1;
  /** a blade had beaten him before he fell: that stays lost */
  private beaten = false;

  constructor(readonly hero: Climber, private readonly start: () => { at: Vec; facing: number }) { this.room = new Room(hero); this.placed(); }

  /** he was put somewhere on purpose */
  placed(): void {
    this.spots.length = 0; this.pulled = null; this.hung = false;
    this.dead = -1; this.black = 0;
    Object.assign(this.left.at, this.hero.pos); this.left.hp = this.hero.vital.hp;
  }

  /** once a tick of real time, after the hero: `dt` seconds on the player's clock */
  tick(dt: number): void {
    const h = this.hero;
    if (!h.dead) this.room.tick(this.fight);
    if (h.dead) {
      if (this.dead < 0) { this.dead = 0; this.beaten = this.fight?.fighter.down ?? false; this.deaths++; this.black = 1; }
      this.dead += dt;
      if (this.dead >= N.blackTime) this.back();
      return;
    }
    if (this.black > 0) this.black = Math.max(0, this.black - dt / N.fadeTime);
    // (the clock runs in the air too: a ledge he only touches is looked at the moment he is on it)
    this.t -= dt;
    if (h.st === 'mantle' && h.lip?.stand && h.holdsOn !== null && h.lip.collider.parent()?.isFixed() !== false) this.pulled = { ...h.lip.stand };
    if (!h.grounded) return;
    if (h.st === 'move' || h.st === 'dodge') { Object.assign(this.left.at, h.pos); this.left.hp = h.vital.hp; }
    if (this.t > 0 || h.st !== 'move') return;
    this.t = EVERY;
    this.look();
  }

  private look(): void {
    const h = this.hero, p = h.pos, phys = h.place.phys, last = this.spots.at(-1);
    if (last && Math.hypot(last.at.x - p.x, last.at.y - p.y, last.at.z - p.z) < APART && last.room >= ROOMS[0]) return;
    if (!isOpenGround(phys, p.x, p.y, p.z) || onPlatform(phys, p.x, p.y, p.z)) return;
    // (not on an awning: it may not be there when he comes back)
    if (h.catches.softOf(phys.cast(p.x, p.y + 0.3, p.z, 0, -1, 0, 0.8)?.collider)) return;
    const room = ROOMS.find((r) => WAYS.every(([x, z]) => !h.catches.deadly(p.x + x * r, p.y, p.z + z * r))) ?? 0;
    this.hung = false;
    this.spots.push({ at: { ...p }, facing: h.facing, room });
    if (this.spots.length > KEEP) this.spots.shift();
  }

  /** the best of the spots near where he left the ground: with floor all round it, then the latest */
  choose(): { at: Vec; facing: number; lip?: Lip } {
    const away = (s: Spot) => Math.hypot(s.at.x - this.left.at.x, s.at.y - this.left.at.y, s.at.z - this.left.at.z);
    const near = this.spots.filter((s) => away(s) < N.backWithin - 0.5);
    // (and clear of the men: the latest that is, else the one farthest from them)
    const men = menOf(this.fight), far = (s: Spot) => Math.min(N.room, ...men.map((f) => Math.hypot(f.pos.x - s.at.x, (f.pos.y - s.at.y) * 2, f.pos.z - s.at.z)));
    for (const room of [...ROOMS, 0]) { const s = near.filter((o) => o.room >= room).reduceRight<Spot | null>((a, o) => (!a || far(o) > far(a) ? o : a), null); if (s) return s; }
    // none was good enough there: whatever open ground is nearest to it, before any place further off
    const at = this.left.at, phys = this.hero.place.phys;
    // (it looks only a step or two down by itself: a rim may have its floor a storey lower)
    for (const lower of [0, 2.5, 5, 7.5]) {
      const open = findOpenGround(phys, at.x, at.y - lower, at.z, N.backWithin - 0.5, 0, at);
      if (open && Math.hypot(open.x - at.x, open.y - at.y, open.z - at.z) < N.backWithin - 0.5 && !onPlatform(phys, open.x, open.y, open.z)) return { at: open, facing: this.hero.facing };
    }
    const up = this.pulled;
    if (up && Math.hypot(up.x - at.x, up.y - at.y, up.z - at.z) < N.backWithin - 0.5) return { at: up, facing: this.hero.facing };
    const foot = this.footing(at);
    if (foot) return { at: foot, facing: this.hero.facing };
    // only a strip his feet brushed on the way, with nothing to stand on: by his hands
    const lip = this.hung ? null : this.hero.lipNear(at);
    if (lip) return { at: { x: lip.x, y: lip.y, z: lip.z }, facing: this.hero.facing, lip };
    return this.spots.at(-1) ?? this.start();
  }
  /** The nearest place round `at`, where he stood a moment before, with floor under both his feet and room for him: a rim or a
   *  ledge that is too narrow for open ground. Not where only the middle of him has floor, or he would slip and die again */
  private footing(at: Vec): Vec | null {
    const phys = this.hero.place.phys, floor = (x: number, z: number): number | null => { const f = phys.cast(x, at.y + 0.4, z, 0, -1, 0, 0.9); return f && f.t > 1e-3 && f.ny > 0.8 ? at.y + 0.4 - f.t : null; };
    for (let r = 0; r <= 3; r += 0.25) for (const [x, z] of r ? WAYS : WAYS.slice(0, 1)) {
      const to = { x: at.x + x * r, z: at.z + z * r }, y = floor(to.x, to.z);
      if (y === null || !fits(phys, to.x, y + 0.03, to.z) || onPlatform(phys, to.x, y, to.z)) continue;
      if (WAYS.every(([a, b]) => floor(to.x + a * 0.3, to.z + b * 0.3) !== null)) return { x: to.x, y, z: to.z };
    }
    return null;
  }
  /** up again now, near where he last stood (after a blade's blow too): with `hp`, or as much as he had */
  back(health?: number): void {
    const h = this.hero, car = this.aboard?.() ?? null, to: { at: Vec; facing: number; lip?: Lip } = car ?? this.choose(), hp = health ?? Math.max(this.left.hp, N.backHealth * h.vital.max);
    // (whoever strikes him as he lies there does not beat him: the fall has done that already)
    if (this.fight?.fighter.down && h.dead && !this.beaten) this.fight.fighter.revive();
    h.catches.mend();
    if (to.lip) { this.hung = true; h.reviveOn(to.lip, hp); }
    else h.revive({ x: to.at.x, y: to.at.y + M.bodySkin, z: to.at.z }, to.facing, hp);
    this.took = Math.max(0, this.dead);
    this.dead = -1;
    if (!car) this.room.starts();
    this.onBack?.();
  }
}
