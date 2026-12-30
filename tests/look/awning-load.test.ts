import { expect, it } from 'vitest';
import { awning, lieOf, rafters, type Awning } from '../../src/look/green/awning';
import { CanvasLoad } from '../../src/look/green/canvas-load';
import { Green } from '../../src/look/green/green';

const foot = { x: -14, y: 252.65, z: 120 };
function step(hz: number, wet: number, carried: number): number[] {
  const cloth = new CanvasLoad(), samples: number[] = [];
  for (let i = 0; i < hz; i++) {
    cloth.step(1 / hz, wet, carried, i < hz / 2 ? foot : undefined);
    if ((i + 1) % (hz / 30) === 0) samples.push(cloth.left.w);
  }
  return samples;
}

it('loads the canvas with the planted boot, then rebounds more slowly when soaked', () => {
  for (const carried of [0, .5, 1]) {
    const dry = step(60, 0, carried), wet = step(60, 1, carried);
    for (const hz of [30, 120]) for (const water of [0, 1]) {
      const picture = step(hz, water, carried);
      picture.forEach((v, i) => expect(v).toBeCloseTo((water ? wet : dry)[i]!, 5));
    }
    expect(wet[0]).toBeLessThan(dry[0]!);
    expect(Math.min(...dry)).toBeLessThan(-.1);
    expect(Math.min(...wet)).toBeGreaterThan(Math.min(...dry));
    expect(Math.abs(wet.at(-1)!)).toBeLessThan(.005);
    expect(Math.abs(dry.at(-1)!)).toBeLessThan(.005);
  }
  expect(step(60, 0, 1)[14]! - step(60, 0, 0)[14]!).toBeGreaterThan(.12);
});

it('leaves the spring under the last foot and never carries a dent through a door', () => {
  const cloth = new CanvasLoad();
  cloth.step(.1, .2, .3, foot);
  expect(cloth.left.w).toBeGreaterThan(.8);
  cloth.step(.02, .2, .3, undefined, { ...foot, x: -13.6 });
  expect(cloth.left.x).toBe(foot.x);
  expect(cloth.right.x).toBe(-13.6);
  cloth.step(.01, .2, .3, { ...foot, y: foot.y - 12 });
  expect(cloth.left.w).toBeLessThan(.18);
  expect(cloth.right.w).toBe(0);
});

it('compresses only the braced canvas, down to the support, never the hem or seams', () => {
  const o: Awning = { seed: 19, wide: 3.3, out: 1.7, cloth: 'red', near: 1 };
  for (const taut of [false, true]) {
    const g = new Green(), cloth = { ...o, taut };
    awning(g, cloth);
    const geom = g.build(), p = geom.getAttribute('position'), a = geom.getAttribute('aWind');
    const [back, mid, front] = rafters(lieOf(cloth));
    let flex = 0, moved = 0;
    for (let i = 0; i < p.count; i++) {
      const d = p.getZ(i) / o.out;
      const depth = (1 - a.getZ(i)) * .4;
      if (!taut || d < .001 || d > .999 || Math.abs(p.getX(i)) > 1.64) {
        expect(depth).toBe(0);
      } else if (depth > .014) {
        const support = d <= .5 ? back + (mid - back) * d * 2 : mid + (front - mid) * (d - .5) * 2;
        expect(p.getY(i) - depth).toBeGreaterThan(support - .017);
        expect(depth).toBeLessThan(.092);
        flex++;
        moved += depth;
      }
    }
    if (taut) {
      expect(flex).toBeGreaterThan(260);
      expect(moved / flex).toBeGreaterThan(.022);
    }
    geom.dispose();
  }
});
