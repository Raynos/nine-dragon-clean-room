import type { Physics } from '../../core/physics';
import { SQUARE_Y as F } from '../../ground/atlas';
import type { Build } from '../build';
import { pendant, supper, X, pipes } from './streets';

export const LATCH = { x: -74.06, y: F, z: -39.47 };
export const ENDGAMES = { x: -64.32, y: F, z: -38.18 };
export function teaLock(physics: Physics, unlocked: boolean): () => void {
  const gate = physics.addStatic([{ ...LATCH, y: F + 1.3, hx: .085, hy: 1.3, hz: 1.15 }]);
  const open = () => gate.collider(0).setEnabled(false);
  if (unlocked) open();
  return open;
}
export function storeroom(b: Build): void {
  // Close the shared edge with the sloping fuse stair. Leave a single two-leaf entrance.
  b.box('slab', [-74.1,-69.96], [F,F+3.86], [-41.03,-40.88]);
  for (const z of [-40.82,-38.12]) b.box('wood', [-74.12,-73.86], [F,F+2.8], [z-.235,z+.235]);
  b.box('wood', [-74.16,-73.82], [F+2.56,F+3.82], [-41,-38]);
  b.box('room', [-74,-62], [F+3.78,F+3.9], [-41,-37]);
  for (const z of [-37.46,-40.52]) {
    for (const x of [-71.65,-67.89]) b.box('wood', [x-1.73,x+1.73], [F,F+2.42], [z-.35,z+.35], { ghost: true });
  }
  b.box('wood', [-62.84,-62.12], [F,F+.9], [-40.9,-37.1]);
  pipes(b, X(-40.77, 1), -65.8, -62.5, 0, 3.4);
  supper(b, ENDGAMES.x, 0, ENDGAMES.z, .62);
  for (const x of [-72.4,-68.35,-64.34]) pendant(b, [x,3.69,-38.98], 'warm', 1.16, 26, 5);
}
