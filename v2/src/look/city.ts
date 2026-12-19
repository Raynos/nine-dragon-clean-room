// The grey city, dressed: Dragon Gate Square and everything seen from it, behind ?dress=1 on the
// city page (world/page.ts). Cells come and go through the city's stream. A cell on the square gets
// the full kit from its `dress` data (world/dress.ts): walls with stacked additions in their slots,
// wet ground on its paving, the square's set pieces. Every other cell, near or far, is the grey mesh
// itself in the night shell material (shell.ts): lit windows and silhouettes for no draws.
// The data is read by shape, so the kit stays free of the world's code; this file is the bridge.
import * as THREE from 'three/webgpu';
import type { Tier } from '../render/tier';
import type { Mover } from '../actors/mover';
import { PLAN } from '../city/plan';
import { cellMid, cellOf, type CellId } from '../core/space';
import { M as METRICS } from '../metrics';
import { create as createBody, type Hero as Body } from '../hero/hero';
import { createLook, LAYER_SMALL, xform, type Look, type KitChunk } from './index';
import { KitChunk as Chunk } from './kit';
import { dressWall, type WallSpec } from './facade';
import { bountyWall, slab, temple } from './sets';
import { Geo, S } from './geo';
import { makeShellMaterial, type Shell } from './shell';

type Box6 = readonly [number, number, number, number, number, number];
/** A cell's dressing as world/dress.ts `CellDressing` gives it. */
export interface DressData {
  solids: readonly Box6[];
  openings: readonly { rect: readonly [number, number, number, number]; top: number }[];
  walls: readonly (WallSpec & { id: string; height: number })[];
  props: readonly { id: string; kind: string; at: readonly [number, number, number]; yaw: number; size: readonly [number, number, number]; seed: number }[];
  floors: readonly { id: string; kind: string; y: number; rect: readonly [number, number, number, number] }[];
}

export interface DressCount { walls: number; slots: number; bays: number; lamps: number }

/**
 * Dress every wall of a cell. `focus` is where the player stands or will: bays within the tier's
 * distances of it get the full module and the small things; the rest get the flat one.
 */
export function dressCell(look: Look, chunk: KitChunk, d: DressData, focus: THREE.Box3, dist = { bay: look.tier.bayDetailDist, small: look.tier.dressDist, none: 1e9 }): DressCount {
  const before = look.lamps.lamps.length;
  const detail = (p: THREE.Vector3) => {
    const far = focus.distanceToPoint(p);
    return (far < dist.bay ? 1 : 0) | (far < dist.small ? 2 : 0) | (far > dist.none ? 4 : 0);
  };
  for (const [x0, y0, z0, x1, y1, z1] of d.solids) look.lamps.occlude(x0, y0, z0, x1, y1, z1);
  let slots = 0, bays = 0;
  for (const w of d.walls) {
    const mid = new THREE.Vector3(w.x + Math.cos(w.yaw) * w.width / 2, w.y, w.z - Math.sin(w.yaw) * w.width / 2);
    const close = focus.distanceToPoint(mid) < dist.small * 2;
    dressWall(look, chunk, w, { detail, signs: w.shops && close ? Math.max(1, Math.round(w.width / 9)) : 0, occlude: close });
    slots += w.slots?.length ?? 0;
    bays += Math.max(1, Math.round(w.width / 3.2)) * w.floors;
  }
  return { walls: d.walls.length, slots, bays, lamps: look.lamps.lamps.length - before };
}

/** What the city page gives: its renderer, its view (render/view.ts), the cell source and where the hero starts. */
export interface CityPage {
  renderer: THREE.WebGPURenderer;
  view: {
    scene: THREE.Scene; camera: THREE.PerspectiveCamera; sun: THREE.DirectionalLight; fill: THREE.HemisphereLight;
    onRender: (() => void) | null;
    onPose: ((hero: Mover, feet: { x: number; y: number; z: number }, shown: boolean, k: number) => void) | null;
    setBody(body: THREE.Object3D | null): void;
  };
  tier: Tier;
  source: { load(id: CellId, stop: AbortSignal): Promise<{ dress: DressData }> };
  at: { x: number; y: number; z: number };
}

interface Dressed { chunk: KitChunk | null; own: THREE.Group; count: DressCount | null }

