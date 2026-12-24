// The wall Yun climbs with him, in the city: a house front on the bare cliff under Station Road, from the roofs of the ledge before Red Door (y 204) up to the
// road's railing (y 250), north of the station. Its rules are the kit's own (src/kit/rooms/climb.ts), its picture is look/kit/climb-wall.ts; here is only where
// it stands, what of it is cut away, and how the rules hear of him: they think in the wall's metres, x along it, z out over the gorge, 0 at its foot.
//   It is there while he climbs, and at no other time. The public stair to Red Door goes down right beside it, to the left: so the front ends at LEFT.
import * as THREE from 'three/webgpu';
import type { Game, Mark } from '../../../pages/one/types';
import type { Wear } from '../../../pages/one/stage';
import type { Anchor, Vec } from '../../core/hook';
import type { BoxCol, Physics } from '../../core/physics';
import type { Solid } from '../../core/place';
import type { Carrier } from '../../kit/carry';
import { rooms } from '../../kit/rooms/climb';
import { goodsMaterial, goodsSheets } from '../../look/green/goods';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet } from '../../look/green/leaf-material';
import { climbWall } from '../../look/kit/climb-wall';
import { boardAtlas, boardMaterial, boardMesh } from '../../look/parts/boards';
import { paneMaterial, paneMesh } from '../../look/parts/panes';
import { type Paint, Shape } from '../../look/parts/shape';
import { can, painted, plain, turned } from '../../look/things/make';
import { scanMaterial, weather, type Weather } from '../../look/scans/material';
import type { HoldFace } from '../../move/catches';
import { lends } from '../../zone/city/now';
import type { Lends } from '../../zone/city/lent';
import { as } from '../../zone/stories/as';
import { AtDoor, Doorway } from '../m3/where';

/** the road's railing there: its middle, and out from it over the gorge (src/districts/station-road/plan.ts, RAILS) */
const RAIL = { x: 147.755, z: -36.58 }, OUT = { x: -.76, z: .65 };
/** m from the wall's foot back to the railing; how high the road lies over the foot */
const DEEP = 10.4, HIGH = 46;
export const FRONT = new Doorway({ x: RAIL.x + OUT.x * DEEP, y: 250.06 - HIGH, z: RAIL.z + OUT.z * DEEP }, Math.atan2(OUT.x, OUT.z));
/** Where it is cut: at the public stair, behind the edge outside the railing, and where the yard on the roofs ends; `RIGHT` is its own other end */
export const LEFT = -4.2, RIGHT = 14, BACK = -10.3, YARD = 5, /** nothing of it stands up over the road */ ROOF = 46.05;
/** the ledges: how high each piece of the wall ends, and where its face stands */
const FACES = [[0, 20, 0], [20, 31, -3], [31, 40, -6], [40, 46, -9]] as const;
const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + .05, z }, facing });
/** in the wall's metres, as the beats call them */
export const MARKS: Readonly<Record<string, Mark>> = { foot: mark(0, 0, 3, Math.PI), first: mark(1.4, 20, -1.2, Math.PI), second: mark(0, 31, -4.4, Math.PI), ledge: mark(-1, 40, -7.4, Math.PI), top: mark(0, 46, -9.7, Math.PI) };

const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, tone: 'wall' });
/** What is solid of it, in its own metres: the kit's, without what is cut away, and a low wall round the yard, for the ledge lies 12 m under it */
export function solids(): Solid[] {
  const all = [...rooms[0]!.built().geo.solids, ...climbWall().solids.map((b): Solid => ({ ...b, tone: 'wall' }))], out: Solid[] = [];
  for (const b of all) {
    const x0 = Math.max(LEFT, b.x - b.hx), x1 = Math.min(RIGHT, b.x + b.hx), z0 = Math.max(BACK, b.z - b.hz), over = b.z - b.hz > 12, z1 = over ? b.z + b.hz : Math.min(YARD, b.z + b.hz), y0 = b.y - b.hy, y1 = Math.min(HIGH, b.y + b.hy);
    if (x1 - x0 > .05 && z1 - z0 > .05 && y1 - y0 > .02) out.push({ ...b, y: (y0 + y1) / 2, hy: (y1 - y0) / 2, x: (x0 + x1) / 2, hx: (x1 - x0) / 2, z: (z0 + z1) / 2, hz: (z1 - z0) / 2 });
  }
  return [...out, block(LEFT, RIGHT, 0, .9, YARD - .2, YARD), block(LEFT, LEFT + .2, 0, .9, 0, YARD), block(RIGHT - .2, RIGHT, 0, .9, 0, YARD)];
}
const ROT = { x: 0, y: Math.sin(FRONT.out / 2), z: 0, w: Math.cos(FRONT.out / 2) };
/** and in the city's */
export const inCity = (all: readonly Solid[]): BoxCol[] => all.map(({ x, y, z, hx, hy, hz }) => ({ ...FRONT.to(x, y, z), hx, hy, hz, rot: ROT }) as BoxCol);
/** what he climbs by, and the iron for his hook, in the city's metres */
export const grips = (): HoldFace[] => rooms[0]!.built().catches!.holds!.map((h) => { const p = FRONT.to(h.x, h.y0, h.z), n = FRONT.dir(h.nx, h.nz); return { ...h, x: p.x, z: p.z, nx: n.x, nz: n.z, y0: p.y, y1: p.y + h.y1 - h.y0 }; });
const irons = (): Anchor[] => rooms[0]!.built().geo.anchors.map((a) => ({ ...a, ...FRONT.to(a.x, a.y, a.z), land: FRONT.to(a.land.x, a.land.y, a.land.z) }));

