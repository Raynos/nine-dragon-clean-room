// Puts the districts' looks into the city when he comes near them and takes them out behind him (district.ts). They are lit as in the
// missions, by the kits' own light (src/look/light/air.ts): each of their materials carries it, so the plain city beyond keeps its own
// (pages/city/day.ts). Sky, haze and the picture's film are the city's for both.
//
// Cost: the draws of a mission's place for each district that is in. One comes in at a time, a shape in each frame. The painted sheets
// (awnings, cloth, leaves, goods, rock, papers) and their materials are made once, for all districts.
import * as THREE from 'three/webgpu';
import { lights } from 'three/tsl';
import type { Wear } from '../../../pages/one/stage';
import type { Vec } from '../../core/hook';
import type { Veil } from '../../core/physics';
import type { Solid } from '../../core/place';
import { SharedMeshes } from '../../draw/shared';
import { tilesOf } from '../../draw/tiles';
import { goodsMaterial, goodsSheets } from '../../look/green/goods';
import { rockMaterial, rockSheets } from '../../look/green/cliff';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../../look/green/leaf-material';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../look/parts/boards';
import { paneMaterial, paneMesh } from '../../look/parts/panes';
import { CityAir } from '../../look/light/air';
import type { Turned } from '../../look/light/boxes';
import { scanMaterial, weather, type Weather } from '../../look/scans/material';
import { grilleFrame, shutter } from '../../look/kit/wreck';
import { Shape } from '../../look/parts/shape';
import { CARDS, FAR, NEAR, away, inside, looksOf, spread, type Asked, type Card, type Looks, type Way } from './district';
import type { Ground } from '../grounds';
import { gateSolid } from './edge';
import type { Extra, Game } from '../../../pages/one/types';

interface In { card: Card; looks: Looks; group: THREE.Group; body: { remove(): void } | null; /** what is this district's alone, and goes with it */ own: { dispose(): void }[]; /** what moves by itself, to where it is after so many seconds */ moves: ((s: number) => void)[]; /** its people, once there is a game */ lives?: Extra | 'comes' }
export interface City { renderer: THREE.WebGPURenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; /** what stands in the light's way in the whole city */ stands: readonly Turned[]; /** the hour, 0 to 24 */ clock: number; wear: Wear; phone: boolean; done: NonNullable<Asked['done']>; /** these boxes of the city are drawn, or not */ hides(card: Card, yes: boolean): void; /** solid things, and the way to take them out again */ solid(boxes: Solid[]): { remove(): void }; /** and what only the lens keeps out of */ veils(boxes: Veil[]): { dispose(): void }; /** none while the city opens */ game(): Game | null }

/** The closed gates of the open part's border, as a look: a steel shutter in its frame across each way. It has one side only, turned to those
 *  who may not go out */
const gatesOf = (ways: readonly Way[]): Looks => ({
  look: { shapes: {}, movers: ways.map(({ at, facing, wide, high }, i) => { const shape = new Shape(); shutter(shape, { seed: i + 1, wide, high }); grilleFrame(shape, { seed: i + 1, wide, high }); return { shape, at: (_: number, m: THREE.Matrix4) => { m.makeRotationY(facing + Math.PI).setPosition(at.x, at.y, at.z); } }; }) },
  solids: ways.map(({ at, facing, wide, high }) => ({ x: at.x, y: at.y + high / 2, z: at.z, hx: wide / 2, hy: high / 2, hz: 0.1, yaw: facing })), lamps: [], ground: { solids: ways.map(gateSolid) },
});
const GATES = 'gates', gatesCard = (ways: readonly Way[]): Card => { const of = (f: (...n: number[]) => number, k: 'x' | 'y' | 'z'): number => f(...ways.map((w) => w.at[k])); return { id: GATES, number: 0, name: '', spots: {}, box: { min: { x: of(Math.min, 'x'), y: of(Math.min, 'y'), z: of(Math.min, 'z') }, max: { x: of(Math.max, 'x'), y: of(Math.max, 'y'), z: of(Math.max, 'z') } } }; };

