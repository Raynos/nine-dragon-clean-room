// A place of the mission's own that the city has no ground for: the temple's walled yard, and the roofs over it. Drawn and solid only while he is in it (zone/stories/inside.ts), in
// metres of its own. No light is added to the city for it: a lamp more, and every shader is written again. The room's list has four; what burns brightest goes first, then the nearest.
import * as THREE from 'three/webgpu';
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { GridNav } from '../../foes/nav';
import { Set4 } from '../../look/hall/build';
import { boardAtlas, boardMaterial, boardMesh } from '../../look/parts/boards';
import type { Lamp as Lit, Shape } from '../../look/parts/shape';
import { weather, type Weather } from '../../look/scans/material';
import type { Wear } from '../../../pages/one/stage';
import type { Air } from '../../zone/city/indoors';
import { Inside, type Lamp } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor, type Doorway } from '../m3/where';

/** a light that is turned up and down by whoever plays there, as a point light would be */
export class Glow extends THREE.Object3D { intensity = 0; constructor(name: string, readonly colour: readonly [number, number, number]) { super(); this.name = name; } }
export interface Built { /** its things, in its own metres */ things: THREE.Object3D[]; /** and those whose shaders know the city's metres: they are made with `out` */ city?: THREE.Object3D[]; lamps: readonly Lit[]; draw?(dt: number): void }
export interface ClosedOf { id: string; door: Doorway; /** in the city: the street it belongs to (InsideOf.told) */ told?: Vec; marks: Readonly<Record<string, Mark>>; /** `out`: a point of it in the city */ build(s: Set4, out: (x: number, y: number, z: number) => [number, number, number]): Built; box: { min: Vec; max: Vec }; /** where those who fight in there walk: the city knows no floor there */ ways: { min: Vec; max: Vec }; /** what falls from over it on everything, and its sun */ air: Air; /** the sky over it: at the horizon where the sun is, away from it, and overhead */ sky?: readonly (readonly [number, number, number])[]; /** how strong its lamps are against those of a place that has the page to itself */ lit?: number }

