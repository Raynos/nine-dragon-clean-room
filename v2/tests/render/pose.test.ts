import { expect, it } from 'vitest';
import { Vector3, type WebGPURenderer } from 'three/webgpu';
import type { Mover } from '../../src/actors/mover';
import type { Rides } from '../../src/core/rides';
import { TIERS } from '../../src/render/tier';
import { View } from '../../src/render/view';

it('stages the cast and updates the lens before a moving carriage is drawn', () => {
  const spawn = { x: 0, y: 0, z: 0 };
  const rides: Rides['rides'] = [];
  const view = new View({ backend: {} } as WebGPURenderer, TIERS.desktop,
    { spawn, solids: [], anchors: [], updrafts: [], labels: [] }, { rides } as Rides);
  const hero = { facing: 0, zip: null, eye: spawn } as Mover;
  let posed = -1, passenger = -1;
  view.onPose = (_, feet) => { posed = feet.x; };
  const frames: number[] = [];
  view.onCast = () => {
    passenger = posed;
    // Visibility and billboards project using the camera in this phase.
    expect(new Vector3(passenger, 1.6, 0).project(view.camera).x).toBeCloseTo(0);
  };
  view.onRender = () => { frames.push(passenger); };

  for (const x of [2, 2.4, 2.8]) {
    const lens = { eye: { x, y: 1.6, z: 1 }, look: { yaw: 0, pitch: 0 }, roll: 0, fov: 32, heroShown: true };
    view.draw(hero, { ...spawn, x }, lens, .5);
  }
  expect(frames).toEqual([2, 2.4, 2.8]);
});
