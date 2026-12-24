// Draws a ground: one joined mesh a cell, one material for everything, one sun with one shadow, and a haze. Plain on purpose:
// the look comes later and takes the place of `plain()` and the light. Node materials only, so WebGPU and WebGL2 both draw it.
//
// Cost a frame: one draw for each cell in view, and one more for each that throws a shadow (within SHADE metres). They share
// their buffers (src/draw/shared.ts), so the processor pays for one material and not for each.
import * as THREE from 'three/webgpu';
import { abs, attribute, color, float, fract, fwidth, max, mix, normalWorld, positionWorld, select, smoothstep, vec2 } from 'three/tsl';
import { NEAR } from '../actors/camera';
import type { Vec } from '../core/hook';
import type { Label } from '../core/place';
import type { CellId } from '../core/space';
import type { RoomStorey } from '../core/rooms';
import type { CellMeshes } from '../core/stream';
import { bounded } from '../draw/bounds';
import { SharedMeshes } from '../draw/shared';
import { Whole, type Room } from '../draw/whole';
import type { FarMeshes } from '../far/far';
import type { Tier } from '../render/tier';
import { joinMesh, type Mesh, type PageCell } from './cells';

/** a box of shadow this far (m) round the hero */
const SHADE = 34;
/** Room in one set of buffers for the cells beyond. three writes the shader's text again for every set, 20 ms each time, so there are few. The game's own city
 *  has one, of its exact size (`whole`) */
const FAR = { vertices: 1_200_000, indices: 1_700_000, pieces: 1024 } as const;
/** what each tone is, in the order cells.ts numbers them: floor, wall, pass, fail, land */
const HEX = [0x7b8087, 0xa1998c, 0x4a9a70, 0x9a6a58, 0x6f7a66];

/** a metre grid on every face, so that sizes can be read off the screen; gone before the lines crowd into a haze */
function plain(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0 }), n = abs(normalWorld), p = positionWorld, tone = (attribute('tone', 'vec4') as unknown as { x: ReturnType<typeof float> }).x.mul(255);
  const at = select(n.y.greaterThan(0.5), p.xz, select(n.x.greaterThan(0.5), p.zy, p.xy)), off = abs(fract(at.sub(0.5)).sub(0.5)), w = fwidth(at);
  const line = smoothstep(vec2(0), w.mul(1.5), off).oneMinus().mul(smoothstep(0.12, 0.45, w).oneMinus());
  let c = color(HEX[0]) as unknown as ReturnType<typeof mix>;
  for (let i = 1; i < HEX.length; i++) c = select(tone.greaterThan(i - 0.5), color(HEX[i]), c) as unknown as typeof c;
  m.colorNode = mix(c, c.mul(0.55), max(line.x, line.y));
  return m;
}

export function toGeometry(m: Mesh): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.nrm, 4, true));
  // (in shared buffers a shader never sees the normal's fourth number, so the tone has four bytes of its own: the first is it, the other three are the paint, where there is any)
  const tone = new Uint8Array(m.nrm.length); for (let i = 0, p = 0; i < tone.length; i += 4) { tone[i] = m.nrm[i + 3]; if (m.paint) for (let k = 1; k < 4; k++) tone[i + k] = m.paint[p++]; }
  g.setAttribute('tone', new THREE.BufferAttribute(tone, 4, true));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  return bounded(g);
}

/** Another look for the same ground, handed to Page.open as `look`. What it leaves out stays plain. It is made when the
 *  renderer is ready and before any cell is in. With `light` it brings its own lights, and the plain sun and fill are not there. */
export interface Look {
  /** for the joined mesh of every cell, all in shared buffers: the attributes are position, normal, and tone (vec4, the tone in x, 0 to 1 for 0 to 255) */
  material?: THREE.Material;
  /** and for the cells beyond those (left out: the same). Same attributes */
  far?: THREE.Material;
  /** once a frame, before it is drawn: where he stands */
  light?(feet: Vec): void;
  /** in place of renderer.render */
  draw?(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void;
  /** the picture in CSS pixels, and how many real ones to each */
  size?(w: number, h: number, ratio: number): void;
  /** a cell has come in, and is drawn; and before it goes out */
  add?(id: CellId, cell: PageCell): void;
  remove?(id: CellId): void;
}
export type MakeLook = (renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, tier: Tier) => Look | Promise<Look>;

export class Drawing implements CellMeshes {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly sun = new THREE.DirectionalLight(0xfff0dd, 3);
  readonly fill = new THREE.HemisphereLight(0xbfd4e6, 0x6a6058, 1.5);
  readonly sunFrom = new THREE.Vector3(26, 52, 30);
  material: THREE.Material = plain();
  private own: Look = {};
  /** made with the first piece, when the material is known */
  private shared: SharedMeshes | null = null;
  private farShared: SharedMeshes | null = null;
  private farWhole: Whole | null = null;
  private readonly sizes = new Map<string, { triangles: number; bytes: number }>();
  /** triangles and bytes of the cells and rooms that are in (the shared buffers hold more: Drawing.held) */
  triangles = 0;
  bytes = 0;
  get held(): number { return (this.shared?.stats.bytes ?? 0) + (this.farShared?.stats.bytes ?? 0) + (this.farWhole?.bytes ?? 0); }