export class Dress {
  readonly air: CityAir; private readonly now: Weather; private readonly holds = new THREE.Scene(); private readonly own: THREE.Node; readonly all = new Map<string, In | 'comes' | 'broken'>(); private readonly skin: THREE.Material; private busy = false; private seconds = 0; /** ms on this thread that each took to come in */ readonly took: Record<string, number> = {};
  private readonly cards: readonly Card[];
  constructor(private readonly city: City, /** closed (edge.ts) */ private readonly ways: readonly Way[] = [], cards: readonly Card[] = CARDS) {
    this.cards = ways.length ? [...cards, gatesCard(ways)] : cards;
    // (its lights stand in a scene of their own that nobody draws: in the city's they would light the plain city as well)
    this.air = new CityAir(city.renderer, this.holds, { solids: city.stands, lamps: [], clock: city.clock, phone: city.phone, middle: 250, without: new Set(['haze', 'rain', 'mirror']) }); this.air.adapts = false;
    this.now = Object.assign(weather(), this.air.weather()); this.own = lights([this.air.light, this.air.hours.sun]) as unknown as THREE.Node; this.skin = this.lit(scanMaterial(city.wear.scans, city.wear.dirt, this.now));
  }
  /** made when the first district needs it, and kept */
  private readonly made = new Map<string, Promise<THREE.Material>>(); private readonly blown: Leaves[] = [];
  private kit(name: string, make: () => Promise<THREE.Material>): Promise<THREE.Material> { let m = this.made.get(name); if (!m) this.made.set(name, (m = make().then((x) => this.lit(x)))); return m; }
  private wind(l: Leaves): THREE.Material { this.blown.push(l); return l.material; }
  private lit<M extends THREE.Material>(m: M): M { (m as unknown as { lightsNode: THREE.Node }).lightsNode = this.own; return m; }

  /** The catalogue's materials are everybody's, missions too: they have the districts' light only while he is in the city */
  private readonly borrowed = new Set<THREE.Material & { lightsNode?: unknown }>();
  private borrows(m: THREE.Material & { isMeshStandardNodeMaterial?: boolean; lightsNode?: unknown }): void { if (!m.isMeshStandardNodeMaterial || m.lightsNode) return; this.lit(m); m.needsUpdate = true; this.borrowed.add(m); }

