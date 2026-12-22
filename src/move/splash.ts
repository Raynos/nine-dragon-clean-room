// He falls into water: a column of spray and a crown round it, rings that run out, foam, and bubbles until his head is up.
// Everything is worked out on the graphics chip from the seconds since. Cost: four draws while it lasts (LONG), none after.
import * as THREE from 'three/webgpu';
import { clamp as within } from '../core/rng';
import { Fn, cameraPosition, float, floor, fract, hash, instanceIndex, length, max, mix, mrt, normalize, positionGeometry, positionWorld, sin, smoothstep, step, uniform, vec2, vec3, vec4 } from '../look/tsl';
import type { Water } from './catches';
import type { Climber } from './climber';
import { N as MOVE } from './numbers';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** seconds until the last ring is gone, and how fast they run (m/s) */
const LONG = 4.5, RUNS = 2.6;
/** so many stretches of water the rings may run over */
const STRETCHES = 4;
const DROPS = 620, MIST = 44, BUBBLES = 70;

export class Splash {
  readonly meshes: THREE.Mesh[] = [];
  /** Only where the page's own water makes the rings and the foam (src/look/light/mirror.ts, plunge): where, and how hard from 0 to 1. The sheet here is not drawn then */
  onHit: ((x: number, z: number, hard: number) => void) | null = null;
  /** seconds since he hit, and how hard */
  private readonly t = uniform(1e3); private readonly hard = uniform(1);
  private readonly at = uniform(new THREE.Vector3(0, -1e4, 0)); private readonly him = uniform(new THREE.Vector2()); private readonly down = uniform(0);
  private seen: Climber['plunge'] = null;
  /** the waters the rings run on: middle and half sizes, and how each is turned (sine, cosine). They end at the banks */
  private readonly over = Array.from({ length: STRETCHES }, () => ({ box: uniform(new THREE.Vector4(0, 0, -1, -1)) as N, turn: uniform(new THREE.Vector2(0, 1)) as N }));
  /** drawn a few times where nobody sees it, so that its shaders are there when he hits */
  private warm = 4;
  private readonly speeds = new Map<THREE.Material, N>();

  /** `lit`: the light at a place in the world, TSL. Left out: the grey of a plain page */
  constructor(private readonly lit: (p: N) => N = () => vec3(0.66, 0.74, 0.78)) {
    this.add(quads(DROPS), this.drops(), 7); this.add(quads(MIST), this.mist(), 8); this.add(quads(BUBBLES), this.bubbles(), 7);
    this.add(new THREE.CircleGeometry(LONG * RUNS, 40).rotateX(-Math.PI / 2), this.sheet(), 6, 'Splash rings');
  }
  private add(g: THREE.BufferGeometry, m: THREE.Material, order: number, name = 'Splash'): void { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.name = name; this.meshes.push(mesh); }

  /** once a frame */
  update(dt: number, h: Climber): void {
    const p = h.plunge;
    if (p && p !== this.seen) {
      const hard = within(p.drop / 60, 0.12, 1); this.t.value = 0; this.hard.value = hard; (this.at.value as THREE.Vector3).set(p.at.x, p.at.y, p.at.z); this.onHit?.(p.at.x, p.at.z, hard); this.spread(p.at, h.catches.waters);
    } else this.t.value += dt;
    this.seen = p;
    (this.him.value as THREE.Vector2).set(h.pos.x, h.pos.z);
    this.down.value = within(this.down.value + (p && h.st === 'swim' && h.pos.y < p.at.y - MOVE.swimDeep - 0.3 ? dt * 5 : -dt * 2.5), 0, 1);
    const on = this.t.value < LONG || this.warm-- > 0; for (const m of this.meshes) m.visible = on && !(this.onHit && m.name === 'Splash rings');
  }

