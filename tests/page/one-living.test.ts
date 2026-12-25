import { expect, it, vi } from 'vitest';
import { between, type Cast, fovOf, lensAt, Living, looksOut, swayAt, TALL, WIDE } from '../../pages/one/living';

const feet = { x: 3, y: 250, z: -7 }, RAD = Math.PI / 180, tan = (f: number): number => Math.tan(f * RAD / 2);
it('comes in over the first picture without a jump: at rest, and from rest', () => {
  expect(swayAt(0)).toEqual({ side: 0, up: 0, into: 0 }); const a = swayAt(1 / 60); expect(Math.hypot(a.side, a.up, a.into)).toBeLessThan(1e-4);
});
it('waits at rest under the cover, whatever the mouse does, and sets out only when it is seen', () => {
  let moves: (e: object) => void = () => {}; vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.stubGlobal('addEventListener', (_: string, f: typeof moves) => { moves = f; }); vi.stubGlobal('innerWidth', 1600); vi.stubGlobal('innerHeight', 900);
  try {
    const living = new Living({ cam: { eye: feet, look: { yaw: 0, pitch: 0 }, fov: 60 } }, feet, 1, () => 16 / 9), sees = (): object => { const { eye, look } = living.through(null).lens!(1 / 60)!; return { eye, look }; }, { eye, look } = lensAt(WIDE, feet, 1, 16 / 9, 0), rest = { eye, look };
    moves({ pointerType: 'mouse', clientX: 1500, clientY: 100 }); for (let i = 0; i < 600; i++) expect(sees()).toEqual(rest);
    expect(living.waits).toBe(true); living.comes(); expect(living.waits).toBe(false); const first = sees() as typeof rest; expect(Math.hypot(first.eye.x - eye.x, first.eye.z - eye.z)).toBeLessThan(1e-3); expect(Math.abs(first.look.yaw - look.yaw)).toBeLessThan(1e-3); for (let i = 0; i < 600; i++) sees(); expect(sees()).not.toEqual(rest);
  } finally { vi.unstubAllGlobals(); }
});
it('is cut as the first picture is (background-size: cover)', () => {
  expect(fovOf(WIDE, 16 / 9)).toBeCloseTo(WIDE.fov); /* narrower: cut at the sides only */ expect(fovOf(WIDE, 1.5)).toBeCloseTo(WIDE.fov);
  /* wider: as wide as the picture, cut above and below */ expect(tan(fovOf(WIDE, 21 / 9)) * 21 / 9).toBeCloseTo(tan(WIDE.fov) * 16 / 9); expect(fovOf(TALL, 0.4)).toBeCloseTo(TALL.fov);
});
it('stands behind him and looks where he looks', () => {
  for (const facing of [0, 1.1, -2.5]) { const { eye, look } = lensAt(WIDE, feet, facing, 16 / 9, 0); expect((eye.x - feet.x) * Math.sin(facing) + (eye.z - feet.z) * Math.cos(facing)).toBeCloseTo(-WIDE.back); const way = facing + WIDE.turn; expect(-Math.sin(look.yaw)).toBeCloseTo(Math.sin(way)); expect(-Math.cos(look.yaw)).toBeCloseTo(Math.cos(way)); }
});
it('goes from one lens to the other the short way round', () => {
  const a = lensAt(WIDE, feet, 3, 1.6, 0), b = lensAt(WIDE, feet, -3, 1.6, 0); expect(between(a, b, 0).eye).toEqual(a.eye); expect(between(a, b, 1).fov).toBeCloseTo(b.fov); expect(Math.abs(between(a, b, 0.5).look.yaw - a.look.yaw)).toBeLessThan(0.2);
});
it('looks where the city lies open, and not at all in a narrow room', () => {
  /* open only towards +x */ const street: Cast = (_x, _y, _z, dx, _dy, _dz, most) => (dx > 0.8 || most < 10 ? null : { t: 6 }), room: Cast = () => ({ t: 1 });
  expect(Math.sin(looksOut(street, feet, Math.PI, WIDE)!)).toBeGreaterThan(0.8); expect(looksOut(room, feet, 0, WIDE)).toBe(null);
});
it('keeps his boots whole in the picture on a wide screen, wherever it has crept to', () => {
  for (let t = 0; t < 400; t += 0.5) {
    const { eye, look, fov } = lensAt(WIDE, feet, 0, 16 / 9, t), far = feet.z - 0.2 - eye.z, down = Math.atan2(eye.y - feet.y, far); expect(look.pitch - fov * RAD / 2, `${t} s`).toBeLessThan(-down - 0.005);
  }
});
