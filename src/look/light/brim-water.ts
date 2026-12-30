import { Matrix4, Vector3 } from 'three/webgpu';
import type { Cane } from '../../faces/hat';
import { clamp, Rng } from '../../core/rng';

type Falls = (from: Vector3, tip: number, x: number, y: number, z: number, width: number, life: number) => void;
const SITES = 13;

/** Volume in ml. At a small wet contact of radius a metres the
 * supporting force is at most 2 pi a gamma. A neck parts sooner and
 * leaves some water on the thread. Water has a density near 1 g/ml. */
function threshold(contact: number, acceleration: number): number {
  return .71 * 2 * Math.PI * contact * .072 * 1000 / acceleration;
}

/** Water pinned under the lashing of the hat. Keep its state over
 * changes of head detail. The glass beads are local, the drops world. */
export class BrimWater {
  source?: Cane;
  private readonly rand = new Rng(29251);
  private readonly rim = Array.from({ length: SITES }, (_, i) => ({
    angle: 2 * Math.PI * i / SITES + .019 * Math.sin(i * 6.7),
    x: 0, z: 0,
    contact: this.rand.range(.00071, .00138),
    ml: 0, weight: 0, acceleration: 9.81,
    at: new Vector3(), before: new Vector3(), velocity: new Vector3(),
  }));
  readonly velocity = new Vector3();
  private readonly centre = new Vector3();
  private readonly at = new Vector3();
  private readonly speed = new Vector3();
  private readonly local = new Matrix4();
  private readonly normal = new Vector3();
  private tracking = false;

  advance(dt: number, wind: Vector3, shed: Falls): void {
    const cap = this.source;
    if (!cap || (!cap.falling && cap.wet.value < .012)) {
      if (this.tracking) {
        this.tracking = false;
        this.velocity.set(0,0,0);
        for (const site of this.rim) site.ml = 0;
      }
      return;
    }
    const { frame, shape } = cap, { at, centre, velocity: v, normal, local } = this;
    frame.updateWorldMatrix(true, false);
    const m = frame.matrixWorld;
    at.setFromMatrixPosition(m);
    const gap = !this.tracking || dt > .15 || at.distanceToSquared(centre) > (dt*19 + .085)**2;
    if (gap) v.set(0,0,0);
    else v.subVectors(at, centre).multiplyScalar(1/dt);
    this.tracking = true;
    centre.copy(at);
    const scale = normal.setFromMatrixColumn(m, 1).length();
    normal.multiplyScalar(1 / Math.max(.001, scale));
    // Flux through the inclined circle. The same rain rate and
    // terminal fall speed are used for the silk above his hand.
    const flux = clamp(normal.y + (normal.dot(v) - normal.dot(wind)) / 10.75, 0, 2);
    const incoming = cap.falling * Math.PI * (shape.radius * scale)**2 * 14/3.6 * flux;
    const supply = incoming * dt * (.34 + .53 * cap.wet.value);
    const glass = cap.beads[shape.deep ? 0 : 1];
    let total = 0;
    for (const site of this.rim) {
      // At the torn notch the water reaches the surviving end of
      // the binding. Never emit a drop from the missing wedge.
      const a = shape.cut + (site.angle === 0 && shape.deep ? shape.wide * 1.2 : site.angle);
      site.x = Math.sin(a) * shape.radius;
      site.z = Math.cos(a) * shape.radius;
      site.before.copy(site.at);
      site.at.set(site.x, -.008, site.z).applyMatrix4(m);
      site.weight = clamp(1 + 10 * (centre.y - site.at.y), .17, 2.2);
      total += site.weight;
    }
    const follow = -Math.expm1(-dt / .068);
    for (let i = 0; i < SITES; i++) {
      const site = this.rim[i], { at: p, velocity, before } = site;
      const speed = this.speed.subVectors(p, before).multiplyScalar(1/dt);
      if (gap || speed.lengthSq() > 22*22) {
        velocity.copy(v); site.acceleration = 9.81;
      } else {
        const a = Math.hypot(speed.x-velocity.x, speed.y-velocity.y+dt*9.81, speed.z-velocity.z)/dt;
        site.acceleration += (clamp(a, 4, 24) - site.acceleration)*follow;
        velocity.copy(speed);
      }
      if (!incoming) site.ml *= Math.exp(-dt*1.26);
      else site.ml += supply * site.weight/total;
      const limit = threshold(site.contact, site.acceleration);
      if (site.ml > limit) {
        const out = this.rand.range(.088,.29) / shape.radius;
        const radius = Math.cbrt(limit * 3e-6 / (4*Math.PI));
        shed(p, -2-i, velocity.x + out*(p.x-centre.x), velocity.y - .21,
          velocity.z + out*(p.z-centre.z), radius, this.rand.range(.21,.36));
        site.ml -= limit;
        site.contact = this.rand.range(.00071,.00138);
      }
      // Equal volume as the neck stretches. In the distance there's
      // no glass mesh, but the same water still leaves the courier.
      if (!glass?.visible || i >= glass.count) continue;
      const long = 1.08 + .68*clamp(site.ml / limit, 0, 1);
      const r = Math.cbrt((site.ml+.001) * 3e-6 / (4*Math.PI*long));
      local.makeScale(r, r*long, r).setPosition(site.x, -.0068 - .77*r*long, site.z);
      glass.setMatrixAt(i, local);
    }
    if (glass?.visible) glass.instanceMatrix.needsUpdate = true;
  }
}
