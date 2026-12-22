// A finished head on the game's own body. The body's clips and its acting face stay as they are: this reads the neck, the
// head, the eyes and the moves of the mouth from them and gives them to the head, which has its own names for them.
import * as THREE from 'three/webgpu';
import { Person } from './person';
import { t, type N } from './tsl';
import { MORPHS } from '../hero/head';
import type { Hero } from '../hero/hero';

type Way = readonly (readonly [move: string, by: number])[];
/** the body's moves of the face, by the head's names */
const SAME: Record<typeof MORPHS[number], Way> = {
  wide: [['mouthSmileLeft', .35], ['mouthSmileRight', .35]], pucker: [['mouthPucker', .9]], funnel: [['mouthFunnel', .9]],
  upperUp: [['mouthUpperUpLeft', .7], ['mouthUpperUpRight', .7]], lowerDown: [['jawOpen', .10]], press: [['mouthPressLeft', .9], ['mouthPressRight', .9]], fv: [['mouthPressLeft', .5], ['mouthPressRight', .5]],
  smileL: [['mouthSmileLeft', .8], ['cheekSquintLeft', .4]], smileR: [['mouthSmileRight', .8], ['cheekSquintRight', .4]], frownL: [['mouthFrownLeft', .8]], frownR: [['mouthFrownRight', .8]],
  browUpL: [['browInnerUp', .5]], browUpR: [['browInnerUp', .5]], browDownL: [['browDownLeft', 1]], browDownR: [['browDownRight', 1]], browInnerUp: [['browInnerUp', 1]],
  squintL: [['eyeSquintLeft', .9]], squintR: [['eyeSquintRight', .9]], cheekPuff: [], swallow: [],
};
/** how far the body's jaw drops (radians) when it is wide open, and what that is here */
const JAW = .24, OPEN = .55;
/** from this many pixels of picture between chin and crown on, the finer size is drawn */
const NEAR = 105;

const DARK = new THREE.Color(0, 0, 0);
/** as the body does (hero/materials.ts): a flash of its own, and going dark and out of the picture grain by grain */
const LIT = t.uniform(new THREE.Color(0, 0, 0)).onObjectUpdate(({ object }: { object?: THREE.Object3D }) => (object?.userData.lit as THREE.Color | undefined) ?? DARK);
const GONE = t.uniform(0).onObjectUpdate(({ object }: { object?: THREE.Object3D }) => (object?.userData.gone as { value: number } | undefined)?.value ?? 0);
function goes(m: THREE.NodeMaterial & { colorNode: N; emissiveNode?: N; maskNode: N }): void {
  if (m.userData.goes) return; m.userData.goes = true;
  if (m.colorNode) m.colorNode = m.colorNode.mul(GONE.mul(.85).oneMinus());
  m.emissiveNode = m.emissiveNode ? m.emissiveNode.add(LIT) : LIT;
  const here = t.float(52.9829189).mul(t.dot(t.screenCoordinate.xy, t.vec2(.06711056, .00583715)).fract()).fract().mul(.98).add(.01).greaterThan(GONE);
  m.maskNode = m.maskNode ? m.maskNode.and(here) : here;
}

export class Worn {
  private readonly play: Person;
  private readonly far: Person;
  private readonly rest = { neck: new THREE.Matrix4(), head: new THREE.Matrix4() };
  private readonly at = new THREE.Vector3();
  private tall = 0;
  /** every piece of it, and whether it throws a shadow */
  private readonly pieces: [THREE.Mesh, boolean][] = [];
  private readonly now: Record<string, number> = {};

  private constructor(readonly body: Hero, people: Person[]) {
    [this.play, this.far] = people;
    // the eyes of the head come where the body's eyes are
    const { rig } = body, file = this.play.head.file, mid = new THREE.Vector3(...file.eyes[0]).add(new THREE.Vector3(...file.eyes[1])).divideScalar(2000); mid.x = 0;
    const place = rig.restPos[rig.id.eyeL].clone().add(rig.restPos[rig.id.eyeR]).multiplyScalar(.5).sub(mid);
    for (const bone of ['neck', 'head'] as const) this.rest[bone].compose(rig.restPos[rig.id[bone]], rig.restQ[rig.id[bone]], new THREE.Vector3(1, 1, 1)).invert();
    for (const p of people) {
      p.group.position.copy(place); body.group.add(p.group);
      p.group.traverse((o) => {
        const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
        mesh.userData.lit = body.lit; mesh.userData.gone = body.gone; goes(mesh.material as unknown as Parameters<typeof goes>[0]); this.pieces.push([mesh, mesh.castShadow]);
        mesh.onBeforeRender = (r, _s, camera): void => this.seen(r as unknown as THREE.WebGPURenderer, camera);
      });
    }
    this.takeOff(); this.follow(0); for (const p of people) p.settle();
    const { update } = body; body.update = (dt, state = null): void => { update.call(body, dt, state); this.follow(dt); };
  }

