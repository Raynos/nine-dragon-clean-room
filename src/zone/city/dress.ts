// Puts the districts' looks into the city when he comes near them and takes them out behind him (district.ts). They are lit as in the
// missions, by the kits' own light (src/look/light/air.ts): each of their materials carries it, so the plain city beyond keeps its own
// (pages/city/day.ts). Sky, haze and the picture's film are the city's for both.
//
// Cost: the draws of a mission's place for each district that is in. One comes in at a time, a shape in each frame.
import * as THREE from 'three/webgpu';
import { lights } from 'three/tsl';
import type { Wear } from '../../../pages/one/stage';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { SharedMeshes } from '../../draw/shared';
import { goodsMaterial, goodsSheets } from '../../look/green/goods';
import { rockMaterial, rockSheets } from '../../look/green/cliff';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet } from '../../look/green/leaf-material';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../look/parts/boards';
import { paneMaterial, paneMesh } from '../../look/parts/panes';
import { CityAir } from '../../look/light/air';
import type { Turned } from '../../look/light/boxes';
import { scanMaterial, weather, type Weather } from '../../look/scans/material';
import { CARDS, FAR, NEAR, away, looksOf, type Card, type Looks } from './district';

interface In { card: Card; looks: Looks; group: THREE.Group; body: { remove(): void } | null }
export interface City { renderer: THREE.WebGPURenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; /** what stands in the light's way in the whole city */ stands: readonly Turned[]; /** the hour, 0 to 24 */ clock: number; wear: Wear; phone: boolean; /** these boxes of the city are drawn, or not */ hides(card: Card, yes: boolean): void; /** solid things, and the way to take them out again */ solid(boxes: Solid[]): { remove(): void } }

export class Dress {
  readonly air: CityAir; private readonly now: Weather; private readonly holds = new THREE.Scene(); private readonly own: THREE.Node; readonly all = new Map<string, In | 'comes' | 'broken'>(); private readonly skin: THREE.Material; private busy = false; /** ms on this thread that each took to come in */ readonly took: Record<string, number> = {};
  constructor(private readonly city: City, private readonly cards: readonly Card[] = CARDS) {
    // (its lights stand in a scene of their own that nobody draws: in the city's they would light the plain city as well)
    this.air = new CityAir(city.renderer, this.holds, { solids: city.stands, lamps: [], clock: city.clock, phone: city.phone, middle: 250, without: new Set(['haze', 'rain', 'mirror']) }); this.air.adapts = false;
    this.now = Object.assign(weather(), this.air.weather()); this.own = lights([this.air.light, this.air.hours.sun]) as unknown as THREE.Node; this.skin = this.lit(scanMaterial(city.wear.scans, city.wear.dirt, this.now));
  }
  private lit<M extends THREE.Material>(m: M): M { (m as unknown as { lightsNode: THREE.Node }).lightsNode = this.own; return m; }

  /** once a frame, before it is drawn */
  draw(eye: THREE.Vector3, dt: number): void {
    for (const card of this.cards) {
      const is = this.all.get(card.id), d = away(eye, card.box);
      if (!is && d < NEAR && !this.busy) void this.comes(card); else if (is && typeof is !== 'string') { if (d > FAR) this.goes(is); else is.looks.draw?.(dt, eye); }
    }
    this.air.follow(this.city.camera, dt); this.holds.updateMatrixWorld();
  }
  /** those near a spot, all in, before he is put there */
  async round(at: Vec): Promise<void> { for (const c of this.cards) if (!this.all.has(c.id) && away(at, c.box) < NEAR) await this.comes(c, false); }