const SQUARE = 'dragon-gate-square/square';
/**
 * The foot of the rim stairs, where the first scene is played. The scene's own set (v2/hero/scene-data.ts) has
 * its stairs climb toward +z from z = -2 between x = -9 and x = -6: put that set's origin at `origin` and turn it
 * by `yaw` about +y, and its stairs lie on these.
 */
export const STAIRS = { foot: [24, -34] as [number, number], yaw: -0.927, origin: [26.9, 260, -26.8] as [number, number, number] };
/** a layer no camera looks at */
const UNSEEN = 30;
/** street lamps on the square's paving: pools of light with dark between (x, z) */
const POSTS: [number, number][] = [[40, -22], [72, -24], [34, 6], [78, 8], [56, -38], [58, -4], [28, -8], [88, -12]];

export class CityDress {
  readonly cells = new Map<CellId, Dressed>();
  readonly body: Body;
  private instanced: THREE.Group | null = null;
  /** false hands the key and the rim to a scene, which aims them itself with `look.actorLight` */
  lightCourier = true;
  /** draws and triangles of the last frame, every pass counted */
  stats = { draws: 0, tris: 0 };
  private dirty = true;
  private ready = false;
  private checked = 0;
  private last = 0;
  private readonly t0 = performance.now();
  private readonly skinned = new WeakSet<THREE.Object3D>();
  private shells: THREE.Mesh[] = [];
  private far: THREE.Mesh[] = [];
  private shellSig = '';

  private constructor(readonly look: Look, private page: CityPage, readonly focus: THREE.Box3, readonly y: number, private shell: Shell) {
    this.body = createBody({}, 1, page.tier.name === 'phone' ? 'heroPhone' : 'hero');
  }

