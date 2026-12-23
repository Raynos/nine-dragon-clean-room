// Things out of the art catalogues, standing in groups: a group near him wears its fine form, one further off its flat one (some 200 triangles a thing
// instead of 2,000 to 6,000). A group and catalogue is one draw; with none of them near, a catalogue is one. They throw no shadow of the sun: the lamps light them.
import * as THREE from 'three/webgpu';
import type { Props } from '../../look/catalogue/catalogue';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';

/** nearer than this to a group's middle, less its own reach, it is fine (m) */
const FINE = 15;
interface Put { props: Props<string>; name: string; at: V3; turn: number; paint?: string; dirt?: number }
export class Stood {
  readonly group = new THREE.Group(); private readonly lists = new Map<string, Put[]>(); private readonly cells: { x: number; y: number; z: number; reach: number; fine: THREE.Group; far: THREE.Group }[] = []; /** the flat forms of all groups together, a draw for each catalogue: for as long as none of them is near */ private whole: THREE.Group | null = null;
  put<K extends string>(cell: string, props: Props<K>, name: K, at: V3, turn: number, o: { paint?: string; dirt?: number } = {}): void { const l = this.lists.get(cell) ?? []; l.push({ props: props as unknown as Props<string>, name, at, turn, ...o }); this.lists.set(cell, l); }
  /** (it draws a thing at a time and lets a picture through every 5 ms: at the square's bridge this would be one long stop) */
  async done(): Promise<THREE.Group> {
    let t = performance.now(); const rest = async (): Promise<void> => { if (performance.now() - t < 5) return; await new Promise((r) => { setTimeout(r, 16); }); t = performance.now(); };
    const form = async (list: readonly Put[], near: 0 | 2): Promise<THREE.Group> => { const g = new THREE.Group(); for (const props of new Set(list.map((p) => p.props))) { const q = new Green(); for (const p of list) if (p.props === props) { await rest(); q.at(p.at, p.turn, () => { props.put(q, p.name, { near, ...(p.paint ? { paint: p.paint } : {}), ...(p.dirt === undefined ? {} : { dirt: p.dirt }) }); }); } await rest(); const m = props.mesh(q); m.castShadow = false; m.receiveShadow = true; g.add(m); } this.group.add(g); return g; };
    for (const list of this.lists.values()) {
      const n = list.length, x = list.reduce((s, p) => s + p.at[0], 0) / n, y = list.reduce((s, p) => s + p.at[1], 0) / n, z = list.reduce((s, p) => s + p.at[2], 0) / n, reach = Math.max(...list.map((p) => Math.hypot(p.at[0] - x, p.at[2] - z)));
      this.cells.push({ x, y, z, reach, fine: await form(list, 2), far: await form(list, 0) });
    }
    if (this.cells.length > 1) this.whole = await form([...this.lists.values()].flat(), 0);
    this.see({ x: 0, y: 0, z: 0 }); return this.group;
  }
  see(eye: { x: number; y: number; z: number }): void {
    let near = !this.whole; for (const c of this.cells) { c.fine.visible = Math.hypot(eye.x - c.x, eye.y - c.y, eye.z - c.z) - c.reach < FINE + (c.fine.visible ? 1.5 : 0); near ||= c.fine.visible; }
    for (const c of this.cells) c.far.visible = near && !c.fine.visible; if (this.whole) this.whole.visible = !near;
  }
}
