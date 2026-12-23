// The one true mirror (row L9). It lies on the wet street he walks or on the water he sees, whichever is in view, and the city is
// drawn into it once more at half size. Every other wet face gets the soft shine that the light grids give for no draw.
//
// Cost: the draws of what it sees, once more. In the shared buffers of the page that is a handful; ask `draws` after a frame.
import { common } from '../common';
import * as THREE from 'three/webgpu';
import { reflector } from 'three/tsl';
import { Fn, abs, cameraPosition, clamp, dot, exp, float, floor, fract, length, log2, max, mix, normalize, positionWorld, sin, smoothstep, step, vec2, vec3 } from '../tsl';
import type { Grids } from './grids';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** seconds until the rings of a plunge are gone */
export const RINGS = 4.5;
/** the layer of what is seen in the mirror and nowhere else */
const ONLY_HERE = 31;

export class Mirror {
  private readonly node: N; private readonly y = common(0); private readonly on = common(0);
  /** seconds, and how hard it rains: rings on the water */
  readonly time = common(0); readonly rain = common(1);
  constructor(scene: THREE.Scene, size = 0.5) { this.node = reflector({ resolutionScale: size, generateMipmaps: true, bounces: false } as never); this.node.target.rotateX(-Math.PI / 2); scene.add(this.node.target); this.lay(null);
    const { reflector: own } = this.node, draw = own.updateBefore.bind(own) as (frame: unknown) => unknown, eye = own.getVirtualCamera.bind(own) as (c: THREE.Camera) => THREE.Camera;
    own.getVirtualCamera = (c: THREE.Camera): THREE.Camera => { const v = eye(c); v.layers.enable(ONLY_HERE); return v; };
    own.updateBefore = (frame: unknown): unknown => { const seen = [...this.worn].filter((m) => m.visible); for (const m of seen) m.visible = false; try { return draw(frame); } finally { for (const m of seen) m.visible = true; } };
  }
  private readonly worn = new Set<THREE.Material>();
  /** Say so of every material that reads this mirror, when there is more than one: none may stand in the mirror's own picture (three hides only the one it draws first, and the chip then refuses the whole picture). Water says it itself. */
  wears(m: THREE.Material): THREE.Material { this.worn.add(m); return m; }
  /** This and all that hangs on it is seen in the mirror and nowhere else: whoever looks up finds nothing there. It throws no shadow. On phones, which have no mirror, it is not seen at all. */
  onlyHere(o: THREE.Object3D): void { o.traverse((x) => { x.layers.set(ONLY_HERE); x.castShadow = false; }); }
  /** Lay it on a height, or put it away. Away it costs nothing. */
  lay(y: number | null): void { const t = this.node.target as THREE.Object3D; this.on.value = y === null ? 0 : this.shown; t.visible = y !== null; this.node.reflector.forceUpdate = false; if (y !== null) { this.y.value = y; t.position.y = y; t.updateMatrixWorld(); } this.height = y; }
  height: number | null = null;
  /** How much of it is seen, 0 to 1: a new place's comes only when everything in it has its shader (look/later.ts). Until then the floor has its soft shine */
  private shown = 1; shows(k: number): void { this.shown = k; this.on.value = this.height === null ? 0 : k; }
  dispose(): void { const t = this.node.target as THREE.Object3D; t.removeFromParent(); this.node.dispose(); }

