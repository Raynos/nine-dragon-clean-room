// Permanent fittings of the Flood Archive. Movable decks and gates live
// in ArchiveHardware. Keep the playback knobs a step in front of each use.
import type { Vec } from '../../core/hook';
import type { Build } from '../build';
import { ARCHIVE as A, archiveFloors } from './archive';
import { pendant, pipes, X, Z } from './streets';

function facing(at: Vec, dx: number, dz: number) {
  return { x: at.x + dx, y: at.y, z: at.z + dz, yaw: Math.atan2(-dx, -dz) };
}

export const TAPES = [
  ...A.fragments.map((at) => facing(at, 0, at.z === -75 ? -1.09 : 1.09)),
  facing(A.listener, 0, -1.113),
];
export const DRIVES = [
  facing(A.valve, 0, 1.036), facing(A.crank, 1.107, 0), facing(A.quiet, 0, -1.084),
  facing(A.awaken, 1.03, 0), facing(A.ledger, 0, -1.091),
];
export const FILES = [
  { start: 4.461, n: 13, y: A.wai.y, z: -79.48, d: 1 },
  { start: 4.461, n: 8, y: A.wai.y, z: -64.547, d: -1 },
] as const;
export const STAIR_WELLS = [[6.3, 9.03], [16.4, 19.2]] as const;

export function archiveFittings(b: Build) {
  archiveFloors(b);
  // Leave the shaft open at the edge of the two reading rooms.
  for (const y of [A.wai.y + 5.86, A.entry.y + 6.989])
    b.screen([4.015, 21.986], [y - .537, y + .11], [-79.986, -64.015], true);
  for (const { start, n, y, z } of FILES)
    b.box('metal', [start, start + n * 1.31], [y, y + 4.66], [z - .434, z + .434], { ghost: true });
  for (const { x, y, z } of TAPES)
    b.box('metal', [x - .732, x + .732], [y, y + 1.763], [z - .338, z + .338], { ghost: true });
  for (const { x, y, z, yaw } of DRIVES) {
    const w = Math.abs(Math.sin(yaw)) > .5 ? .247 : .369, d = .616 - w;
    b.box('metal', [x - w, x + w], [y, y + 1.349], [z - d, z + d], { ghost: true });
  }
  const low = A.entry.y;
  for (const [x0, x1] of [[4.289,6.301],[9.031,14.119],[14.357,16.394],[19.205,21.721]]) {
    b.box('metal', [x0, x1], [low, low + 1.677], [-69.366,-69.252], { ghost: true });
  }
  for (const well of STAIR_WELLS) for (const x of well) {
    b.beam('metal', [x, low + .577, -69.249], [x, low + 2.267, -73.318], .082, .949, { ghost: true });
  }
  for (const x of [7.274, 12.871, 18.47]) {
    pendant(b, [x, -25.317, -70.67], 'warm', .692, 27, 7);
    pendant(b, [x, -32.271, -74.857], 'cool', 1.26, 31, 8);
  }
  for (const x of [6.828, 16.034]) pendant(b, [x, -33.979, -66.99], 'amber', .46, 17, 6);
  pipes(b, Z(4.087, 1), -79.287, -75.24, -37.65, 5.832);
  pipes(b, Z(21.897, -1), -79.136, -74.324, -30, 4.992);
  pipes(b, X(-64.138, -1), 5.439, 20.37, -35.619, 3.622);
}
