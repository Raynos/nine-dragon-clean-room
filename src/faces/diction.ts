// The supporting cast has one open jaw, no lip shapes. Both sides of a
// closed mouth occupy almost exactly the same place. What separates them
// is how far each point follows the mandible in the authored open shape.
// Distances here are mm, including the landmarks from the head file.
import { smooth } from '../core/rng';
import type { HeadFile } from './file';

/** The shapes follow the six authored moves. Teeth still follow just the
 * jaw. A hair or brow follows its own root on the skin as for a blink. */
export function diction(file: HeadFile, place: Float32Array, jaw: Float32Array): readonly Float32Array[] {
  const field = () => new Float32Array(place.length);
  const round = field(), funnel = field(), shut = field(), lift = field(), knit = field(), wince = field();
  const [mx, my, mz] = file.lips.seam, scale = (file.lips['under nose'][1] - my) / 22;
  const reach = .001 * scale;
  for (let i = 0; i < place.length; i += 3) {
    const px = place[i]! * 1000, py = place[i + 1]! * 1000, pz = place[i + 2]! * 1000;
    if (pz < -12 || Math.abs(px) > 60) continue;
    const x = (px - mx) / scale, y = (py - my) / scale, side = Math.abs(x);
    if (side < 45 && y > -32 && y < 27) {
      const corner = smooth(41, 13, side), fold = smooth(28, 4, Math.abs(y));
      const lip = corner * fold * smooth(mz - 28, mz - 10, pz) * reach;
      const lower = smooth(6, 24, -1000 * jaw[i + 1]!);
      // Round and protrude on 'oo', turn the vermilion out on 'oh'.
      round[i] = -.33 * x * lip;
      round[i + 2] = 7.7 * lip;
      funnel[i] = -.18 * x * lip;
      funnel[i + 1] = (3.7 - 8.6 * lower) * lip;
      funnel[i + 2] = (5.2 - 2 * lower) * lip;
      // Press the mouth shut and roll it in. The upper lip lifts separately
      // above the front teeth, leaving the lower lip on the chin.
      shut[i] = .1 * x * lip;
      shut[i + 1] = (2.3 * lower - .6) * lip;
      shut[i + 2] = -1.9 * lip;
      lift[i + 1] = 4.4 * (1 - lower) * lip;
      lift[i + 2] = .8 * (1 - lower) * lip;
    }
    if (py > -31 && py < 43) {
      const eye = file.eyes[px > 0 ? 0 : 1]!;
      const z = smooth(eye[2] - 4, eye[2] + 8, pz), v = py - eye[1];
      const brow = z * smooth(2, 12, v) * smooth(40, 17, v) * smooth(43, 21, Math.abs(px));
      knit[i] = -.0023 * brow * Math.tanh(px * .12);
      knit[i + 1] = -.0048 * brow;
      knit[i + 2] = .0014 * brow;
      // The lower lid rises with the cheek. Leave the upper lid to the blink.
      const lid = z * smooth(24, 10, Math.abs(px - eye[0])) * smooth(-29, -8, v) * smooth(2, -3, v);
      wince[i + 1] = .0028 * lid;
      wince[i + 2] = .0011 * lid;
    }
  }
  return [round, funnel, shut, lift, knit, wince];
}

/** Both sides of each pair are driven together. */
export function speak(much: Float32Array, at: number, m: Record<string, number>): void {
  much[at] = m.mouthPucker ?? 0;
  much[at + 1] = m.mouthFunnel ?? 0;
  much[at + 2] = ((m.mouthPressLeft ?? 0) + (m.mouthPressRight ?? 0)) * .5;
  much[at + 3] = ((m.mouthUpperUpLeft ?? 0) + (m.mouthUpperUpRight ?? 0)) * .5;
  much[at + 4] = ((m.browDownLeft ?? 0) + (m.browDownRight ?? 0)) * .5;
  much[at + 5] = ((m.eyeSquintLeft ?? 0) + (m.eyeSquintRight ?? 0)) * .5;
}
