import { PerspectiveCamera } from 'three/webgpu';
import { afterEach, expect, it, vi } from 'vitest';
import { Over } from '../../src/mmo/hud/over';

afterEach(() => vi.unstubAllGlobals());

it('keeps the rising damage away from the parry lesson, then releases that space', () => {
  // Measured in the 1280 × 720 Zhen duel. The hit rises through "water".
  const frame = { left: 448, top: 163, right: 832, bottom: 208, width: 384, height: 45 };
  const lesson = { hasAttribute: () => false, textContent: 'Watch the water. Parry as she strikes.', getBoundingClientRect: () => frame };
  let showing = true;
  const drawn: { style: { transform: string } }[] = [];
  vi.stubGlobal('innerWidth', 1280);
  vi.stubGlobal('innerHeight', 720);
  vi.stubGlobal('document', {
    createElement: () => ({ style: {}, append: (...elements: typeof drawn) => drawn.push(...elements) }),
    getElementsByClassName: (name: string) => ({
      *[Symbol.iterator]() { if (name === 'hint-box' && showing) yield lesson; },
    }),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: (s: string) => showing && s.includes('.hint-box') ? [lesson] : [],
  });
  const camera = new PerspectiveCamera(60, 1280 / 720, .1, 100);
  const game = { camera, fight: { foes: [] } } as unknown as Parameters<Over['draw']>[1];
  const over = new Over();
  over.number({ x: 0, y: (1 - 2 * 236 / 720) / camera.projectionMatrix.elements[5], z: -1 }, '-122', 'mine');
  const y = () => Number(/px, ([.\d]+)px/.exec(drawn[0]!.style.transform)![1]);
  over.draw(.45, game);
  expect(y()).toBeGreaterThan(frame.bottom + 20);
  showing = false;
  over.draw(.02, game);
  expect(y()).toBeLessThan(frame.bottom);
  expect(y()).toBeGreaterThan(frame.top);
});
