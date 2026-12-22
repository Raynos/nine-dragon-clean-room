// Doors with a cut hat on them (row K17). In the middle of a street fight one opens for him: somebody pulls him in and shuts it after
// him, puts something hot in his hand, and lets him out somewhere useful, behind their backs or a floor up.
//
//   const doors = new HatDoors(fight, DOORS, { cut: () => true, danger: () => chase.on_ });
//   doors.tick(dt, makes);        once a tick, before the fight's own; `makes`: which way he pushes, or null
//   doors.holds                   he is in there: his hands do nothing, and the page looks after the picture
//
// It touches the fight only from outside: `gape` (they stare at the shut door), `shield` (nobody begins a blow) and his health. The
// door is solid all the time and he is carried through it, so nobody can come after him and nothing can be shot in.
import data from '../../story/hats.json';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';

type Key = keyof typeof data.guesses;
/** the first numbers, all of them guesses: story/hats.json */
export const N = Object.fromEntries(Object.entries(data.guesses).map(([k, v]) => [k, v[0]])) as Readonly<Record<Key, number>>;
export type On = 'call' | 'tea' | 'spent';
export const SAYS = data.says as readonly { on: On; who: string; of?: string; text: string }[];

/** where he comes out: on the ground before a door, and which way that looks (sin, cos) */
export interface Outlet { id: string; at: Vec; out: number }
/** the same for where he goes in; `room`: where he stands while they shut it; `to`: where it lets him out */
export interface HatDoor extends Outlet { room: Vec; to: readonly Outlet[] }
export interface Struck { readonly pos: Vec; readonly facing: number; readonly alive: boolean; readonly awake: boolean; gape(at: Vec, secs: number): void }
/** as much of the fight as this needs */
export interface Fray {
  readonly hero: { readonly pos: Vec; readonly facing: number; readonly grounded: boolean; teleport(to: Vec, facing?: number): void };
  readonly fighter: { hp: number; readonly maxHp: number; readonly alive: boolean; readonly act: unknown };
  readonly foes: readonly Struck[]; readonly fighting: boolean; shield: boolean;
}
export type DoorTold = { type: 'call' | 'in' | 'spent'; door: string } | { type: 'tea'; door: string; hp: number } | { type: 'out'; door: string; by: string; behind: number };
export interface DoorOptions { /** is there a cut hat on it today? */ cut?: (id: string) => boolean; /** anything else than a fight that is reason enough: guards after him */ danger?: () => boolean }
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), mix = (a: number, b: number, k: number): number => a + (b - a) * k;

export class HatDoors {
  /** he is behind one of them */
  inside: { door: HatDoor; t: number; from: Vec; tea: boolean } | null = null;
  /** what is being said, and by whom */
  line: { who: string; text: string; at: Vec } | null = null;
  private lineT = 0; private calm = 0; private means = 0; private after = 0; private mine = false;
  private readonly spent = new Set<string>(); private readonly called = new Set<string>(); private readonly turns = new Map<On, number>(); private readonly ears: ((e: DoorTold) => void)[] = [];
  private readonly wide = new Map<string, number>();
  constructor(private readonly fight: Fray, readonly doors: readonly HatDoor[], private readonly o: DoorOptions = {}) {}

  on(f: (e: DoorTold) => void): this { this.ears.push(f); return this; }
  private tell(e: DoorTold): void { for (const f of this.ears) f(e); }
  get holds(): boolean { return !!this.inside; }
  /** he is in a fight, or somebody is after him */
  get danger(): boolean { return this.fight.fighting || !!this.o.danger?.(); }
  /** it would open for him now */
  good(d: HatDoor): boolean { return (this.o.cut?.(d.id) ?? true) && !this.spent.has(d.id); }
  /** how far a door stands open, for whoever draws it: 0 shut, 1 wide open. Outlets too */
  open(id: string): number { return this.wide.get(id) ?? 0; }

  tick(dt: number, makes: { x: number; z: number } | null): void {
    const { fight } = this, { hero } = fight; this.calm = this.danger || this.inside ? 0 : this.calm + dt; if (this.calm > N.again) { this.spent.clear(); this.called.clear(); }
    if (this.line && (this.lineT -= dt) <= 0) this.line = null;
    this.guard(dt); const near = this.inside ? null : this.nearest();
    for (const d of this.doors) this.swing(d.id, this.inside?.door === d ? (this.inside.t < N.steps * 0.7 ? 1 : 0) : d === near && this.good(d) ? 0.22 : 0, dt);
    for (const o of this.doors.flatMap((d) => d.to)) if (!this.doors.some((d) => d.id === o.id)) this.swing(o.id, this.left?.id === o.id ? 1 : 0, dt);
    if (this.left && (this.leftT -= dt) <= 0) this.left = null;
    if (this.inside) { this.within(dt, this.inside); return; }
    if (!near || !fight.fighter.alive) { this.means = 0; return; }
    const d = flat(hero.pos, near.at);
    if (this.good(near) && d < N.calls && !this.called.has(near.id)) { this.called.add(near.id); this.say('call', near); this.tell({ type: 'call', door: near.id }); }
    // (he makes for it: towards the door, not along the wall)
    const push = makes ? Math.hypot(makes.x, makes.z) : 0, to = { x: near.room.x - hero.pos.x, z: near.room.z - hero.pos.z }, far = Math.hypot(to.x, to.z) || 1;
    this.means = makes && push > 0.3 && d < N.takes && hero.grounded && (makes.x * to.x + makes.z * to.z) / push / far > 0.6 ? this.means + dt : 0;
    if (this.means < N.means) return;
    if (!this.good(near)) { if (!this.line) { this.say('spent', near); this.tell({ type: 'spent', door: near.id }); } return; }
    this.means = 0; this.spent.add(near.id); this.inside = { door: near, t: 0, from: { ...hero.pos }, tea: false }; this.shut(true); this.stare(near, N.rests); this.tell({ type: 'in', door: near.id });
  }

