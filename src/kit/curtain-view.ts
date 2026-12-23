// The fall he walks through, drawn (src/kit/curtain.ts): two sheets of falling water that part round whoever stands in them, mist and a
// white line where it lands, and the moment in which he sees nothing. Lit by the light of the air on both sides, so gold behind it shines through.
// Cost: three draws; the moment in his eyes is one still layer over the picture.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Fn, abs, cameraPosition, clamp, float, floor, fract, hash, instanceIndex, length, max, mix, normalize, positionGeometry, positionWorld, sin, smoothstep, step, uniform, uv, vec3 } from '../look/tsl';
import type { Curtain } from './curtain';
import { Sounds } from './sounds';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const MIST = 70;

export class CurtainView {
  readonly meshes: THREE.Mesh[] = []; private readonly time = uniform(0); private readonly share = uniform(0); private readonly him = uniform(new THREE.Vector3(0, -999, 0)); private readonly glass: HTMLElement | null; private roar = 0; private was = 0;
  constructor(scene: THREE.Scene, private readonly c: Curtain, private readonly hero: { pos: Vec }, private readonly light?: (p: N) => N, private readonly heard?: Sounds['play']) {
    const { a, b, top, foot } = c.plan, high = top - foot, yaw = Math.atan2(-(b.z - a.z), b.x - a.x), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number, order: number, off = 0): void => { const mesh = new THREE.Mesh(g, m); mesh.position.set(x + Math.sin(yaw) * off, y, z + Math.cos(yaw) * off); mesh.rotation.y = yaw; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.name = 'Fall'; this.meshes.push(mesh); scene.add(mesh); };
    const sheet = (): THREE.BufferGeometry => new THREE.PlaneGeometry(c.long, high, 24, 1);
    add(sheet(), this.sheet(0), foot + high / 2, 4, -0.12); add(sheet(), this.sheet(1), foot + high / 2, 5, 0.12); add(quads(MIST), this.mist(), foot, 6);
    if (typeof document === 'undefined') this.glass = null; else { const e = (this.glass = document.createElement('i')); e.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 40%,rgba(214,226,232,.5),rgba(170,190,200,.94));backdrop-filter:blur(14px)'; document.body.append(e); }
  }
  /** (in a function of its own: the city's light asks for one) */ private lit(p: N): N { const f = this.light; return f ? Fn(() => f(p))() : vec3(0.42, 0.5, 0.58); }
  /** ropes of water, each at a speed of its own, longer the further they have fallen; torn at the edges; open round him */
  private sheet(k: number): THREE.Material {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), { long, plan } = this.c, high = plan.top - plan.foot, p: N = positionWorld, at: N = uv(), x: N = at.x.mul(long), gone: N = float(1).sub(at.y).mul(high).toVar(), t = this.time;
    m.colorNode = Fn(() => this.lit(p.add(vec3(0, 0.4, 0))).mul(this.body(x, gone, t, k).mul(1.1).add(0.22)))();
    m.opacityNode = Fn(() => {
      const water: N = this.body(x, gone, t, k), half: N = (this.share as N).mul(long / 2), edge: N = abs(x.sub(long / 2)).add(sin(gone.mul(1.7).sub(t.mul(5))).mul(0.05)).add(sin(gone.mul(4.3).sub(t.mul(9))).mul(0.03)), here: N = smoothstep(max(half, 0.1).add(0.05), max(half, 0.1).sub(0.22), edge).mul(smoothstep(0, 0.02, this.share));
      // it breaks on his head and shoulders and runs off to both sides
      const to: N = p.sub(this.him), across: N = length(to.xz), under: N = smoothstep(1.95, 1.6, to.y).mul(step(-0.3, to.y)), wide: N = float(0.3).add(clamp(float(1.75).sub(to.y), 0, 2).mul(0.13)), open: N = smoothstep(wide, wide.sub(0.14), across).mul(under);
      const near: N = smoothstep(0.25, 0.9, length(p.sub(cameraPosition)));
      return clamp(water.mul(0.85).add(0.3), 0, 0.94).mul(here).mul(float(1).sub(open)).mul(near);
    })();
    return m;
  }
  private body(x: N, gone: N, t: N, k: number): N {
    // (a drop has fallen so far after so long: the pattern goes with sqrt, so ropes stretch on their way down)
    const s: N = gone.add(0.4).sqrt().mul(0.452), sum: N = float(0).toVar();
    for (const [many, beat, part] of [[2.2, 1.1, 0.45], [6.5, 1.9, 0.33], [17, 3.1, 0.24]] as const) { const q: N = x.mul(many).add(sin(gone.mul(0.7).add(x.mul(1.3))).mul(0.22)).add(k * 3.7), id: N = floor(q), j: N = hash(id.add(many * 7 + k * 31)), f: N = fract(q), wave: N = sin(s.sub(t).mul(beat * 6.283).add(j.mul(50))).mul(0.5).add(0.5); sum.addAssign(sin(f.mul(Math.PI)).mul(mix(float(0.45), float(1), wave)).mul(part).mul(mix(float(0.6), float(1.2), j))); }
    return clamp(sum, 0, 1);
  }
  /** what stands in the air where it lands */
  private mist(): THREE.Material {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), id: N = float(instanceIndex), dice = (n: number): N => hash(id.mul(9).add(n)), { a, b, foot } = this.c.plan, life: N = dice(1).mul(0.8).add(0.9), age: N = fract((this.time as N).div(life).add(dice(2)));
    const along: N = dice(3).sub(0.5).mul(this.share).add(0.5), side: N = dice(4).sub(0.5).mul(2), away: N = vec3(-(b.z - a.z) / this.c.long, 0, (b.x - a.x) / this.c.long), P: N = vec3(mix(float(a.x), float(b.x), along), foot, mix(float(a.z), float(b.z), along)).add(away.mul(side.mul(age.mul(1.3).add(0.15)))).add(vec3(0, age.mul(dice(5).mul(0.9).add(0.25)), 0)).toVar();
    const size: N = age.mul(0.9).add(0.35), off: N = P.sub(cameraPosition), right: N = normalize(vec3(off.z.negate(), 0, off.x)); m.positionNode = P.add(right.mul(positionGeometry.x.mul(size))).add(vec3(0, 1, 0).mul(positionGeometry.y.mul(size)));
    const d: N = length(positionGeometry.xy).mul(2); m.colorNode = this.lit(P.add(vec3(0, 0.5, 0))).toVertexStage(); m.opacityNode = smoothstep(1, 0.1, d).mul(age.mul(float(1).sub(age)).mul(4)).mul(0.2).mul(smoothstep(0.1, 0.5, this.share)).mul(smoothstep(0.6, 1.8, length(off)).toVertexStage()); return m;
  }
  /** whoever made it for a place he leaves again takes it away with him */
  end(): void { for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.glass?.remove(); }
  draw(dt: number, eye: THREE.Camera | null): void {
    const { c } = this; this.time.value += dt; this.share.value = c.share; (this.him.value as THREE.Vector3).set(this.hero.pos.x, this.hero.pos.y, this.hero.pos.z); for (const m of this.meshes) m.visible = c.share > 0.005;
    // (the mesh lies in the world, not in its own frame: the mist works in world places)
    if (this.meshes[2]) { this.meshes[2].position.set(0, 0, 0); this.meshes[2].rotation.set(0, 0, 0); }
    // it goes over the lens when the lens goes through it, and he is blind for a moment with it
    const lens = eye ? c.on(eye.position) : 0; if (this.glass) { const k = Math.max(lens, 0.75 * Math.max(0, c.blind) ** 2); if (Math.abs(k - this.was) > 0.004) { this.was = k; this.glass.style.opacity = String(k); } }
    if ((this.roar -= dt) <= 0 && c.share > 0.05) { this.roar = 0.32; const { a, b, foot } = c.plan; (this.heard ?? ((id, how) => Sounds.now?.play(id, how)) as Sounds['play'])('step_wet', { pos: { x: (a.x + b.x) / 2, y: foot, z: (a.z + b.z) / 2 }, volume: 0.35 + 0.5 * c.share, pitch: 0.32 + 0.1 * Math.random() }); }
  }
}
function quads(n: number): THREE.InstancedBufferGeometry { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; }

