// A closed place with lamps of its own, under the ground or behind a door: solid and drawn only while he is in it (src/zone/stories/inside.ts), in metres of its own (AtDoor), and with
// people and things of its own, which stand still while he is out. Mission 11's black road and the drains under it are two of these; whoever else plays in the drains makes one too.
//
//   const under = new Closed(t, city, { id, door, marks, builds, holds, air });   await under.readies(); await under.goes('start');   under.tick(dt) each tick;   under.stop()
import type { Extra, Game, Mark } from '../../pages/one/types';
import type { BoxCol } from '../core/physics';
import type { Solid } from '../core/place';
import type { Vec } from '../core/hook';
import { GridNav } from '../foes/nav';
import { Set4 } from '../look/hall/build';
import type { Shape } from '../look/hall/paints';
import type { V3 } from '../look/parts/shape';
import { AtDoor, type Doorway } from '../one/m3/where';
import { Inside, type Lamp } from '../zone/stories/inside';
import type { Tools } from '../zone/stories/story';
import type * as THREE from 'three/webgpu';

/** a lamp that is carried, or comes and goes: in the place's own metres */
export interface Glow { at: Vec; colour: readonly [number, number, number]; power: number }
interface Bulb { at: V3; colour: readonly [number, number, number]; power: number }
export interface ClosedOf {
  id: string; door: Doorway; marks: Readonly<Record<string, Mark>>;
  /** draws it, and says what else hangs in it */ builds(s: Set4): readonly THREE.Object3D[];
  /** that point, in its own metres, is in it */ holds(p: Vec): boolean;
  /** what falls on everything in there, however far the lamps are */ air(): { sky: readonly [number, number, number]; ground: readonly [number, number, number] };
  /** he has come in, or gone */ turned?(on: boolean): void;
}
/** four burn in a closed room at once (zone/city/indoors.ts); each comes and goes softly, for they change as he walks */
const MANY = 4, SOFT = 2.6, STRONG = 1.5;
/** by the game of the place: for its beats */ const all = new WeakMap<object, Closed>();
export const closedOf = (game: object): Closed => { const c = all.get(game); if (!c) throw new Error('this game is played in no closed place'); return c; };

export class Closed {
  readonly at: AtDoor; readonly room: Inside; /** whoever is in it: ticked and drawn while he is */ readonly extras = new Set<Extra>();
  /** the lamps that are carried, or come and go. They burn before all others */ readonly glows: (() => Glow | null)[] = [];
  private readonly bulbs: Bulb[] = []; private readonly slots: { of: Bulb | null; k: number }[] = Array.from({ length: MANY }, () => ({ of: null, k: 0 })); private last = 0; private readonly set: Set4; private readonly undo: () => void;
  constructor(private readonly t: Tools, /** the page's game, with the mission's own names */ readonly city: Game, private readonly of: ClosedOf) {
    const { door } = of, /* (turned by a quarter, a box is as long as it was wide) */ side = Math.abs(Math.sin(door.out)) > 0.5, at = (this.at = new AtDoor(city, door, of.marks, { id: of.id, extras: this.extras } as never)); all.set(at.game, this); let set!: Set4, things: readonly THREE.Object3D[] = [];
    const shell = t.props.add((shape: Shape) => { set = new Set4(shape); things = of.builds(set); /* (its lamps are the room's, and none of the city's list) */ for (const l of shape.lamps.splice(0)) this.bulbs.push({ at: l.at, colour: l.colour, power: l.power }); }, door.at, door.out); this.set = set; if (things.length) at.group.add(...things); at.group.visible = false; shell.visible = false;
    this.room = new Inside(t, { sunless: true, shows: [shell, at.group], solids: () => set.solids.map((b): BoxCol => ({ ...b, ...door.to(b.x, b.y, b.z), ...(side ? { hx: b.hz, hz: b.hx } : {}) })), holds: (p) => of.holds(door.from(p)), burns: () => this.lights(), lamp: () => ({ at: city.hero.pos, power: 0, reach: 1 }), air: () => of.air(), turned: (on) => { of.turned?.(on); /* (what lies over the picture goes with it) */ for (const e of this.extras) e.sleeps?.(!on); } });
    const seen: Extra = { tick: (dt) => { if (this.room.on) for (const e of [...this.extras]) e.tick?.(dt); }, draw: (dt) => { at.follow(); if (this.room.on) for (const e of [...this.extras]) e.draw?.(dt); }, stop() {} }; city.extras.add(seen); this.undo = () => { city.extras.delete(seen); };
  }
  get door(): Doorway { return this.of.door; }
  /** of that size, in the city */ get solids(): readonly Solid[] { return this.set.solids; }
  readies(): Promise<void> { return this.t.props.readies(); }
  /** in there, at that mark, under the dark */
  goes(to: string): Promise<void> { const { door, marks } = this.of, m = marks[to]!; return new Promise((yes) => { this.room.moves({ at: door.to(m.at.x, m.at.y, m.at.z), facing: m.facing + door.out }, yes); }); }
  /** The ways on its floors between two corners of its own: the city's know nothing of them, and whoever has no floor under him counts as lost there, and goes */
  ways(a: Vec, b: Vec): GridNav { const { phys } = this.city.fight, p = this.door.to(a.x, a.y, a.z), q = this.door.to(b.x, b.y, b.z); phys.refreshQueries(); return new GridNav(phys, { min: { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), z: Math.min(p.z, q.z) }, max: { x: Math.max(p.x, q.x), y: Math.max(p.y, q.y), z: Math.max(p.z, q.z) } }); }
  private lights(): Lamp[] {
    const { door, slots } = this, now = performance.now() / 1000, dt = Math.min(0.1, now - this.last); this.last = now; const e = this.city.camera.position, q = door.from(e), own = this.glows.map((g) => g()).filter((g): g is Glow => !!g), room = MANY - own.length, far = (b: Bulb): number => Math.hypot(b.at[0] - q.x, b.at[1] - q.y, b.at[2] - q.z), near = [...this.bulbs].sort((a, b) => far(a) - far(b)).slice(0, room);
    for (const s of slots) { const stays = !!s.of && near.includes(s.of); s.k = Math.max(0, Math.min(1, s.k + (stays ? dt : -dt) * SOFT)); if (!stays && s.k === 0) s.of = near.find((b) => !slots.some((o) => o.of === b)) ?? null; }
    const put = (x: number, y: number, z: number, colour: readonly [number, number, number], power: number): Lamp => { const p = door.to(x, y, z); return { at: [p.x, p.y, p.z], colour, power }; };
    // (the first one is what tells whether anybody is in the room at all: it is the one nearest the lens. Where none burns, a dark one stands beside him)
    const lit = [...own.map((g) => put(g.at.x, g.at.y, g.at.z, g.colour, g.power)), ...slots.filter((s) => s.of && s.k > 0).slice(0, room).map((s) => put(...s.of!.at, s.of!.colour, s.of!.power * STRONG * s.k))], off = (l: Lamp): number => Math.hypot(l.at[0] - e.x, l.at[1] - e.y, l.at[2] - e.z); lit.sort((a, b) => off(a) - off(b));
    if (!lit[0] || off(lit[0]) > 11) lit.unshift({ at: [e.x, e.y, e.z], colour: [0, 0, 0], power: 0 }); return lit.slice(0, MANY);
  }
  stop(): void { this.room.stop(); for (const e of this.extras) e.stop(); this.extras.clear(); this.undo(); this.at.stop(); }
}
