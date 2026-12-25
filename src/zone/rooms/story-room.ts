// A room that belongs to a story: a home or a kitchen in which people move, walls open and somebody may fight. It lies inside one house of the city, by the rules of
// the city's rooms (card.ts, src/zone/open/rooms.ts): while he is in it that house is out of his way, the city isn't drawn, the four spare lamps burn and no gang wakes.
// The district draws what is in it, the story moves it. It is made once, hidden, and is there as soon as he comes in.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { type BoxCol, G_WORLD, groups } from '../../core/physics';
import type { Shape, V3 } from '../../look/parts/shape';
import { indoors } from '../city/now';
import type { InRoom } from '../../mmo/state';
import type { Zone } from '../open';
import type { Props } from '../stories/props';
import { type Bulb, comesIn, holds, hull, into, type Piece, placeIn, type RoomCard, type Side } from './card';
import { RoomLens } from './lens';
import { alone, before, behind, draws, shadeOf, sideOf, SIDES, solids, thing } from './shell';

/** what stands in his way: from x0 to x1, y1 high from its floor, or from y0 */
export type Block = readonly [x0: number, x1: number, y1: number, z0: number, z1: number, y0?: number];
export interface Home {
  card: RoomCard; blocks: readonly Block[];
  /** drawn with that wall, or always; `alone`: the wall itself as well, for there is a hole in it */ own: Readonly<Partial<Record<Side | 'middle', (s: Shape) => void>>>; alone?: readonly Side[];
  /** the spot in it where he goes out, if that isn't at the middle of its door side */ way?: readonly [x: number, z: number];
  /** where he stands outside when he has left it */ outside: { readonly at: Vec; readonly facing: number };
}
export class StoryRoom {
  /** he is on his way in or out */ busy = false; readonly all = new THREE.Group();
  private readonly sides = new Map<Side | 'middle', THREE.Object3D>(); private readonly stands: (readonly [Piece, Side | null, THREE.Object3D])[] = []; private readonly black: THREE.Mesh; private readonly lens: RoomLens;
  /** for the arrow: out by its door first (zone/open/road.ts) */ private readonly within: InRoom;
  private body: RAPIER.RigidBody | null = null; private readonly off = new Set<number>(); private wait = 0; private was: ((at: Vec) => boolean) | null = null; private readonly quiet = (): boolean => true;
  constructor(private readonly o: Zone, private readonly props: Props, readonly home: Home, private readonly dressed: (on: boolean) => void) {
    const { card } = home, at = placeIn(card, 0, 0), { all } = this; this.lens = new RoomLens(o.game.cam); const [x, z] = home.way ?? [0, card.size[1] / 2 - 0.3]; this.within = { door: placeIn(card, x, z), holds: (p) => holds(card, p, 0.5) }; all.position.set(at.x, at.y, at.z); all.rotation.y = card.door.out; all.visible = false; props.group.add(all);
    for (const side of ['middle', ...SIDES] as const) this.sides.set(side, this.put((s) => { if (!home.alone?.includes(side as Side)) draws(card, s, side, 0); home.own[side]?.(s); }));
    // (what stands on its floor is drawn piece by piece, so that it can go out of the lens's way)
    card.pieces.forEach((p, i) => { if (alone(p)) this.stands.push([p, sideOf(card, p), this.put((s) => { thing(card, s, i); })]); });
    const m = hull(card); this.black = new THREE.Mesh(new THREE.BoxGeometry((m.hx + 6) * 2, (m.hy + 6) * 2, (m.hz + 6) * 2), new THREE.MeshBasicNodeMaterial({ color: 0, side: THREE.BackSide, fog: false })); this.black.name = `round ${card.id}`; all.add(this.black);
  }
  /** a thing of its own in it, in the room's metres. `to`: it goes with that wall */
  put(draw: (s: Shape) => void, [x, y, z]: V3 = [0, 0, 0], to?: Side | 'middle'): THREE.Group { const g = this.props.add(draw, { x, y, z }); g.visible = true; g.traverse((q) => { q.castShadow = false; }); ((to && this.sides.get(to)) ?? this.all).add(g); return g; }
  spot(x: number, z: number, up = 0): Vec { return placeIn(this.home.card, x, z, up); }
  /** the lamps that burn in it from now on, four at most; those of its card until somebody says so */
  burns(all: readonly Bulb[]): void { this.lamps = all; if (this.on) this.lights(); }
  private lamps: readonly Bulb[] | null = null;
  private lights(): void { const { card } = this.home; indoors((this.lamps ?? card.lamps).map((l) => { const q = this.spot(l.at[0], l.at[2], l.at[1]); return { at: [q.x, q.y, q.z] as const, colour: l.colour, power: l.power, shade: shadeOf(card, l) }; })); }
  /** which way in the city that is, for a way in here (0 looks to the door) */ way(f: number): number { return f + this.home.card.door.out; }
  /** its ground, for whoever finds his way in it */
  get ground(): { min: Vec; max: Vec } { const [w, d] = this.home.card.size, all = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => this.spot(a! * w / 2, b! * d / 2)), { y } = all[0]!, xs = all.map((p) => p.x), zs = all.map((p) => p.z); return { min: { x: Math.min(...xs), y: y - .3, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: y + 1.8, z: Math.max(...zs) } }; }
  walls(): BoxCol[] { const { card, blocks } = this.home, { out } = card.door, rot = { x: 0, y: Math.sin(out / 2), z: 0, w: Math.cos(out / 2) }; return [...solids(card), ...blocks.map(([x0, x1, y1, z0, z1, y0 = 0]): BoxCol => ({ ...this.spot((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot }))]; }
  get on(): boolean { return this.body !== null; }
  enters(then?: () => void): void { const { card } = this.home; this.under(() => { this.sets(true); this.o.game.put(comesIn(card)); this.o.visit.goesIn(this.home.outside); /* (at once: under the dark the lens would look for a freer way round) */ this.lens.update(0, { card, him: this.o.game.hero.pos }); }, then); }
  leaves(then?: () => void): void { this.under(() => { this.sets(false); this.o.game.put(this.home.outside); }, then); }
  private under(work: () => void, then?: () => void): void { if (this.busy) return; this.busy = true; void (this.o.covered?.(work) ?? Promise.resolve(work())).finally(() => { this.busy = false; then?.(); }); }
  /** What of the city is solid in here is off. Asked again and again, for a cell may come in anew: a handle is good for this moment only */
  private clears(): void {
    const { world } = this.o.fight.phys, m = hull(this.home.card), found: RAPIER.Collider[] = [];
    world.intersectionsWithShape({ x: m.x, y: m.y, z: m.z }, m.rot!, new RAPIER.Cuboid(m.hx, m.hy, m.hz), (c) => { if (c.parent()?.isFixed()) found.push(c); return true; }, undefined, groups(0xffff, G_WORLD));
    for (const c of found) { c.setEnabled(false); this.off.add(c.handle); }
  }
  private sets(on: boolean): void {
    if (on === this.on) return; const { phys, dens } = this.o.fight, { world } = phys, { card } = this.home;
    if (on) {
      this.body = phys.platform(this.walls()); phys.movePlatform(this.body, 0, 0, 0); this.clears(); /* (or he would stand on nothing for a tick) */ phys.step();
      this.lights(); this.was = dens.quiet; dens.quiet = this.quiet;
    } else {
      for (const h of this.off) { const c = world.getCollider(h); if (c?.isValid()) c.setEnabled(true); } this.off.clear(); world.removeRigidBody(this.body!); phys.platforms.delete(this.body!); this.body = null;
      indoors(null); if (dens.quiet === this.quiet) dens.quiet = this.was; this.lens.update(0, null);
    }
    const { mmo } = this.o; if (on) mmo.within = this.within; else if (mmo.within === this.within) mmo.within = null;
    this.all.visible = on; this.dressed(on);
  }
  /** (he fell and stood up elsewhere, or a journey has taken him) */
  tick(dt: number): void { if (!this.on) return; const { card } = this.home, him = this.o.game.hero.pos, there = holds(card, him, .6); if (!this.busy && !there) { this.sets(false); return; } if ((this.wait -= dt) <= 0) { this.wait = .5; this.clears(); } this.lens.update(dt, there ? { card, him } : null); }
  /** how near the lens stands to him in here */
  get shot(): { readonly boom: number; readonly rise: number } | undefined { return this.on ? this.lens.shot(this.o.game.camera.aspect) : undefined; }
  /** a wall the lens stands behind isn't drawn, nor a thing that is in its face or between it and him */
  draw(): void {
    if (!this.on) return; const { card } = this.home, { camera, hero: { pos } } = this.o.game, hide = behind(card, camera.position), eye = into(card, camera.position), him = into(card, { x: pos.x, y: pos.y + 1.1, z: pos.z }); for (const [side, g] of this.sides) g.visible = side === 'middle' || !hide.has(side);
    for (const [p, side, g] of this.stands) g.visible = !(side && hide.has(side)) && !before(p, eye, him);
  }
  stop(): void { this.sets(false); this.black.geometry.dispose(); (this.black.material as THREE.Material).dispose(); }
}
