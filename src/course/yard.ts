// What boots without ?course=1: a small lit yard, to see that the renderer, the light and the hero work.
import { turn } from '../core/physics';
import type { PlaceGeo, Solid, Tone } from '../core/place';
import { M } from '../metrics';

export function buildYard(): PlaceGeo {
  const y = 20;
  const box = (tone: Tone, x: number, z: number, w: number, h: number, d: number): Solid => ({ tone, x, y: y + h / 2, z, hx: w / 2, hy: h / 2, hz: d / 2 });
  const face = -9;
  return {
    solids: [
      { ...box('floor', 0, 0, 48, 2, 48), y: y - 1 },
      box('wall', -9, -12, 8, 3 * M.storeyHeight, 8), box('wall', 8, face - 4, 9, 2 * M.storeyHeight, 8), box('wall', 14, 4, 5, M.storeyHeight, 6),
      ...[0, 1, 2, 3].map((i) => box('pass', -6, 2 - i * 0.5, 3, (i + 1) * 0.25, 0.5)),
      { ...box('fail', -13, 5, 4, 1, 4), rot: turn('y', 0.5) },
      { ...box('wall', 4, 6, 1, 4, 1), rot: turn('z', 0.25) },
    ],
    anchors: [{ id: 'yard', x: 8, y: y + 2 * M.storeyHeight + 0.2, z: face + 0.6, land: { x: 8, y: y + 2 * M.storeyHeight, z: face - 1.5 } }],
    updrafts: [], labels: [], spawn: { x: 1.5, y: y + M.bodySkin, z: 7 },
  };
}
