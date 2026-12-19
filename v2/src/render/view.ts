// Draws a PlaceGeo in plain lit boxes, and the hero as a capsule: a working view, not a look. Node materials
// only, so the same scene runs on WebGPU and on WebGPURenderer's own WebGL2 backend.
import * as THREE from 'three/webgpu';
import { abs, color, fract, fwidth, max, mix, normalWorld, positionWorld, pass, renderOutput, select, smoothstep, vec2 } from 'three/tsl';
import { SpringCamera, NEAR } from '../actors/camera';
import type { Mover } from '../actors/mover';
import type { Anchor, Vec } from '../core/hook';
import type { PlaceGeo, Tone } from '../core/place';
import { M } from '../metrics';
import type { Tier } from './tier';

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

export class View {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, NEAR, 600);
  private pipeline: THREE.RenderPipeline;
  private sun = new THREE.DirectionalLight(0xfff0dd, 3);
  private hero = new THREE.Group();
  private umbrella: THREE.Mesh;
  private rope: THREE.Mesh;
  private marks: { a: Anchor; mesh: THREE.Mesh }[];
  private far = new THREE.MeshStandardNodeMaterial({ color: 0x777b80, roughness: 0.6 });
  private marked = new THREE.MeshStandardNodeMaterial({ color: JADE, emissive: JADE, emissiveIntensity: 0.9 });

  constructor(private renderer: THREE.WebGPURenderer, tier: Tier, geo: PlaceGeo) {
    const s = this.scene, haze = new THREE.Color(0x8fa0ae);
    s.background = haze;
    s.fog = new THREE.Fog(haze, 60, 320);
    s.add(new THREE.HemisphereLight(0xbfd4e6, 0x5a5048, 1.6));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(tier.shadowMap);
    this.sun.shadow.normalBias = 0.05;
    Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 140 });
    s.add(this.sun, this.sun.target);

    // one instanced mesh per tone
    const unit = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const tone of Object.keys(TONE) as Tone[]) {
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
    for (const l of geo.labels) s.add(label(l.text, l));
    const gem = new THREE.OctahedronGeometry(0.28);
    this.marks = geo.anchors.map((a) => {
      const mesh = new THREE.Mesh(gem, this.far);
      mesh.position.set(a.x, a.y, a.z);
      s.add(mesh);
      return { a, mesh };
    });

    const cloth = new THREE.MeshStandardNodeMaterial({ color: 0x2c4272, roughness: 0.7 }), red = new THREE.MeshStandardNodeMaterial({ color: 0xc2402c, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(M.bodyRadius, 2 * M.bodyHalfHeight, 8, 24), cloth);
    body.position.y = M.bodyRadius + M.bodyHalfHeight;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.16), red); // which way they face
    visor.position.set(0, 1.5, 0.27);
    this.umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.45, 16, 1, true), new THREE.MeshStandardNodeMaterial({ color: 0xc2402c, side: THREE.DoubleSide }));
    this.umbrella.position.y = 2.3;
    this.hero.add(body, visor, this.umbrella);
    this.hero.traverse((o) => { o.castShadow = true; });
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), this.marked);
    s.add(this.hero, this.rope);

    // the one render path: the scene in linear light with MSAA, then tone map and sRGB, once
    this.pipeline = new THREE.RenderPipeline(renderer);
    this.pipeline.outputColorTransform = false;
    this.pipeline.outputNode = renderOutput(pass(s, this.camera, { samples: 4 }).getTextureNode('output'), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
  }

  resize(width: number, height: number, dpr: number): void {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
  }

  /** draw the hero with their feet at `feet`, through `cam` */
  draw(hero: Mover, feet: Vec, cam: SpringCamera): void {
    this.hero.position.set(feet.x, feet.y, feet.z);
    this.hero.rotation.y = hero.facing;
    this.hero.visible = cam.heroShown;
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
    this.pipeline.render();
  }
}

/** a board of text facing +z, where the lanes start */
function label(text: string, at: Vec): THREE.Mesh {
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
  return mesh;
}