  /** TSL: the air between a face and what it mirrors (Haze.veil): its light, and what it lets through */
  veil?: (p: N, way: N, long: N) => N;
  /** TSL: what a level wet face shows, by how rough it is and which way it leans. Black where the mirror does not lie. */
  readonly read = (rough: N, slope: N, near = 0.07, /** how much it throws back looked at from straight above: 0.02 water, 0.3 wet steel */ least = 0.02): N => {
    // rough stone drags the picture out up and down; standing water keeps it sharp
    // (never past the horizon: there the mirror holds nothing but sky, and a white sheet would lie on the far floor)
    const { node } = this, v: N = normalize(cameraPosition.sub(positionWorld)), room: N = clamp(v.y, 0.002, 1).mul(0.5), lod: N = clamp(rough.sub(0.05).mul(8.5), 0, 5).min(log2(room.mul(420).max(1))), at: N = node.uvNode.add(clamp(slope.mul(vec2(0.035, 0.09)), room.mul(-0.7), room.mul(0.7))), long: N = rough.sub(0.05).max(0).mul(0.42).min(room.mul(0.7));
    // (nine places along the drag: with three, a sign stood there three times, a small picture of itself, where wet stone shows one long streak)
    let sum: N = vec3(0), all = 0; for (let i = -4; i <= 4; i++) { const w = 1 - Math.abs(i) / 5.5; sum = sum.add(node.sample(at.add(vec2(0, long.mul(i / 4)))).level(lod.add(0.4)).rgb.mul(w)); all += w; } sum = sum.div(all);
    const f: N = float(1).sub(clamp(v.y, 0, 1)), g: N = f.mul(f);
    // how far off the mirrored thing is, nobody knows: a flat look goes far down the street, a steep one ends at a bridge
    const air: N = this.veil ? this.veil(positionWorld, vec3(v.x.negate(), v.y, v.z.negate()), float(9).div(max(v.y, 0.09))) : null, seen: N = air ? sum.clamp(0, 16).mul(air.a).add(air.rgb) : sum.clamp(0, 16);
    return seen.mul(g.mul(g).mul(f).mul(1 - least).add(least)).mul(mix(float(1.7), float(0.55), smoothstep(0.08, 0.6, rough))).mul(this.on).mul(step(abs(positionWorld.y.sub(this.y)), near));
  };

  /** TSL: 1 where the mirror lies, for `mirrored` of the light: the soft shine steps back there */
  covers(p: N, near = 0.07): N { return (this.on as N).mul(step(abs(p.y.sub(this.y)), near)); }

