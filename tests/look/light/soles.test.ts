// The dark under somebody's feet: on the floor he stands on, none in the air, and nobody is kept who has left.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { underLamps } from '../../../src/crowd/floor-shade';
import { Boxes, upright } from '../../../src/look/light/boxes';
import { floorsOf, Soles } from '../../../src/look/light/soles';

const EYE = new THREE.Vector3(0, 1.6, 5);
/** two legs, ankles 0.1 m over the feet's own floor */
function person(): THREE.Group {
  const body = new THREE.Group(), bones: THREE.Bone[] = [];
  for (const side of [-0.12, 0.12]) { const foot = new THREE.Bone(), toe = new THREE.Bone(); foot.name = side < 0 ? 'LeftFoot' : 'RightFoot'; toe.name = 'toe'; foot.position.set(side, 0.1, 0); toe.position.set(0, -0.065, 0.15); foot.add(toe); body.add(foot); bones.push(foot, toe); }
  const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); mesh.bind(new THREE.Skeleton(bones)); body.add(mesh); return body;
}
/** every dark place that is drawn: how high, and how dark */
function drawn(s: Soles): { y: number; dark: number }[] { const g = s.mesh.geometry as THREE.InstancedBufferGeometry, at = g.getAttribute('iAt') as unknown as THREE.InterleavedBufferAttribute; return s.mesh.visible ? Array.from({ length: g.instanceCount }, (_, i) => ({ y: at.getY(i), dark: at.getW(i) })) : []; }
const floor = (): Soles => new Soles(floorsOf(new Boxes(upright([{ x: 0, y: 1.5, z: 0, hx: 6, hy: 0.5, hz: 6 }]))));
const stand = (s: Soles, y: number, who = person()): { y: number; dark: number }[] => { const scene = new THREE.Scene(); scene.add(who); who.position.y = y; scene.updateMatrixWorld(true); s.on(who); s.frame(scene, EYE); return drawn(s); };

