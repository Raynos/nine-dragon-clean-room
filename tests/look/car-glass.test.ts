import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { beadMask, PaneView, paneWeather, wetPane } from '../../src/rides/wet-window';
import { cableAir } from '../../src/rides/cable-look';

it('copies one view for nearby windows and never for a distant car drawn first', () => {
  const pane = new PaneView(), frame = new THREE.NodeFrame();
  frame.renderId = 1;
  let copies = 0;
  frame.renderer = {
    getRenderTarget: () => ({ width: 900, height: 576 }), getCanvasTarget: () => null,
    copyFramebufferToTexture: () => { copies++; },
  } as unknown as THREE.NodeFrame['renderer'];
  const eye = frame.camera = new THREE.PerspectiveCamera();
  const far = new THREE.Mesh(new THREE.BoxGeometry(5, 2, 15));
  far.position.set(0, 0, -20);
  far.updateMatrixWorld();
  const near = far.clone();
  near.position.set(0, 0, -10);
  near.updateMatrixWorld();
  frame.object = far;
  frame.updateBeforeNode(pane);
  expect(copies).toBe(0);
  const idle = pane.value;
  const version = idle.version;
  frame.object = near;
  frame.updateBeforeNode(pane);
  const live = pane.value;
  // The far car already refers to idle in this command buffer. Resizing
  // its texture on the first close window would invalidate the whole pass.
  expect(live === idle).toBe(false);
  expect(idle.version).toBe(version);
  expect(idle.image).toMatchObject({ width: 1, height: 1 });
  expect(live.image).toMatchObject({ width: 900, height: 576 });
  frame.object = far;
  frame.updateBeforeNode(pane);
  expect(pane.value === idle).toBe(true);
  frame.object = near;
  frame.updateBeforeNode(pane);
  expect(pane.value === live).toBe(true);
  expect(copies).toBe(1);
  eye.position.set(0, 1, 9);
  eye.updateMatrixWorld();
  frame.renderId++;
  frame.updateBeforeNode(pane);
  expect(copies).toBe(1);
  const released: string[] = [];
  idle.addEventListener('dispose', () => released.push('idle'));
  live.addEventListener('dispose', () => released.push('live'));
  pane.dispose();
  expect(released.sort()).toEqual(['idle', 'live']);
});

it('contains a sparse field of pinned drops, with both lit and shadowed edges', () => {
  const a = beadMask(256), b = beadMask(256);
  let wet = 0, bright = 0, dim = 0, changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 2]! > 128) wet++;
    if (a[i + 1]! > 168) bright++;
    if (a[i + 1]! < 88) dim++;
    if (a[i] !== b[i] || a[i + 3] !== b[i + 3]) changed++;
  }
  expect(changed).toBe(0);
  expect(wet / 65536).toBeGreaterThan(.02);
  expect(wet / 65536).toBeLessThan(.21);
  expect(bright).toBeGreaterThan(350);
  expect(dim).toBeGreaterThan(350);
  const t = wetPane();
  expect(t.generateMipmaps).toBe(true);
  expect(t.image.width).toBeLessThanOrEqual(512);
  t.dispose();
});

it('lets drops run down with gravity, slows when the rain stops and keeps a damp pane longer', () => {
  const pass = (fps: number) => {
    const a = cableAir();
    for (let i = 0; i < fps * 3; i++) paneWeather(a, 1 / fps, 1.35);
    const falling = a.flow.value;
    paneWeather(a, 0, 1.35);
    expect(a.flow.value).toBe(falling);
    const rain = a.wet.value;
    for (let i = 0; i < fps * 5; i++) paneWeather(a, 1 / fps, 0);
    expect(a.wet.value).toBeGreaterThan(.25);
    expect(a.wet.value).toBeLessThan(rain);
    const after = a.flow.value;
    expect(after).toBeGreaterThan(falling);
    for (let i = 0; i < fps * 60; i++) paneWeather(a, 1 / fps, 0);
    expect(a.wet.value).toBeLessThan(.04);
    expect(a.flow.value - after).toBeLessThan(.01);
    return [after, a.wet.value];
  };
  const a = pass(30), b = pass(90);
  expect(a[0]).toBeCloseTo(b[0]!, 4);
  expect(a[1]).toBeCloseTo(b[1]!, 4);
});
