// The water, drawn (row K15): its top, what is written on it (src/kit/rings.ts), water that runs down steps, and the fall he walks through.
//
// Where there is a mirror (CityAir on a computer) the top is L9's own water: `o.water` hands our rings to `Mirror.water`, and the mirror goes
// with the height. Without one, on a phone and in the grey rooms, it is a dark wet face under whatever light there is. In both the ring of
// a blow is foam that catches light, and the blow's shadow puts the mirrored light out: neither needs a reflection.
//
// Cost: one draw for each pool and each run, three for a fall; at most MOST rings and SHADES shadows are worked out for a pixel.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Vec } from '../core/hook';
import { Fn, abs, clamp, dot, exp, float, fract, hash, length, max, mix, normalize, positionWorld, sin, smoothstep, step, transformNormalToView, uniform, uv, vec2, vec3 } from '../look/tsl';
import { CurtainView } from './curtain-view';
import type { Curtain } from './curtain';
import type { Flood, Pool } from './flood';
import { MOST, type Rings } from './rings';
import { Sounds } from './sounds';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const { Loop, uniformArray, If, property } = TSL as unknown as Record<string, N>;
/** shadows of blows at once: no more than that many strike together */
export const SHADES = 4;

/** What is written on the water, for its material. `lean` (x, z) and foam: the fourth input of `Mirror.water`; `shade`: what is left of the light it mirrors. */
export class Script {
  /** x, z, how wide, how strong (below 0: a step's) */ private readonly a = Array.from({ length: MOST }, () => new THREE.Vector4()); private readonly high = Array.from({ length: MOST }, () => new THREE.Vector4());
  private readonly s = Array.from({ length: SHADES }, () => new THREE.Vector4()); private readonly s2 = Array.from({ length: SHADES }, () => new THREE.Vector4());
  private readonly rings = uniformArray(this.a, 'vec4'); private readonly ys = uniformArray(this.high, 'vec4'); private readonly from = uniformArray(this.s, 'vec4'); private readonly how = uniformArray(this.s2, 'vec4');
  private readonly many = uniform(0, 'int'); private readonly dark = uniform(0, 'int');
  /** the least light a crest shows, so that a blow can be read where no lamp reaches */ readonly glow = uniform(0.12);
  /** the crests of this pixel, kept for whoever adds that light: worked out once */ readonly kept: N = property('float', 'RingCrest');
  /** once a frame. `ahead`: seconds since the last tick */
  write(r: Rings, ahead = 0): void {
    r.all.forEach((g, i) => { this.a[i].set(g.x, g.z, g.r + g.speed * ahead, g.loud * g.left); this.high[i].set(g.y, g.kind === 'blow' ? 1 : 0, 0, 0); }); this.many.value = r.all.length;
    const n = Math.min(SHADES, r.shades.length); for (let i = 0; i < n; i++) { const d = r.shades[i]; this.s[i].set(d.x, d.z, d.yaw, d.long); this.s2[i].set(d.wide, d.near, r.flood.height(d.tell.foe.pos) ?? 0, 0); } this.dark.value = n;
  }
  readonly lean = (p: N): N => Fn(() => {
    const sum: N = vec3(0).toVar();
    Loop({ start: 0, end: this.many, type: 'int', condition: '<' }, ({ i }: N) => {
      const g: N = this.rings.element(i), y: N = this.ys.element(i), blow: N = y.y, to: N = p.xz.sub(g.xy).toVar(), d: N = length(to).toVar(), x: N = d.sub(g.z).toVar();
      If(abs(x).lessThan(0.7).and(abs(p.y.sub(y.x)).lessThan(0.5)), () => {
        // a blow: two crests close behind each other, sharp in front. A step: one, small and soft
        const wide: N = mix(float(0.055), float(0.1), blow), k: N = x.div(wide), crest: N = exp(k.mul(k).negate()).toVar(), k2: N = x.add(0.3).div(wide.mul(0.8)), second: N = exp(k2.mul(k2).negate()).mul(blow).mul(0.6).toVar(), out: N = to.div(max(d, 0.05));
        sum.xy.addAssign(out.mul(k.mul(crest).add(k2.mul(second)).mul(g.w).mul(mix(float(1.2), float(2.4), blow)).negate()));
        sum.z.addAssign(crest.add(second).mul(g.w).mul(mix(float(0.22), float(1), blow)));
      });
    });
    // the front of a blow's shadow, as a thin line of foam: black water shows no shadow, but it shows this
    Loop({ start: 0, end: this.dark, type: 'int', condition: '<' }, ({ i }: N) => { sum.z.addAssign(this.inside(i, p).y.mul(0.4)); });
    this.kept.assign(clamp(sum.z, 0, 1)); return vec3(sum.xy, this.kept);
  })();
  /** of one shadow, at a place: how much it covers, and the line its front has come to */
  private inside(i: N, p: N): N {
    const a: N = this.from.element(i), b: N = this.how.element(i), to: N = p.xz.sub(a.xy), dir: N = vec2(sin(a.z), a.z.cos()), on: N = dot(to, dir), off: N = abs(to.x.mul(dir.y).sub(to.y.mul(dir.x))), level: N = step(abs(p.y.sub(b.z)), 0.5);
    // a cut: from his feet outwards, wider as it goes. A sweep or a leap: round
    const u: N = on.div(max(a.w, 0.01)), half: N = mix(float(0.28), b.x, clamp(u, 0, 1)), cut: N = smoothstep(half, half.sub(0.12), off).mul(smoothstep(-0.1, 0.1, on)).mul(smoothstep(a.w, a.w.sub(0.15), on)), r: N = length(to), round: N = smoothstep(b.x, b.x.sub(0.15), r);
    const flat: N = step(a.w, 0.02), at: N = mix(on, r, flat), full: N = mix(a.w, b.x, flat).mul(b.y), far: N = at.sub(full), area: N = mix(cut, round, flat);
    return vec2(area.mul(mix(float(0.45), float(0.85), smoothstep(0.06, -0.06, far))), area.mul(exp(far.mul(far).mul(-420)))).mul(level);
  }
  readonly shade = (p: N): N => Fn(() => { const left: N = float(1).toVar(); Loop({ start: 0, end: this.dark, type: 'int', condition: '<' }, ({ i }: N) => { left.mulAssign(float(1).sub(this.inside(i, p).x)); }); return left; })();
}

