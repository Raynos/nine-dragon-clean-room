// A closed place of mission 19 in the free air of the city: walls, what moves in them, and lamps, of which the four nearest to the lens burn (src/zone/stories/inside.ts). It is
// solid and drawn only while he is in it, so several may lie in the same air.
//
//   const gate = new Closed(t, city, { id, at: VALVES_AT, marks, builds, movers, holds, air });
//   await gate.readies();  await gate.goes('start');  gate.at.tells(beat)(cue(gate.at.game));  await gate.leaves({ at, facing });     gate.draw() each picture, gate.stop() with the story
import type * as THREE from 'three/webgpu';
import type { Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { Set4 } from '../../look/hall/build';
import type { Shape } from '../../look/hall/paints';
import type { V3 } from '../../look/parts/shape';
import { Inside, type InsideOf, type Lamp } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor, type Doorway } from '../m3/where';

export interface Mover { draw: (l: Shape) => void; /** where it is now, in the place's metres */ at(o: THREE.Matrix4): void }
export interface ClosedOf {
  id: string; at: Doorway; marks: Readonly<Record<string, Mark>>; /** draws the place; what comes back hangs in it by itself */ builds(s: Set4): readonly THREE.Object3D[]; movers?: readonly Mover[];
  /** that point, in its own metres, is in it */ holds(q: Vec): boolean; air?: InsideOf['air']; /** its lamps, against what they are drawn with */ burns: number; /** its people, before he is there */ folk?(game: Game): void; turned?(on: boolean): void;
}
/** Its boxes in the city. A place may stand at a quarter turn, and a box lies along the city's axes: its two sides change places then */
export const placed = (solids: readonly BoxCol[], door: Doorway): BoxCol[] => { const side = Math.abs(Math.sin(door.out)) > 0.5; return solids.map((b) => ({ ...b, ...door.to(b.x, b.y, b.z), ...(side ? { hx: b.hz, hz: b.hx } : {}) })); };
export class Closed {
  readonly at: AtDoor; readonly room: Inside; private readonly bulbs: Lamp[] = []; private readonly moving: { at(o: THREE.Matrix4): void; mesh: THREE.Object3D }[]; private made: Promise<void> | null = null;
  constructor(private readonly t: Tools, private readonly city: Game, private readonly of: ClosedOf) {
    const { at: door } = of, { props } = t; let set!: Set4, things: readonly THREE.Object3D[] = []; this.at = new AtDoor(city, door, of.marks, { id: of.id });
    const place = ([x, y, z]: V3): [number, number, number] => { const p = door.to(x, y, z); return [p.x, p.y, p.z]; }, shell = props.add((s) => {
      set = new Set4(s); const lamp = set.lamp.bind(set); set.lamp = (at, colour, power, reach) => { this.bulbs.push({ at: place([at[0], at[1] - 0.18, at[2]]), colour, power: power * of.burns }); lamp(at, colour, power, reach); }; things = of.builds(set);
    }, door.at, door.out);
    this.moving = (of.movers ?? []).map(({ draw, at }) => { const g = props.add(draw, door.at, door.out), mesh = g.children[0]!; mesh.matrixAutoUpdate = false; return { at, mesh }; }); this.at.group.visible = false; if (things.length) this.at.group.add(...things);
    this.room = new Inside(t, {
      sunless: true, shows: [shell, this.at.group, ...this.moving.map((x) => x.mesh.parent!)], solids: () => placed(set.solids, door), burns: () => this.burns(), lamp: () => ({ at: city.hero.pos, power: 0, reach: 1 }),
      holds: (p) => of.holds(door.from(p)), ...(of.air ? { air: of.air } : {}), ...(of.turned ? { turned: (on: boolean) => { of.turned!(on); } } : {}),
    });
  }
  private burns(): Lamp[] { const { position: e } = this.city.camera, far = ({ at }: Lamp): number => Math.hypot(at[0] - e.x, at[1] - e.y, at[2] - e.z); return [...this.bulbs].sort((a, b) => far(a) - far(b)).slice(0, 4); }
  draw(): void { this.at.follow(); if (this.room.on) for (const { at, mesh } of this.moving) { at(mesh.matrix); mesh.matrixWorldNeedsUpdate = true; } }
  /** its people and its shaders, before he is there */
  readies(): Promise<void> { return (this.made ??= (async () => { this.of.folk?.(this.at.game); await this.t.props.makes(this.at.group); })()); }
  goes(to: string): Promise<void> { const { door, marks } = this.at, k = marks[to]!; return new Promise((yes) => { this.room.moves({ at: door.to(k.at.x, k.at.y, k.at.z), facing: k.facing + door.out }, yes); }); }
  leaves(to: { at: Vec; facing: number }): Promise<void> { return new Promise((yes) => { this.room.leaves(to, yes); }); }
  stop(): void { this.room.stop(); this.at.stop(); }
}