const MANY = 4;
/** a sky for whoever looks over a wall: the city's own isn't drawn while he is in there */
function dome([warm, cold, top]: readonly (readonly [number, number, number])[], sun: readonly [number, number, number]): THREE.Mesh {
  const g = new THREE.SphereGeometry(170, 32, 16), p = g.getAttribute('position'), c: number[] = [], w = Math.hypot(sun[0], sun[2]) || 1;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 170, y = p.getY(i) / 170, z = p.getZ(i) / 170, k = Math.max(0, (x * sun[0] + z * sun[2]) / w) ** 2, u = Math.min(1, Math.max(0, y) * 1.7) ** 0.7; for (let j = 0; j < 3; j++) { const low = cold![j]! + (warm![j]! - cold![j]!) * k; c.push(low + (top![j]! - low) * u); } }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.name = 'the sky over it'; m.renderOrder = -1; return m;
}
export class Closed {
  readonly at: AtDoor; readonly room: Inside; private readonly draws: ((dt: number) => void) | undefined;
  private readonly game: Tools['o']['game'];
  constructor(t: Tools, private readonly of: ClosedOf, /** the page's game, with this mission's own names */ own: Tools['o']['game'] = t.o.game) {
    const game = (this.game = own), { door, box: { min, max } } = of; this.at = new AtDoor(game, door, of.marks, { id: of.id }); const { group } = this.at; group.visible = false; let set!: Set4, built!: Built;
    const out = (x: number, y: number, z: number): [number, number, number] => { const p = door.to(x, y, z); return [p.x, p.y, p.z]; }, shell = t.props.add((s: Shape) => { set = new Set4(s); built = of.build(set, out); }, door.at, door.out), floor = t.props.add((s) => { Object.assign(s, set.wet); }, door.at, door.out);
    group.add(...built.things, ...(of.sky ? [dome(of.sky, of.air.sun?.way ? [...Object.values(door.from({ x: door.at.x + of.air.sun.way[0], y: door.at.y + of.air.sun.way[1], z: door.at.z + of.air.sun.way[2] }))] as [number, number, number] : [0, 0, 1])] : [])); const city = built.city ?? []; for (const o of city) { o.visible = false; game.scene.add(o); }
    const { lamps } = built, half = door.out / 2, rot = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, glows: Glow[] = []; group.traverse((o) => { if (o instanceof Glow) glows.push(o); }); this.draws = built.draw; const lit = of.lit ?? 1;
    this.room = new Inside(t, { ...(of.told ? { told: of.told } : {}),
      sunless: true, shows: [group, shell, floor, ...city], air: () => of.air, solids: (): BoxCol[] => set.solids.map((b) => ({ ...b, ...door.to(b.x, b.y, b.z), rot })),
      holds: (p) => { const q = door.from(p); return q.x > min.x - 1 && q.x < max.x + 1 && q.z > min.z - 1 && q.z < max.z + 1 && q.y > min.y - 1 && q.y < max.y; }, lamp: () => ({ at: door.at, power: 0, reach: 1 }),
      burns: () => {
        const eye = door.from(game.camera.position), far = (p: readonly [number, number, number]): number => Math.hypot(p[0] - eye.x, p[1] - eye.y, p[2] - eye.z), on = glows.filter((g) => g.intensity > 0.01).map((g): Lamp => ({ at: out(g.position.x, g.position.y, g.position.z), colour: g.colour, power: g.intensity }));
        /* (the first of them says that he is in here still, so it goes with the lens) */ return [{ at: out(eye.x, eye.y, eye.z), colour: [1, 0.9, 0.75] as const, power: 0 }, ...on, ...[...lamps].sort((a, b) => far(a.at) - far(b.at)).slice(0, Math.max(0, MANY - 1 - on.length)).map((l): Lamp => ({ at: out(...l.at as [number, number, number]), colour: l.colour, power: l.power * lit }))].slice(0, MANY);
      },
    });
    this.takes = () => { for (const o of city) o.removeFromParent(); };
    /* (its signs are set in type as everywhere: without a page there are none) */ const { boards } = set.shape, page = game as unknown as { screen?: { wear?: Wear }; light?: { now?: Weather } }; this.letters = async () => { const wear = page.screen?.wear; if (!boards.length || !wear) return; const atlas = await boardAtlas(boards), m = new THREE.Mesh(boardMesh(boards, atlas), boardMaterial(atlas, wear.dirt.noise, page.light?.now ?? weather())); group.add(m); };
  }
  private readonly takes: () => void; private readonly letters: () => Promise<void>; private made: Promise<void> | null = null;
  /** what takes a while, before he comes */ readies(): Promise<void> { return (this.made ??= this.letters()); }
  private paths: GridNav | null = null;
  /** the ways on its floors: asked for once he is in there */ readonly nav = (): GridNav | null => { if (!this.room.on) return null; if (this.paths) return this.paths; const { game, of, at: { door } } = this, { phys } = game.fight, a = door.to(of.ways.min.x, of.ways.min.y, of.ways.min.z), b = door.to(of.ways.max.x, of.ways.max.y, of.ways.max.z); phys.refreshQueries(); return (this.paths = new GridNav(phys, { min: { x: Math.min(a.x, b.x), y: a.y, z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), y: b.y, z: Math.max(a.z, b.z) } })); };
  /** in there, at that mark, under the dark */
  goes(to: string): Promise<void> { const { at: { door, marks } } = this, m = marks[to]!; return new Promise((yes) => { this.room.moves({ at: door.to(m.at.x, m.at.y, m.at.z), facing: m.facing + door.out }, yes); }); }
  leaves(to: Mark): Promise<void> { return new Promise((yes) => { this.room.leaves(to, yes); }); }
  /** once a picture */
  draw(dt: number): void { this.at.follow(); if (this.room.on) this.draws?.(dt); }
  stop(): void { this.room.stop(); this.takes(); this.at.stop(); }
}
