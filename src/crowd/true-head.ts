// A finished head (src/faces, row L16i) on somebody in the crowd: the size made for a figure seen whole. Their own head and hair go; neck, head, lids and eyes
// are read from the body, as faces/worn.ts does for the hero's.
import * as THREE from 'three/webgpu';
import { vec3 } from 'three/tsl';
import { Person } from '../faces/person';
import { goes } from '../faces/worn';
import { staysOf } from '../town/clearing';
import type { Body } from './body';

/** the middle colour of each face's picture (linear). The bodies' skin is paler and less red: the head comes halfway to it, and in the sun the two then look alike
 *  (green to red, measured in the picture: cheek .47, chest .45). The body keeps its own: tinted as well, it came out brick red (.32) */
const TONE: Readonly<Record<string, readonly [number, number, number]>> = { roofer: [0.249, 0.085, 0.052], 'tea-seller': [0.327, 0.142, 0.102], porter: [0.231, 0.086, 0.056] };

export class TrueHead {
  private readonly was = new THREE.Vector3(); /** goes out of the lens with the body, in the same dots (town/clearing.ts) */ private readonly gone = { value: 0 };
  private constructor(private readonly body: Body, private readonly one: Person, name: string) {
    // (the eyes come where the body's eyes are)
    const { rig } = body, { eyes } = one.head.file, mid = new THREE.Vector3(0, (eyes[0][1] + eyes[1][1]) / 2000, (eyes[0][2] + eyes[1][2]) / 2000);
    one.group.position.copy(rig.restPos[rig.id.eyeL]).add(rig.restPos[rig.id.eyeR]).multiplyScalar(0.5).sub(mid); one.group.position.x = 0;
    // (what they throw on the ground is their figure's: view.ts)
    one.group.traverse((m) => { m.castShadow = false; if (!(m as THREE.Mesh).isMesh) return; m.userData.gone = this.gone; goes((m as THREE.Mesh).material as unknown as Parameters<typeof goes>[0]); });
    // (a sun of the picture's own is on them already, and their hands are clean)
    one.today.sun.value = 0; one.today.dirt.value *= 0.5;
    body.bare();
    const tone = TONE[name], own = body.tone;
    if (tone) {
      const half = tone.map((c, k) => Math.sqrt(c * own[k])), skin = one.group.children.find((m) => (m as THREE.Mesh).isMesh) as THREE.Mesh, m = skin.material as THREE.MeshPhysicalNodeMaterial;
      m.colorNode = (m.colorNode as unknown as { mul(v: unknown): THREE.Node }).mul(vec3(half[0] / tone[0], half[1] / tone[1], half[2] / tone[2])) as typeof m.colorNode;
      body.mottle(0.09, [0.94, 1.06, 1.12]);
    }
    body.group.add(one.group); this.follow(0); one.settle();
  }
  /** never fails: without its files they keep the head they have */
  static async on(body: Body, name: string): Promise<TrueHead | null> {
    try { return new TrueHead(body, (await Person.sizes(name, ['far'], { worn: true, gathers: true }))[0], name); } catch (e) { console.warn(`${body.key} keeps the head they have: ${String(e)}`); return null; }
  }
  /** once a frame, after the body has moved */
  follow(dt: number): void {
    this.gone.value = 1 - staysOf(this.body.group.position); const { body, one } = this, { x, y, z } = one.group.position, face = body.anim.face;
    for (const [bone, to] of [['neck', one.trunk], ['head', one.skull]] as const) { body.turned(bone, to.matrix).multiply(_a.makeTranslation(x, y, z)).premultiply(_a.makeTranslation(-x, -y, -z)); to.matrixWorldNeedsUpdate = true; }
    // (hair that is let go of must not fly after somebody who was handed on)
    if (this.was.distanceToSquared(body.group.position) > 1) one.settle(); else one.step(dt);
    this.was.copy(body.group.position);
    const lid = Math.max(0, Math.min(1, (face.lid - 0.16) / 0.64));
    one.set({ eyeBlinkLeft: lid, eyeBlinkRight: lid, jawOpen: Math.min(1, (Math.max(0, face.jaw) / 0.24) * 0.55) }); one.eyes.look(one.up - face.eyePitch, face.eyeYaw);
  }
}
const _a = new THREE.Matrix4();