  /** Dress the square's own cells, turn the grey day to the look's wet night, and take over the frame. */
  static async create(p: CityPage): Promise<CityDress> {
    const { scene, camera } = p.view, S64 = METRICS.cellSize;
    const sq = PLAN.districts.flatMap((d) => d.places).find((k) => k.id === SQUARE)!;
    const xs = sq.poly.map((v) => v[0]), zs = sq.poly.map((v) => v[1]);
    const focus = new THREE.Box3(new THREE.Vector3(Math.min(...xs), sq.y - 1, Math.min(...zs)), new THREE.Vector3(Math.max(...xs), sq.y + 3, Math.max(...zs)));
    // the square's own cells are dressed before the first frame, so their shaders are built with it
    const ids = new Set<CellId>();
    for (let x = focus.min.x; x <= focus.max.x + S64; x += S64) for (let z = focus.min.z; z <= focus.max.z + S64; z += S64) ids.add(cellOf(Math.min(x, focus.max.x), sq.y + 1, Math.min(z, focus.max.z)));
    const loaded = await Promise.all([...ids].map(async (id) => ({ id, cell: await p.source.load(id, new AbortController().signal) })));
    const sky = loaded.find((l) => l.id === cellOf(p.at.x, p.at.y, p.at.z))?.cell.dress.openings[0] ?? loaded[0].cell.dress.openings[0];
    const phone = p.tier.name === 'phone', pad = 14;
    // the grey page's own things (ride cars, gates, the rope) are drawn once, not again in the mirror
    for (const o of scene.children) if (!(o as any).isLight) o.traverse((x) => x.layers.set(LAYER_SMALL));
    const look = await createLook(p.renderer, scene, camera, p.tier, {
      fieldMin: new THREE.Vector3(focus.min.x - pad, sq.y - 6, focus.min.z - pad), fieldMax: new THREE.Vector3(focus.max.x + pad, sq.y + 38, focus.max.z + pad),
      fieldCell: phone ? 2 : 1.25, groundY: sq.y + 0.03,
      sky: sky ? { rect: [sky.rect[0], sky.rect[1], sky.rect[2], sky.rect[3]], top: sky.top } : undefined,
    });
    const shell = makeShellMaterial(look.ctx);
    const dress = new CityDress(look, p, focus, sq.y, shell);
    const temple = loaded.flatMap((l) => l.cell.dress.props).find((q) => q.kind === 'temple');
    if (temple) shell.hide.value.set(temple.at[0] - temple.size[0] / 2 - 0.6, temple.at[2] - temple.size[2] / 2 - 0.6, temple.at[0] + temple.size[0] / 2 + 0.6, temple.at[2] + temple.size[2] / 2 + 0.6);
    if (temple) shell.hideY.value.set(temple.at[1] + 0.05, temple.at[1] + temple.size[1] + 0.6);
    for (const { id, cell } of loaded) dress.build(id, cell.dress);
    look.air.setOpenGround(focus.min.x, focus.max.x, focus.min.z, focus.max.z, sq.y);
    const g: any = look.materials.ground;
    g.polygonOffset = true; g.polygonOffsetFactor = -2; g.polygonOffsetUnits = -2;

    // night: the grey page's sun and its shadow pass go; the look's lamps, sky and mist take over
    scene.fog = null;
    scene.background = null;
    p.view.sun.intensity = 0;
    p.view.sun.castShadow = false;
    p.view.fill.intensity = 0.02;
    dress.reskin();
    dress.rebuild();

    // the Courier in place of the capsule, with a key and a rim that follow
    p.view.setBody(dress.body.group);
    p.view.onPose = (m, feet, shown) => dress.pose(m, feet, shown);
    dress.body.update(0, { pos: p.at, facing: Math.PI, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' });

    await look.finish(new THREE.Vector3(p.at.x, p.at.y + 2.2, p.at.z));
    dress.ready = true;
    p.view.onRender = () => dress.frame();
    (window as any).__dress = dress;
    return dress;
  }

  /** The stream's hook: a cell has come in. */
  add(id: CellId, data: unknown): void {
    if (this.cells.has(id)) return;
    this.build(id, (data as { dress: DressData }).dress);
    if (this.ready && this.cells.get(id)!.chunk) this.look.lamps.bake(this.reach(id));
  }

  /** The stream's hook: a cell has gone. */
  remove(id: CellId): void {
    const c = this.cells.get(id);
    if (!c) return;
    this.cells.delete(id);
    this.page.view.scene.remove(c.own);
    c.own.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    if (!c.chunk) return;
    this.look.lamps.drop(id);
    this.look.lamps.bake(this.reach(id));
    this.dirty = true;
  }

  /** the block of the lamp field a cell's lamps and walls can change */
  private reach(id: CellId): THREE.Box3 {
    const c = cellMid(id), h = METRICS.cellSize / 2 + 16;
    return new THREE.Box3(new THREE.Vector3(c.x - h, c.y - h, c.z - h), new THREE.Vector3(c.x + h, c.y + h, c.z + h));
  }

  private build(id: CellId, d: DressData): void {
    const c = cellMid(id), h = METRICS.cellSize / 2, look = this.look, own = new THREE.Group();
    const box = new THREE.Box3(new THREE.Vector3(c.x - h, c.y - h, c.z - h), new THREE.Vector3(c.x + h, c.y + h, c.z + h));
    // only a cell the square lies in is dressed with the kit
    if (!box.intersectsBox(this.focus) || !d) { this.cells.set(id, { chunk: null, own, count: null }); return; }
    const chunk = look.kit.chunk();
    look.lamps.owner = id;
    // the focus is the whole square, so these are heights up its walls: the kit is not culled, and a phone pays for every
    // storey. Above `none` the wall is the grey mesh in the night shell, windows and all.
    // a set piece stands where its landmark's grey block is: that block's own walls and solid are not dressed
    for (const p of d.props) this.prop(chunk, p);
    const h4 = this.shell.hide.value as THREE.Vector4;
    const inside = (x: number, z: number) => x > h4.x && x < h4.z && z > h4.y && z < h4.w;
    const dd: DressData = {
      ...d,
      walls: d.walls.filter((w) => !inside(w.x + Math.cos(w.yaw) * w.width / 2, w.z - Math.sin(w.yaw) * w.width / 2)),
      solids: d.solids.filter((b) => !(inside(b[0], b[2]) && inside(b[3], b[5]))),
    };
    const count = dressCell(look, chunk, dd, this.focus, this.page.tier.name === 'phone' ? { bay: 13, small: 8, none: 27 } : { bay: 40, small: 24, none: 1e9 });
    for (const [x, z] of POSTS) if (box.containsPoint(new THREE.Vector3(x, this.y + 1, z))) chunk.add('lamp.post', xform(x, this.y, z, (x * 0.37) % 3), (x * 0.13) % 1);
    look.lamps.owner = null;
    for (const m of [...chunk.buildStatics().children]) own.add(m);

    // wet ground on the square's own level, where the mirror plane is; other floors keep the shell's wet stone
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    for (const f of d.floors ?? []) {
      if (Math.abs(f.y - this.y) > 0.06 || (f.kind !== 'place' && f.kind !== 'street')) continue;
      const [x0, z0, x1, z1] = f.rect, b = pos.length / 3, y = f.y + 0.03;
      pos.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0);
      nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    if (idx.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      const ground = new THREE.Mesh(g, look.materials.ground);
      ground.name = 'wet-ground';
      own.add(ground);
    }
    this.page.view.scene.add(own);
    this.cells.set(id, { chunk, own, count });
    this.dirty = true;
  }

  /** One of the square's set pieces, from the cell's `props`. */
  private prop(chunk: KitChunk, p: DressData['props'][number]): void {
    const look = this.look, [x, y, z] = p.at, [w, hgt, dep] = p.size;
    if (p.kind === 'temple') {
      // the hall as tall as its landmark, flanked by precinct walls out to the landmark's corners
      const k = Math.min(w / 14.8, hgt / 11.4, dep / 10.8), fz = Math.cos(p.yaw), half = (14.8 * k) / 2;
      temple(look, chunk, x, y, z, p.yaw, k);
      // floods from the paving before it, turned on its roofs and its flanking walls
      for (const sx of [-1, 0, 1]) look.lamp({ x: x + sx * w * 0.36, y: y + (sx ? 5.5 : 9), z: z + fz * (dep / 2 + (sx ? 3 : 6)), r: 1, g: 0.62, b: 0.3, power: sx ? 22 : 34, radius: sx ? 13 : 17 });
      for (const sx of [-1, 1]) {
        const a = x + sx * (half - 0.4), b = x + sx * (w / 2), zf = z + fz * (dep / 2 - 1.2);
        slab(chunk, Math.min(a, b), y, zf - 0.25, Math.max(a, b), y + 4.4, zf + 0.25, 0x8c2f22, S.plaster);
        slab(chunk, Math.min(a, b) - 0.1, y + 4.4, zf - 0.45, Math.max(a, b) + 0.1, y + 4.75, zf + 0.45, 0x2f7a5c, S.tile);
        slab(chunk, b - sx * 0.25 - 0.25, y, z - dep / 2, b - sx * 0.25 + 0.25, y + 4.4, zf, 0x8c2f22, S.plaster);
        look.lamps.occlude(Math.min(a, b), y, zf - 0.25, Math.max(a, b), y + 4.4, zf + 0.25);
      }
    } else if (p.kind === 'stall') {
      chunk.add('stall', xform(x, y, z, p.yaw), p.seed);
      if (p.id === 'market/rim-stairs') {
        // the scene's stall: a neon blade over it for colour on the wet floor, and a lamp each side of the stairs' foot
        const bx = Math.sin(p.yaw), bz = Math.cos(p.yaw);
        look.sign(chunk, 'wonton', xform(x - bx * 1.2 + bz * 1.9, y + 4.3, z - bz * 1.2 - bx * 1.9, p.yaw), 2.6, { depth: 0.18 });
        const pole = new Geo();
        pole.hex(0x2f3233).surf(S.bareMetal);
        pole.cyl(0.05, 0.05, 5.7, 6, x - bx * 1.3 + bz * 1.9, y, z - bz * 1.3 - bx * 1.9, 'y', false);
        chunk.addGeo(pole);
        for (const s of [-1, 1]) chunk.add('railing.lamp', xform(STAIRS.foot[0] + s * 3.0 * 0.6, y, STAIRS.foot[1] + s * 3.0 * 0.8, STAIRS.yaw), 0.3 + s * 0.2);
      }
      const fx = Math.sin(p.yaw), fzz = Math.cos(p.yaw);
      for (const s of [-0.9, 0.5]) chunk.add('stool', xform(x + fx * 2.0 + fzz * s, y, z + fzz * 2.0 - fx * s), (p.seed + s) % 1);
    } else if (p.kind === 'bounty-wall') bountyWall(look, chunk, x, y, z, p.yaw);
  }

  /** every part across the dressed cells as one draw each */
  private rebuild(): void {
    const scene = this.page.view.scene;
    if (this.instanced) {
      scene.remove(this.instanced);
      for (const m of this.instanced.children) { (m as THREE.InstancedMesh).geometry.dispose(); (m as THREE.InstancedMesh).dispose(); }
    }
    const chunks = [...this.cells.values()].map((c) => c.chunk).filter((c): c is KitChunk => c !== null);
    this.instanced = Chunk.instanced(chunks);
    scene.add(this.instanced);
    this.dirty = false;
  }

  /** the city's own meshes, as they stream in, take the night material; far shells stay out of the mirror */
  private reskin(): void {
    const scene = this.page.view.scene;
    for (const o of scene.children) {
      const m = o as THREE.Mesh;
      if (!m.isMesh || this.skinned.has(m) || !m.geometry?.getAttribute('tint')) continue;
      this.skinned.add(m);
      // a far shell is drawn through the merged copy below; a near cell is drawn as it is, but not in the mirror
      if (!m.castShadow) { m.layers.set(UNSEEN); this.shells.push(m); } else m.layers.set(LAYER_SMALL);
      m.material = this.shell.material;
      m.castShadow = m.receiveShadow = false;
    }
    // far shells, a hundred draws as they come, are joined into four by the quarter of the sky they stand in
    this.shells = this.shells.filter((m) => m.parent === scene);
    const sig = this.shells.filter((m) => m.visible).map((m) => m.id).join(',');
    if (sig === this.shellSig) return;
    this.shellSig = sig;
    for (const m of this.far) { scene.remove(m); m.geometry.dispose(); }
    this.far = [];
    const mid = this.focus.getCenter(new THREE.Vector3());
    for (let q = 0; q < 4; q++) {
      const part = this.shells.filter((m) => { const c = m.geometry.boundingSphere!.center; return m.visible && (c.x >= mid.x ? 1 : 0) + (c.z >= mid.z ? 2 : 0) === q; });
      if (!part.length) continue;
      const nv = part.reduce((a, m) => a + m.geometry.getAttribute('position').count, 0), ni = part.reduce((a, m) => a + m.geometry.index!.count, 0);
      const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), tint = new Uint8Array(nv * 4), idx = new Uint32Array(ni);
      let v = 0, i = 0;
      for (const m of part) {
        const g = m.geometry, n = g.getAttribute('position').count, ix = g.index!.array;
        pos.set(g.getAttribute('position').array as Float32Array, v * 3);
        nor.set(g.getAttribute('normal').array as Int8Array, v * 4);
        tint.set(g.getAttribute('tint').array as Uint8Array, v * 4);
        for (let k = 0; k < ix.length; k++) idx[i + k] = ix[k] + v;
        v += n; i += ix.length;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
      g.setAttribute('tint', new THREE.BufferAttribute(tint, 4, true));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, this.shell.material);
      mesh.layers.set(LAYER_SMALL);
      mesh.name = 'far-shells';
      this.skinned.add(mesh);
      scene.add(mesh);
      this.far.push(mesh);
    }
  }

  private pose(m: Mover, feet: { x: number; y: number; z: number }, shown: boolean): void {
    const now = performance.now(), dt = this.last ? Math.min((now - this.last) / 1000, 0.1) : 0;
    this.last = now;
    this.body.update(dt, { pos: feet, facing: m.facing, vel: m.vel, grounded: m.grounded, mode: m.st, sprinting: m.sprinting, hookTarget: m.zip?.a ?? m.hook ?? null });
    if (this.lightCourier) this.look.lightActor(shown ? new THREE.Vector3(feet.x, feet.y, feet.z) : null, { power: 9 });
  }

  /** One frame, in place of the grey page's own. */
  frame(): void {
    const now = performance.now();
    if (now - this.checked > 300) { this.checked = now; this.reskin(); }
    if (this.dirty) this.rebuild();
    const info = this.page.renderer.info;
    info.autoReset = false;
    info.reset();
    this.look.frame((now - this.t0) / 1000);
    this.stats = { draws: info.render.drawCalls, tris: info.render.triangles };
  }

  /** What is dressed, for the report. */
  get count(): { cells: number; full: number; walls: number; slots: number; lamps: number } {
    const full = [...this.cells.values()].filter((c) => c.count);
    return { cells: this.cells.size, full: full.length, walls: full.reduce((a, c) => a + c.count!.walls, 0), slots: full.reduce((a, c) => a + c.count!.slots, 0), lamps: this.look.lamps.lamps.length };
  }
}