  constructor(readonly renderer: THREE.WebGPURenderer, tier: Tier, camera?: THREE.PerspectiveCamera) {
    this.camera = camera ?? new THREE.PerspectiveCamera(60, 1, NEAR, 900);
    const haze = new THREE.Color(0x93a4b1), s = this.scene;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    s.background = haze; s.fog = new THREE.Fog(haze, 90, 520);
    const c = this.sun.shadow.camera; Object.assign(c, { left: -SHADE, right: SHADE, top: SHADE, bottom: -SHADE, near: 1, far: 140 });
    this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(tier.shadowMap); this.sun.shadow.normalBias = 0.05; this.sun.shadow.bias = -0.0003;
    s.add(this.sun, this.sun.target, this.fill);
  }
  /** before the first cell is in */
  async use(make: MakeLook, tier: Tier): Promise<void> {
    const look = this.own = await make(this.renderer, this.scene, this.camera, tier);
    if (look.material) this.material = look.material;
    if (look.light) this.scene.remove(this.sun, this.sun.target, this.fill);
  }

  add(id: CellId, data: PageCell): void { this.remove(id); this.put(id, data.mesh); this.own.add?.(id, data); }
  remove(id: CellId): void { if (!this.sizes.has(id)) return; this.own.remove?.(id); this.take(id); }
  has(id: CellId): boolean { return this.sizes.has(id); }
  /** the same cell with other blocks in it: a room has opened, a building is gone. Its light stays as it was */
  again(id: CellId, data: PageCell): void { this.put(id, data.mesh); }
  /** The same in two steps, for many cells that have to change in one picture: each is put in unseen, `by` whom (a district), and later they change places with those that are drawn */
  readies(id: CellId, by: string, { mesh: m }: PageCell): void {
    const name = `${by} next ${id}`; this.shared?.remove(name); if (!m.idx.length) { this.ready.set(name, { triangles: 0, bytes: 0 }); return; }
    const g = toGeometry(m), all = this.near(); all.add(name, g, AT.makeTranslation(...m.at)); all.show(name, false); this.ready.set(name, { triangles: m.idx.length / 3, bytes: size(g) });
  }
  /** false: nothing was put in for it */
  shows(id: CellId, by: string): boolean {
    const name = `${by} next ${id}`, is = this.ready.get(name); if (!is) return false; this.ready.delete(name); this.take(id);
    if (this.shared?.has(name)) this.shared.become(name, id); this.sizes.set(id, is); this.triangles += is.triangles; this.bytes += is.bytes; return true;
  }
  /** whatever is still unseen of his goes */ unreadies(by: string): void { for (const name of this.ready.keys()) if (name.startsWith(`${by} next `)) { this.shared?.remove(name); this.ready.delete(name); } }
  private readonly ready = new Map<string, { triangles: number; bytes: number }>();
  private near(): SharedMeshes { if (!this.shared) { this.shared = new SharedMeshes(this.material, { shadow: true, name: 'the city, near' }); this.scene.add(this.shared.group); } return this.shared; }
  /** all the storeys of a building that are in, as one piece: a draw a house and not a draw a storey (joining 500 boxes takes about 0.4 ms) */
  rooms(building: string, storeys: readonly RoomStorey[]): void {
    const id = `rooms ${building}`, r = storeys[0]; if (!r) { this.take(id); return; }
    this.put(id, joinMesh(storeys.flatMap((s) => s.boxes), undefined, [(r.min.x + r.max.x) / 2, (r.min.y + r.max.y) / 2, (r.min.z + r.max.z) / 2]));
  }

