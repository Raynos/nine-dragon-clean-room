// The look kit's front door. createLook() builds the shared pieces (noise, sign
// atlas, lamp field, materials, kit, air); the caller places modules into chunks,
// then finish() bakes the lamps, captures the environment, builds the post chain
// and warms every shader, so nothing compiles after the first frame is shown.
import * as THREE from 'three/webgpu';
import type { Warmup, Report } from '../render/warm';
import { uniform } from './tsl';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import type { Tier } from '../render/tier';
import { lookTier, type LookTier } from './tier';
import { bakeNoise } from './noise';
import type { Footprints } from './footprints';
import { LampField, type Lamp } from './lamps';
import { makeKitMaterial, makeMeshMaterial, type LookCtx } from './surface';
import { makeGlassMaterial } from './glass';
import { SignAtlas, makeSignMaterial, SIGNS } from './signs';
import { makeWetGround, type WetGround } from './ground';
import { makeAir, type Air } from './air';
import { makePost, type Post, type Grade } from './post';
import { Kit, KitChunk, LAYER_SMALL } from './kit';
import { registerModules } from './modules';
import { defineStack } from './stack';
import { Day } from './day';

export * from './geo';
export * from './kit';
export * from './modules';
export { dressStack, type StackOpts } from './stack';
export { SIGNS } from './signs';
export type { Lamp } from './lamps';
export type { LookTier } from './tier';

export interface LookOpts {
  showers?: import('./showers').Showers;
  /** the box the lamp field covers, in metres */
  fieldMin: THREE.Vector3;
  fieldMax: THREE.Vector3;
  fieldCell?: number;
  /** height of the wet ground's mirror plane */
  groundY?: number;
  footprints?: Footprints;
  grade?: Grade;
  /** the sky opening over this place: footprint [x0, z0, x1, z1], lip height, and optionally colour and fall-off */
  sky?: { rect: [number, number, number, number]; top: number; falloff?: number; color?: [number, number, number]; cityGlow?: [number, number, number] };
  /** see LookCtx.salt */
  salt?: number;
  /** the mirror draws this layer alone, so what the look did not put there (people, say) is not drawn twice; default: layer 0 */
  mirrorLayer?: number;
  /** override tier rows for an experiment */
  tweak?: Partial<LookTier>;
  /** the day by openness: sky and sun's bounce baked into the lamp field (day.ts, Day.field) */
  byOpenness?: boolean;
}

export interface SignOpts {
  /** board depth in metres */
  depth?: number;
  /** emissive gain; default by style */
  gain?: number;
  /** 0..1: how often the tube drops out */
  flicker?: number;
  /** false: no lamp for this sign */
  lamp?: boolean;
}

export interface Anchor { x: number; y: number; z: number; module: string }

export class Look {
  readonly tier: LookTier;
  readonly ctx: LookCtx;
  readonly kit: Kit;
  readonly lamps: LampField;
  readonly day: Day;
  readonly atlas: SignAtlas;
  readonly air: Air;
  readonly ground: WetGround;
  readonly materials: Record<string, THREE.Material>;
  readonly anchors: Anchor[] = [];
  post!: Post;
  readonly isGL: boolean;
  readonly time = uniform(0);
  readonly wet = uniform(1);
  envIntensity = 0.4;
  timings: Record<string, number> = {};
  private cubeRT: THREE.CubeRenderTarget | null = null;

