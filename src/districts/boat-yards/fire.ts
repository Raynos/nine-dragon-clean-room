// What burns in the boat builders' yard: the fire under the tar with its embers, and the sparks where somebody on the hull grinds a bolt down, some seconds of them and then a pause.
// Three draws. Their lamps are there from the start and only flicker, so nothing is lit anew.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, positionGeometry, time } from 'three/tsl';
import { Fn, float, floor, fract, hash, length, mix, normalize, sin, smoothstep, vec2, vec3 } from '../../look/tsl';
import { GRINDS, TARS, Y } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type V3 = readonly [number, number, number];
const additive = (): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
/** TSL: a square at `c` that faces the lens */
function facing(c: N, q: N, size: N): N { const off: N = normalize((cameraPosition as N).sub(c)), side: N = normalize(vec3(off.z, 1e-4, off.x.negate())); return c.add(side.mul(q.x.mul(size))).add(off.cross(side).mul(q.y.mul(size))); }
/** `many` squares, each with its number in `own` */
function squares(many: number): THREE.BufferGeometry {
  const one = new THREE.PlaneGeometry(1, 1), p = one.attributes.position!, g = new THREE.BufferGeometry(), at = new Float32Array(many * 12), own = new Float32Array(many * 4), index: number[] = [];
  for (let i = 0; i < many; i++) { for (let k = 0; k < 4; k++) { at.set([p.getX(k), p.getY(k), 0], (i * 4 + k) * 3); own[i * 4 + k] = i; } index.push(...[0, 2, 1, 2, 3, 1].map((k) => i * 4 + k)); }
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('own', new THREE.BufferAttribute(own, 1)); g.setIndex(index); one.dispose(); return g;
}
const mesh = (name: string, g: THREE.BufferGeometry, m: THREE.Material, order: number): THREE.Mesh => { const made = new THREE.Mesh(g, m); made.name = name; made.frustumCulled = false; made.renderOrder = order; return made; };
/** the foot of the fire */ const FOOT: V3 = [TARS[0], Y + .04, TARS[1]];

/** tongues that lick up round the pot: a sheet before it that turns to the lens */
function flames(): THREE.Mesh {
  const m = additive(), q: N = positionGeometry, c: N = vec3(...FOOT), off: N = (cameraPosition as N).sub(c), to: N = normalize(vec3(off.x, 0, off.z)), side: N = vec3(to.z, 0, to.x.negate());
  m.positionNode = c.add(to.mul(.46)).add(side.mul(q.x.mul(1.7))).add(vec3(0, q.y.add(.5).mul(1.25), 0));
  m.colorNode = Fn(() => {
    const t: N = time, y: N = q.y.add(.5).toVar(), x: N = q.x.mul(2.6).add(sin(y.mul(7).sub(t.mul(6.1))).mul(y).mul(.16)).add(sin(y.mul(15).sub(t.mul(11.3))).mul(y).mul(.08)).toVar();
    const tongue = (at: N, wide: number, high: N): N => { const v: N = y.div(high); return smoothstep(1, .25, x.sub(at).abs().div(float(wide).mul(float(1).sub(v).max(.001).pow(.75)))).mul(smoothstep(1, .8, v)); };
    // (low before the pot, and high on both sides of it)
    const all: N = tongue(float(0), .75, sin(t.mul(8.7)).mul(.08).add(.52)).max(tongue(sin(t.mul(2.3)).mul(.06).sub(.62), .46, sin(t.mul(10.9).add(1)).mul(.14).add(.78))).max(tongue(sin(t.mul(2.9)).mul(.06).add(.64), .44, sin(t.mul(9.7).add(2)).mul(.15).add(.68))).toVar(), hot: N = all.mul(float(1).sub(y.mul(1.1))).clamp(0, 1);
    return mix(vec3(1, .16, .015), vec3(1, .62, .17), hot).mul(all).mul(smoothstep(0, .1, y)).mul(smoothstep(.5, .42, q.x.abs())).mul(hot.mul(2.4).add(.6));
  })();
  return mesh('fire under the tar', new THREE.PlaneGeometry(1, 1), m, 8);
}
/** embers that go up from it, sway and are gone */
function embers(): THREE.Mesh {
  const k: N = (attribute('own', 'float') as N).mul(1.37), turn: N = (time as N).mul(hash(k).mul(.2).add(.3)).add(hash(k.add(9))), s: N = fract(turn), roll: N = k.add(floor(turn).mul(3.1)), q: N = positionGeometry, m = additive();
  const sway = (a: number): N => sin(s.mul(5).add(hash(roll.add(a)).mul(6.28))).mul(s).mul(.7).add(hash(roll.add(a + 1)).sub(.5).mul(.7)), c: N = vec3(...FOOT).add(vec3(sway(0), s.mul(hash(roll.add(4)).mul(2.4).add(2)).add(.4), sway(5)));
  m.positionNode = facing(c, q, float(.05).mul(float(1).sub(s.mul(.6)))); m.colorNode = vec3(2.6, .85, .17).mul(smoothstep(.5, .1, length(vec2(q.x, q.y)))).mul(smoothstep(1, .55, s)); return mesh('embers of the tar', squares(22), m, 9);
}