  private async comes(card: Card, slowly = true): Promise<void> {
    this.all.set(card.id, 'comes'); this.busy = true;
    try {
      const looks = await looksOf(card.id, { phone: this.city.phone }), t = performance.now(), group = await this.make(looks, slowly), at = looks.at ?? { x: 0, y: 0, z: 0 }; group.position.set(at.x, at.y, at.z); group.name = card.id;
      const own = looks.ground?.solids, body = own?.length ? this.city.solid(own.map((b) => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }))) : null;
      this.city.scene.add(group); this.all.set(card.id, { card, looks, group, body }); this.city.hides(card, true); this.relit(); this.took[card.id] = Math.round(performance.now() - t);
    } catch (e) { console.warn(`the city goes on without the look of ${card.id}:`, e); this.all.set(card.id, 'broken'); } finally { this.busy = false; }
  }
  private goes({ card, looks, group, body }: In): void {
    looks.end?.(); this.city.hides(card, false); this.city.scene.remove(group); group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); body?.remove(); this.all.delete(card.id); this.relit();
  }
  private relit(): void {
    const all = [...this.all.values()].filter((q): q is In => typeof q !== 'string'), of = (l: Looks): Vec => l.at ?? { x: 0, y: 0, z: 0 };
    const lamps = all.flatMap(({ looks }) => looks.lamps.map((l) => { const a = of(looks); return { at: [l.at[0] + a.x, l.at[1] + a.y, l.at[2] + a.z] as const, colour: l.colour, power: l.power, reach: l.reach }; })), solids = all.flatMap(({ looks }) => looks.solids.map((q) => { const a = of(looks); return { ...q, x: q.x + a.x, y: q.y + a.y, z: q.z + a.z }; }));
    this.air.light.relit([...this.city.stands, ...solids], lamps);
  }

  private async make({ look = { shapes: {} }, things = [] }: Looks, slowly: boolean): Promise<THREE.Group> {
    const g = new THREE.Group(), { wear: { dirt, rooms } } = this.city, { now } = this, one = new THREE.Matrix4(), shapes = Object.values(look.shapes), pieces = new SharedMeshes(this.skin, { shadow: true, vertices: 400_000, indices: 900_000 }); g.add(pieces.group);
    let since = performance.now(); const breath = async (): Promise<void> => { if (!slowly || performance.now() - since < 4) return; await new Promise((r) => { setTimeout(r, 16); }); since = performance.now(); };
    const mesh = (q: THREE.BufferGeometry, by: THREE.Material): void => { const x = new THREE.Mesh(q, this.lit(by)); x.castShadow = x.receiveShadow = true; g.add(x); };
    for (const [name, s] of Object.entries(look.shapes)) if (s.triangles) { pieces.add(name, s.build(), one); await breath(); }
    for (const [i, v] of (look.movers ?? []).entries()) { const m = new THREE.Matrix4(); v.at(0, m); pieces.add(`mover ${i}`, v.shape.build(), m); shapes.push(v.shape); }
    if (look.green?.triangles) { mesh(look.green.build(), leafMaterial(await leafSheet(), { calm: 0 }).material); await breath(); }
    if (look.cloth?.triangles) { mesh(look.cloth.build(), clothMaterial(await clothSheet()).material); await breath(); }
    if (look.awnings?.triangles) { mesh(look.awnings.build(), awningMaterial(await awningSheets(), { plain: false }).material); await breath(); }
    if (look.goods?.triangles) { mesh(look.goods.build(), goodsMaterial(await goodsSheets(), { plain: false })); await breath(); }
    if (look.rock?.triangles) { mesh(look.rock.build(), rockMaterial(await rockSheets())); await breath(); }
    const panes = shapes.flatMap((s) => s.panes), boards = shapes.flatMap((s) => s.boards), bills = shapes.flatMap((s) => s.bills);
    if (panes.length) mesh(paneMesh(panes), paneMaterial(rooms, dirt.noise, now));
    if (boards.length) { const atlas = await boardAtlas(boards); mesh(boardMesh(boards, atlas), boardMaterial(atlas, dirt.noise, now)); }
    if (bills.length) mesh(billMesh(bills), await billMaterial(dirt.noise, now));
    if (look.wet?.triangles) mesh(look.wet.build(), this.skin);
    for (const t of things) g.add(t);
    return g;
  }
  dispose(): void { for (const q of this.all.values()) if (typeof q !== 'string') q.looks.end?.(); this.air.dispose(); }
}
