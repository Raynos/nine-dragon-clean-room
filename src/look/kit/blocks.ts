// Draws the street kit's blocks (block.ts): all share one set of surfaces, each comes and goes by itself, and gets thinner with the distance
// without a moment one could point at (src/look/far/hand-over.ts).
//
//   await ready();  const baked = bake(block);                                       // slow (about a second a block): beforehand or in a worker
//   const blocks = await Blocks.open(scene, { scans, dirt, rooms, now, toSun, boards });
//   blocks.add('east 3', baked, [0, 0, -35]);   blocks.remove('east 3');   each frame: blocks.look(camera.position, camera.fov); blocks.wind(air.storm)
//
// Cost: a draw for each surface a block has, 9 at most, and again in the shade's picture for those that stand in it.
import * as THREE from 'three/webgpu';
import { HandOver, inOrder, range, ready, thinning, type Many, type Ordered } from '../far/hand-over';
import { goodsMaterial, goodsSheets } from '../green/goods';
import { rockMaterial, rockSheets } from '../green/cliff';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../green/leaf-material';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../parts/boards';
import { paneMaterial, paneMesh, type roomPictures } from '../parts/panes';
import type { Lamp, Shape, V3 } from '../parts/shape';
import { scanMaterial, type Weather } from '../scans/material';
import type { Scans } from '../scans/scans';
import type { Block } from './block';

export { ready };
export const SKINS = ['walls', 'leaves', 'washing', 'awnings', 'goods', 'rock'] as const;
export type Skin = typeof SKINS[number];
/** leaves and fruit go one by one from here on, and the others grow for them */
export const MANY: Partial<Record<Skin, Many>> = { leaves: { from: 38, size: .35 }, goods: { from: 45, size: .3 } };
type Boards = Shape['boards'];

export interface Baked { skins: Partial<Record<Skin, Ordered>>; panes: THREE.BufferGeometry | null; boards: Boards; bills: THREE.BufferGeometry | null; lamps: Lamp[]; low: V3; high: V3 }
/** Puts a block in order for all distances. `ready()` must have come back before */
export function bake(b: Block): Baked {
  const skins: Baked['skins'] = {}, box = new THREE.Box3(), w = b.walls;
  for (const s of SKINS) { const g = b[s]; if (!g.triangles) continue; const o = skins[s] = inOrder(g.build(), MANY[s]); box.union(o.geometry.boundingBox!); }
  return { skins, panes: w.panes.length ? paneMesh(w.panes) : null, boards: [...w.boards], bills: w.bills.length ? billMesh(w.bills) : null, lamps: [...w.lamps] as Lamp[], low: box.min.toArray(), high: box.max.toArray() };
}
/** triangles drawn from `d` metres off, and what it holds in memory */
export const costOf = (b: Baked, d: number): number => SKINS.reduce((n, s) => n + (b.skins[s] ? range(b.skins[s]!, d)[1] / 3 : 0), (b.panes?.index?.count ?? 0) / 3 + b.boards.length * 2 + (b.bills?.index?.count ?? 0) / 3);
const heavy = (g: THREE.BufferGeometry | null | undefined): number => g ? Object.values(g.attributes).reduce((n, a) => n + (a.array as Uint8Array).byteLength, g.index?.array.byteLength ?? 0) : 0;
export const bytesOf = (b: Baked): number => SKINS.reduce((n, s) => n + heavy(b.skins[s]?.geometry), heavy(b.panes) + heavy(b.bills));
export const drawsOf = (b: Baked): number => SKINS.filter((s) => b.skins[s]).length + (b.panes ? 1 : 0) + (b.boards.length ? 1 : 0) + (b.bills ? 1 : 0);

export interface Surfaces { scans: Scans; dirt: { streaks: THREE.Texture; noise: THREE.Texture }; rooms: Awaited<ReturnType<typeof roomPictures>>; now: Weather; /** the way to the sun */ toSun?: readonly [number, number, number]; /** every board that any block will bring: they share one picture */ boards: Boards }
interface Standing { baked: Baked; low: V3; high: V3; group: THREE.Group; parts: { mesh: THREE.Mesh; order: Ordered }[] }

