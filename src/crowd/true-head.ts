// A finished head (src/faces, row L16i) on somebody in the crowd: the size made for a figure seen whole. Their own head and hair go; neck, head, lids and eyes
// are read from the body, as faces/worn.ts does for the hero's.
import * as THREE from 'three/webgpu';
import { Person } from '../faces/person';
import { atCollar, expression, goes, sizeOn } from '../faces/worn';
import { staysOf } from '../town/clearing';
import type { Body } from './body';

/** the middle colour of each face's picture (linear). The bodies' skin is paler and less red: the head comes halfway to it, and in the sun the two then look alike
 *  (green to red, measured in the picture: cheek .47, chest .45). The body keeps its own: tinted as well, it came out brick red (.32) */
const TONE: Readonly<Record<string, readonly [number, number, number]>> = { roofer: [0.249, 0.085, 0.052], 'tea-seller': [0.327, 0.142, 0.102], porter: [0.231, 0.086, 0.056] };

export class TrueHead {
  private readonly now: Record<string, number> = {};
  private readonly was = new THREE.Vector3(); /** goes out of the lens with the body, in the same dots (town/clearing.ts) */ private readonly gone = { value: 0 };
  private constructor(private readonly body: Body, private readonly one: Person, name: string) {
    const size = sizeOn(body, name);
    one.group.position.copy(atCollar(body, one.head.file, size)); one.group.scale.setScalar(size);
    // (what they throw on the ground is their figure's: view.ts)
    one.group.traverse((m) => { m.castShadow = false; if (!(m as THREE.Mesh).isMesh) return; m.userData.gone = this.gone; goes((m as THREE.Mesh).material as unknown as Parameters<typeof goes>[0]); });
    // (a sun of the picture's own is on them already, and their hands are clean)
    one.today.sun.value = 0; one.today.dirt.value *= 0.5;
    body.bare();
    const tone = TONE[name] ?? one.head.file.skin, own = body.tone;
    if (tone) {
      const half = tone.map((c, k) => Math.sqrt(c * own[k])); one.face.tint.setRGB(half[0] / tone[0], half[1] / tone[1], half[2] / tone[2]);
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
    const size = one.group.scale.x;
    for (const [bone, to] of [['chest', one.chest], ['neck', one.trunk.matrix], ['head', one.skull.matrix]] as const) {
      body.turned(bone, to).multiply(_a.makeTranslation(x, y, z)).premultiply(_a.makeTranslation(-x, -y, -z));
      if (size !== 1) for (const i of [12, 13, 14]) to.elements[i] /= size;
    }
    one.trunk.matrixWorldNeedsUpdate = one.skull.matrixWorldNeedsUpdate = true;
    // (hair that is let go of must not fly after somebody who was handed on)
    if (this.was.distanceToSquared(body.group.position) > 1) one.settle(); else one.step(dt);
    this.was.copy(body.group.position);
    expression(face, this.now);
    one.set(this.now); one.eyes.focus(one.up - face.eyePitch, face.eyeYaw, face.focus, size);
  }
}
const _a = new THREE.Matrix4();
