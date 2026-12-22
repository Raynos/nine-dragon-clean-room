// The landing's mark at the picture's edge keeps clear of the phone's buttons, on every phone, held either way, for either hand.
import { expect, it } from 'vitest';
import { EDGE, edgePlace, markAt } from '../../src/move/edge-mark';
import { ALWAYS, thumbLayout } from '../../src/ui/thumbs';

const PHONES = [[402, 874, 59, 0, 34], [360, 640, 0, 0, 0], [430, 932, 59, 0, 34], [874, 402, 0, 59, 21], [667, 375, 0, 0, 0], [932, 430, 0, 59, 21]] as const;
it.each(PHONES)('on a phone of %i by %i', (w, h, top, side, bottom) => {
  const e = w < h ? EDGE.tall : EDGE.wide, r = (e.r * h) / 2;
  for (const left of [false, true]) {
    const l = thumbLayout(w, h, { top, right: side, bottom, left: side }, left);
    for (let x = -e.x; x <= e.x + 1e-9; x += 0.01) for (const d of [l.rest, ...ALWAYS.map((a) => l.buttons[a])]) expect(Math.hypot(((x + 1) * w) / 2 - d.x, ((1 - e.y) * h) / 2 - d.y), `at ${x.toFixed(2)}, ${left ? 'left' : 'right'}-handed`).toBeGreaterThan(d.r + r);
  }
  expect(((1 + e.y) * h) / 2).toBeGreaterThan(r); // (and all of it is on the glass)
});
it('it goes to the side where the place lies, and what is drawn before the lens is seen just there', () => {
  const v = { eye: { x: 3, y: 100, z: -2 }, look: { yaw: 0.7, pitch: -0.55 }, fov: 60, near: 0.1 };
  const at = (side: number, on = 0) => ({ x: 3 + Math.cos(0.7) * side - Math.sin(0.7) * on, y: 0, z: -2 - Math.sin(0.7) * side - Math.cos(0.7) * on });
  const [l, m, r] = [-20, 0, 20].map((s) => markAt(v, 16 / 9, at(s, 3)));
  expect(m.edge).toBe(true); expect(m.x).toBeCloseTo(0, 6); expect(l.x).toBeLessThan(-0.05); expect(r.x).toBeCloseTo(-l.x, 6);
  const seen = markAt(v, 16 / 9, edgePlace(v, 16 / 9, { x: 0.3, y: -0.9, edge: true }).at); expect(seen).toMatchObject({ edge: false }); expect(seen.x).toBeCloseTo(0.3, 6); expect(seen.y).toBeCloseTo(-0.9, 6);
  // straight ahead it is where it is
  expect(markAt(v, 16 / 9, at(0, 160)).edge).toBe(false);
});
