import { PerspectiveCamera, Scene } from 'three/webgpu';
import { afterAll, expect, it, vi } from 'vitest';
import type { Live } from '../../src/crowd/view';

afterAll(() => vi.unstubAllGlobals());

it('keeps the fruit in a visible vendor’s hand on touch without drawing a second figure', async () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(pointer: coarse)' }));
  vi.stubGlobal('innerHeight', 874);
  const { CrowdView } = await import('../../src/crowd/view');
  const { Things } = await import('../../src/crowd/things');
  const { nightDye, cityRoster } = await import('../../src/crowd/wardrobe');
  const { lookOf } = await import('../../src/town/looks');
  const camera = new PerspectiveCamera(46, 402 / 874, .1, 900);
  camera.position.set(0, 1.56, 0);
  camera.lookAt(0, 1.31, 1.6);
  camera.updateMatrixWorld();
  const roster = cityRoster().filter(o => o.look === lookOf('shop')).slice(0, 1);
  const things = new Things(3), item = things.meshes.find(m => m.name === 'mandarin')!;
  const view = new CrowdView(new Scene(), camera, { bodies: 1, roster, things, most: 8, dye: nightDye, night: true,
    player: () => ({ x: 0, y: 0, z: 0 }) });
  const person = { who: { id: 'dragon-gate/stall-4', role: 'vendor', voice: 'shop', seed: 7, pace: 0, stops: [], walks: [] },
    pos: { x: 0, y: 0, z: 1.6 }, vel: { x: 0, y: 0, z: 0 }, facing: Math.PI, doing: 'stand',
    look: null, far: 0, idle: true, act: null, job: 'sell', pose: 'offers', holds: ['mandarin'] } as unknown as Live;
  await view.make();
  try {
    view.draw(1 / 30, 0, camera.position, [person]);
    expect(view.seen.fine).toBe(1);
    expect(view.seen.figures).toBe(0);
    expect(item.visible).toBe(true);
    expect(things.n).toBe(1);
    expect(item.geometry.getAttribute('iZ').getW(0)).toBeLessThan(1.4);
    camera.position.z = -16;
    camera.updateMatrixWorld();
    view.draw(1 / 30, .033, camera.position, [person]);
    expect(view.seen.fine).toBe(0);
    expect(things.n).toBe(0);
  } finally { view.stop(); }
}, 30000);

it('keeps both baskets on the porter across the touch body detail boundary', async () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(pointer: coarse)' }));
  vi.stubGlobal('innerHeight', 874);
  const { CrowdView } = await import('../../src/crowd/view');
  const { Things } = await import('../../src/crowd/things');
  const { nightDye, cityRoster } = await import('../../src/crowd/wardrobe');
  const camera = new PerspectiveCamera(46, 402 / 874, .1, 900);
  const roster = cityRoster().filter(o => o.key === 'porter 0');
  const things = new Things(3), pole = things.meshes.find(m => m.name === 'pole')!;
  const view = new CrowdView(new Scene(), camera, { bodies: 1, roster, things, most: 8, dye: nightDye, night: true,
    player: () => ({ x: 0, y: 0, z: camera.position.z }) });
  const porter = { who: { id: 'dragon-gate/porter', role: 'watcher', voice: 'porter', seed: 8, pace: 1.05, stops: [], walks: [] },
    pos: { x: 0, y: 0, z: 4 }, vel: { x: 0, y: 0, z: 1.05 }, facing: 0, doing: 'walk',
    look: null, far: 0, idle: false, act: null, job: null, pose: 'pole', holds: ['pole'] } as unknown as Live;
  await view.make();
  try {
    let time = 0;
    for (const z of [0, -6, -9, 0]) {
      camera.position.set(0, 1.56, z);
      camera.lookAt(0, 1.56, 4);
      camera.updateMatrixWorld();
      view.draw(1 / 30, time += 1 / 30, camera.position, [porter]);
      expect(view.seen).toMatchObject({ bodies: 1, fine: z === 0 ? 1 : 0, figures: 0 });
      expect(things.n).toBe(1);
      expect(pole.visible).toBe(true);
      expect(pole.geometry.getAttribute('iY').getW(0)).toBeGreaterThan(1);
    }
    view.draw(1 / 30, time + 1 / 30, camera.position, []);
    expect(things.n).toBe(0);
    expect(pole.visible).toBe(false);
  } finally { view.stop(); }
}, 30000);
