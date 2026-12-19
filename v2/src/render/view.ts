// Draws a PlaceGeo in plain lit boxes, and the hero as a capsule: a working view, not a look. Node materials
// only, so the same scene runs on WebGPU and on WebGPURenderer's own WebGL2 backend.
import * as THREE from 'three/webgpu';
import { abs, color, fract, fwidth, max, mix, normalWorld, positionWorld, pass, renderOutput, select, smoothstep, vec2 } from 'three/tsl';
import { NEAR } from '../actors/camera';
import type { Mover } from '../actors/mover';
import type { Anchor, Vec } from '../core/hook';
import type { BoxCol } from '../core/physics';
import type { PlaceGeo, Tone } from '../core/place';
import type { Rides } from '../core/rides';
import { M } from '../metrics';
import type { Tier } from './tier';
import type { Pass } from './warm';

const TONE: Record<Tone, number> = { floor: 0x6d7076, wall: 0x9a9388, pass: 0x3f9a68, fail: 0xa8463c };
/** "take this": a cold white-jade, kept for anchors alone (V2-PLAN section 2) */
const JADE = 0x9cf5d6;

/** a 1 m grid on every face, so sizes can be read off the screen */
function gridMaterial(hex: number): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.85 });
  const n = abs(normalWorld), p = positionWorld;
  const at = select(n.y.greaterThan(0.5), p.xz, select(n.x.greaterThan(0.5), p.zy, p.xy));
  const off = abs(fract(at.sub(0.5)).sub(0.5)), w = fwidth(at);
  // a line two pixels wide, gone before the lines crowd into a haze
  const line = smoothstep(vec2(0), w.mul(1.5), off).oneMinus().mul(smoothstep(0.15, 0.5, w).oneMinus());
  const c = color(hex);
  m.colorNode = mix(c, c.mul(0.45), max(line.x, line.y));
  return m;
}

/** what the scene is seen through: the play camera (actors/camera.ts) as it is, or a cutscene's (scene/player.ts) */
export interface Lens { eye: Vec; look: { yaw: number; pitch: number }; roll: number; fov: number; heroShown: boolean }
const SUN = 3;

