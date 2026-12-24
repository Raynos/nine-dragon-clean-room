// Mission 19, the valve hall in the city: a closed place of the story's own behind the Night Market (src/zone/stories/inside.ts), drawn and solid only while he is in
// it. The market has no floor for a hall 26 m wide, so it lies in free air over the drop beside Hum Street, where mission 5 has its switch hall: only one of the two is
// ever there. Its walls are hall.ts, its rules valves.ts.
//
// Metres, y up. He comes from the market, at +z, and looks at the wall, at -z.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { BoxCol } from '../../core/physics';
import type { Vec } from '../../core/hook';
import { GridNav } from '../../foes/nav';
import { Set4 } from '../../look/hall/build';
import type { Paint, Shape } from '../../look/hall/paints';
import type { V3 } from '../../look/parts/shape';
import { Inside, type Lamp } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor, Doorway } from '../m3/where';
import { builds, HALL_MARKS, hallOf, hangs, liesOf, moving, type Lies, type Moves } from './hall';
import { streetsOf } from './last';
import { HALL } from './valves';

export const VALVES_AT = new Doorway({ x: 45, y: 215, z: -85 });
const BURNS = { /** her lamps, against what they are drawn with */ lamps: 1.25, /** what the dials throw into the dark: its colour, how strong */ dials: { colour: [0.2, 1, 0.55] as const, power: 5 } } as const;
const glass = (glow: number, tint: readonly [number, number, number]): Paint => ({ scan: 'plain', tint: [tint[0], tint[1], tint[2]], ...(glow ? { glow } : {}) });