export class Blocks {
  readonly over = new HandOver(); readonly group = new THREE.Group();
  private readonly all = new Map<string, Standing>(); private readonly blown: Leaves[] = [];
  private constructor(private readonly skins: Record<Skin, THREE.Material>, private readonly glass: THREE.Material, private readonly sign: { atlas: Awaited<ReturnType<typeof boardAtlas>>; mat: THREE.Material } | null, private readonly bill: THREE.Material) { this.group.name = 'street kit'; }

  static async open(scene: THREE.Object3D, s: Surfaces): Promise<Blocks> {
    const [leaf, cloth, sail, ware, stone, atlas, bill] = await Promise.all([leafSheet(), clothSheet(), awningSheets(), goodsSheets(), rockSheets(), s.boards.length ? boardAtlas(s.boards) : null, billMaterial(s.dirt.noise, s.now)]), sun = { toSun: s.toSun }, leaves = leafMaterial(leaf, sun), washing = clothMaterial(cloth, sun), awnings = awningMaterial(sail, sun);
    const skins = { walls: scanMaterial(s.scans, s.dirt, s.now), leaves: leaves.material, washing: washing.material, awnings: awnings.material, goods: goodsMaterial(ware), rock: rockMaterial(stone) } as Record<Skin, THREE.MeshStandardNodeMaterial>;
    const b = new Blocks(skins, paneMaterial(s.rooms, s.dirt.noise, s.now), atlas ? { atlas, mat: boardMaterial(atlas, s.dirt.noise, s.now) } : null, bill); b.blown.push(leaves, washing, awnings);
    for (const k of SKINS) thinning(skins[k], b.over, MANY[k]); scene.add(b.group); return b;
  }

  /** `at`: a block may be moved, never turned: turn what is drawn into it */
  add(id: string, baked: Baked, at: V3 = [0, 0, 0]): void {
    this.remove(id); const group = new THREE.Group(), parts: Standing['parts'] = []; group.position.set(...at as [number, number, number]);
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, solid: boolean): THREE.Mesh => { const q = new THREE.Mesh(g, m); q.castShadow = solid; q.receiveShadow = true; group.add(q); return q; };
    for (const k of SKINS) { const order = baked.skins[k]; if (!order) continue; const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(order.geometry.attributes)) g.setAttribute(n, a); g.setIndex(order.geometry.index); g.boundingSphere = order.geometry.boundingSphere; g.boundingBox = order.geometry.boundingBox; parts.push({ mesh: mesh(g, this.skins[k], true), order }); }
    if (baked.panes) mesh(baked.panes, this.glass, false); if (baked.bills) mesh(baked.bills, this.bill, false); if (baked.boards.length && this.sign) mesh(boardMesh(baked.boards, this.sign.atlas), this.sign.mat, false);
    group.updateMatrixWorld(true); this.group.add(group); this.all.set(id, { baked, group, parts, low: at.map((v, i) => v + baked.low[i]!) as unknown as V3, high: at.map((v, i) => v + baked.high[i]!) as unknown as V3 });
  }
  /** Takes it down. Its corners leave the graphics chip; `baked` can be put up again */
  remove(id: string): void { const b = this.all.get(id); if (!b) return; this.group.remove(b.group); for (const c of b.group.children) (c as THREE.Mesh).geometry.dispose(); this.all.delete(id); }
  /** Shows or hides one that stands: a stall whole and the same stall broken are two blocks in one place */
  show(id: string, seen: boolean): void { const b = this.all.get(id); if (!b) throw new Error(`no such block: ${id}`); b.group.visible = seen; }
  /** once a frame, before anything is drawn */
  look(eye: { x: number; y: number; z: number }, fov = 60): void { this.over.look(eye, fov); for (const b of this.all.values()) { const d = this.over.near(b.low, b.high); for (const { mesh, order } of b.parts) mesh.geometry.setDrawRange(...range(order, d)); } }
  wind(storm: Parameters<Leaves['wind']>[0]): void { for (const l of this.blown) l.wind(storm); }
  get counts(): { blocks: number; draws: number; triangles: number; bytes: number } { let draws = 0, triangles = 0, bytes = 0; for (const b of this.all.values()) { if (!b.group.visible) continue; draws += b.group.children.length; triangles += costOf(b.baked, this.over.near(b.low, b.high)); bytes += bytesOf(b.baked); } return { blocks: this.all.size, draws, triangles, bytes }; }
}