type Plane = readonly [axis: 0 | 1 | 2, at: number, /** which side stays: 1 what is greater */ keeps: 1 | -1];
const PLANES: readonly Plane[] = [[0, LEFT, 1], [2, BACK, 1], [1, ROOF, -1]];
/** A mesh without what lies on the other side of these planes. Triangles that go through one are cut there */
export function cut(geo: THREE.BufferGeometry, planes: readonly Plane[]): THREE.BufferGeometry {
  const from = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(from.attributes), at = names.map((n) => from.attributes[n] as THREE.BufferAttribute), pos = from.attributes.position as THREE.BufferAttribute, sizes = at.map((a) => a.itemSize), starts = sizes.map((_, i) => sizes.slice(0, i).reduce((s, v) => s + v, 0)), wide = sizes.reduce((s, v) => s + v, 0), P = starts[names.indexOf('position')]!, out: number[] = [];
  const point = (i: number): number[] => at.flatMap((a, k) => Array.from({ length: sizes[k]! }, (_, j) => a.array[i * sizes[k]! + j] as number));
  for (let i = 0; i < pos.count; i += 3) {
    let poly = [point(i), point(i + 1), point(i + 2)];
    for (const [axis, where, keeps] of planes) {
      const far = poly.map((q) => (q[P + axis]! - where) * keeps); if (far.every((f) => f >= 0)) continue; const next: number[][] = [];
      poly.forEach((q, a) => { const b = (a + 1) % poly.length, fa = far[a]!, fb = far[b]!; if (fa >= 0) next.push(q); if (fa >= 0 !== fb >= 0) { const k = fa / (fa - fb); next.push(q.map((v, j) => v + (poly[b]![j]! - v) * k)); } }); poly = next; if (poly.length < 3) break;
    }
    for (let k = 1; k + 1 < poly.length; k++) for (const q of [poly[0]!, poly[k]!, poly[k + 1]!]) for (const v of q) out.push(v);
  }
  const n = out.length / wide, made = new THREE.BufferGeometry();
  at.forEach((a, k) => { const Kind = a.array.constructor as new (n: number) => THREE.TypedArray, whole = !(a.array instanceof Float32Array), all = new Kind(n * sizes[k]!); for (let i = 0; i < n; i++) for (let j = 0; j < sizes[k]!; j++) { const v = out[i * wide + starts[k]! + j]!; all[i * sizes[k]! + j] = whole ? Math.round(v) : v; } made.setAttribute(names[k]!, new THREE.BufferAttribute(all, sizes[k]!, a.normalized)); });
  return made;
}