  private spread(at: { x: number; y: number; z: number }, waters: readonly Water[]): void {
    const far = (w: Water) => Math.hypot((w.x0 + w.x1) / 2 - at.x, (w.z0 + w.z1) / 2 - at.z) - Math.hypot(w.x1 - w.x0, w.z1 - w.z0) / 2;
    const near = waters.filter((w) => Math.abs(w.top - at.y) < 0.3 && far(w) < LONG * RUNS).sort((a, b) => far(a) - far(b));
    this.over.forEach((o, i) => { const w = near[i]; if (!w) { o.box.value.set(0, 0, -1, -1); return; } o.box.value.set((w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, (w.x1 - w.x0) / 2, (w.z1 - w.z0) / 2); o.turn.value.set(Math.sin(w.yaw ?? 0), Math.cos(w.yaw ?? 0)); });
  }
  /** a quad at `p` that faces the lens */
  private facing(p: N, wide: N, high: N): N {
    const off: N = p.sub(cameraPosition), side: N = normalize(vec3(off.z.negate(), 0, off.x).add(vec3(1e-4, 0, 0))), top: N = normalize(vec3(side.z.mul(off.y).negate(), side.z.mul(off.x).sub(side.x.mul(off.z)), side.x.mul(off.y)));
    return p.add(side.mul(positionGeometry.x.mul(wide))).add(top.mul(positionGeometry.y.mul(high)));
  }
  private dice(k: number): N { return hash(float(instanceIndex).mul(9).add(k)); }
  /** half of them go straight up in a column, half outward in a crown; each falls back into the water and is gone */
  private drops(): THREE.Material {
    const m = clear(), crown: N = step(0.46, this.dice(1)), turn: N = this.dice(2).mul(6.283), force: N = (this.hard as N).sqrt(), s: N = max((this.t as N).sub(this.dice(3).mul(0.14)), 0);
    const out: N = mix(this.dice(4).mul(0.95).add(0.1), this.dice(4).mul(2.4).add(1.7), crown).mul(force), up: N = mix(this.dice(5).mul(6.2).add(4.2), this.dice(5).mul(2.6).add(2.6), crown).mul(force);
    const rise: N = up.mul(s).sub(s.mul(s).mul(4.9)), here: N = step(0.001, s).mul(step(0, rise)), way: N = vec3(turn.cos(), 0, turn.sin()), P: N = (this.at as N).add(way.mul(out.mul(s).add(0.25))).add(vec3(0, rise, 0)).toVar();
    const size: N = this.dice(6).mul(this.dice(7)).mul(this.dice(8)).mul(0.11).add(0.012), long: N = up.sub(s.mul(9.8)).abs().mul(0.42).add(1.2), near: N = smoothstep(0.7, 2.4, length(P.sub(cameraPosition)));
    m.positionNode = this.facing(P, size, size.mul(long)).mul(here).add(vec3(0, -9000, 0).mul(float(1).sub(here)));
    m.colorNode = this.lit(P.add(vec3(0, 0.3, 0))).mul(1.15).toVertexStage(); m.opacityNode = smoothstep(1, 0.2, length(positionGeometry.xy).mul(2)).mul(0.8).mul(near.mul(this.dice(9).mul(0.6).add(0.4)).toVertexStage());
    return this.fresh(m);
  }
  /** what hangs in the air after them */
  private mist(): THREE.Material {
    const m = clear(), turn: N = this.dice(12).mul(6.283), force: N = (this.hard as N).sqrt(), s: N = max((this.t as N).sub(this.dice(13).mul(0.2)), 0), slow: N = float(1).sub(s.mul(-1.7).exp());
    const P: N = (this.at as N).add(vec3(turn.cos(), 0, turn.sin()).mul(slow.mul(this.dice(14).mul(1.5)).mul(force).add(0.15))).add(vec3(0, slow.mul(this.dice(15).mul(3.4).add(0.3)).mul(force).sub(s.mul(s).mul(0.35)).add(0.2), 0)).toVar(), size: N = s.mul(0.8).add(0.4).mul(force), here: N = step(0.001, s);
    m.positionNode = this.facing(P, size, size.mul(1.7)).mul(here).add(vec3(0, -9000, 0).mul(float(1).sub(here)));
    // (torn into strings, or it would be smoke)
    const d: N = length(positionGeometry.xy).mul(2), k: N = this.dice(16).mul(40), q: N = positionGeometry.xy, wave = (x: number, y: number, f: number): N => sin(q.x.mul(x).add(q.y.mul(y)).add(k.mul(f)).add(s.mul(y)));
    const torn: N = smoothstep(-0.25, 0.75, wave(17, 3.1, 1).add(wave(-29, 5.3, 1.7)).add(wave(41, 8.7, 2.3).mul(0.8)).add(wave(-11, 13, 0.6)).add(wave(67, -7, 3.1).mul(0.6)).div(3.2));
    m.colorNode = this.lit(P).toVertexStage(); m.opacityNode = smoothstep(1, 0, d).mul(torn.mul(0.6).add(0.12)).mul(0.42).mul(smoothstep(1.7, 0.15, s)).mul(smoothstep(0, 0.06, s));
    return this.fresh(m);
  }
  /** rings of air that open where he is and burst, until he is up */
  private bubbles(): THREE.Material {
    const m = clear(), beat: N = (this.t as N).div(this.dice(21).mul(0.3).add(0.32)).add(this.dice(22)), turn: N = floor(beat), s: N = fract(beat), roll = (k: number): N => hash(float(instanceIndex).mul(7).add(turn.mul(131)).add(k)), a: N = roll(1).mul(6.283), r: N = roll(2).mul(0.6);
    const q: N = vec2(positionGeometry.x, positionGeometry.y), size: N = roll(3).mul(roll(5)).mul(0.06).add(0.014).mul(s.mul(0.8).add(0.4)), here: N = step(0.3, this.t as N).mul(step(roll(4), this.down as N)).mul(step(0.02, this.down as N));
    const P: N = vec3((this.him as N).x.add(a.cos().mul(r)), (this.at as N).y.add(0.035), (this.him as N).y.add(a.sin().mul(r))).toVar();
    m.positionNode = P.add(vec3(q.x, 0, q.y).mul(size.mul(2))).mul(here).add(vec3(0, -9000, 0).mul(float(1).sub(here)));
    const d: N = length(positionGeometry.xy).mul(2); m.colorNode = this.lit(P.add(vec3(0, 0.4, 0))).toVertexStage(); m.opacityNode = smoothstep(0.5, 0.82, d).mul(smoothstep(1, 0.9, d)).mul(0.5).add(smoothstep(0.7, 0, d).mul(0.12)).mul(smoothstep(1, 0.8, s));
    return this.fresh(m);
  }
  /** the rings and the foam, flat on the water */
  private sheet(): THREE.Material {
    const m = clear(); m.positionNode = positionGeometry.add(this.at as N).add(vec3(0, 0.02, 0)); m.colorNode = this.lit(positionWorld.add(vec3(0, 0.5, 0)));
    m.opacityNode = Fn(() => {
      const p: N = positionWorld.xz.sub((this.at as N).xz), r: N = length(p), t: N = this.t, front: N = t.mul(RUNS), left: N = float(1).sub(t.div(LONG)).clamp(0, 1);
      const back: N = front.sub(r), ring: N = sin(back.mul(4.6)).mul(0.5).add(0.5).pow(7).mul(smoothstep(0, 0.25, back)).mul(smoothstep(4.2, 0.8, back)).mul(left).mul(0.2).div(r.mul(0.16).add(1));
      const blot: N = sin(p.x.mul(5.1).add(sin(p.y.mul(3.7)).mul(2))).mul(sin(p.y.mul(6.3).add(sin(p.x.mul(4.3).add(t)).mul(2)))).mul(0.5).add(0.5).mul(sin(p.x.mul(13).add(p.y.mul(9))).mul(0.18).add(0.82));
      const fine: N = sin(p.x.mul(23).add(sin(p.y.mul(17)).mul(1.7))).mul(sin(p.y.mul(29).add(sin(p.x.mul(19)).mul(1.9)))).mul(0.5).add(0.5);
      const foam: N = smoothstep(0, 0.3, blot.mul(0.55).add(fine.mul(0.45)).sub(t.mul(0.24)).sub(r.mul(0.3)).add(0.16)).mul(smoothstep(t.mul(0.7).add(1.3), t.mul(0.5).add(0.5), r)).mul(0.55);
      let on: N = float(0);
      for (const { box, turn } of this.over) { const d: N = positionWorld.xz.sub(box.xy), x: N = d.x.mul(turn.y).sub(d.y.mul(turn.x)), z: N = d.x.mul(turn.x).add(d.y.mul(turn.y)); on = max(on, step(x.abs(), box.z).mul(step(z.abs(), box.w))); }
      return max(ring, foam).mul(on).mul((this.hard as N).mul(0.7).add(0.3)).mul(step(t, LONG));
    })();
    return m;
  }

  /** The smoothing over many pictures wipes out what is so quick, unless it says that nothing of it stood there before (as src/look/light/rain.ts does) */
  private fresh(m: THREE.MeshBasicNodeMaterial): THREE.Material { this.speeds.set(m, vec4(4, 0, 0, step(0.05, m.opacityNode as N))); return m; }
  /** after `clear` of src/look/dark.ts for each of the meshes */
  dress(): void {
    for (const [m, speed] of this.speeds) {
      const was = Object.getOwnPropertyDescriptor(m, 'mrtNode')?.get; if (!was) continue; let own: N = null;
      Object.defineProperty(m, 'mrtNode', { configurable: true, get: () => { const none = was.call(m) as N; if (!none?.outputNodes?.velocity) return none; return (own ??= mrt({ ...none.outputNodes, velocity: speed })); } });
    }
  }
}
function quads(n: number): THREE.InstancedBufferGeometry { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; }
const clear = (): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
