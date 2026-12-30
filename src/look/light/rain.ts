// Rain (row L9): streaks near and far, splashes where they land and drips from the edges of roofs. All of it asks the map of
// roofs.ts, so nothing falls where something stands overhead, on any of the streets that lie under each other. The streaks are
// lit by the light grids: cold where the sky shows, pink beside a sign, unseen in the dark.
//
// Cost: three draws, all see-through and small; the map is worked out in the light's worker when he has gone 6 m.
import * as THREE from 'three/webgpu';
import { instancedDynamicBufferAttribute } from 'three/tsl';
import { Fn, cameraPosition, clamp, float, floor, fract, hash, instanceIndex, length, max, mix, mrt, normalize, positionGeometry, sin, smoothstep, step, texture, uniform, vec2, vec3, vec4 } from '../tsl';
import type { Grids } from './grids';
import { movingShelter } from './moving-shelter';
import { DRIPS, NOTHING, SIDE, STEP, type Roofs } from './roofs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

export class Rain {
  private readonly shelter;
  /** 0 none, 1 a wet evening, 2 a storm */
  readonly hard = uniform(1);
  readonly time = uniform(0);
  /** metres it goes sideways for each it falls */
  readonly lean = uniform(new THREE.Vector2(0.06, 0.03));
  readonly meshes: THREE.Mesh[] = [];
  private readonly data = new Uint16Array(SIDE * SIDE * 2).fill(THREE.DataUtils.toHalfFloat(NOTHING));
  private readonly map = new THREE.DataTexture(this.data, SIDE, SIDE, THREE.RGFormat, THREE.HalfFloatType);
  /** the first texel's x and z, the height it counts from, and whether there is a map yet */
  private readonly from = uniform(new THREE.Vector4(0, 0, 0, 0)); private readonly slant = uniform(new THREE.Vector2());
  private readonly edges = new THREE.InstancedBufferAttribute(new Float32Array(DRIPS * 4), 4); private readonly drips: THREE.InstancedBufferGeometry;
  private readonly asked = new THREE.Vector3(1e9, 0, 0); private readonly askedLean = new THREE.Vector2(9, 9);
  /** ms the map took, in the worker */
  took = 0;