  /** TSL: how a wet or flooded face leans, from slow swells and the rings of falling drops */
  ripples(p: N, swell: N, falls: N, /** `plunges` at the same place */ plunge?: N): N {
    return Fn(() => {
      const t = this.time, lean: N = vec2(0).toVar();
      for (const [x, z, long, slow, high] of [[0.8, 0.6, 1.9, 0.9, 1], [-0.5, 0.86, 1.1, 1.3, 0.7], [0.96, -0.28, 0.53, 1.9, 0.45], [-0.2, -0.98, 0.31, 2.6, 0.3]] as const) { const w: N = dot(p.xz, vec2(x, z)).div(long).mul(6.283).add(t.mul(slow)).add(sin(p.x.mul(0.31 / long).add(p.z.mul(0.23))).mul(2)); lean.addAssign(vec2(x, z).mul(sin(w).mul(high).mul(swell))); }
      for (const [size, k] of [[0.55, 1], [0.8, 7]] as const) {
        const q: N = p.xz.div(size), cell: N = floor(q), r = (n: number): N => fract(sin(dot(cell, vec2(127.1, 311.7)).add(n * 17.3 + k)).mul(43758.5453)), age: N = fract(t.mul(r(1).mul(0.5).add(0.9)).add(r(2))), to: N = q.sub(cell).sub(vec2(r(3), r(4)).mul(0.5).add(0.25)), d: N = length(to).mul(size), wave: N = d.sub(age.mul(0.3)), here: N = step(r(5), clamp((this.rain as N).mul(0.75), 0, 1));
        lean.addAssign(to.div(max(length(to), 0.01)).mul(sin(wave.mul(95)).mul(smoothstep(0.05, 0, abs(wave))).mul(float(1).sub(age)).mul(smoothstep(0.5, 0.35, length(to)))).mul(here).mul(falls).mul(1.5));
      }
      if (plunge) lean.addAssign(plunge.xy);
      return lean;
    })();
  }
  /** Two at a time: x, z, when (by `time`), and how hard, 0 to 1. */
  private readonly big = [0, 1].map(() => common(new THREE.Vector4(0, 0, -1e3, 0))); private next = 0;
  /** Something fell into the water at x, z: `hard` 0 to 1. The older of the two rings makes room. */
  plunge(x: number, z: number, hard = 1): void { (this.big[this.next].value as THREE.Vector4).set(x, z, this.time.value as number, Math.min(1, Math.max(0, hard))); this.next = 1 - this.next; }
  /** TSL: something heavy fell in: a train of waves runs out behind its front and dies away in RINGS seconds. How the water leans, and the foam on the crests, 0 to 1: black water shows no slope, so at night the foam is what one sees. */
  plunges(p: N): N {
    return Fn(() => {
      const lean: N = vec2(0).toVar(), foam: N = float(0).toVar();
      for (const b of this.big) {
        const age: N = this.time.sub((b as N).z), to: N = p.xz.sub((b as N).xy), d: N = length(to), front: N = d.sub(age.mul(2.6)), x: N = front.add(1.1), left: N = clamp(float(1).sub(age.div(RINGS)), 0, 1).mul(step(0, age)), high: N = exp(x.mul(x).mul(-0.9)).mul(left.mul(left)).mul((b as N).w).toVar(), turn: N = front.mul(11.4);
        lean.addAssign(to.div(max(d, 0.05)).mul(sin(turn)).mul(high).div(d.mul(0.2).add(1)).mul(2.4));
        // (a quarter wave behind the slope, and broken along the ring)
        foam.addAssign(smoothstep(0.35, 0.95, sin(turn.add(Math.PI / 2))).mul(high).mul(sin(to.x.mul(3.1).add(to.y.mul(4.7))).mul(0.3).add(0.7)));
      }
      return vec3(lean, clamp(foam, 0, 1));
    })();
  }
  /**
   * Water: black, moving, and lit by what stands over it. The mesh is the caller's, at any height: when it rises, `lay` the mirror
   * at its new height in the same frame. What lies more than 0.3 m off that height gets the soft light of the air instead.
   * `own` is TSL of the caller's: how his waves lean the water at a place (x, z), and their foam, 0 to 1.
   */
  water(grids: Grids, falls: (p: N) => N, swell = 0.26, own?: (p: N) => N): THREE.Material {
    const m = new THREE.MeshBasicNodeMaterial(), p: N = positionWorld, near: N = float(1).div(length(p.sub(cameraPosition)).mul(0.045).add(1));
    m.name = 'Water';
    m.colorNode = Fn(() => { const wave: N = (own ? this.plunges(p).add(own(p)) : this.plunges(p)).toVar(), lean: N = this.ripples(p, float(swell).mul(near), falls(p), wave).toVar(), a = grids.air(p.add(vec3(0, 1, 0))), v: N = normalize(cameraPosition.sub(p)), f: N = float(1).sub(clamp(v.y.add(dot(lean, v.xz).mul(0.25)), 0, 1)).toVar();
      // what the true mirror does not cover: the soft light of the air beyond
      const beyond = grids.air(p.add(vec3(v.x.negate().mul(7).add(lean.x.mul(3)), 4, v.z.negate().mul(7).add(lean.y.mul(3)))));
      const soft: N = beyond.light.mul(0.05).mul(f.mul(f).mul(f)).mul(float(1).sub(this.covers(p, 0.3)));
      return this.read(float(0.09), lean.mul(1.5), 0.3).add(soft).add(vec3(0.010, 0.016, 0.018).mul(a.light.mul(0.18).add(a.sky))).add(a.light.mul(0.2).add(a.sky.mul(0.3)).mul(clamp(wave.z, 0, 1))); })();
    return this.wears(m);
  }
}
