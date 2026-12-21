// Draws the grey city through the stream's mesh hook: one mesh a cell, all in one material. Storey lines,
// windows, stair treads and paving joints are drawn by the material, so scale reads and no triangle is spent.
import * as THREE from 'three/webgpu';
import { abs, attribute, float, floor, fract, fwidth, hash, max, mix, normalWorld, positionWorld, select, smoothstep, step, vec2, vec3 } from 'three/tsl';
import type { Vec } from '../core/hook';
import type { CellData } from '../core/place';
import { cellMid, type CellId, CELLS } from '../core/space';
import type { CellMeshes } from '../core/stream';
import { M } from '../metrics';
import { STOREY } from './columns';
import type { LiveCell } from './generate';
import type { CitySource } from './source';
import { TONES, type CellMesh } from './mesh';

/** shells stand this far out: the longest clear look in the city is under it */
const SEE = 200;

function greybox(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92 });
  const tint = attribute('tint', 'vec4') as any, p = positionWorld, n = abs(normalWorld);
  const is = (t: (typeof TONES)[number]) => { const d = abs(tint.w.mul(255).sub(TONES.indexOf(t))); return d.lessThan(0.5); };
  const flat = n.y.greaterThan(0.5);
  /** a line `w` metres wide at every whole number of `v`, gone before lines crowd */
  const line = (v: any, w: number, every: number) => {
    const f = fwidth(v), off = abs(fract(v.sub(0.5)).sub(0.5));
    return smoothstep(float(w / every / 2), f.add(w / every / 2), off).oneMinus().mul(smoothstep(0.25, 0.8, f).oneMinus());
  };
  // ---- walls: a line at each storey, a window to most bays, some of them lit
  const u = select(n.x.greaterThan(0.5), p.z, p.x), bay = vec2(u.div(2), p.y.div(STOREY)), cell = floor(bay), at = fract(bay);
  const pick = hash(cell.x.mul(17.13).add(cell.y.mul(311.7)).add(floor(p.x.add(p.z).div(16)).mul(7.7)));
  const pane = step(0.2, at.x).mul(step(at.x, 0.8)).mul(step(0.28, at.y)).mul(step(at.y, 0.72)).mul(step(0.42, pick));
  const near = smoothstep(0.2, 0.7, max(fwidth(bay.x), fwidth(bay.y))).oneMinus();
  const wall = is('wall').and(flat.not());
  const block = hash(floor(p.y.div(STOREY * 4)).mul(13.1).add(floor(u.div(14)).mul(3.7))).mul(0.24).add(0.86);
  const facade = tint.xyz.mul(block).mul(line(bay.y, 0.22, STOREY).mul(0.35).oneMinus());
  const glass = mix(vec3(0.12, 0.14, 0.16), vec3(0.62, 0.47, 0.25), step(0.86, pick));
  // ---- paving: treads where it slopes, joints where it is level
  const slope = n.y.lessThan(0.9965), tread = line(p.y.div(0.175), 0.05, 0.175), joint = max(line(p.x.div(2), 0.05, 2), line(p.z.div(2), 0.05, 2));
  const paved = tint.xyz.mul(select(slope, tread.mul(0.45), joint.mul(0.22)).oneMinus());
  m.colorNode = select(wall, mix(facade, glass, pane.mul(near)), select(flat, paved, tint.xyz)) as any;
  m.emissiveNode = select(wall, vec3(1, 0.68, 0.32).mul(pane).mul(step(0.86, pick)).mul(near).mul(0.5), select(is('shop'), tint.xyz.mul(0.5), vec3(0))) as any;
  return m;
}

export class CityLook implements CellMeshes {
  private readonly cells = new Map<CellId, THREE.Mesh>();
  private readonly shells = new Map<CellId, THREE.Mesh | null>();
  private readonly mat = greybox();
  private readonly mark: THREE.Mesh;
  private checked = 0;

  constructor(private scene: THREE.Scene, private source: CitySource) {
    const jade = new THREE.MeshStandardNodeMaterial({ color: 0x9cf5d6, emissive: 0x9cf5d6, emissiveIntensity: 0.9 });
    this.mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), jade);
    this.mark.visible = false;
    scene.add(this.mark);
  }
  private mesh(id: CellId, m: CellMesh, near: boolean): THREE.Mesh {
    const g = new THREE.BufferGeometry(), c = cellMid(id);
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 4, true));
    g.setAttribute('tint', new THREE.BufferAttribute(m.tint, 4, true));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.x, c.y, c.z), M.cellSize * 0.95);
    const mesh = new THREE.Mesh(g, this.mat);
    mesh.receiveShadow = true;
    mesh.castShadow = near;
    this.scene.add(mesh);
    return mesh;
  }
  private drop(mesh: THREE.Mesh | null | undefined): void { if (mesh) { this.scene.remove(mesh); mesh.geometry.dispose(); } }

  add(id: CellId, data: CellData): void {
    const m = (data as LiveCell).mesh;
    if (m.idx.length) this.cells.set(id, this.mesh(id, m, true));
    const s = this.shells.get(id);
    if (s) s.visible = false;
  }
  remove(id: CellId): void {
    this.drop(this.cells.get(id));
    this.cells.delete(id);
    const s = this.shells.get(id);
    if (s) s.visible = true;
  }
  /** once a frame: shells come and go with the hero, and the marked anchor shines */
  draw(now: number, eye: Vec, hook: Vec | null): void {
    this.mark.visible = hook !== null;
    if (hook) this.mark.position.set(hook.x, hook.y, hook.z);
    if (now - this.checked < 500) return;
    this.checked = now;
    const want: [number, CellId][] = [];
    for (let i = 0; i < CELLS; i++) for (let j = 0; j < CELLS; j++) for (let k = 0; k < CELLS; k++) {
      const id: CellId = `${i},${j},${k}`, c = cellMid(id), d = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z);
      if (d < SEE) { if (!this.shells.has(id)) want.push([d, id]); }
      else if (d > SEE + 48 && this.shells.get(id) !== undefined) { this.drop(this.shells.get(id)); this.shells.delete(id); }
    }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, id] of want.slice(0, 12)) {
      this.shells.set(id, null);
      this.source.shell(id).then((m) => {
        if (!this.shells.has(id)) return;
        const mesh = m.idx.length ? this.mesh(id, m, false) : null;
        if (mesh) mesh.visible = !this.cells.has(id);
        this.shells.set(id, mesh);
      }, () => this.shells.delete(id));
    }
  }
  get busy(): boolean { return [...this.shells.values()].some((s) => s === undefined); }
}