  constructor(scene: THREE.Scene, private readonly grids: Grids, private readonly ask: (x: number, y: number, z: number, lean: [number, number]) => void, o: { near?: number; far?: number; splashes?: number } = {}) {
    this.shelter = movingShelter(scene);
    this.map.minFilter = this.map.magFilter = THREE.NearestFilter; this.map.needsUpdate = true; this.map.name = 'Rain • where it lands';
    const add = (g: THREE.BufferGeometry, m: THREE.Material, name: string): void => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = name; mesh.renderOrder = 6; mesh.layers.set(0); this.meshes.push(mesh); scene.add(mesh); };
    const near = o.near ?? 5600, far = o.far ?? 5200;
    add(quads(near + far), this.streaks(near), 'Rain'); add(quads(o.splashes ?? 700), this.splashes(), 'Rain • splashes');
    this.drips = quads(DRIPS); /* (one that falls nowhere, for none is not drawn at all: its shader would then be made in the street, at the first drop) */ this.drips.instanceCount = 1; add(this.drips, this.dripping(), 'Rain • drips');
  }

  private last: Roofs | null = null;
  /** Does something stand over this place, by the map that the drops themselves ask? Off its edge, and before there is one, it is wet */
  dry(p: { x: number; y: number; z: number }): boolean {
    // Test the weather outside the canopy. Carrying an umbrella
    // doesn't make the ground dry or stop the rain striking its cloth.
    if (this.shelter.covers(p, this.lean.value.x, this.lean.value.y, false)) return true;
    const r = this.last; if (!r) return false; const i = Math.round((p.x + r.lean[0] * (p.y - r.y) - r.x) / STEP), k = Math.round((p.z + r.lean[1] * (p.y - r.y) - r.z) / STEP);
    return i >= 0 && k >= 0 && i < SIDE && k < SIDE && r.land[k * SIDE + i]! + r.y > p.y + 1.6;
  }
  /** the map came back from the worker */
  take(r: Roofs): void {
    this.last = r;
    const H = THREE.DataUtils.toHalfFloat; for (let i = 0; i < SIDE * SIDE; i++) { this.data[i * 2] = H(r.land[i]); this.data[i * 2 + 1] = H(r.spare[i]); }
    this.map.needsUpdate = true; (this.from.value as THREE.Vector4).set(r.x, r.z, r.y, 1); (this.slant.value as THREE.Vector2).set(r.lean[0], r.lean[1]); (this.edges.array as Float32Array).set(r.drips); this.edges.needsUpdate = true; this.drips.instanceCount = Math.max(1, r.count); this.took = r.ms;
  }
  /** Once a frame. */
  follow(eye: THREE.Vector3, dt: number): void {
    this.time.value += dt; const l = this.lean.value as THREE.Vector2; for (const m of this.meshes) m.visible = this.hard.value > 0.01;
    if (this.asked.distanceTo(eye) > 6 || this.askedLean.distanceTo(l) > 0.04) { this.asked.copy(eye); this.askedLean.copy(l); this.ask(eye.x, eye.y, eye.z, [l.x, l.y]); }
  }

  /** TSL: the map at a place: [where a drop stops, the same with a texel to spare], as heights in the world */
  private under(p: N): N { const s: N = p.xz.add((this.slant as N).mul(p.y.sub((this.from as N).z))).sub((this.from as N).xy).div(STEP).add(0.5).div(SIDE); return { at: s, high: (texture(this.map, s) as N).level(0).xy.add((this.from as N).z), inside: step(0, s.x).mul(step(0, s.y)).mul(step(s.x, 1)).mul(step(s.y, 1)).mul((this.from as N).w) }; }
  /** TSL: 1 where rain falls at a place in the air, 0 under a roof. Past the map's edge the coarse grid answers. */
  falls(p: N): N { return Fn(() => { const u = this.under(p); return mix(smoothstep(0.75, 0.95, this.grids.air(p).zenith), step(u.high.y, p.y), u.inside).mul(this.shelter.outside(p, this.lean)); })(); }
  /** TSL: how wet the rain makes a face, soft at the edge of a roof */
  wets(p: N): N {
    return Fn(() => { const q: N = p.add(vec3(0, 0.12, 0)), near = this.under(q); let sum: N = float(0);
    for (const [x, z] of [[0, 0], [0.42, 0.18], [-0.3, 0.4], [-0.2, -0.45], [0.35, -0.35]]) sum = sum.add(step(this.under(q.add(vec3(x, 0, z))).high.x, q.y));
    // (rain that a wind drives into the houses runs down them, so ground under the open sky is wet all the same)
    const open: N = smoothstep(0.35, 0.8, this.grids.air(q).zenith); return mix(open, max(sum.div(5), open.mul(0.9)), near.inside); })();
  }

  /** what a drop shows: the light of the air behind and around it */
  private lit(p: N): N { return Fn(() => { const a = this.grids.air(p); return a.light.mul(0.32).add((this.sky as N).mul(a.sky.mul(0.55).add(a.zenith.mul(0.25)))); })(); }
  /** Nearby runoff sees the same sky and lamps as falling rain. */
  beads(m: THREE.MeshBasicNodeMaterial, at: N, flash: N): void {
    m.colorNode = this.lit(at).mul(flash).toVertexStage();
    this.fresh(m, step(.055, m.opacityNode as N));
  }
  readonly sky = uniform(new THREE.Color(0.1, 0.16, 0.26));

  /** A line so thin at such a distance: never drawn thinner than a pixel and a half, but fainter then, and with a pixel of nothing on both sides (`fresh`). */
  private line(thin: N, dist: N): { wide: N; across: N; faint: N } {
    const pixel: N = dist.mul(PIXEL), draw: N = max(thin, pixel.mul(1.5)), wide: N = draw.add(pixel.mul(1.6)), u: N = positionGeometry.x.mul((wide.div(draw) as N).toVertexStage());
    return { wide, across: max(float(1).sub(u.abs().mul(1.7)), 0), faint: thin.div(draw) };
  }
  /** 1: what falls is drawn fresh in every picture. 0 only for the check: the smoothing then takes it for a flaw of the wall behind it, and wipes it out */
  readonly own = uniform(1);
  /**
   * The smoothing over many pictures (dark.ts) mixes each pixel with what stood there before, unless the pixel says that it has
   * come from outside the picture: then only what is there now counts. A drop falls its own length and more between two pictures,
   * so that is what it says. The smoothing asks the nearest of nine pixels, hence the empty rim round a line.
   */
  private fresh(m: THREE.MeshBasicNodeMaterial, where: N): THREE.Material { this.moves.set(m, vec4(4, 0, 0, where.mul(this.own))); return m; }
  private readonly moves = new Map<THREE.Material, N>();
  /** after `clear` of dark.ts, which lets a material write neither slopes nor speeds: let these write that one speed */
  dress(): void {
    for (const [m, speed] of this.moves) {
      const was = Object.getOwnPropertyDescriptor(m, 'mrtNode')?.get; if (!was) continue; let own: N = null;
      Object.defineProperty(m, 'mrtNode', { configurable: true, get: () => { const none = was.call(m) as N; if (!none?.outputNodes?.velocity) return none; return (own ??= mrt({ ...none.outputNodes, velocity: speed })); } });
    }
  }

  private streaks(near: number): THREE.Material {
    const m = clear(), id: N = float(instanceIndex), out: N = step(near, id), box: N = mix(vec3(18, 13, 18), vec3(70, 44, 70), out), home: N = vec3(hash(id.mul(3).add(1)), hash(id.mul(3).add(2)), hash(id.mul(3).add(3))), fall: N = hash(id.add(77)).mul(2.5).add(mix(9.5, 13, out));
    // (wraps round the eye: a drop that leaves the box below comes in above, at the same place in the world)
    const way: N = vec3((this.lean as N).x, -1, (this.lean as N).y), drop: N = home.mul(box).add(way.mul(this.time.mul(fall))), local: N = fract(drop.sub(cameraPosition).div(box)).sub(0.5).mul(box), P: N = local.add(cameraPosition).toVar();
    const dist: N = length(local), side: N = normalize(vec3(local.z, 0, local.x.negate()).add(vec3(1e-4, 0, 0))), long: N = hash(id.add(9)).mul(0.35).add(0.3).mul(mix(1, 2.6, out)), thin: N = dist.mul(0.00085).add(0.002), { wide, across, faint } = this.line(thin, dist);
    const here: N = this.falls(P).mul(this.falls(P.add(normalize(way).mul(long)))).mul(step(hash(id.add(31)), clamp((this.hard as N).mul(0.55), 0, 1)));
    m.positionNode = P.add(side.mul(positionGeometry.x).mul(wide)).add(normalize(way).mul(positionGeometry.y.mul(long))).mul(here).add(cameraPosition.add(vec3(0, -900, 0)).mul(float(1).sub(here)));
    m.colorNode = (this.lit(P) as N).toVertexStage(); const y: N = positionGeometry.y;
    const reach: N = mix(smoothstep(2, 3.4, dist).mul(float(1).sub(smoothstep(6.5, 9, dist))), smoothstep(6, 10, dist).mul(float(1).sub(smoothstep(24, 34, dist))).mul(0.8), out);
    const seen: N = (reach.mul(0.85).mul(faint) as N).toVertexStage().mul(y.mul(float(1).sub(y)).mul(4)); m.opacityNode = seen.mul(across);
    // (only what one can see: a fresh pixel has no smooth edges, and far drops by the thousand would fray every sign behind them)
    return this.fresh(m, step(0.09, seen).mul(step(0.01, across)));
  }
  private splashes(): THREE.Material {
    const m = clear(), id: N = float(instanceIndex), life: N = hash(id.add(5)).mul(0.1).add(0.2), beat: N = this.time.div(life).add(hash(id)), turn: N = floor(beat), t: N = fract(beat), dice = (k: number): N => hash(id.mul(7).add(turn.mul(131)).add(k)), wide = 22;
    const flat: N = cameraPosition.xz.add(vec2(dice(1), dice(2)).sub(0.5).mul(wide)), S: N = flat.sub((this.from as N).xy).div(STEP).add(0.5).floor(), first: N = (this.from as N).xy.add(S.mul(STEP)), read: N = (texture(this.map, S.add(0.5).div(SIDE)) as N).level(0), h: N = read.x;
    // the texel's middle at the map's own height, moved along the rain to where it stops
    const P: N = vec3(first.x.sub((this.slant as N).x.mul(h)), h.add((this.from as N).z).add(0.012), first.y.sub((this.slant as N).y.mul(h))).toVar(), off: N = P.sub(cameraPosition), dist: N = length(off), /* (one on an awning over his head would seem to hang in the air) */ here: N = step(-30, h).mul(step(P.y, cameraPosition.y.sub(0.15))).mul(step(dist, 14)).mul((this.from as N).w).mul(step(dice(3), clamp((this.hard as N).mul(0.7), 0, 1)));
    // a ring that opens on the wet ground, flat, so that from afar it is a short bright line
    const size: N = dice(4).mul(0.07).add(0.05), flat2: N = vec2(positionGeometry.x, positionGeometry.y.sub(0.5));
    const exposed = here.mul(this.shelter.outside(P, this.lean));
    m.positionNode = P.add(vec3(flat2.x, 0, flat2.y).mul(size.mul(t.mul(0.8).add(0.3)).mul(2))).mul(exposed).add(cameraPosition.add(vec3(0, -900, 0)).mul(float(1).sub(exposed)));
    m.colorNode = (this.lit(P.add(vec3(0, 0.4, 0))) as N).toVertexStage(); const away: N = length(flat2).mul(2);
    m.opacityNode = smoothstep(0.55, 0.85, away).mul(smoothstep(1, 0.9, away)).mul(float(1).sub(t)).mul(0.5);
    return this.fresh(m, step(0.05, m.opacityNode as N));
  }
  private dripping(): THREE.Material {
    const m = clear(), e: N = instancedDynamicBufferAttribute(this.edges, 'vec4'), id: N = hash(e.x.mul(12.9).add(e.z.mul(78.2)).abs()), every: N = id.mul(1.1).add(0.35), t: N = fract(this.time.div(every).add(id.mul(9))).mul(every), gone: N = t.mul(t).mul(4.9), P: N = vec3(e.x, e.y.sub(gone), e.z).toVar();
    const off: N = P.sub(cameraPosition), side: N = normalize(vec3(off.z, 0, off.x.negate()).add(vec3(1e-4, 0, 0))), here: N = step(gone, e.w).mul(step(length(off), 26)), long: N = t.mul(0.32).add(0.03), { wide, across, faint } = this.line(length(off).mul(0.0007).add(0.004), length(off));
    const exposed = here.mul(this.shelter.outside(P, this.lean));
    m.positionNode = P.add(side.mul(positionGeometry.x.mul(wide))).add(vec3(0, 1, 0).mul(positionGeometry.y.mul(long))).mul(exposed).add(cameraPosition.add(vec3(0, -900, 0)).mul(float(1).sub(exposed)));
    m.colorNode = (this.lit(P) as N).toVertexStage(); const y: N = positionGeometry.y; m.opacityNode = y.mul(float(1).sub(y)).mul(4).mul(0.95).mul(faint).mul(across); return this.fresh(m, step(0.05, m.opacityNode as N));
  }
}
/** how much a pixel covers for each metre of distance: 60 degrees and 1,000 lines */
const PIXEL = 0.0012;
function quads(n: number): THREE.InstancedBufferGeometry { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; }
const clear = (): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
