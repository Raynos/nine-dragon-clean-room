import type { Physics } from '../../core/physics';
import { SQUARE_Y as F } from '../../ground/atlas';
import type { Build } from '../build';
import { pendant, X, pipes } from './streets';

export const LATCH = { x: -74.06, y: F, z: -39.47 };
export const ENDGAMES = { x: -64.32, y: F, z: -38.18 };
export function teaLock(physics: Physics, unlocked: boolean): () => void {
  const gate = physics.addStatic([{ ...LATCH, x: LATCH.x - .085, y: F + 1.3, hx: .31, hy: 1.3, hz: 1.15 }]);
  const open = () => gate.collider(0).setEnabled(false);
  if (unlocked) open();
  return open;
}
export function storeroom(b: Build): void {
  // The roller on the freight wall has a projecting corrugated hood.
  // Catch a raised shoulder below the hood and its two iron stays.
  b.screen([-80,-74],[F+3.504,F+3.979],[-39,-37.982],true);
  for(const x of [-79.27,-74.73])
    b.screen([x-.077,x+.077],[F+3.107,F+3.56],[-38.78,-37.981]);
  b.screen([-74.55,-74.06],[F+2.52,F+3.81],[-40.74,-38.2],true);
  // The tea labels hang from the forward edge of the shelf.
  b.screen([-72.658,-71.537],[F+1.89,F+2.32],[-36.27,-35.52]);
  // Close the shared edge with the sloping fuse stair. Leave room for the counter to lift.
  b.box('slab', [-74.1,-69.96], [F,F+3.86], [-41.03,-40.88]);
  for (const z of [-40.82,-38.12]) b.box('wood', [-74.12,-73.86], [F,F+2.8], [z-.235,z+.235]);
  b.box('wood', [-74.16,-73.82], [F+2.56,F+3.82], [-41,-38]);
  b.box('room', [-74,-62], [F+3.78,F+3.9], [-41,-37]);
  for (const z of [-37.46,-40.52]) {
    for (const x of [-71.65,-67.89]) b.box('wood', [x-1.73,x+1.73], [F,F+2.42], [z-.35,z+.35], { ghost: true });
  }
  b.box('wood', [-62.84,-62.12], [F,F+.9], [-40.9,-37.1]);
  pipes(b, X(-40.77, 1), -65.8, -62.5, 0, 3.4);
  b.table(ENDGAMES.x, F, ENDGAMES.z, .62);
  for (const x of [-72.4,-68.35,-64.34]) pendant(b, [x,3.69,-38.98], 'warm', 1.16, 26, 5);
}