describe('soles', () => {
  it('lays a dark place under each foot and one round both, on the floor', () => {
    const all = stand(floor(), 2); expect(all.length).toBe(3);
    for (const d of all) { expect(d.y).toBeCloseTo(2, 1); expect(d.dark).toBeGreaterThan(0.6); }
  });
  it('keeps contact visible on the raised timber of Hanging Village without sliding the soles', () => {
    const s = floor(), body = person(), scene = new THREE.Scene(), eye = new THREE.Vector3(0, 4.273, 5.22);
    scene.add(body); body.position.y = 2; scene.updateMatrixWorld(true); s.on(body);
    underLamps(scene, { onFloor() {} });
    s.frame(scene, eye);
    const attr = s.mesh.geometry.getAttribute('iAt');
    const spots = drawn(s).map((v, i) => ({ ...v, pos: new THREE.Vector3(attr.getX(i), v.y, attr.getZ(i)) }));
    // The last 5 cm along the sight line happen in the vertex shader.
    const clear = spots.filter(({ pos }) => pos.y + .05 * eye.clone().sub(pos).normalize().y > 2.08);
    expect(clear).toHaveLength(3);
    for (const { pos, dark } of clear) {
      const at = pos.clone().sub(eye).normalize();
      expect(spots.some(p => p.y < 2.02 && p.dark > dark && p.pos.clone().sub(eye).normalize().distanceTo(at) < .0001)).toBe(true);
    }
    // No extra patches for distant actors, and none in the air.
    eye.z = 11; s.frame(scene, eye); expect(drawn(s)).toHaveLength(3);
    body.position.y = 3.2; scene.updateMatrixWorld(true); eye.z = 5.22;
    s.frame(scene, eye); s.frame(scene, eye); expect(drawn(s)).toHaveLength(0);
  });
  it('spares the rays behind the lens while keeping a shadow that could reach into view', () => {
    const camera = new THREE.PerspectiveCamera(), scene = new THREE.Scene(), body = person();
    scene.add(body); camera.position.y = 1.6;
    let rays = 0;
    const s = new Soles({ camera, ray(_x, y) { rays++; return y; }, inside: () => false });
    s.on(body);
    const draw = (z: number) => { body.position.z = z; scene.updateMatrixWorld(true); s.frame(scene, camera.position); return drawn(s); };
    expect(draw(5)).toHaveLength(0); expect(rays).toBe(0);
    expect(draw(2)).toHaveLength(3);
    camera.rotation.y = Math.PI;
    expect(draw(5)).toHaveLength(3);
  });
  it('fades as the foot lifts, and is none in a jump', () => {
    expect(stand(floor(), 2.06)[0]!.dark).toBeLessThan(0.6); expect(stand(floor(), 3.2).length).toBe(0);
  });
  it('projects a standing body away from the city lamp while the floor holds, and never out over a stair', () => {
    const scene = new THREE.Scene(), body = person(); scene.add(body); scene.updateMatrixWorld(true);
    underLamps(scene, { onFloor(_x, _y, _z, light) { light(3, 4, 0, 1.8); } });
    const draw = (edge: number) => {
      const s = new Soles({ ray: (x, y, _z, _dx, _dy, _dz, far) => x < edge ? y : far, inside: () => false });
      s.on(body); s.frame(scene, EYE);
      const g = s.mesh.geometry as THREE.InstancedBufferGeometry, p = g.getAttribute('iHow');
      return drawn(s).flatMap((d, i) => p.getZ(i) > 0 ? [{ ...d, dx: p.getX(i), length: p.getZ(i) }] : []);
    };
    const [cast] = draw(5);
    expect(cast.dx).toBeCloseTo(1); expect(cast.length).toBeGreaterThan(1); expect(cast.dark).toBeGreaterThan(.2);
    expect(draw(.3)).toEqual([]);
  });
  it('separates the moving legs and fades the broad contact through the airborne part of a stride', () => {
    const scene = new THREE.Scene(), body = person(), s = floor();
    const joint = (name: string, x: number, y: number) => {
      const j = new THREE.Bone(); j.name = name; j.position.set(x, y, 0); body.add(j); return j;
    };
    const foot = body.getObjectByName('LeftFoot')!; foot.name = 'footL';
    body.getObjectByName('RightFoot')!.name = 'footR';
    joint('shinL', -.12, .48); joint('shinR', .12, .48); joint('hips', 0, .9); joint('head', 0, 1.55);
    scene.add(body); body.position.y = 2; s.on(body);
    underLamps(scene, { onFloor(_x, _y, _z, light) { light(2, 4, 0, 1.8); } });
    const draw = () => {
      scene.updateMatrixWorld(true); s.frame(scene, EYE);
      const g = s.mesh.geometry as THREE.InstancedBufferGeometry, p = g.getAttribute('iHow'), a = g.getAttribute('iAt');
      const all = drawn(s).map((d, i) => ({ ...d, x: a.getX(i), len: p.getZ(i), width: p.getW(i) }));
      return { broad: all.find(p => p.len < -.6)!.dark, legs: all.filter(p => p.len > 0 && p.width < .6) };
    };
    const a = draw();
    expect(a.broad).toBeLessThan(.45); expect(a.legs.length).toBeGreaterThanOrEqual(2);
    foot.position.x -= .27;
    const b = draw();
    expect(Math.min(...b.legs.map(q => q.x))).toBeLessThan(Math.min(...a.legs.map(q => q.x)) - .2);
    body.position.y += .15;
    expect(draw().broad).toBeLessThan(a.broad * .6);
  });
  it('lays one round each foot where they stand on two steps, each on its own', () => {
    const steps = new Soles({ ray: (x, y, _z, _dx, _dy, _dz, far) => Math.min(far, y - (x < 0 ? 2 : 1.83)), inside: () => false }), all = stand(steps, 2);
    // (this body holds both feet level: the lower one hangs 17 cm over its step, and has only the soft one, fainter)
    expect(all.map((d) => +d.y.toFixed(1)).sort()).toEqual([1.8, 2, 2]); expect(all.find((d) => d.y < 1.9)!.dark).toBeLessThan(0.9 * Math.min(...all.filter((d) => d.y > 1.9).map((d) => d.dark)));
  });
  it('draws nobody who has left the scene, and again when he is back', () => {
    const s = floor(), who = person(); expect(stand(s, 2, who).length).toBe(3); who.removeFromParent(); s.frame(new THREE.Scene(), EYE); expect(drawn(s).length).toBe(0); expect(stand(s, 2, who).length).toBe(3);
  });
  it('holds nobody: only weak references', () => {
    const s = floor(); stand(s, 2); for (const kept of (s as unknown as { all: Set<unknown> }).all) expect(kept).toBeInstanceOf(WeakRef);
  });
});