  /** the cells beyond (src/far): the same material, without shadows either way */
  readonly far: FarMeshes<Mesh> = {
    add: (id, m) => {
      if (!this.farShared) { this.farShared = new SharedMeshes(this.own.far ?? this.material, { ...FAR, name: 'the city, far' }); this.scene.add(this.farShared.group); }
      if (m.idx.length) this.farShared.add(id, toGeometry(m), AT.makeTranslation(...m.at));
    },
    remove: (id) => this.farShared?.remove(id),
    show: (id, on) => { if (this.farShared?.has(id)) this.farShared.show(id, on); },
  };

  /** The same for a city whose cells beyond are all known, in the order given: fewer draws, and the page keeps no copy of them. Asked for before the first is added */
  whole(rooms: ReadonlyMap<string, Room>): FarMeshes<Mesh> {
    const w = this.farWhole = new Whole(this.own.far ?? this.material, rooms, 'Shared • the city, far'); this.scene.add(w.mesh);
    return { add: (id, m) => w.add(id, toGeometry(m), m.at), remove: (id) => w.remove(id), show: (id, on) => w.show(id, on) };
  }
  /** now and then */ tick(): void { this.farWhole?.tick(this.renderer); }

  private put(id: string, m: Mesh): void {
    this.take(id); if (!m.idx.length) { this.sizes.set(id, { triangles: 0, bytes: 0 }); return; }
    const g = toGeometry(m), is = { triangles: m.idx.length / 3, bytes: size(g) };
    this.near().add(id, g, AT.makeTranslation(...m.at)); this.sizes.set(id, is); this.triangles += is.triangles; this.bytes += is.bytes;
  }
  private take(id: string): void {
    const is = this.sizes.get(id); if (!is) return;
    this.shared?.remove(id); this.sizes.delete(id); this.triangles -= is.triangles; this.bytes -= is.bytes;
  }

  label(l: Label): void {
    const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 1024; c.height = 128;
    x.font = '600 72px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f4efe4'; x.strokeStyle = '#20242a'; x.lineWidth = 12; x.strokeText(l.text, 512, 64, 1000); x.fillText(l.text, 512, 64, 1000);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 1), new THREE.MeshBasicNodeMaterial({ map, transparent: true, depthWrite: false }));
    m.position.set(l.x, l.y, l.z); m.rotation.y = l.turn ?? 0; this.scene.add(m);
  }
  /** a thing that is drawn and never solid, such as an awning's cloth */
  sheet(x: number, y: number, z: number, hx: number, hy: number, hz: number, hex: number, alpha = 1): void {
    const m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), new THREE.MeshStandardNodeMaterial({ color: hex, roughness: 0.8, transparent: alpha < 1, opacity: alpha }));
    m.position.set(x, y, z); m.castShadow = alpha === 1; m.receiveShadow = true; this.scene.add(m);
  }

  size(w: number, h: number, ratio: number): void {
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h); this.camera.updateProjectionMatrix();
    this.own.size?.(w, h, ratio);
  }
  /** the light goes with him, in whole steps of the shadow's own grid, so that its edges do not crawl */
  light(at: Vec): void {
    if (this.own.light) { this.own.light(at); return; }
    const step = (SHADE * 2) / this.sun.shadow.mapSize.x * 8, snap = (v: number) => Math.round(v / step) * step;
    this.sun.target.position.set(snap(at.x), snap(at.y), snap(at.z)); this.sun.position.copy(this.sun.target.position).add(this.sunFrom);
  }
  look(eye: Vec, yaw: number, pitch: number, roll: number, fov: number, near = NEAR): void {
    const c = this.camera; c.position.set(eye.x, eye.y, eye.z); c.rotation.set(pitch, yaw, roll, 'YXZ');
    if (c.fov !== fov || c.near !== near) { c.fov = fov; c.near = near; c.updateProjectionMatrix(); }
  }
  /** the ground is left: what it holds on the card goes */
  dispose(): void { this.shared?.dispose(); this.farShared?.dispose(); this.farWhole?.dispose(); this.shared = this.farShared = this.farWhole = null; this.material.dispose(); this.own.far?.dispose(); this.sun.dispose(); this.sizes.clear(); }
  draw(): void { if (this.own.draw) this.own.draw(this.renderer, this.scene, this.camera); else this.renderer.render(this.scene, this.camera); }
}
const AT = new THREE.Matrix4();
const size = (g: THREE.BufferGeometry): number => Object.values(g.attributes).reduce((n, a) => n + (a.array as Float32Array).byteLength, g.index!.array.byteLength);
