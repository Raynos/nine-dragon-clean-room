import { PerspectiveCamera, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { tradeLens, stallTeller, type Panel } from '../../src/game/trade-lens';
import { onStall, STALLS } from '../../src/places/stack/counters';

const screens: Panel[] = [
  { width: 1320, height: 780, left: 402, top: 295 },
  { width: 1920, height: 1080, left: 985, top: 584 },
  { width: 1024, height: 768, left: 90, top: 283 },
  { width: 402, height: 874, left: 9, top: 250 },
  { width: 390, height: 710, left: 9, top: 101 },
  { width: 854, height: 480, left: 7, top: 132 },
];

it.each(screens)('keeps each worker above or beside the catalogue at $width × $height', panel => {
  for (const counter of STALLS) {
    const subject = stallTeller(counter),
      lens = tradeLens(subject, panel)!;
    const camera = new PerspectiveCamera(lens.fov, panel.width / panel.height, 0.05, 100);
    camera.position.copy(lens.eye);
    camera.rotation.set(lens.look.pitch, lens.look.yaw, 0, 'YXZ');
    camera.updateMatrixWorld(true);
    const at = (u: number, v: number, d: number) => {
      const p = new Vector3().copy(onStall(counter, -0.54 + u, d - counter.apron, v)).project(camera);
      const x = ((1 + p.x) * panel.width) / 2,
        y = ((1 - p.y) * panel.height) / 2;
      expect(x, counter.id).toBeGreaterThan(0);
      expect(x, counter.id).toBeLessThan(panel.width);
      expect(y, counter.id).toBeGreaterThan(0);
      expect(y, counter.id).toBeLessThan(panel.height);
      expect(x < panel.left || y < panel.top, counter.id).toBe(true);
    };
    for (const side of [-1, 1]) {
      at(0.093 * side, subject.eyes + 0.069, 0.13);
      at(0.093 * side, subject.eyes - 0.108, 0.24);
      if (panel.left > panel.width * 0.205) at(0.183 * side, 1.063, 0.517);
    }
    expect(lens.heroShown).toBe(false);
  }
});
it('leaves the play lens alone when the short phone menu covers the view', () => {
  expect(tradeLens(stallTeller(STALLS[0]), { width: 844, height: 390, left: 7, top: 42 })).toBeNull();
});