  /** put the head called `name` on that body, once its files are there */
  static async on(body: Hero, name: string): Promise<Worn> { return new Worn(body, await Person.sizes(name, ['play', 'far'], { worn: true, gathers: true })); }

  /** the body's own head and hat are not drawn any more */
  private takeOff(): void {
    for (const m of this.body.meshes) if (m.name === 'head' || m.name === 'eyeShade') this.body.group.remove(m);
    for (const piece of this.body.costume) {
      if (piece.part !== 'hat') continue;
      const mesh = this.body.meshes.find((m) => m.name === piece.mesh) as THREE.Mesh | undefined, index = mesh?.geometry.index; if (!index) continue;
      for (let i = 0; i < index.count; i += 3) { const a = index.getX(i); if (a >= piece.first && a < piece.end) { index.setX(i + 1, a); index.setX(i + 2, a); } }
      index.needsUpdate = true;
    }
  }

  /** how large it stands in the picture; a shadow's camera does not count */
  private seen(renderer: THREE.WebGPURenderer, camera: THREE.Camera): void {
    const c = camera as THREE.PerspectiveCamera; if (!c.isPerspectiveCamera) return;
    const away = this.at.setFromMatrixPosition(this.play.group.matrixWorld).distanceTo(_v.setFromMatrixPosition(c.matrixWorld));
    this.tall = .22 / (2 * away * Math.tan(c.fov * Math.PI / 360) / c.zoom) * renderer.domElement.height;
  }

  /** the bone's turn away from its rest, in the body's own space */
  private bone(name: 'neck' | 'head', to: THREE.Matrix4): THREE.Matrix4 {
    to.copy(this.rest[name]);
    for (let b: THREE.Object3D | null = this.body.bones[this.body.rig.id[name]]; b && b !== this.body.group; b = b.parent) to.premultiply(_a.compose(b.position, b.quaternion, b.scale));
    return to;
  }

  /** once a frame, after the body has moved */
  follow(dt: number): void {
    const near = this.tall > NEAR * (this.play.group.visible ? .9 : 1), { face } = this.body.anim, here = this.body.gone.value < .99, skin = this.body.meshes[0];
    // it is drawn for the same cameras and throws its shadow as long as the body does
    for (const [m, casts] of this.pieces) { m.layers.mask = skin.layers.mask; m.castShadow = casts && skin.castShadow; }
    this.play.group.visible = near && here; this.far.group.visible = !near && here;
    const p = near ? this.play : this.far, { x, y, z } = p.group.position;
    for (const [bone, to] of [['neck', p.trunk], ['head', p.skull]] as const) {
      this.bone(bone, to.matrix).multiply(_a.makeTranslation(x, y, z)).premultiply(_a.makeTranslation(-x, -y, -z)); to.matrixWorldNeedsUpdate = true;
    }
    p.step(dt);
    for (const k of Object.keys(this.now)) this.now[k] = 0;
    MORPHS.forEach((m, i) => { const w = face.weights[i]; if (w > .002) for (const [move, by] of SAME[m]) this.now[move] = Math.min(1, (this.now[move] ?? 0) + w * by); });
    this.now.jawOpen = Math.min(1, (this.now.jawOpen ?? 0) + Math.max(0, face.jaw) / JAW * OPEN);
    // (its lids already rest where the painting has them; only what goes past that closes them)
    this.now.eyeBlinkLeft = this.now.eyeBlinkRight = Math.max(0, Math.min(1, (face.lid - .16) / .64));
    p.set(this.now); p.eyes.look(p.up - face.eyePitch, face.eyeYaw);
  }
}
const _a = new THREE.Matrix4(), _v = new THREE.Vector3();
