// A hand-built place (src/places) in the look: the whole District dressed before it is seen (look/place.ts),
// the day rig (look/day.ts), the Courier, wet paving, and one frame through the look's post chain. Nothing is
// dressed or stripped as the hero walks, so nothing appears inside the picture and no shader is built in play.
import * as THREE from 'three/webgpu';
import type { Tier } from '../render/tier';
import type { Mover } from '../actors/mover';
import { create as createBody, type Hero as Body } from '../hero/hero';
import { createLook, LAYER_SMALL, xform, type KitChunk, type Look } from './index';
import { OPEN, applyLight } from './day';
import { dressPlace, type PlaceDress, type PlaceInput, type PlaceMark } from './place';
import { bountyWall, temple } from './sets';

export interface PlacedPage {
  renderer: THREE.WebGPURenderer;
  view: {
    scene: THREE.Scene; camera: THREE.PerspectiveCamera; sun: THREE.DirectionalLight; fill: THREE.HemisphereLight; sunFrom: THREE.Vector3;
    onRender: (() => void) | null;
    onPose: ((hero: Mover, feet: { x: number; y: number; z: number }, shown: boolean, k: number) => void) | null;
    setBody(body: THREE.Object3D | null): void;
  };
  tier: Tier;
  build: PlaceInput;
  /** where the hero starts */
  at: { x: number; y: number; z: number };
  /** the middle of the place and how far it reaches each way: what the far shadow covers */
  mid: readonly [number, number, number];
  half: number;
  /** the grey page's own drawing of the place and its own lights: taken out of the picture */
  hide?: THREE.Object3D[];
}

/** The look's own models on a Build's marks. Returns false for a kind it has none for: its grey parts are then dressed by shade. */
export function setPiece(look: Look, chunk: KitChunk, m: PlaceMark): boolean {
  const [x, y, z] = m.at, s = m.size ?? [1, 1, 1], seed = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
  if (m.kind === 'temple') {
    // as wide and as tall as its mark: the hall is 14.8 by 11.4 by 10.8 at scale 1
    temple(look, chunk, x, y, z, m.yaw, Math.min(Math.max(s[0], s[2]) / 14.8, s[1] / 11.4));
    return true;
  }
  if (m.kind === 'bounty-wall') { bountyWall(look, chunk, x, y, z, m.yaw); return true; }
  if (m.kind === 'lamp-post') { chunk.add('lamp.post', xform(x, y, z, m.yaw), seed); return true; }
  return false;
}

export class PlaceLook {
  readonly body: Body;
  dress!: PlaceDress;
  stats = { draws: 0, tris: 0 };
  /** set to hold the day at one value whatever the height: 0 night, 1 day */
  dayHeld: number | null = null;
  private t0 = performance.now();
  private last = 0;
  private heroAt = new THREE.Vector3();
  private blocks: THREE.Mesh[] = [];
  private groundY = 0;

  private constructor(readonly look: Look, readonly page: PlacedPage) {
    this.body = createBody({}, 1, page.tier.name === 'phone' ? 'heroPhone' : 'hero');
  }

