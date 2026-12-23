// The whole face stands above the talk's box, a tall one with choices too, on three screens.
import { afterEach, expect, it } from 'vitest';
import type { Lens } from '../../pages/one/types';
import { AboveBox, talkBox } from '../../src/game/above-box';
import { spot } from '../../src/game/talk-lens';

afterEach(() => { talkBox.top = 1; });
const FACE = { x: 0, y: 1.4, z: 0 };
/** where chin and crown are in the picture, 0 its top and 1 its foot */
const span = (l: Lens, aspect: number): [crown: number, chin: number] => [0.17, -0.14].map((up) => (1 - spot({ eye: l.eye, yaw: l.look.yaw, pitch: l.look.pitch, fov: l.fov }, { ...FACE, y: FACE.y + up }, aspect).y) / 2) as [number, number];

it.each([[1440, 900, 0.69], [390, 844, 0.55], [844, 390, 0.42]])('at %i x %i with the box from %f down', (w, h, top) => {
  talkBox.top = top;
  // (from near and far, looked at too high, too low and right)
  for (const far of [0.8, 1.3, 2.5]) for (const fov of [24, 44]) for (const pitch of [-0.3, 0, 0.25]) {
    const [crown, chin] = span(new AboveBox().over(0, { eye: { x: 0, y: 1.5, z: far }, look: { yaw: 0, pitch }, fov }, [FACE], true), w / h), said = `${far} m, ${fov} degrees, ${pitch}`;
    expect(chin, said).toBeLessThan(top); expect(crown, said).toBeGreaterThan(0);
  }
});
it('leaves a picture alone that is right already, and one without a box', () => {
  const lens: Lens = { eye: { x: 0, y: 1.5, z: 1.5 }, look: { yaw: 0, pitch: -0.12 }, fov: 40 }; expect(new AboveBox().over(0, lens, [FACE], true)).toBe(lens);
  talkBox.top = 0.8; const l = new AboveBox().over(0, lens, [FACE], true); expect(l.look.pitch).toBeCloseTo(-0.12); expect(l.fov).toBeCloseTo(40);
});
it('goes there over some pictures when the choices come up, and not in one', () => {
  const above = new AboveBox(), lens: Lens = { eye: { x: 0, y: 1.5, z: 1.3 }, look: { yaw: 0, pitch: 0.05 }, fov: 30 }; talkBox.top = 0.82; let was = above.over(0, lens, [FACE], true).look.pitch, most = 0; talkBox.top = 0.6;
  for (let i = 0; i < 60; i++) { const l = above.over(1 / 60, lens, [FACE]).look.pitch; most = Math.max(most, Math.abs(l - was)); was = l; }
  expect(most).toBeLessThan(0.03); expect(span({ ...above.over(1 / 60, lens, [FACE]) }, 1.6)[1]).toBeLessThan(0.61);
});
