import { expect, it } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { FireSky } from '../../src/districts/dragon-gate/festival-sky';
import { bothInView } from '../../src/districts/dragon-gate/birds';
import { swallowView } from '../../src/zone/neighbourhood/dragon-gate/approach';
import { Album } from '../../src/photos/album';
import { CameraBack } from '../../src/photos/expose';
import { describeScene, subjectOf } from '../../src/photos/subject';

function show(aspect: number, age: number, handover?: boolean) {
  const { eye, look, fov } = swallowView(aspect, handover ? age : undefined);
  const camera = new PerspectiveCamera(fov, aspect, .05, 420);
  camera.position.copy(eye);
  camera.rotation.set(look.pitch, look.yaw, 0, 'YXZ');
  camera.updateMatrixWorld();
  const sky = new FireSky(aspect < 1);
  sky.both();
  sky.advance(age,eye);
  return { camera, sky };
}

it.each([1.6, 402/874, 874/402])('both shells fit on film at aspect ratio %f', aspect => {
  for (const handover of [false, true]) for (const t of [4.23,4.49,4.83]) {
    const { sky, camera } = show(aspect,t,handover);
    expect(bothInView(sky,camera,()=>false)).toBe(true);
    let rays = 0;
    expect(bothInView(sky,camera,()=>++rays === 2)).toBe(false);
    camera.rotateY(Math.PI);
    camera.updateMatrixWorld();
    expect(bothInView(sky,camera,()=>false)).toBe(false);
  }
});

it('a clipped wing, a single bird, an unbroken charge or a spent pair is an ordinary shot', () => {
  for (const age of [2,3.6,3.92,5.69,25]) {
    const { sky, camera } = show(1.6,age);
    expect(bothInView(sky,camera,()=>false)).toBe(false);
  }
  const { sky, camera } = show(1.6,4.54);
  camera.zoom = 2.8;
  camera.updateProjectionMatrix();
  expect(bothInView(sky,camera,()=>false)).toBe(false);
  sky.salute('return');
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  expect(bothInView(sky,camera,()=>false)).toBe(false);
});

it('identifies the shot at shutter time even when the district leaves during JPEG encoding', async () => {
  const here = {}, {camera} = show(1.6,4.55);
  const leave = describeScene(here, () => undefined);
  const stop = describeScene(here, () => 'swallows');
  leave();
  const roll = new CameraBack(new Album(null));
  let finish!: BlobCallback;
  const canvas = { width: 4, height: 3, toBlob(f: BlobCallback) { finish = f; } };
  const first = roll.expose(canvas,'Square',subjectOf(here,camera));
  stop();
  expect(subjectOf(here,camera)).toBeUndefined();
  finish(new Blob(['...'],{type:'image/jpeg'}));
  expect((await first)?.photo?.subject).toBe('swallows');
  expect((await roll.roll())[0]?.subject).toBe('swallows');
});