/** `bare`: the place, its light and the hero's body are drawn by someone else, into `scene` */
export class View {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, NEAR, 600);
  private pipeline: THREE.RenderPipeline;
  /** the grey page's day: a sun with a shadow, and the sky's fill. A look that brings its own light turns them down. */
  readonly sun = new THREE.DirectionalLight(0xfff0dd, SUN);
  readonly fill = new THREE.HemisphereLight(0xbfd4e6, 0x5a5048, 1.6);
  /** the sun's strength, 0 to 1 */
  get light(): number { return this.sun.intensity / SUN; }
  set light(v: number) { this.sun.intensity = v * SUN; }
  /** Set to draw the frame through another pipeline (src/look): `draw` still poses everything first. */
  onRender: (() => void) | null = null;
  /** Set with `onRender`: gets every shader of the scene ready for that pipeline. */
  onWarm: ((only?: THREE.Object3D) => Promise<void>) | null = null;
  private readonly scenePass: ReturnType<typeof pass>;
  /**
   * Before the first frame is shown, with everything in the scene that will ever be new: shaders are built here, and one
   * frame is drawn so that every mesh and picture is on the GPU. With `only`: the same for one thing that is in the scene
   * but not seen yet, while the game runs; show it once this is done.
   */
  async warm(only?: THREE.Object3D): Promise<void> {
    this.camera.updateMatrixWorld();
    if (this.onWarm && only && !this.drawn) {
      // before the first frame there is no picture yet to build for: all of it is made ready, with that one thing in it
      const out: THREE.Object3D[] = [], part = new Set<THREE.Object3D>();
      only.traverse((o) => part.add(o));
      this.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible && !part.has(o)) { o.visible = false; out.push(o); } });
      try { await this.onWarm(); } finally { for (const o of out) o.visible = true; }
    } else if (this.onWarm) await this.onWarm(only);
    // (the grey page's sun redraws its shadow map while a thing is built, and the GPU refuses that: here the first draw pays)
    else if (!only) await (this.scenePass as unknown as Pass).compileAsync?.(this.renderer);
    if (only) return;
    this.frame();
  }
  /** (a picture is drawn once a frame, and only the animation loop, which has not begun, says when a new one is) */
  private frame(): void { (this.renderer as unknown as { _nodes: { nodeFrame: { update(): void } } })._nodes.nodeFrame.update(); this.show(); }
  private drawn = false;
  private show(): void { this.drawn = true; if (this.onRender) this.onRender(); else this.pipeline.render(); }
  /** Called each frame after the hero is placed: for a body that animates itself. */
  onPose: ((hero: Mover, feet: Vec, shown: boolean, k: number) => void) | null = null;
  private hero = new THREE.Group();
  private capsule: THREE.Object3D[] = [];
  private umbrella: THREE.Mesh;
  private rope: THREE.Mesh;
  private marks: { a: Anchor; mesh: THREE.Mesh }[];
  private cars: { g: THREE.Group; doors: THREE.Mesh[] }[][];
  private gates: THREE.Mesh[][][];
  private far = new THREE.MeshStandardNodeMaterial({ color: 0x777b80, roughness: 0.6 });
  private marked = new THREE.MeshStandardNodeMaterial({ color: JADE, emissive: JADE, emissiveIntensity: 0.9 });

  constructor(private renderer: THREE.WebGPURenderer, tier: Tier, geo: PlaceGeo, private rides: Rides, private bare = false) {
    this.camera.layers.enable(1); // (what the dressed city's mirror leaves out: look/kit.ts, LAYER_SMALL)
    const s = this.scene, haze = new THREE.Color(0x8fa0ae);
    s.background = haze;
    s.fog = new THREE.Fog(haze, 60, 320);
    s.add(this.fill);
    this.sun.visible = this.fill.visible = !bare;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(tier.shadowMap);
    this.sun.shadow.normalBias = 0.05;
    Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 140 });
    s.add(this.sun, this.sun.target);

    // one instanced mesh per tone
    const unit = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const tone of bare ? [] : Object.keys(TONE) as Tone[]) {
      const boxes = geo.solids.filter((b) => b.tone === tone);
      if (!boxes.length) continue;
      const mesh = new THREE.InstancedMesh(unit, gridMaterial(TONE[tone]), boxes.length);
      boxes.forEach((b, i) => {
        if (b.rot) q.set(b.rot.x, b.rot.y, b.rot.z, b.rot.w); else q.identity();
        mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.hx * 2, b.hy * 2, b.hz * 2)));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      s.add(mesh);
    }

    for (const u of geo.updrafts) {
      const air = new THREE.Mesh(new THREE.CylinderGeometry(u.r, u.r, u.y1 - u.y0, 40, 1, true), new THREE.MeshBasicNodeMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
      air.position.set(u.x, (u.y0 + u.y1) / 2, u.z);
      s.add(air);
    }
    for (const l of geo.labels) s.add(label(l.text, l, l.turn));
    const gem = new THREE.OctahedronGeometry(0.28);
    this.marks = geo.anchors.map((a) => {
      const mesh = new THREE.Mesh(gem, this.far);
      mesh.position.set(a.x, a.y, a.z);
      s.add(mesh);
      return { a, mesh };
    });

    // the rides: cars that move, doors and gates that come and go
    const deck = new THREE.MeshStandardNodeMaterial({ color: 0xb08a3e, roughness: 0.7 }), shut = new THREE.MeshStandardNodeMaterial({ color: 0x8c6a2c, roughness: 0.7 });
    const boxes = (into: THREE.Object3D, list: readonly BoxCol[], m: THREE.Material) => list.map((b) => {
      const mesh = new THREE.Mesh(unit, m);
      mesh.position.set(b.x, b.y, b.z); mesh.scale.set(b.hx * 2, b.hy * 2, b.hz * 2);
      if (b.rot) mesh.quaternion.set(b.rot.x, b.rot.y, b.rot.z, b.rot.w);
      mesh.castShadow = mesh.receiveShadow = true;
      into.add(mesh);
      return mesh;
    });
    this.cars = rides.rides.map((r) => r.cars.map(() => {
      const g = new THREE.Group();
      s.add(g);
      boxes(g, r.spec.car.boxes, deck);
      return { g, doors: boxes(g, r.spec.car.doors, shut) };
    }));
    this.gates = rides.rides.map((r) => r.spec.stops.map((st) => boxes(s, st.gates ?? [], shut)));

    const cloth = new THREE.MeshStandardNodeMaterial({ color: 0x2c4272, roughness: 0.7 }), red = new THREE.MeshStandardNodeMaterial({ color: 0xc2402c, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(M.bodyRadius, 2 * M.bodyHalfHeight, 8, 24), cloth);
    body.position.y = M.bodyRadius + M.bodyHalfHeight;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.16), red); // which way they face
    visor.position.set(0, 1.5, 0.27);
    this.umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.45, 16, 1, true), new THREE.MeshStandardNodeMaterial({ color: 0xc2402c, side: THREE.DoubleSide }));
    this.umbrella.position.y = 2.3;
    this.hero.add(body, visor, this.umbrella);
    this.capsule = [body, visor];
    this.hero.traverse((o) => { o.castShadow = true; });
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), this.marked);
    s.add(this.hero, this.rope);

    // the one render path: the scene in linear light with MSAA, then tone map and sRGB, once
    this.pipeline = new THREE.RenderPipeline(renderer);
    this.pipeline.outputColorTransform = false;
    this.scenePass = pass(s, this.camera, { samples: 4 });
    this.pipeline.outputNode = renderOutput(this.scenePass.getTextureNode('output'), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
  }

  /**
   * Stand a real body in for the capsule (null puts the capsule back). The body is added to the scene as it
   * is: whoever owns it places it, from `onPose`.
   */
  setBody(body: THREE.Object3D | null): void {
    for (const o of this.capsule) o.visible = body === null;
    if (this.body) this.scene.remove(this.body);
    this.body = body;
    if (body) this.scene.add(body);
  }
  private body: THREE.Object3D | null = null;

  resize(width: number, height: number, dpr: number): void {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
  }

  /** draw the hero with their feet at `feet`, through `cam`, `k` of the way from the last tick to this one */
  draw(hero: Mover, feet: Vec, cam: Lens, k: number): void {
    const then = new THREE.Quaternion();
    this.rides.rides.forEach((r, i) => {
      r.cars.forEach(({ prev, pose }, c) => {
        const { g, doors } = this.cars[i][c];
        g.position.set(prev.x + (pose.x - prev.x) * k, prev.y + (pose.y - prev.y) * k, prev.z + (pose.z - prev.z) * k);
        g.quaternion.set(prev.rot.x, prev.rot.y, prev.rot.z, prev.rot.w).slerp(then.set(pose.rot.x, pose.rot.y, pose.rot.z, pose.rot.w), k);
        doors.forEach((m, d) => { m.visible = !r.doorOpen[c][d]; });
      });
      r.gateOpen.forEach((open, g) => this.gates[i][g].forEach((m) => { m.visible = !open; }));
    });

    this.hero.position.set(feet.x, feet.y, feet.z);
    this.hero.rotation.y = hero.facing;
    this.hero.visible = cam.heroShown && !this.bare;
    if (this.body) this.body.visible = cam.heroShown;
    this.onPose?.(hero, feet, cam.heroShown, k);
    this.umbrella.visible = hero.st === 'glide';

    const eye = hero.eye;
    for (const { a, mesh } of this.marks) {
      const on = a === hero.hook || a === hero.zip?.a;
      mesh.material = on ? this.marked : this.far;
      mesh.scale.setScalar(on ? 1.5 : 1);
      mesh.visible = on || Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) <= M.grappleFind;
    }
    this.rope.visible = hero.zip !== null;
    if (hero.zip) {
      const from = new THREE.Vector3(feet.x, feet.y + M.grappleFrom, feet.z), to = new THREE.Vector3().copy(hero.zip.a);
      to.lerpVectors(from, to, Math.min(1, hero.zip.t / M.grappleWindup));
      this.rope.position.addVectors(from, to).multiplyScalar(0.5);
      this.rope.scale.y = Math.max(0.01, from.distanceTo(to));
      this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    }

    this.sun.target.position.set(feet.x, feet.y, feet.z);
    this.sun.position.set(feet.x + 28, feet.y + 60, feet.z + 34);

    const c = this.camera;
    c.position.set(cam.eye.x, cam.eye.y, cam.eye.z);
    c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ');
    c.fov = cam.fov;
    c.updateProjectionMatrix();
    this.show();
  }
}

/** a board of text facing +z, where the lanes start */
function label(text: string, at: Vec, turn = 0): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#16191d'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#f1ede2'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 52px system-ui, sans-serif';
  g.fillText(text, c.width / 2, c.height / 2 + 2, c.width - 30);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.9), new THREE.MeshBasicNodeMaterial({ map, side: THREE.DoubleSide }));
  mesh.position.set(at.x, at.y, at.z);
  mesh.rotation.y = turn;
  return mesh;
}