export class ValveRoom {
  readonly at: AtDoor; readonly room: Inside; private readonly lies: Lies; private readonly bulbs: { at: V3; colour: readonly [number, number, number]; power: number }[] = []; private readonly movers: { of: Moves; mesh: THREE.Object3D }[]; private readonly lit: THREE.Object3D; private ways: GridNav | null = null; private made: Promise<void> | null = null; private him = 0;
  constructor(private readonly t: Tools, /** the page's game, with this mission's own names */ private readonly city: Game) {
    const door = VALVES_AT, { props } = t; let set!: Set4; this.at = new AtDoor(city, door, HALL_MARKS, { id: 'valves' });
    const shell = props.add((s: Shape) => { set = new Set4(s); const glows: { at: V3; colour: readonly [number, number, number] }[] = []; set.lamp = (at, colour, power) => { glows.push({ at, colour }); this.bulbs.push({ at: [at[0], at[1] - 0.18, at[2]], colour, power }); }; builds(set); for (const { at: [x, y, z] } of glows) s.box([x - 0.085, y - 0.125, z - 0.085], [x + 0.085, y + 0.125, z + 0.085], glass(0, [0.03, 0.03, 0.03]), { bevel: 0.04 }); }, door.at, door.out);
    // (the glass of her lamps is a thing of its own: it goes out with them)
    this.lit = props.add((s: Shape) => { for (const { at: [x, y, z], colour } of this.bulbs) s.box([x - 0.09, y + 0.05, z - 0.09], [x + 0.09, y + 0.31, z + 0.09], glass(0.75, colour), { bevel: 0.04 }); }, door.at, door.out);
    this.movers = moving().map((of) => { const g = props.add((s: Shape) => { of.draw(s); }, door.at, door.out), mesh = g.children[0]!; mesh.matrixAutoUpdate = false; return { of, mesh }; });
    const world = new THREE.Group(), here = this.at.group; world.visible = here.visible = false; world.name = 'the valve hall: steam and water'; city.scene.add(world); here.add(...hangs());
    this.lies = { city, door, world, dark: false, nav: () => (this.ways ??= this.finds()) }; liesOf.set(this.at.game, this.lies);
    this.room = new Inside(t, {
      sunless: true, shows: [shell, this.lit, here, world, ...this.movers.map((m) => m.mesh.parent!)], solids: () => set.solids.map((b): BoxCol => ({ ...b, ...door.to(b.x, b.y, b.z) })), burns: () => this.burns(), lamp: () => ({ at: city.hero.pos, power: 0, reach: 1 }), turned: () => { this.ways = null; },
      holds: (p) => { const q = door.from(p); return Math.abs(q.x) < HALL.hx + 1 && q.z > HALL.z0 - 1 && q.z < HALL.z1 + 2.2 && q.y > -2 && q.y < HALL.high + 1; },
      air: () => { const a = this.lies.dark ? 0.004 : 0.075; return { sky: [a, a * 1.02, a], ground: [a * 0.7, a * 0.66, a * 0.55] }; },
    });
    this.draws();
  }
  /** Four lamps burn in a closed room at once (city/indoors.ts), and the first of them tells whether anybody is in it: the nearest to the lens. In the dark that one hangs there
   *  with no light, and what the dials throw goes along the wall with him: enough to see one's own hands by, and no man. He shows only where he hides a dial */
  private burns(): Lamp[] {
    const { door } = this.lies, eye = door.from(this.city.camera.position), out = this.lies.dark; this.lit.visible = this.room.on && !out;
    const all = [...this.bulbs].sort((a, b) => Math.hypot(a.at[0] - eye.x, a.at[2] - eye.z) - Math.hypot(b.at[0] - eye.x, b.at[2] - eye.z)).map((b): Lamp => ({ at: this.place(b.at), colour: b.colour, power: out ? 0 : b.power * BURNS.lamps })); if (!out) return all.slice(0, 4);
    const { colour, power } = BURNS.dials, side = (dx: number): Lamp => ({ at: this.place([Math.max(-HALL.hx + 1, Math.min(HALL.hx - 1, this.him + dx)), 1.5, HALL.z0 + 0.8]), colour, power }); return [all[0]!, side(0), side(-6), side(6)];
  }
  private place(at: V3): [number, number, number] { const p = this.lies.door.to(...at); return [p.x, p.y, p.z]; }
  /** the ways on its floor: the city's own know nothing of it, and whoever has no floor under him counts as lost there, and goes */
  private finds(): GridNav {
    const { phys } = this.t.o.fight, { door } = this.lies, a = door.to(-HALL.hx, -0.5, HALL.z0), b = door.to(HALL.hx, 2.5, HALL.z1), lo = (k: 'x' | 'z'): number => Math.min(a[k], b[k]), hi = (k: 'x' | 'z'): number => Math.max(a[k], b[k]); phys.refreshQueries();
    return new GridNav(phys, { min: { x: lo('x'), y: a.y, z: lo('z') }, max: { x: hi('x'), y: b.y, z: hi('z') } });
  }
  private draws(): void { for (const { of, mesh } of this.movers) { of.at(mesh.matrix); mesh.matrixWorldNeedsUpdate = true; } }
  /** once a picture */
  draw(dt: number): void { this.at.follow(); if (!this.room.on) return; this.him += (this.at.game.hero.pos.x - this.him) * Math.min(1, dt * 3); this.draws(); }
  /** she, her streets and the shaders of all that: before he comes in */
  readies(): Promise<void> { return (this.made ??= (async () => { hallOf(this.at.game); streetsOf(this.at.game); await this.t.props.makes(this.at.group); })()); }
  /** in there, at that mark, under the dark */
  goes(to: string): Promise<void> { const { at: { door, marks } } = this, m = marks[to]!; return new Promise((yes) => { this.room.moves({ at: door.to(m.at.x, m.at.y, m.at.z), facing: m.facing + door.out }, yes); }); }
  leaves(to: { at: Vec; facing: number }): Promise<void> { return new Promise((yes) => { this.room.leaves(to, yes); }); }
  stop(): void { this.room.stop(); this.lies.world.removeFromParent(); this.at.stop(); }
}
