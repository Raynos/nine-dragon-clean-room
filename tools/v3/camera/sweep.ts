// The centre ray and the line back to the player answer different questions.
// A wall behind the seat can hide both. A rail ahead need only frame the view.
import { lookout } from '../../../src/actors/camera-lookout';
import type { Vec } from '../../../src/core/hook';
import { M } from '../../../src/metrics';
import type { View } from '../../../src/zone/finds';
import type { sightLines } from './geometry';

export type Drawing = Awaited<ReturnType<typeof sightLines>>;

export function sweep(drawing: Drawing, view: View, seat: Vec, hz = 4) {
  const movie = lookout(view, seat);
  return Array.from({ length: 5 * hz + 1 }, (_, i) => {
    const lens = movie.lens!(i ? 1 / hz : 0)!;
    const { eye, look: { yaw, pitch } } = lens;
    const centre = drawing.hit(eye, {
      x: eye.x - Math.sin(yaw) * 12,
      y: eye.y + Math.tan(pitch) * 12,
      z: eye.z - Math.cos(yaw) * 12,
    });
    const body = (up: number) => drawing.hit(eye, { ...seat, y: seat.y + up }, M.bodyRadius);
    return { time: i / hz, lens, centre, head: body(1.6), chest: body(1.2), touches: drawing.touches(eye, M.lensRadius) };
  });
}