export interface WaterOf {
  flood: Flood; rings: Rings; curtain?: Curtain | null; hero: { pos: Vec };
  /** L9's water with our rings on it: `(own) => mirror.water(grids, falls, swell, own)`. None: the plain one */ water?: ((own: (p: N) => N) => THREE.Material) | null;
  /** the page's own sound, where he is heard by src/audio/his-sounds.ts: his steps are his then, on ground that says it is wet. None: the kit's */ play?: Sounds['play'];
  /** light in the air at a place, for foam and falling water. None: a grey room's */ lit?: (p: N) => N;
}

export class WaterView {
  readonly script = new Script(); readonly meshes: THREE.Mesh[] = []; readonly curtain: CurtainView | null; private readonly time = uniform(0); private readonly tops: { pool: Pool; mesh: THREE.Mesh }[] = []; private river = 0;
  constructor(scene: THREE.Scene, private readonly o: WaterOf) {
    const level = o.water?.(this.script.lean) ?? null, plain = level ? null : this.plain(), top = (level ?? plain) as THREE.MeshBasicNodeMaterial;
    if (level) { const own = top.colorNode as N, { script } = this; top.colorNode = Fn(() => { const seen: N = vec3(own).toVar(); return seen.mul(mix(float(0.25), float(1), script.shade(positionWorld))).add(vec3(0.8, 0.95, 1).mul(script.kept).mul(script.glow)); })(); }
    for (const pool of o.flood.pools) {
      const wide = pool.x1 - pool.x0, long = pool.z1 - pool.z0, mesh = new THREE.Mesh(pool.falls ? stairs(pool) : new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), pool.falls ? this.running(pool) : top);
      mesh.position.set((pool.x0 + pool.x1) / 2, pool.top, (pool.z0 + pool.z1) / 2); mesh.name = `Water • ${pool.id}`; mesh.receiveShadow = !level; mesh.renderOrder = 1; this.tops.push({ pool, mesh }); this.meshes.push(mesh); scene.add(mesh);
    }
    this.curtain = o.curtain ? new CurtainView(scene, o.curtain, o.hero, o.lit, o.play) : null; if (this.curtain) this.meshes.push(...this.curtain.meshes);
    o.rings.onRing((r) => {
      const pos = { x: r.x, y: r.y, z: r.z }; if (r.kind === 'mine' && o.play) return;
      if (r.kind === 'blow') this.play('step_wet', { pos, volume: 0.9, pitch: 0.62 }); else this.play('step_wet', { pos, volume: 0.25 + 0.5 * r.loud, pitch: 0.95 + 0.15 * Math.random() });
    });
  }
  private readonly play: Sounds['play'] = (id, how) => { if (this.o.play) this.o.play(id, how); else Sounds.now?.play(id, how); };
  /** no mirror: a dark wet face. One sees the ground through a finger of it, and none through a metre */
  private plain(): THREE.Material {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.13, metalness: 0, transparent: true, depthWrite: false }), p: N = positionWorld, wave: N = this.script.lean(p).toVar(), t = this.time;
    const swell: N = vec2(sin(p.x.mul(2.1).add(p.z.mul(1.3)).add(t.mul(0.9))), sin(p.z.mul(2.7).sub(p.x.mul(0.8)).add(t.mul(1.2)))).mul(0.03), lean: N = wave.xy.mul(0.5).add(swell);
    m.colorNode = vec3(0.014, 0.022, 0.026); m.normalNode = transformNormalToView(normalize(vec3(lean.x.negate(), 1, lean.y.negate())));
    m.emissiveNode = this.lit(p).mul(0.75).add(vec3(0.8, 0.95, 1).mul(this.script.glow)).mul(wave.z); m.opacityNode = max(float(0.82).add(float(1).sub(this.script.shade(p)).mul(0.17)), wave.z); return m;
  }
  /** (the city's light asks `If` of the function it is in, so it gets one) */ private lit(p: N): N { const f = this.o.lit; return f ? Fn(() => f(p))() : vec3(0.5, 0.58, 0.66); }
  /** water that runs down steps: streaks that go with it, white where it goes over an edge */
  private running(pool: Pool): THREE.Material {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.2, transparent: true, depthWrite: false, side: THREE.DoubleSide }), at: N = uv(), v = Math.hypot(pool.runs?.x ?? 0, pool.runs?.z ?? 0), go: N = at.y.sub(this.time.mul(v)), steep: N = TSL.attribute('steep', 'float');
    const streak = (many: number, long: number, k: number): N => { const cell: N = at.x.mul(many), id: N = cell.floor(), j: N = hash(id.add(k)); return smoothstep(0.35, 1, sin(go.div(long).mul(6.283).add(j.mul(40)).add(sin(at.y.mul(3).add(j.mul(9)))))).mul(sin(fract(cell).mul(Math.PI))); };
    const white: N = clamp(streak(5, 0.9, 1).mul(0.35).add(streak(11, 0.5, 7).mul(0.35)).add(streak(23, 0.31, 13).mul(0.3)), 0, 1).mul(mix(float(0.35), float(1.1), steep)).toVar();
    m.colorNode = vec3(0.03, 0.045, 0.05); m.emissiveNode = this.lit(positionWorld).mul(white).mul(0.6); m.opacityNode = clamp(white.add(mix(float(0.5), float(0.35), steep)), 0, 1); return m;
  }
  /** Once a frame, before it is drawn. `ahead`: seconds since the last tick */
  draw(dt: number, _feet?: Vec, eye?: THREE.Camera, ahead = 0): void {
    this.time.value += dt; const { flood, rings, hero } = this.o; this.script.write(rings, ahead);
    for (const { pool, mesh } of this.tops) { mesh.visible = pool.top > pool.floor + 0.003; mesh.position.y = pool.falls ? pool.floor : pool.top; }
    this.curtain?.draw(dt, eye ?? null);
    // it says that it is there and that it runs, by its depth
    if ((this.river -= dt) <= 0) { this.river = 0.9; const deep = flood.depth(hero.pos), v = flood.runs(hero.pos), s = Math.hypot(v.x, v.z); if (deep > 0.03 && s > 0.2) this.play('step_wet', { pos: hero.pos, volume: 0.15 + 0.3 * clampN(deep), pitch: 0.4 }); }
  }
}
const clampN = (v: number): number => Math.min(1, Math.max(0, v));

