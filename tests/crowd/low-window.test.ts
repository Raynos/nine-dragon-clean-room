// However low the window is, whoever stands on the square before him is a figure and no dot: the page waits under its cover for what the first picture draws, and a figure that nobody drew has no shader yet.
import * as THREE from 'three/webgpu';
import { afterEach, expect, it, vi } from 'vitest';
import { CrowdView, type Live } from '../../src/crowd/view';
import { nightDye, nightRoster } from '../../src/crowd/wardrobe';
import { lookOf } from '../../src/town/looks';

const somebody = (id: string, z: number): Live => ({ who: { id, role: 'watcher', voice: 'shop', seed: 7, pace: 0, stops: [], walks: [] }, pos: { x: 0, y: 0, z }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null }) as unknown as Live;
afterEach(() => { vi.unstubAllGlobals(); });

it.each([58, 460, 927])('draws the people of a square as people in a window %i pixels high', async (high) => {
  vi.stubGlobal('innerHeight', high); const camera = new THREE.PerspectiveCamera(48, 1.4, 0.1, 900); camera.position.set(0, 1.6, 0); camera.lookAt(0, 1.6, 1); camera.updateMatrixWorld();
  const view = new CrowdView(new THREE.Scene(), camera, { bodies: 1, roster: nightRoster(24).filter((o) => o.look === lookOf('shop')).slice(0, 1), most: 8, dye: nightDye, night: true, far: true }); await view.make();
  const square = [8, 15, 25, 38].map((z) => somebody(`at ${z}`, z)), across = somebody('across the drop', 120); for (let i = 0; i < 3; i++) view.draw(1 / 60, i / 60, { x: 0, y: 1.6, z: 0 }, [...square, across]);
  expect(view.seen.bodies + view.seen.figures).toBe(4); expect(view.seen.specks).toBe(1);
}, 60000);