  /** he fell, or the page puts him somewhere: nobody is in there any more, and every door is as it was */
  clear(): void { this.inside = null; this.left = null; this.line = null; this.spent.clear(); this.called.clear(); this.means = this.after = 0; this.shut(false); }

  private left: Outlet | null = null; private leftT = 0;
  private within(dt: number, i: NonNullable<HatDoors['inside']>): void {
    const { fight } = this, { hero, fighter } = fight, d = i.door; i.t += dt;
    const k = Math.min(1, i.t / N.steps), s = k * k * (3 - 2 * k); hero.teleport({ x: mix(i.from.x, d.room.x, s), y: mix(i.from.y, d.room.y, s), z: mix(i.from.z, d.room.z, s) }, k < 1 ? d.out + Math.PI : d.out);
    if (!i.tea && i.t > N.steps + N.tea) { i.tea = true; const was = fighter.hp; fighter.hp = Math.min(fighter.maxHp, fighter.hp + fighter.maxHp * N.heals); this.say('tea', d); this.tell({ type: 'tea', door: d.id, hp: fighter.hp - was }); }
    if (i.t < N.rests) return;
    const out = this.outlet(d); if (out.near < N.clear && i.t < N.rests + N.waits) { this.stare(d, 0.5); return; }
    this.inside = null; hero.teleport(out.to.at, out.to.out); this.after = N.safe; this.stare(d, N.fooled); this.left = out.to; this.leftT = 0.8; this.tell({ type: 'out', door: d.id, by: out.to.id, behind: out.behind });
  }

  /** The most useful way out: nobody close to it, and as many of them as can be with their backs to it. They look at the door he went in by */
  outlet(d: HatDoor): { to: Outlet; near: number; behind: number } {
    const foes = this.fight.foes.filter((f) => f.alive && f.awake), seen = d.to.map((to) => {
      let near = Infinity, behind = 0;
      for (const f of foes) { if (Math.abs(f.pos.y - to.at.y) < 2) near = Math.min(near, flat(f.pos, to.at)); if (Math.abs(angDiff(f.facing, Math.atan2(to.at.x - f.pos.x, to.at.z - f.pos.z))) > 1.75) behind++; }
      return { to, near, behind };
    });
    return seen.sort((a, b) => Number(b.near >= N.clear) - Number(a.near >= N.clear) || b.behind - a.behind || b.near - a.near)[0];
  }

  private nearest(): HatDoor | null {
    if (!this.danger) return null; const p = this.fight.hero.pos; let best: HatDoor | null = null, most: number = N.sees;
    for (const d of this.doors) { if (Math.abs(d.at.y - p.y) > 2 || !(this.o.cut?.(d.id) ?? true)) continue; const far = flat(d.at, p); if (far < most) { most = far; best = d; } } return best;
  }
  /** nobody begins a blow: while he is in there and for a moment after, or until he strikes himself. A scene that holds the shield keeps it */
  private guard(dt: number): void { if (this.inside || !this.mine) return; if ((this.after -= dt) <= 0 || this.fight.fighter.act) this.shut(false); }
  private shut(on: boolean): void { if (on && !this.fight.shield) this.fight.shield = this.mine = true; else if (!on && this.mine) this.fight.shield = this.mine = false; }
  private stare(d: HatDoor, secs: number): void { for (const f of this.fight.foes) if (f.alive && f.awake) f.gape({ x: d.at.x, y: d.at.y + 1.4, z: d.at.z }, secs); }
  private swing(id: string, to: number, dt: number): void { const was = this.open(id), step = dt * 5; this.wide.set(id, Math.abs(to - was) <= step ? to : was + Math.sign(to - was) * step); }
  private say(on: On, d: HatDoor): void {
    const own = SAYS.filter((s) => s.on === on && s.of === d.id), all = own.length ? own : SAYS.filter((s) => s.on === on && !s.of), k = this.turns.get(on) ?? 0; this.turns.set(on, k + 1);
    const { who, text } = all[k % all.length]; this.line = { who, text, at: d.at }; this.lineT = 1.4 + text.length * 0.045;
  }
}