const PLASTER: Paint = { scan: 'concrete-stained', tint: [.8, .78, .74], grime: .85, wet: .4 }, SLAB: Paint = { scan: 'concrete-plain', tint: [.62, .62, .62], grime: .8, wet: .5 }, TIN: Paint = painted([.1, .12, .11], { wet: .5, grime: .8 }), POLE: Paint = { scan: 'wood-planks', tint: [.62, .5, .3], grime: .7, wet: .3 };
/** Storm lanterns on the yard's low wall and on the edge of every ledge: the wall's own bulbs all hang over and before the two, and their backs, which one looks at the whole way up, stayed black */
const LANTERNS = [[1.7, .9, YARD - .12], [3, 20, -.3], [1.7, 31, -3.3], [.9, 40, -6.3]] as const, FLAME = [1, .7, .38] as const;
function lantern(s: Shape, [x, y, z]: readonly [number, number, number]): void {
  turned(s, [x, y, z], [[.085, 0], [.09, .02], [.09, .07], [.05, .09]], TIN, 10); can(s, [x, y + .17, z], .052, .15, plain([1, .72, .4], { glow: .9 }), 10); turned(s, [x, y + .25, z], [[.075, 0], [.08, .012], [.045, .06], [.02, .09], [0, .092]], TIN, 10);
  for (const a of [0, 1, 2, 3]) { const u = Math.cos(a * Math.PI / 2 + .6) * .066, v = Math.sin(a * Math.PI / 2 + .6) * .066; s.tube([[x + u, y + .06, z + v], [x + u, y + .27, z + v]], .005, TIN, 4); } s.tube([[x - .075, y + .24, z], [x - .05, y + .4, z], [x + .05, y + .4, z], [x + .075, y + .24, z]], .005, TIN, 4);
}
/** what the cut leaves open, and what the front needs here: its end walls, the slab under the yard with a low wall round it, and a builders' scaffold on the roof opposite that carries the upper guard's walkway */
function ends(s: Shape): void {
  for (const [y0, y1, z] of FACES) s.box([LEFT - .2, y0, BACK], [LEFT, y1, z], PLASTER, { skip: 'yZ' });
  s.box([LEFT - .2, -1.3, -2], [RIGHT, -.07, YARD], SLAB); for (const [a, b] of [[[LEFT - .2, 0, YARD - .2], [RIGHT, .9, YARD]], [[LEFT - .2, 0, 0], [LEFT, .9, YARD]], [[RIGHT - .2, 0, 0], [RIGHT, .9, YARD]]] as const) s.box(a, b, PLASTER);
  for (const at of LANTERNS) lantern(s, at);
  for (const x of [-3.6, 1.2, 6, 10.8]) for (const z of [13.1, 14.9]) s.tube([[x, 7.2, z], [x, 34.9, z]], .06, POLE, 6);
  for (let y = 9.4; y < 33; y += 3) { for (const z of [13.1, 14.9]) s.tube([[-4, y, z + .08], [11.2, y + .05, z + .08]], .045, POLE, 5); for (const x of [-3.6, 1.2, 6, 10.8]) s.tube([[x + .08, y + .1, 12.8], [x + .08, y + .1, 15.2]], .04, POLE, 5); }
}

/** what the page's own games have, and a test's have not */
interface Dressed { screen?: { wear?: Wear }; light?: { now?: Weather }; view?: { makes?(o: THREE.Object3D): Promise<void> } }
/** All of it that is seen, in its own metres; and its shaders, before it is seen */
async function drawn(game: Game): Promise<{ group: THREE.Group; lamps: readonly Lends[]; stop(): void }> {
  const group = new THREE.Group(), own: { dispose(): void }[] = [], { screen, light, view } = game as unknown as Dressed, wear = screen?.wear, now = light?.now ?? weather(), { look, lamps } = climbWall(), house = look.shapes.house!, more = new Shape(); group.name = 'the wall under Station Road'; ends(more);
  const mesh = (g: THREE.BufferGeometry, by: THREE.Material, casts = true): void => { own.push(g, by); const m = new THREE.Mesh(g, by); m.castShadow = casts; m.receiveShadow = true; group.add(m); };
  if (wear) {
    const { panes, boards } = house, here = ([x, y, z]: readonly number[]): boolean => x! > LEFT + .1 && z! > BACK && y! < HIGH; mesh(cut(house.build(), [...PLANES, [2, YARD, -1]]), scanMaterial(wear.scans, wear.dirt, now)); mesh(more.build(), scanMaterial(wear.scans, wear.dirt, now));
    const seen = panes.filter((p) => here(p.at)), signs = boards.filter((b) => here(b.at)); if (seen.length) mesh(paneMesh(seen), paneMaterial(wear.rooms, wear.dirt.noise, now), false);
    if (signs.length) { const atlas = await boardAtlas(signs); own.push(atlas.texture); mesh(boardMesh(signs, atlas), boardMaterial(atlas, wear.dirt.noise, now), false); }
    if (look.green.triangles) mesh(cut(look.green.build(), PLANES), leafMaterial(await leafSheet(), { calm: 0 }).material);
    if (look.cloth.triangles) mesh(cut(look.cloth.build(), PLANES), clothMaterial(await clothSheet()).material);
    if (look.awnings.triangles) mesh(cut(look.awnings.build(), PLANES), awningMaterial(await awningSheets(), { plain: false }).material);
    if (look.goods.triangles) mesh(cut(look.goods.build(), PLANES), goodsMaterial(await goodsSheets(), { plain: false }));
  }
  group.visible = false; const stop = (): void => { group.removeFromParent(); for (const o of own) o.dispose(); }; return { group, lamps: [...lamps, ...LANTERNS.map(([x, y, z]) => ({ at: [x, y + .45, z] as const, colour: FLAME, power: 9 }))].filter(({ at: [x, y, z] }) => x > LEFT && z > BACK && y < HIGH).map((l) => { const [x, y, z] = l.at, p = FRONT.to(x, y, z); return { at: [p.x, p.y, p.z] as const, colour: l.colour, power: l.power * MORE }; }), stop, ...(view?.makes ? { made: view.makes(group) } : {}) };
}

