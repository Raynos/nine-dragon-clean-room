// A shallow tray beneath the print. Gravity levels the surface when
// the tray tilts. Lifting the paper leaves a depression and a rebound.
import * as THREE from 'three/webgpu';
import { cameraPosition, dot, normalWorldGeometry, positionWorld, smoothstep, uniform, vec3 } from 'three/tsl';
import type { AudioEngine } from '../../audio/engine';
import { bulb } from './safelight';
import { rinse } from './rinse';
import { Draining } from './draining';
import type { WetPaper } from './wet-paper';
import { seeThrough } from '../../look/transparent';

const width = .284, length = .214, depth = .015;
const across = 25, along = 19;

// First standing modes of a rectangular basin with reflecting sides.
// Squared angular frequency in rad²/s² is g k tanh(k depth).
class Wave {
  h = 0;
  speed = 0;
  private readonly pull: number;
  private readonly drag: number;
  constructor(span: number, mode: number) {
    const k = Math.PI * mode / span;
    this.pull = 9.81 * k * Math.tanh(k * depth);
    this.drag = .67 * Math.sqrt(this.pull);
  }
  tick(dt: number, rest: number): void {
    this.speed += dt * ((rest - this.h) * this.pull - this.speed * this.drag);
    this.h += dt * this.speed;
  }
}

export class Developer {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardNodeMaterial>;
  private readonly point: THREE.BufferAttribute;
  private readonly drops: Draining;
  private readonly cross = new Wave(width, 1);
  private readonly third = new Wave(width, 3);
  private readonly draw = new Wave(length, 2);
  private readonly xs = new Float32Array(across * 2);
  private readonly zs = new Float32Array(along);
  private readonly still = new Float32Array(across * along);
  private readonly centre = uniform(new THREE.Vector3());
  private readonly axis = uniform(new THREE.Vector3(1,0,0));
  private above = 0;
  private lastSide = 0;
  private previous = 0;
  private delay = 0;
  private quiet = 5;

  constructor(scene: THREE.Object3D) {
    const g = new THREE.BufferGeometry(), triangles = [];
    this.point = new THREE.BufferAttribute(new Float32Array(across * along * 3), 3).setUsage(THREE.DynamicDrawUsage);
    for (let j = 0; j < along; j++) {
      const z = (length/2 - .0004) * Math.sin(Math.PI * (j / (along-1) - .5));
      this.zs[j] = Math.cos(2 * Math.PI * z / length);
      for (let i = 0; i < across; i++) {
        const x = (width/2 - .0004) * Math.sin(Math.PI * (i / (across-1) - .5));
        const n = i + j*across;
        this.xs[i*2] = Math.sin(Math.PI * x / width);
        this.xs[i*2+1] = Math.sin(3 * Math.PI * x / width);
        // Surface tension lifts a thin meniscus at the glazed rim.
        const edge = Math.min(width/2 - Math.abs(x), length/2 - Math.abs(z));
        this.still[n] = .006 + depth + .0017 * Math.exp(-edge / .0027);
        this.point.setXYZ(n,x,this.still[n]!,z);
        if (i && j) triangles.push(n-across-1,n-1,n,n-across-1,n,n-across);
      }
    }
    g.setAttribute('position', this.point);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.point.count * 3),3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(triangles);
    g.computeVertexNormals();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,.021,0),.18);
    const liquid = new THREE.MeshStandardNodeMaterial({
      transparent: true, depthWrite: false, color: 0x594633, roughness: .14,
    });
    // Reflect the eye off the water and intersect the ray with the
    // actual strip of glass. The meniscus picks it up at different angles.
    const n = normalWorldGeometry, v = cameraPosition.sub(positionWorld).normalize();
    const ray = n.mul(dot(v,n).mul(2)).sub(v);
    const t = this.centre.y.sub(positionWorld.y).div(ray.y.max(.02));
    const hit = positionWorld.add(ray.mul(t)).sub(this.centre);
    const axis = this.axis, at = dot(hit,axis).clamp(-bulb.half,bulb.half);
    const distance = hit.sub(axis.mul(at)).length();
    const reflected = smoothstep(.006,.022,distance).oneMinus().add(
      smoothstep(.018,.064,distance).oneMinus().mul(.19));
    liquid.emissiveNode = vec3(1,.118,.024).mul(reflected).mul(3.8);
    liquid.opacityNode = reflected.mul(.5).add(.14);
    liquid.name = 'Liquid under the safelight';
    seeThrough(scene, liquid);
    this.mesh = new THREE.Mesh(g,liquid);
    this.mesh.name = 'Developer in the tray';
    this.drops = new Draining(this.mesh,.006+depth,depth);
  }

  follow(tray: THREE.Object3D, lift: number, dt: number, audio?: AudioEngine, paper?: WetPaper): void {
    if (this.mesh.parent !== tray) {
      tray.add(this.mesh);
      const top = tray.parent ?? tray;
      const {x,y,z} = bulb;
      top.localToWorld(this.centre.value.set(x,y,z));
      this.axis.value.setFromMatrixColumn(top.matrixWorld,0).normalize();
    }
    const fraction = Math.min(1,lift / .18);
    const roll = tray.rotation.z;
    if (Math.abs(roll - this.previous) > 1e-5 || this.above !== fraction) this.quiet = 0;
    if (this.quiet > 4) return;
    this.previous = roll;
    this.quiet += dt;
    this.delay -= dt;
    const rising = fraction > .43, free = rising && this.above <= .43;
    if (free) rinse(audio,.10,1,true);
    this.drops.follow(dt,tray,paper,rising,free);
    const side = Math.sign(-roll);
    if (!lift && this.delay <= 0 && Math.abs(roll) > .024 && side !== this.lastSide) {
      this.lastSide = side;
      this.delay = .14;
      rinse(audio, side * .26, Math.min(.8,.42 + 9 * Math.abs(this.cross.speed)));
    }
    // Removing a thin sheet displaces about 7 ml. Pulling it free
    // with the tongs gives the middle of the surface one short impulse.
    this.draw.speed -= Math.max(0,fraction - this.above) * .063;
    this.above = fraction;
    const slope = -4 * width * Math.tan(roll) / (Math.PI * Math.PI);
    for (let left = Math.min(dt,.25); left > 0; left -= 1/120) {
      const step = Math.min(left,1/120);
      this.cross.tick(step,slope);
      this.third.tick(step,-slope / 9);
      this.draw.tick(step,0);
    }
    // Dissipate steep waves at the lip without changing the mean depth.
    const height = Math.abs(this.cross.h) + Math.abs(this.third.h) + Math.abs(this.draw.h);
    const scale = .0127 / Math.max(.0127,height);
    for (let j = 0; j < along; j++) {
      const end = this.draw.h * this.zs[j]!;
      for (let i = 0; i < across; i++) {
        const n = j*across + i;
        const wave = this.xs[i*2]! * this.cross.h + this.xs[i*2+1]! * this.third.h + end;
        const rings = rising ? this.drops.height(this.point.getX(n),this.point.getZ(n)) : 0;
        this.point.setY(n, this.still[n]! - .00011 * fraction + scale * wave + rings);
      }
    }
    this.point.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }

  stop(): void {
    this.drops.stop();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