  /** Whoever comes into the city stands in the districts' lamps like the walls round him: the hero, the people, who fights, what they carry and what lies about. They all
   *  go straight into its scene, where those lamps are not. `settled` is said once, before the first of them: what is there by then is the plain city's. They are looked
   *  through before every picture, so that nobody is drawn without first (a material that changes its light afterwards is built anew, which one sees as a hitch) */
  private readonly plain = new WeakSet<THREE.Material>(); private guests = false; private readonly looked = new WeakSet<THREE.Material>();
  settled(): void { this.city.scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) this.plain.add(m); }); this.guests = true; }
  private greets(o: THREE.Object3D): void {
    const by = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (by) for (const m of Array.isArray(by) ? by : [by]) if (!this.looked.has(m)) { this.looked.add(m); if (!this.plain.has(m)) this.borrows(m); }
    for (const c of o.children) this.greets(c);
  }

  /** once a frame, before it is drawn */
  draw(eye: THREE.Vector3, dt: number): void {
    this.seconds += dt; if (this.guests) for (const o of this.city.scene.children) this.greets(o);
    for (const card of this.cards) {
      const is = this.all.get(card.id), d = away(eye, card.box);
      if (!is && d < NEAR && !this.busy) void this.comes(card); else if (is && typeof is !== 'string') { if (d > FAR) this.goes(is); else { if (!is.lives && is.looks.begin && this.city.game()) void this.begins(is); for (const to of is.moves) to(this.seconds); is.looks.draw?.(dt, eye); } }
    }
    for (const b of this.blown) b.wind(this.air.storm); this.air.follow(this.city.camera, dt); this.holds.updateMatrixWorld();
  }
  /** The ground of the district he is in, the smallest box if there are several. At an edge he stays in the one he was in for 3 m */
  zoneAt(p: Vec): Ground | null {
    const size = ({ box: { min, max } }: Card): number => (max.x - min.x) * (max.y - min.y) * (max.z - min.z), on = [...this.all.values()].filter((q): q is In => typeof q !== 'string' && !!q.looks.zone && away(p, q.card.box) <= (q.card.id === this.zone ? 3 : 0)).sort((a, b) => size(a.card) - size(b.card))[0];
    this.zone = on?.card.id ?? null; return on?.looks.zone ?? null;
  }
  private zone: string | null = null;
  /** those near a spot, all in, before he is put there; one that is on its way already is waited for */
  async round(at: Vec): Promise<void> { for (const c of this.cards) if (away(at, c.box) < NEAR) { await this.coming.get(c.id); if (!this.all.has(c.id)) await this.comes(c, false); } }
  private readonly coming = new Map<string, Promise<void>>();
  private comes(card: Card, slowly = true): Promise<void> { const p = this.brings(card, slowly).finally(() => { this.coming.delete(card.id); }); this.coming.set(card.id, p); return p; }

  private async brings(card: Card, slowly: boolean): Promise<void> {
    this.all.set(card.id, 'comes'); this.busy = true;
    try {
      const looks = card.id === GATES ? gatesOf(this.ways) : await looksOf(card.id, { phone: this.city.phone, done: this.city.done }), t = performance.now(), own: In['own'] = [], moves: In['moves'] = [], group = await this.make(looks, slowly, own, moves), at = looks.at ?? { x: 0, y: 0, z: 0 }; group.position.set(at.x, at.y, at.z); group.name = card.id;
      const solid = looks.ground?.solids, body = solid?.length ? this.city.solid(solid.map((b) => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }))) : null;
      if (looks.look?.lens?.length) own.push(this.city.veils(looks.look.lens.map((b) => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }))));
      this.city.scene.add(group); this.all.set(card.id, { card, looks, group, body, own, moves }); this.city.hides(card, true); this.relit(); this.took[card.id] = Math.round(performance.now() - t);
    } catch (e) { console.warn(`the city goes on without the look of ${card.id}:`, e); this.all.set(card.id, 'broken'); } finally { this.busy = false; }
  }
  /** (he may be gone again before they are made) */
  private async begins(q: In): Promise<void> {
    q.lives = 'comes'; const game = this.city.game()!;
    try { const lives = await q.looks.begin!(game); if (this.all.get(q.card.id) !== q) { lives.stop(); return; } q.lives = lives; game.extras.add(lives); } catch (e) { console.error(`district ${q.card.id}: its people`, e); }
  }
  private goes({ card, looks, group, body, own, lives }: In): void {
    if (lives && lives !== 'comes') { this.city.game()?.extras.delete(lives); lives.stop(); }
    looks.end?.(); this.city.hides(card, false); this.city.scene.remove(group); group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); for (const o of own) o.dispose(); body?.remove(); this.all.delete(card.id); this.relit();
  }
  /** What of the city this district hides: it stands in the light's way no longer, or walls that nobody sees would shade its shops */
  private bareOf(card: Card): readonly Turned[] {
    let is = this.bare.get(card.id); if (is) return is; const { covers = [] } = card, near = this.city.stands.filter((b) => away(b, card.box) < 60);
    is = near.filter((b) => { const s = spread(b); return covers.some((k) => inside(s, k)); }); this.bare.set(card.id, is); return is;
  }
  private readonly bare = new Map<string, readonly Turned[]>();
  private relit(): void {
    const all = [...this.all.values()].filter((q): q is In => typeof q !== 'string'), of = (l: Looks): Vec => l.at ?? { x: 0, y: 0, z: 0 };
    const lamps = all.flatMap(({ looks }) => looks.lamps.map((l) => { const a = of(looks); return { at: [l.at[0] + a.x, l.at[1] + a.y, l.at[2] + a.z] as const, colour: l.colour, power: l.power, reach: l.reach }; })), solids = all.flatMap(({ looks }) => looks.solids.map((q) => { const a = of(looks); return { ...q, x: q.x + a.x, y: q.y + a.y, z: q.z + a.z }; }));
    const bare = new Set(all.flatMap(({ card }) => this.bareOf(card))); this.air.light.relit([...(bare.size ? this.city.stands.filter((b) => !bare.has(b)) : this.city.stands), ...solids], lamps);
  }

  private async make({ look = { shapes: {} }, things = [] }: Looks, slowly: boolean, own: In['own'], moves: In['moves']): Promise<THREE.Group> {
    const g = new THREE.Group(), { wear: { dirt, rooms } } = this.city, { now } = this, one = new THREE.Matrix4(), shapes = Object.values(look.shapes), pieces = new SharedMeshes(this.skin, { shadow: true, vertices: 400_000, indices: 900_000 }); g.add(pieces.group); own.push(pieces);
    let since = performance.now(); const breath = async (): Promise<void> => { if (!slowly || performance.now() - since < 4) return; await new Promise((r) => { setTimeout(r, 16); }); since = performance.now(); };
    const mesh = (q: THREE.BufferGeometry, by: THREE.Material): void => { for (const part of tilesOf(q, 80)) { const x = new THREE.Mesh(part, by); x.castShadow = x.receiveShadow = true; g.add(x); } };
    for (const [name, s] of Object.entries(look.shapes)) if (s.triangles) for (const [i, part] of tilesOf(s.build(), 32).entries()) { pieces.add(i ? `${name} ${i}` : name, part, one); await breath(); }
    for (const [i, v] of (look.movers ?? []).entries()) { const m = new THREE.Matrix4(); v.at(0, m); pieces.add(`mover ${i}`, v.shape.build(), m); shapes.push(v.shape); moves.push((s) => { v.at(s, m); pieces.move(`mover ${i}`, m); }); }
    if (look.green?.triangles) { mesh(look.green.build(), await this.kit('leaves', async () => this.wind(leafMaterial(await leafSheet(), { calm: 0 })))); await breath(); }
    if (look.cloth?.triangles) { mesh(look.cloth.build(), await this.kit('cloth', async () => this.wind(clothMaterial(await clothSheet())))); await breath(); }
    if (look.awnings?.triangles) { mesh(look.awnings.build(), await this.kit('awnings', async () => this.wind(awningMaterial(await awningSheets(), { plain: false })))); await breath(); }
    if (look.goods?.triangles) { mesh(look.goods.build(), await this.kit('goods', async () => goodsMaterial(await goodsSheets(), { plain: false }))); await breath(); }
    if (look.rock?.triangles) { mesh(look.rock.build(), await this.kit('rock', async () => rockMaterial(await rockSheets()))); await breath(); }
    const panes = shapes.flatMap((s) => s.panes), boards = shapes.flatMap((s) => s.boards), bills = shapes.flatMap((s) => s.bills);
    if (panes.length) mesh(paneMesh(panes), await this.kit('panes', async () => paneMaterial(rooms, dirt.noise, now)));
    if (boards.length) { const atlas = await boardAtlas(boards); const by = this.lit(boardMaterial(atlas, dirt.noise, now)); own.push(by, atlas.texture); mesh(boardMesh(boards, atlas), by); }
    if (bills.length) mesh(billMesh(bills), await this.kit('papers', () => billMaterial(dirt.noise, now)));
    if (look.wet?.triangles) mesh(look.wet.build(), this.skin);
    for (const t of things) { t.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) this.borrows(m); }); g.add(t); }
    return g;
  }
  dispose(): void {
    for (const q of this.all.values()) if (typeof q !== 'string') { q.looks.end?.(); for (const o of q.own) o.dispose(); }
    for (const m of this.made.values()) void m.then((x) => x.dispose()); for (const m of this.borrowed) { m.lightsNode = null; m.needsUpdate = true; } this.air.dispose();
  }
}
