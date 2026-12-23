// Whoever and whatever comes into a street in the middle of play has been drawn before: one mesh in a picture, a thousandth of its size, right before the
// lens. What a first picture costs (its shader, its pictures and points on to the graphics card) is then paid in small pieces while he is still on his way.
//
//   const warm = new Warm(o.game.camera, (g) => props.makes(g));
//   warm.adds(body.group, () => standing.draw(0));      `whole`: what a picture of it does besides, if anything
//   warm.draw();                                        once a picture, after the lens has its place
//   warm.done                                           nothing is left: now it may be shown
import * as THREE from 'three/webgpu';
import type { Lens } from '../../pages/one/types';

/** pictures it only stands in the scene first: the city gives whatever is new there its own lamps, and a shader made before that is made twice */
const SETTLES = 2, SMALL = 0.001, AHEAD = 1.5, /** m from a film's lens: there a place shows its finer pieces */ CLOSE = 8;
interface One { group: THREE.Object3D; whole?: () => void; meshes: THREE.Object3D[] | null; n: number; settled: number; made: 'no' | 'being' | 'yes' }
export class Warm {
  private readonly all: One[] = []; private back: (() => void) | null = null; private readonly at = new THREE.Vector3(); private over = false;
  constructor(private readonly camera: THREE.Camera, private readonly makes: (o: THREE.Object3D) => Promise<void>) {}
  /** hidden and in the scene; it is hidden again after each picture */
  adds(group: THREE.Object3D, whole?: () => void): void { if (typeof document !== 'undefined') this.all.push({ group, whole, meshes: null, n: 0, settled: 0, made: 'no' }); }
  get done(): boolean { return !this.all.length && !this.back; }
  draw(): void {
    this.back?.(); this.back = null; if (this.over) return; for (const x of this.all) x.settled++;
    const one = this.all[0]; if (!one || one.settled <= SETTLES) return;
    if (one.made === 'no') { one.made = 'being'; void this.makes(one.group).catch((e: unknown) => console.warn('nothing could be made beforehand:', e)).then(() => { one.made = 'yes'; }); }
    if (one.made !== 'yes') return;
    if (!one.meshes) { const list: THREE.Object3D[] = []; one.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) list.push(o); }); one.meshes = list; }
    // (one by one, and at the end all of them together, twice: then what shows only once the rest is there has been drawn as well)
    const { group, meshes } = one, last = one.n >= meshes.length, alone = last ? null : meshes[one.n]!; if (last) one.whole?.();
    const was = { seen: group.visible, at: group.position.clone(), size: group.scale.clone() }, masks = meshes.map((m) => m.layers.mask), way: [THREE.Object3D, boolean][] = [];
    if (alone) { for (const m of meshes) if (m !== alone) m.layers.mask = 0; for (let o: THREE.Object3D | null = alone; o && o !== group; o = o.parent) { way.push([o, o.visible]); o.visible = true; } }
    group.visible = true; group.scale.setScalar(SMALL); group.position.copy(this.camera.getWorldDirection(this.at)).multiplyScalar(AHEAD).add(this.camera.position);
    if (++one.n > meshes.length + 1) this.all.shift();
    this.back = () => { group.visible = was.seen; group.position.copy(was.at); group.scale.copy(was.size); if (alone) { meshes.forEach((m, i) => { m.layers.mask = masks[i]!; }); for (const [o, seen] of way) o.visible = seen; } };
  }
  stop(): void { this.over = true; this.back?.(); this.back = null; this.all.length = 0; }
}

/** What a film's lens will see: it turns to a side of the street he may never have looked at, and all of that would be made in its first picture. Asked for while something
 *  else goes on, a mesh at a time. `makes` as for Warm; without a page nothing is done. */
export class Ahead {
  private readonly all: THREE.Object3D[] = []; private busy = false;
  constructor(private readonly camera: THREE.PerspectiveCamera, private readonly makes: (o: THREE.Object3D) => Promise<void>) {}
  sees(scene: THREE.Object3D, lenses: readonly Lens[]): void {
    if (typeof document === 'undefined') return; const inside = (c: THREE.Camera): THREE.Frustum => new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem);
    const then = lenses.map(({ eye, look, fov }) => { const { aspect, near, far, coordinateSystem } = this.camera, c = new THREE.PerspectiveCamera(fov, aspect, near, far); c.coordinateSystem = coordinateSystem; c.position.set(eye.x, eye.y, eye.z); c.rotation.set(look.pitch, look.yaw, 0, 'YXZ'); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return inside(c); });
    // (whether a district shows says nothing: the sun's picture shows some that the lens does not. So all of it is asked for; what is made already costs nothing. And what is hidden in a place shows from near by)
    const at = new THREE.Vector3(), near = (m: THREE.Mesh): boolean => { m.getWorldPosition(at); return lenses.some(({ eye }) => Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z) < CLOSE); };
    // (what is hidden further off comes after all that shows: a street puts its boards, its damp ground and what people carry away while nobody looks there, and has them back in the
    // film's first picture. Without them that one took 117 ms)
    const later: THREE.Object3D[] = [], into = (o: THREE.Object3D, shown: boolean): void => {
      const m = o as THREE.Mesh; if (m.isMesh && (!m.frustumCulled || then.some((f) => f.intersectsObject(m)))) (shown || near(m) ? this.all : later).push(m); for (const c of o.children) into(c, shown && c.visible);
    };
    for (const top of scene.children) if (top.visible || top.name) into(top, top.visible); this.all.push(...later);
  }
  get left(): number { return this.all.length; }
  draw(): void { if (this.busy) return; let o = this.all.shift(); while (o && !o.parent) o = this.all.shift(); if (!o) return; this.busy = true; void this.makes(o).catch((e: unknown) => console.warn('nothing could be made ahead:', e)).then(() => { this.busy = false; }); }
  stop(): void { this.all.length = 0; }
}