const MANY = 44, EVERY = 8.5, BURNS = 5, FALL = 4.9;
export interface Flare { at: V3; colour: V3; power: number; reach: number; kind: 'lamp'; /** how much of its power it has now */ live(): number }
export class Fire {
  readonly sparks: THREE.InstancedMesh; readonly meshes: readonly THREE.Mesh[]; private t = 1; private readonly at = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly way = new THREE.Vector3(); private readonly size = new THREE.Vector3(); private readonly along = new THREE.Vector3(0, 0, 1);
  constructor() {
    this.sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(.014, .014, .085), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(10, 4.4, 1), fog: false }), MANY); this.sparks.name = 'sparks on the hull'; this.sparks.frustumCulled = false; this.sparks.castShadow = false;
    this.meshes = [this.sparks, flames(), embers()]; this.draw(0);
  }
  /** how hard he grinds now, 0 to 1 */
  private get grinds(): number { const s = this.t % EVERY; return s > BURNS ? 0 : Math.min(1, s * 5, (BURNS - s) * 5); }
  draw(dt: number): void {
    this.t += dt; const now = this.t % EVERY, [x, y, z] = GRINDS;
    for (let i = 0; i < MANY; i++) {
      // (each flies its own short bow over the rail, again and again, but only sets out while he grinds)
      const life = .6 + (i * 37 % 11) * .05, s = (this.t + i * .173) % life, on = now - s > 0 && now - s < BURNS, n = Math.floor((this.t + i * .173) / life) * 1.7 + i * 2.399, vz = 1.3 + (i * 53 % 17) * .12, vx = -.9 + Math.sin(n) * .9, up = .6 + (Math.cos(n * 1.3) + 1) * .8;
      this.p.set(x + vx * s, y + up * s - FALL * s * s, z + vz * s); this.way.set(vx, up - 2 * FALL * s, vz).normalize(); this.sparks.setMatrixAt(i, this.at.compose(this.p, this.q.setFromUnitVectors(this.along, this.way), this.size.setScalar(on ? 1 - s / life * .7 : 0)));
    }
    this.sparks.instanceMatrix.needsUpdate = true;
  }
  /** the fire's light, never quite still, and what the sparks throw on the planks */
  lamps(): Flare[] {
    return [{ at: [FOOT[0] + .2, Y + .8, FOOT[2] + .75], colour: [1, .42, .12], power: 52, reach: 11, kind: 'lamp', live: () => .88 + .08 * Math.sin(this.t * 9.1) + .05 * Math.sin(this.t * 17.3) },
      { at: [GRINDS[0] - .2, GRINDS[1] + .15, GRINDS[2] + .35], colour: [1, .6, .24], power: 30, reach: 7, kind: 'lamp', live: () => this.grinds * (.8 + .2 * Math.sin(this.t * 31) * Math.sin(this.t * 17)) }];
  }
  end(): void { for (const m of this.meshes) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