/** in the old level lamps and lens were tuned for the wall alone; here the bright evening over the gorge stands beside it in the same picture */
const MORE = 1.6;
const NAME = 'the wall under Station Road';
/** The wall in the city. `stands(true)`: it is there, solid and seen, and he climbs by its pipes. `game` is the game as the climb knows it, in the wall's metres */
export class Cliff {
  readonly at: AtDoor; readonly game: Game; private body: ReturnType<Physics['addStatic']> | null = null; private look: Awaited<ReturnType<typeof drawn>> | null = null; private made: Promise<void> | null = null; private was: { hooks: Game['hero']['moreHooks']; aboard: Game['aboard'] } | null = null; private readonly irons = irons();
  constructor(private readonly city: Game, /** whose lines may be said */ scene: (id: string | null) => void) {
    const at = this.at = new AtDoor(city, FRONT, MARKS, { id: 'wall' }), real = city.hero as unknown as Carrier, { phys } = city.fight;
    const hero = as(at.game.hero as unknown as Game, {
      get hold() { const h = real.hold; return h && { ...h, y0: h.y0 - FRONT.at.y, y1: h.y1 - FRONT.at.y }; }, teleport: (p: Vec, facing: number) => { real.teleport(FRONT.to(p.x, p.y, p.z), facing + FRONT.out); }, teleportHold: (y: number) => { real.teleportHold(y + FRONT.at.y); },
    });
    // (the torches look for him in the wall's metres, and what stands in their way is the city's)
    const place = { phys: { cast: (x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) => { const p = FRONT.to(x, y, z), d = FRONT.dir(dx, dz); return phys.cast(p.x, p.y, p.z, d.x, dy, d.z, far); } } };
    this.game = as(at.game, { hero, place, enter: scene, said: (id: string, line?: string) => city.said(`m2/${id}`, line) } as unknown as Partial<Game>);
  }
  /** its picture, made while nobody looks */
  readies(): Promise<void> { return (this.made ??= drawn(this.city).then(async (look) => { if (this.over) { look.stop(); return; } this.look = look; this.at.group.add(look.group); await (look as { made?: Promise<void> }).made; this.lit(!!this.body); })); }
  /** seen, and its lamps burn */ private lit(yes: boolean): void { if (!this.look) return; this.look.group.visible = yes; lends(yes ? this.look.lamps : null); }
  private over = false; get on(): boolean { return this.body !== null; }
  stands(yes: boolean): void {
    const { city } = this, hero = city.hero as unknown as Carrier, { phys } = city.fight; if (yes === this.on || (yes && this.over)) return; this.lit(yes);
    if (yes) {
      this.body = phys.addStatic(inCity(solids())); phys.refreshQueries(); hero.catches.grips(NAME, grips()); const more = hero.moreHooks; this.was = { hooks: more, aboard: city.aboard };
      hero.moreHooks = (eye) => [...more(eye), ...this.irons.filter((a) => Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) < hero.hookReach)]; /* (it stands in no district: the city's border does not fetch him from it) */ city.aboard = () => true; return;
    }
    phys.world.removeRigidBody(this.body!); this.body = null; phys.refreshQueries(); hero.catches.loose(NAME); hero.moreHooks = this.was!.hooks; city.aboard = this.was!.aboard; this.was = null;
  }
  stop(): void { this.over = true; this.stands(false); this.look?.stop(); this.at.stop(); }
}