  constructor(readonly renderer: THREE.WebGPURenderer, readonly scene: THREE.Scene, readonly camera: THREE.PerspectiveCamera, base: Tier, readonly opts: LookOpts) {
    const t0 = performance.now();
    this.isGL = (renderer.backend as any).isWebGLBackend === true;
    this.tier = { ...lookTier(base), ...(opts.tweak ?? {}) };
    // no compute on WebGL2, so no clusters: a small pool, and the baked field carries the rest
    if (this.isGL) { this.tier.clustered = false; this.tier.lights = Math.min(this.tier.lights, 12); }
    if (this.tier.clustered) (renderer as any).lighting = new ClusteredLighting(256, 32, 24, 32);
    const noise = bakeNoise();
    this.timings.noise = performance.now() - t0;
    // Fixed Stack lighting keeps its half-float field, sky and circuit
    // patch. Its full-precision bake arrays need no between-frame residency.
    this.lamps = new LampField(opts.fieldMin, opts.fieldMax, opts.fieldCell ?? 1,
      !(base.name === 'phone' && opts.byOpenness));
    if (opts.sky) {
      const o = this.lamps.opening, [x0, z0, x1, z1] = opts.sky.rect;
      o.rect.value.set((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2);
      o.top.value = opts.sky.top;
      if (opts.sky.falloff) o.falloff.value = opts.sky.falloff;
      if (opts.sky.color) o.color.value.setRGB(...opts.sky.color);
      if (opts.sky.cityGlow) o.cityGlow.value.setRGB(...opts.sky.cityGlow);
    }
    this.day = new Day(noise, this.time, this.tier.name === 'phone', opts.byOpenness);
    if (opts.byOpenness) this.day.field = this.lamps;
    this.ctx = { tier: this.tier, noise, lamps: this.lamps, day: this.day, time: this.time, wet: this.wet, isGL: this.isGL, salt: opts.salt, showers: opts.showers };
    this.atlas = new SignAtlas();
    if (base.name === 'phone' && opts.byOpenness) this.atlas.releaseCanvasAfterUpload();
    this.ground = makeWetGround(this.ctx, opts.groundY ?? 0, opts.footprints);
    scene.add(this.ground.target);
    this.materials = {
      kit: makeKitMaterial(this.ctx),
      glass: makeGlassMaterial(this.ctx),
      sign: makeSignMaterial(this.ctx, this.atlas),
      mesh: makeMeshMaterial(this.ctx),
      ground: this.ground.material,
    };
    this.kit = new Kit(this.tier, this.materials, this.isGL ? 'webgl' : 'webgpu');
    this.kit.sinks = {
      lamp: l => this.lamps.add(l),
      steam: (x, y, z, s) => this.air.addSteam(x, y, z, s),
      anchor: (x, y, z, module) => this.anchors.push({ x, y, z, module }),
    };
    registerModules(this.kit);
    defineStack(this.kit);
    this.air = makeAir(this.ctx, scene);
    camera.layers.enable(LAYER_SMALL);
  }

  /** Load what needs the network or the font system: the sign atlas. */
  async load(): Promise<void> {
    await this.atlas.load(SIGNS);
    this.timings.signs = this.atlas.loadMs;
  }

  lamp(l: Lamp): Lamp { return this.lamps.add(l); }

  /**
   * A cutscene light on an actor: `which` 0 is the key, 1 the rim. Pass `at` null to give it back.
   * `power` is in the lamps' own unit (a lantern is 7, a street lamp 26). Free to move every frame.
   */
  actorLight(which: 0 | 1, at: THREE.Vector3 | null, color: [number, number, number] = [1, 0.86, 0.7], power = 30, radius = 9): void {
    const a = this.lamps.actor[which];
    a.on = at !== null;
    if (at) (a.at.value as THREE.Vector3).copy(at);
    (a.color.value as THREE.Color).setRGB(color[0] * (at ? power : 0), color[1] * (at ? power : 0), color[2] * (at ? power : 0));
    a.radius.value = radius;
  }

  /**
   * Key and rim on an actor standing at `feet` and facing `yaw`, seen from `camera`: the key from the
   * camera's side and above, the rim from behind on the other side, so the edge wet with rain lights up.
   */
  lightActor(feet: THREE.Vector3 | null, o: { key?: [number, number, number]; rim?: [number, number, number]; power?: number; height?: number } = {}): void {
    if (!feet) { this.actorLight(0, null); this.actorLight(1, null); return; }
    const h = o.height ?? 1.7, p = o.power ?? 26, c = this.camera.position;
    const dx = c.x - feet.x, dz = c.z - feet.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d;
    // side is the camera's right, seen from the actor
    const sx = -fz, sz = fx;
    // both hang above head height and reach no further than the knees: the wet ground under the actor takes
    // none of them, so no glint of them follows the camera across the floor
    const up = h + 1.25, reach = up - 0.15;
    // the key on the camera's side and to its right; the rim to the left and a little behind the actor, so the
    // edge it draws is seen from where the camera stands, also when that is behind them
    this.actorLight(0, new THREE.Vector3(feet.x + fx * 0.8 + sx * 1.0, feet.y + up, feet.z + fz * 0.8 + sz * 1.0), o.key ?? [1, 0.84, 0.66], p, reach);
    this.actorLight(1, new THREE.Vector3(feet.x + fx * 0.15 - sx * 1.25, feet.y + up - 0.2, feet.z + fz * 0.15 - sz * 1.25), o.rim ?? [0.45, 0.8, 1], p * 1.5, reach);
  }

  /** Place a sign by id from SIGNS. `m` is position and yaw only; `height` is the board's height in metres. */
  sign(chunk: KitChunk, id: string, m: THREE.Matrix4, height: number, o: SignOpts = {}): void {
    const r = this.atlas.rect(id);
    const style = r.spec.style;
    const w = height * r.aspect, d = o.depth ?? (style === 'paint' ? 0.06 : 0.16);
    const big = Math.min(1, Math.max(0.42, 1.7 / Math.sqrt(w * height)));
    const gain = o.gain ?? (style === 'neon' ? 3.0 * big : style === 'box' ? 1.5 * Math.max(big, 0.7) : 0);
    const s = new THREE.Matrix4().makeScale(w, height, d);
    const full = new THREE.Matrix4().multiplyMatrices(m, s);
    const seed = (Math.abs(m.elements[12] * 0.731 + m.elements[13] * 0.317 + m.elements[14] * 0.559) % 1);
    chunk.add('sign', full, seed, { tint: [gain, style === 'paint' ? 1 : 0, o.flicker ?? (style === 'neon' ? 0.5 : 0)], data: [r.u, r.v, r.du, r.dv] });
    if (gain > 0 && o.lamp !== false) {
      const p = new THREE.Vector3().setFromMatrixPosition(m);
      const pk = Math.max(r.r, r.g, r.b, 1e-3);
      const area = w * height;
      this.lamps.add({ x: p.x, y: p.y, z: p.z, r: r.r / pk, g: r.g / pk, b: r.b / pk, power: Math.min(30, (style === 'neon' ? 5 : 3.5) * area + 3), radius: Math.min(15, 6 + Math.sqrt(area) * 3), flicker: style === 'neon' ? seed + 0.01 : 0 });
    }
  }

  /**
   * After everything is placed: bake lamps, capture the environment, build the post chain, warm the shaders.
   * `only`: what the environment is taken of, the sky apart. Every material in that picture is built once more for
   * it alone, so a page with a plain stand-in for its place hands that over and saves the building.
   */
  async finish(envAt: THREE.Vector3, only?: readonly THREE.Object3D[],
    shaders?: Warmup, report?: Report): Promise<void> {
    const { scene, renderer, camera } = this;
    let t = performance.now();
    this.lamps.bake();
    this.lamps.makePool(scene, this.tier);
    this.lamps.assign(camera, 0);
    this.timings.lampBake = performance.now() - t;
    this.air.buildSteam(scene);

    // the scene itself as the environment (bible law 7): one cube, captured once
    t = performance.now();
    this.cubeRT = new THREE.CubeRenderTarget(128, { type: THREE.HalfFloatType });
    const cubeCam = new THREE.CubeCamera(0.5, 700, this.cubeRT);
    cubeCam.position.copy(envAt);
    const rr: any = renderer;
    // pipelines are compiled off the main thread and all at once, never one by one at first draw:
    // first the capture's, then the mirror's and the scene pass's
    // the wet ground sits the capture out: its mirror would be drawn, and compiled, six more times
    const wetMeshes: THREE.Object3D[] = [];
    scene.traverse(o => { if (o.visible && ((o as THREE.Mesh).material === this.ground.material || (only && (o as THREE.Mesh).material && !only.includes(o)))) wetMeshes.push(o); });
    for (const o of wetMeshes) o.visible = false;
    const shown = (only ?? []).filter((o) => !o.visible);
    for (const o of shown) o.visible = true;
    try { rr.setRenderTarget(this.cubeRT, 0); await rr.compileAsync(scene, cubeCam.children[0]); } catch { /* falls back to compiling at first draw */ }
    rr.setRenderTarget(null);
    cubeCam.update(renderer as any, scene);
    for (const o of wetMeshes) o.visible = true;
    for (const o of shown) o.visible = false;
    this.timings.envJs = performance.now() - t;
    await (renderer.backend as any).device?.queue?.onSubmittedWorkDone?.();
    scene.environment = this.cubeRT.texture;
    scene.environmentIntensity = this.envIntensity;
    this.timings.env = performance.now() - t;

    t = performance.now();
    this.post = makePost(renderer, scene, camera, this.ctx, this.opts.grade ?? 'a', this.opts.byOpenness);
    for (const name of ['rain', 'splashes', 'steam']) {
      const o = scene.getObjectByName(name) as THREE.Mesh | undefined;
      if (o) this.post.transparent(o.material as THREE.Material);
    }
    // the mirror camera skips small dressing and weather
    const refl: any = this.ground.reflection;
    const base = refl.reflector ?? refl._reflectorBaseNode;
    if (base?.getVirtualCamera) base.getVirtualCamera(camera).layers.set(this.opts.mirrorLayer ?? 0);
    try {
      if (base?.getRenderTarget) {
        const vc = base.getVirtualCamera(camera);
        rr.setRenderTarget(base.getRenderTarget(vc)); await rr.compileAsync(scene, vc); rr.setRenderTarget(null);
      }
      await this.post.compile();
    } catch { rr.setRenderTarget(null); }
    this.timings.compile = performance.now() - t;
    // warm-up through the real pipeline (bible 1.5): compile what the frame uses, before it is shown
    if (shaders && report) await shaders.frame(() => this.frame(0), report);
    else this.frame(0);
    this.timings.warmJs = performance.now() - t;
    await (renderer.backend as any).device?.queue?.onSubmittedWorkDone?.();
    this.timings.warm = performance.now() - t;
  }

  /** One frame. `time` in seconds; pass a fixed step to render a clip. */
  frame(time: number): void {
    this.time.value = time;
    this.lamps.assign(this.camera, time);
    this.post.render();
  }
}

export async function createLook(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, tier: Tier, opts: LookOpts): Promise<Look> {
  const look = new Look(renderer, scene, camera, tier, opts);
  await look.load();
  return look;
}
