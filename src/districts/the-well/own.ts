// The Well's set of shapes: besides walls and wet floor also leaves and washing, from the kits that every street has.
import { Green } from '../../look/green/green';
import { leafPot } from '../../look/green/plants';
import type { V3 } from '../../look/parts/shape';
import { Set4 as Plain } from '../../one/m4/build';

export class Set4 extends Plain {
  readonly leaves = new Green(); readonly wash = new Green();
  /** as `shape.at`, for whatever has leaves or washing in it too */
  place(at: V3, turn: number, draw: () => void): void { this.leaves.at(at, turn, () => this.wash.at(at, turn, () => this.shape.at(at, turn, draw))); }
  /** a clay pot with big leaves; `size` is about its height. Only inside `place` */
  pot(size: number, seed: number, near: 0 | 1 = 1): void { leafPot(this.leaves, this.shape, { seed, size, near }); }
}