/** treads and risers for a run of `steps`, lying a hand over the stone, with the way the water has gone in v (m); its middle at 0 */
function stairs(p: Pool): THREE.BufferGeometry {
  const f = p.falls!, alongZ = Math.abs(f.z) > Math.abs(f.x), slope = alongZ ? f.z : f.x, wide = alongZ ? p.x1 - p.x0 : p.z1 - p.z0, long = alongZ ? p.z1 - p.z0 : p.x1 - p.x0, n = p.steps ?? 1, down = Math.abs(slope) * long, go = long / n, rise = down / n, lift = 0.025;
  const pos: number[] = [], at: number[] = [], steep: number[] = [], index: number[] = []; let way = 0;
  const put = (a: number, y: number, k: number): void => { for (const s of [-1, 1]) { const u = a * Math.sign(slope); pos.push(alongZ ? s * wide / 2 : u, y, alongZ ? u : s * wide / 2); at.push((s + 1) / 2 * wide, way); steep.push(k); } };
  const quad = (): void => { const i = pos.length / 3; index.push(i - 4, i - 3, i - 1, i - 4, i - 1, i - 2); };
  for (let i = 0; i < n; i++) {
    const a0 = -long / 2 + i * go, y = down / 2 - i * rise + lift; // (the top of this tread)
    put(a0 + lift, y, 0); way += go; put(a0 + go + lift, y, 0); quad(); put(a0 + go + lift, y, 1); way += rise; put(a0 + go + lift, y - rise, 1); quad();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(at, 2)); g.setAttribute('steep', new THREE.Float32BufferAttribute(steep, 1)); g.setIndex(index); g.computeVertexNormals(); return g;
}