  static async create(p: PlacedPage): Promise<PlaceLook> {
    const { scene, camera } = p.view, phone = p.tier.name === 'phone';
    // a hand-built place is already open to the sky: nothing of it is cut away
    OPEN.on = false;
    for (const o of p.hide ?? []) { o.visible = false; o.parent?.remove(o); }
    for (const o of scene.children) if (!(o as any).isLight && o.name !== 'massing') o.traverse((x) => x.layers.set(LAYER_SMALL));
    const cell = 2, size = new THREE.Vector3(128, 48, 128), fmin = new THREE.Vector3(Math.floor(p.at.x / cell) * cell - 64, Math.floor(p.at.y / cell) * cell - 12, Math.floor(p.at.z / cell) * cell - 64);
    const look = await createLook(p.renderer, scene, camera, p.tier, { fieldMin: fmin, fieldMax: fmin.clone().add(size), fieldCell: cell });
    const me = new PlaceLook(look, p);
    // the paving the mirror lies on: the height most of the place's level floor is at
    const tops = new Map<number, number>();
    for (const f of p.build.parts) if (f.shade === 'floor' && !f.rot && !f.ghost) { const k = Math.round((f.y + f.hy) * 20); tops.set(k, (tops.get(k) ?? 0) + f.hx * f.hz); }
    me.groundY = tops.size ? [...tops].sort((a, b) => b[1] - a[1])[0][0] / 20 : p.at.y - 0.8;
    me.heroAt.set(p.at.x, p.at.y, p.at.z);
    const q = new URLSearchParams(location.search).get('day');
    if (q !== null && q !== '') me.dayHeld = Math.min(1, Math.max(0, Number(q)));

    // ---- the place, whole ----
    me.dress = dressPlace(look, p.build, { setPiece: (chunk, mark) => setPiece(look, chunk, mark) });
    scene.add(me.dress.group);
    // wet paving on every big level floor at the hero's own height: one mirror, one draw
    const pos: number[] = [], idx: number[] = [];
    for (const f of p.build.parts) {
      if (f.shade !== 'floor' || f.rot || f.ghost || f.hx < 1.5 || f.hz < 1.5 || Math.abs(f.y + f.hy - me.groundY) > 0.06) continue;
      const b = pos.length / 3, y = me.groundY + 0.03;
      pos.push(f.x - f.hx, y, f.z + f.hz, f.x + f.hx, y, f.z + f.hz, f.x + f.hx, y, f.z - f.hz, f.x - f.hx, y, f.z - f.hz);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      g.setIndex(idx);
      const ground = new THREE.Mesh(g, look.materials.ground), gm: any = look.materials.ground;
      gm.polygonOffset = true; gm.polygonOffsetFactor = -2; gm.polygonOffsetUnits = -2;
      ground.receiveShadow = true;
      ground.name = 'wet-ground';
      scene.add(ground);
    }
    look.ground.target.position.y = me.groundY + 0.03;

    // ---- the day: the page's sun and fill, driven by height; the far shadow drawn once from the place itself ----
    scene.fog = null;
    scene.background = null;
    p.view.sun.visible = p.view.fill.visible = true;
    p.view.sun.castShadow = true;
    const sh = p.view.sun.shadow;
    Object.assign(sh.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 330 });
    sh.camera.updateProjectionMatrix();
    sh.bias = -0.0003;
    sh.normalBias = 0.06;
    me.light(1);
    me.dress.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as any).isInstancedMesh && m.castShadow) me.blocks.push(m); });
    look.day.hold(new THREE.Vector3(p.mid[0], p.mid[1], p.mid[2]), p.half + 30);
    look.day.far(p.renderer, p.at, me.blocks);

    // ---- the Courier ----
    me.body.group.traverse((o) => { const m: any = (o as THREE.Mesh).material; for (const x of Array.isArray(m) ? m : m ? [m] : []) if (x.isNodeMaterial && !x.receivedShadowNode) x.receivedShadowNode = look.day.received; });
    p.view.setBody(me.body.group);
    p.view.onPose = (m, feet, shown) => me.pose(m, feet, shown);
    me.body.update(0, { pos: p.at, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' });

    await look.finish(new THREE.Vector3(p.at.x, p.at.y + 2.2, p.at.z));
    me.light(1);
    p.view.onRender = () => me.frame();
    (window as any).__placed = me;
    return me;
  }

  private light(ease: number): void {
    const { look, page } = this;
    applyLight({ day: look.day, sun: page.view.sun, fill: page.view.fill, sunFrom: page.view.sunFrom, scene: page.view.scene, post: look.post, envIntensity: look.envIntensity, phone: page.tier.name === 'phone' }, this.heroAt.y, this.groundY, ease, this.dayHeld);
    look.lamps.out = look.day.k.value > 0.985;
  }

  private pose(m: Mover, feet: { x: number; y: number; z: number }, _shown: boolean): void {
    const now = performance.now(), dt = this.last ? Math.min((now - this.last) / 1000, 0.1) : 0;
    this.last = now;
    this.heroAt.set(feet.x, feet.y + 0.8, feet.z);
    this.body.update(dt, { pos: feet, facing: m.facing, vel: m.vel, grounded: m.grounded, mode: m.st, sprinting: m.sprinting, hookTarget: m.zip?.a ?? m.hook ?? null });
  }

  /** One frame, in place of the grey page's own. */
  frame(): void {
    const now = performance.now(), info = this.page.renderer.info;
    this.light(0.04);
    this.look.day.far(this.page.renderer, this.heroAt, this.blocks);
    info.autoReset = false;
    info.reset();
    this.look.frame((now - this.t0) / 1000);
    this.stats = { draws: info.render.drawCalls, tris: info.render.triangles };
  }
}
