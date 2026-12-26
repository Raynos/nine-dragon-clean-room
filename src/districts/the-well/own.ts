// The Well's set of shapes: besides walls and wet floor also leaves and washing, from the kits that every street has.
import type { BoxCol } from '../../core/physics';
import { Green } from '../../look/green/green';
import { leafPot } from '../../look/green/plants';
import { Shape, type V3 } from '../../look/parts/shape';
import { Set4 as Plain } from '../../look/hall/build';

export class Set4 extends Plain {
  /** what is in the open rooms (zone/rooms/open/near.ts) */ readonly near = new Shape(); /** what hangs before them, for the lens */ readonly veils: BoxCol[] = [];
  /** what one walks into is drawn plainer (zone/rooms/open/room.ts) */ phone = false;
  readonly leaves = new Green(); readonly wash = new Green();
  /** as `shape.at`, for whatever has leaves or washing in it too */
  place(at: V3, turn: number, draw: () => void): void { this.leaves.at(at, turn, () => this.wash.at(at, turn, () => this.sails.at(at, turn, () => this.shape.at(at, turn, draw)))); }
  /** `wash`, but what is hung in it is dyed: its colours times these (linear) */
  dyed(by: V3): Green { const all = this.wash, own = Object.create(all) as Green; own.point = (at, n, u, v, t, ...rest) => all.point(at, n, u, v, [t[0] * by[0], t[1] * by[1], t[2] * by[2]], ...rest); return own; }
  /** a clay pot with big leaves; `size` is about its height. Only inside `place` */
  pot(size: number, seed: number, near: 0 | 1 = 1): void { leafPot(this.leaves, this.shape, { seed, size, near }); }
}
