import { expect, it, vi } from 'vitest';
import { BufferAttribute, Object3D, Scene } from 'three/webgpu';
import type { AudioEngine } from '../../src/audio/engine';
import { Developer } from '../../src/zone/rooms/developer';

it('keeps the developer below the rim, then settles level under gravity', () => {
  const bath = new Developer(new Scene()), tray = new Object3D();
  const g = bath.mesh.geometry, pos = g.getAttribute('position'), normals = g.getAttribute('normal');
  const edge = () => pos.getY(24) - pos.getY(0);
  const state = () => Float32Array.from({length:pos.count}, (_,i) => pos.getY(i));
  const base = state();
  let high = 0, low = 1, tilt = 0;
  for (let i = 0; i < 320; i++) {
    tray.rotation.z = Math.sin(4.2 * i / 60) * .09;
    bath.follow(tray, 0, 1/60);
    const y = state();
    if (i === 90) tilt = Math.abs(edge());
    high = Math.max(high,...y);
    low = Math.min(low,...y);
  }
  expect(tilt).toBeGreaterThan(.009);
  expect(high).toBeLessThan(.036);
  expect(low).toBeGreaterThan(.006);
  tray.rotation.z = -.09;
  for (let i = 0; i < 240; i++) bath.follow(tray, 0, 1/60);
  expect(edge()).toBeCloseTo(.284 * Math.tan(.09),2);
  expect(normals.getY(180)).toBeGreaterThan(.9);
  tray.rotation.z = 0;
  for (let i = 0; i < 300; i++) bath.follow(tray, 0, 1/60);
  expect(edge()).toBeCloseTo(0,3);
  expect(pos.getY(0)).toBeCloseTo(base[0]!,3);
  const version = (pos as BufferAttribute).version;
  bath.follow(tray,0,1/60);
  expect((pos as BufferAttribute).version).toBe(version);
  bath.stop();
});

it('sends one ripple out from the lifted sheet and releases the surface on exit', () => {
  const water = new Developer(new Scene()), tray = new Object3D(), {mesh} = water;
  const released = vi.spyOn(mesh.geometry,'dispose'), dry = vi.spyOn(mesh.material,'dispose');
  const p = mesh.geometry.getAttribute('position'), centre = (p.count-1)/2;
  const drop = () => p.getY(centre) - p.getY(centre + 7*25);
  for (let i = 0; i < 5; i++) water.follow(tray, .04 * (i + 1), 1/60);
  expect(mesh.parent).toBe(tray);
  expect(drop()).toBeLessThan(-.002);
  for (let i = 0; i < 25; i++) water.follow(tray,1,1/60);
  expect(drop()).toBeGreaterThan(.0005);
  for (let i = 0; i < 120; i++) water.follow(tray,1,1/30);
  expect(Math.abs(drop())).toBeLessThan(.0005);
  water.stop();
  expect(tray.children).toHaveLength(0);
  expect(released).toHaveBeenCalledTimes(1);
  expect(dry).toHaveBeenCalledTimes(1);
});

it('follows actual reversals and the lift once even at high refresh', () => {
  const water = new Developer(new Scene()), tray = new Object3D();
  const play = vi.fn(), audio = {play} as unknown as AudioEngine;
  tray.rotation.z = .01;
  water.follow(tray,0,1/120,audio);
  expect(play).not.toHaveBeenCalled();
  for (const side of [1,-1,1]) {
    tray.rotation.z = side*.075;
    for (let i = 0; i < 48; i++) water.follow(tray,0,1/120,audio);
  }
  expect(play.mock.calls.map(([id, at]) => [id, at.pan])).toEqual([
    ['bath-wave',-.26], ['bath-wave',.26], ['bath-wave',-.26],
  ]);
  tray.rotation.z = 0;
  for (let i = 0; i <= 120; i++) water.follow(tray,i/120,1/120,audio);
  expect(play.mock.calls.slice(3).map(([id, at]) => [id, at.delay])).toEqual([
    ['bath-paper',0], ['bath-drip',.162], ['bath-drip',.265],
  ]);
  expect(play.mock.calls[4]![1].volume).toBeGreaterThan(play.mock.calls[5]![1].volume);
  water.stop();
});
