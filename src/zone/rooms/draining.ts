// A bead breaks from the two low points on the free edge. Keep its
// impact in step with rinse.ts, which schedules these on the audio clock.
import * as THREE from 'three/webgpu';
import type { WetPaper } from './wet-paper';

const impacts = [.162,.265];
const gravity = 9.81;

export class Draining {
  private readonly bead: THREE.Mesh<THREE.SphereGeometry,THREE.Material>;
  private readonly near = new THREE.Vector3();
  private readonly rings: {x:number; z:number; t:number; strength:number}[] = [];
  private next = 0;
  private time = -1;
  private falling = 0;
  private readonly speed: number;

  constructor(surface: THREE.Mesh, private readonly level: number, depth: number) {
    this.bead = new THREE.Mesh(new THREE.SphereGeometry(.0025,8,6),surface.material as THREE.Material);
    this.bead.name = 'Developer falling from the enlargement';
    this.bead.visible = false;
    surface.add(this.bead);
    this.speed = Math.sqrt(gravity * depth);
  }

  follow(dt: number, tray: THREE.Object3D, paper: WetPaper | undefined, rising: boolean, start: boolean): void {
    if (!paper || !rising) {
      this.bead.visible = false;
      this.time = -1;
      this.next = this.rings.length = 0;
      return;
    }
    if (start) this.time = 0;
    else if (this.time < 0) return;
    else this.time += dt;
    const hit = impacts[this.next];
    if (!hit) return;
    const a = this.bead.position;
    if (!this.bead.visible) {
      const p = tray.worldToLocal(paper.edge(this.next,this.near));
      // First instant from which gravity carries a drop to the tray
      // before the impact. A slow frame may cross both instants.
      const free = Math.max(0,hit-this.time);
      if (this.time < hit && p.y - this.level < .5 * gravity * free * free) return;
      a.copy(p);
      this.bead.visible = true;
      this.falling = this.time;
    }
    if (this.time >= hit) {
      this.rings.push({x:a.x,z:a.z,t:hit,strength:this.next ? .0011 : .00155});
      this.bead.visible = false;
      this.next++;
    } else {
      const t = this.time-this.falling, duration = hit-this.falling;
      a.y = this.level + .5 * gravity * (duration*duration - t*t);
      const stretch = 1 + .48*t/duration;
      this.bead.scale.set(1/Math.sqrt(stretch),stretch,1/Math.sqrt(stretch));
    }
  }

  height(x: number,z: number): number {
    let h = 0;
    for (const ring of this.rings) {
      const age = this.time-ring.t;
      if (age > .56) continue;
      const dx = x-ring.x, dz = z-ring.z;
      const d = (Math.sqrt(dx*dx+dz*dz)-this.speed*age)/.013;
      if (Math.abs(d) < 3) h += ring.strength*(2*d*d-1)*Math.exp(-d*d-5*age);
    }
    return h;
  }

  stop(): void {
    this.bead.removeFromParent();
    this.bead.geometry.dispose();
  }
}
