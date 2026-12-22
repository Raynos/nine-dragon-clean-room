// Draws a ground: one joined mesh a cell, one material for everything, one sun with one shadow, and a haze. Plain on purpose:
// the look comes later and takes the place of `ground()` and the light. Node materials only, so WebGPU and WebGL2 both draw it.
//
// Cost a frame: one draw for each cell in view, and one more for each that throws a shadow (within SHADE metres).
import * as THREE from 'three/webgpu';
import { abs, attribute, color, float, fract, fwidth, max, mix, normalWorld, positionWorld, select, smoothstep, vec2 } from 'three/tsl';
import { NEAR } from '../actors/camera';
import type { Vec } from '../core/hook';
import type { Label } from '../core/place';
import type { CellId } from '../core/space';
import type { CellMeshes } from '../core/stream';
import type { Tier } from '../render/tier';
import type { Mesh, PageCell } from './cells';

/** a box of shadow this far (m) round the hero */
const SHADE = 34;
/** what each tone is, in the order cells.ts numbers them: floor, wall, pass, fail, land */
const HEX = [0x7b8087, 0xa1998c, 0x4a9a70, 0x9a6a58, 0x6f7a66];

/** a metre grid on every face, so that sizes can be read off the screen; gone before the lines crowd into a haze */
function plain(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0 }), n = abs(normalWorld), p = positionWorld, tone = (attribute('normal', 'vec4') as unknown as { w: ReturnType<typeof float> }).w.mul(127);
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
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

/** Another look for the same ground, handed to Page.open as `look`. What it leaves out stays plain. It is made when the
 *  renderer is ready and before any cell is in. With `light` it brings its own lights, and the plain sun and fill are not there. */
export interface Look {
  /** for the joined mesh of every cell: the attributes are position, and normal with the tone in w (cells.ts) */
  material?: THREE.Material;
  /** once a frame, before it is drawn: where he stands */
  light?(feet: Vec): void;
  /** in place of renderer.render */
  draw?(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void;
  /** the picture in CSS pixels, and how many real ones to each */
  size?(w: number, h: number, ratio: number): void;
  /** a cell has come in, with its mesh in the scene; and before it goes out */
  add?(id: CellId, cell: PageCell, mesh: THREE.Mesh): void;
  remove?(id: CellId): void;
}
export type MakeLook = (renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, tier: Tier) => Look | Promise<Look>;

export class Drawing implements CellMeshes {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, NEAR, 900);
  readonly sun = new THREE.DirectionalLight(0xfff0dd, 3);
  readonly fill = new THREE.HemisphereLight(0xbfd4e6, 0x6a6058, 1.5);
  readonly sunFrom = new THREE.Vector3(26, 52, 30);
  material: THREE.Material = plain();
  private own: Look = {};
  private readonly cells = new Map<CellId, THREE.Mesh>();
  /** triangles in the cells that are in */
  triangles = 0;
  bytes = 0;

  constructor(readonly renderer: THREE.WebGPURenderer, tier: Tier) {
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

  add(id: CellId, data: PageCell): void {
    this.remove(id);
    const g = toGeometry(data.mesh), m = new THREE.Mesh(g, this.material);
    m.position.set(...data.mesh.at); m.name = id; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    this.cells.set(id, m); this.scene.add(m);
    this.triangles += data.mesh.idx.length / 3; this.bytes += size(g);
    this.own.add?.(id, data, m);
  }
  remove(id: CellId): void {
    const m = this.cells.get(id); if (!m) return;
    this.own.remove?.(id);
    this.triangles -= m.geometry.index!.count / 3; this.bytes -= size(m.geometry);
    this.scene.remove(m); m.geometry.dispose(); this.cells.delete(id);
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
  look(eye: Vec, yaw: number, pitch: number, roll: number, fov: number): void {
    const c = this.camera; c.position.set(eye.x, eye.y, eye.z); c.rotation.set(pitch, yaw, roll, 'YXZ');
    if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
  }
  draw(): void { if (this.own.draw) this.own.draw(this.renderer, this.scene, this.camera); else this.renderer.render(this.scene, this.camera); }
}
const size = (g: THREE.BufferGeometry): number => Object.values(g.attributes).reduce((n, a) => n + (a.array as Float32Array).byteLength, g.index!.array.byteLength);
