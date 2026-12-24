// The two glowing sheets, and on the second one his own shadow: his body once more, every point of it thrown from the lamp on to the cloth. So it has his hat, his scarf and his sword, it does what
// he does, and it is as large as he stands near the lamp.
import * as THREE from 'three/webgpu';
import { modelWorldMatrix, modelWorldMatrixInverse, positionLocal, positionWorld, texture, time, uv, varyingProperty } from 'three/tsl';
import { abs, clamp, float, length, mix, sin, smoothstep, vec2, vec3, vec4 } from '../../look/tsl';
import { placed } from '../../look/before';
import { bakeNoise } from '../../look/noise';
import { LAMP, PLAY, SELF, STAGE, Y } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** a sheet of cloth with a lamp behind it, or before it: brightest where the lamp is, in soft folds, and brown toward its hems. `spot`: where the lamp is, 0 to 1 across and up */
function cloth(wide: number, high: number, spot: readonly [number, number], much: number): THREE.Mesh {
  const noise = bakeNoise(), at: N = uv(), p: N = vec2(at.x.mul(wide), at.y.mul(high)), d: N = length(p.sub(vec2(spot[0] * wide, spot[1] * high))).div(Math.hypot(wide, high) * .62);
  const slow: N = texture(noise, p.mul(.05).add(vec2(0, (time as N).mul(.004)))).r, weave: N = texture(noise, p.mul(1.9)).r, fold: N = sin(p.x.mul(2.6).add(slow.mul(9)).add(sin(p.y.mul(.8)).mul(.5))).mul(.05).mul(smoothstep(0, .5, abs(at.y.sub(.35)).add(.15)));
  // (sewn out of three lengths: a seam, and a hem all round)
  const seam: N = smoothstep(.02, .006, abs(at.x.mul(3).fract().sub(.5).abs().sub(.5)).mul(wide / 3)).mul(.1), hem: N = smoothstep(0, .16, at.x.min(float(1).sub(at.x)).mul(wide)).mul(smoothstep(0, .16, at.y.min(float(1).sub(at.y)).mul(high))).mul(.45).add(.55);
  const lit: N = float(1).sub(clamp(d, 0, 1).pow(1.15).mul(.95)).add(fold).mul(weave.mul(.05).add(.97)).mul(float(1).sub(seam)).mul(hem), m = new THREE.MeshBasicNodeMaterial({ fog: false });
  m.colorNode = mix(vec3(.62, .12, .015), vec3(1, .57, .2), clamp(lit, 0, 1)).mul(lit.max(.03)).mul(much); const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), m); mesh.name = 'glowing sheet'; return mesh;
}
export function sheets(): THREE.Mesh[] {
  const play = cloth(STAGE.half * 2 + .3, STAGE.high - STAGE.low, [.5, .46], 2.5), self = cloth(SELF.half * 2, SELF.high - SELF.low, [.5, .3], 2);
  play.position.set(STAGE.x, Y + (STAGE.low + STAGE.high) / 2, PLAY); play.rotation.y = Math.PI; self.position.set(SELF.x, Y + (SELF.low + SELF.high) / 2, SELF.z); return [play, self];
}
/** m before the cloth: so that the shadow lies on it and not in it */ const BEFORE = .035;
export class OwnShadow {
  private coats: { m: THREE.Object3D; coat: THREE.Mesh }[] = []; private of: string | null = null; private readonly drawn = new Map<THREE.Material, THREE.Material>();
  constructor(private readonly him: () => THREE.Object3D) {}
  /** he is black there; the edge of what is thrown is a little browner than its middle */
  private ink(from: THREE.Material): THREE.Material {
    const have = this.drawn.get(from); if (have) return have; const its = from as N, m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }); m.name = 'his shadow'; const lamp: N = vec3(LAMP.x, Y + LAMP.y, LAMP.z), plane = SELF.z + BEFORE, place: N = varyingProperty('float', 'hisPlace');
    const here: N = (modelWorldMatrix as N).mul(vec4(its.positionNode ?? positionLocal, 1)).xyz;
    /* (without saying where a point was one picture ago its edge stood in steps, src/look/before.ts) */ (m as N).positionNode = placed(() => { const p: N = here.toVar(), way: N = p.sub(lamp), k: N = float(plane - LAMP.z).div(way.z.min(-.35)); /* (what is behind the lamp, or at it, throws nothing) */ place.assign(smoothstep(-.3, -.36, way.z)); return (modelWorldMatrixInverse as N).mul(vec4(lamp.add(way.mul(k)), 1)).xyz; });
    const w: N = positionWorld, on: N = place.greaterThan(.98).and(abs(w.x.sub(SELF.x)).lessThan(SELF.half - .06)).and(w.y.greaterThan(Y + SELF.low + .05)).and(w.y.lessThan(Y + SELF.high - .06)); (m as N).maskNode = its.maskNode ? on.and(its.maskNode) : on;
    (m as N).colorNode = vec3(.018, .006, .003); this.drawn.set(from, m); return m;
  }
  /** once a picture. It is made when he first comes near the lamp, and anew when he has put something else on */
  draw(near: boolean): void {
    const him = this.him(); if (!near) { if (this.of !== null) this.stop(); return; }
    const all: THREE.Mesh[] = []; him.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.shadowOnly && !(Array.isArray(m.material) ? m.material[0]! : m.material).transparent) all.push(m); }); const is = all.map((m) => m.uuid + m.geometry.uuid).join(); if (is === this.of) return;
    this.stop(); this.of = is; for (const m of all) { const skin = m as THREE.SkinnedMesh, ink = this.ink(Array.isArray(m.material) ? m.material[0]! : m.material); let coat: THREE.Mesh; if (skin.isSkinnedMesh) { const c = new THREE.SkinnedMesh(m.geometry, ink); c.bindMode = skin.bindMode; c.bind(skin.skeleton, skin.bindMatrix); coat = c; } else coat = new THREE.Mesh(m.geometry, ink); coat.userData = { ...m.userData, shadowOnly: true }; coat.frustumCulled = false; coat.castShadow = coat.receiveShadow = false; coat.name = 'his shadow'; m.add(coat); this.coats.push({ m, coat }); }
  }
  stop(): void { for (const { m, coat } of this.coats) m.remove(coat); this.coats = []; this.of = null; }
  end(): void { this.stop(); for (const m of this.drawn.values()) m.dispose(); this.drawn.clear(); }
}
