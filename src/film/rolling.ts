import { Group } from 'three/webgpu';
import type { Vec } from '../core/hook';
import { toCar, type Pose } from '../core/rides';
import { loadedPail } from '../foes/clips/crew';

/** The pail lies across the roof. Its axis slopes from the small pressed
 * foot up to the rolled lip. Each bail screw lifts that lip as it goes by.
 * All dimensions are in the space of the unscaled pail (inspection.ts). */
export class RollingPail {
  readonly mesh = new Group();
  readonly tin: Group;
  private readonly pivot = new Group();

  constructor(private readonly scale: number) {
    this.tin = loadedPail(scale);
    this.tin.position.y = .30 * scale;
    this.pivot.add(this.tin);
    this.mesh.add(this.pivot);
  }

  /** The loose end of the bail strikes at alternate half turns. */
  get impact(): string { return Math.sin(this.tin.rotation.y) > 0 ? 'c2-bail' : 'c2-lug'; }

  /** True once each time a screw passes under the pail, including
   * fast crossings between drawn frames. Redrawing in place is silent. */
  roll(deck: Pose, pos: Vec): boolean {
    const { x, y, z, w } = deck.rot;
    this.mesh.position.set(pos.x, pos.y, pos.z);
    this.mesh.quaternion.set(x, y, z, w);
    // Distance across the car only. The car itself can still move by
    // hundreds of metres, even over the shot in which she stops it.
    const phase = (.7 - toCar(deck, pos).x) / (.1215 * this.scale);
    const before = this.tin.rotation.y;
    this.tin.rotation.y = phase;
    const foot = .10321;
    const lip = (.1405 - foot) / .2485;
    const screw = (.1445 * Math.abs(Math.sin(phase)) + .006 * Math.hypot(Math.cos(phase), .182) - foot) / .2305;
    const tilt = Math.max(lip, screw);
    this.pivot.rotation.x = Math.PI / 2 - Math.atan(tilt);
    this.pivot.position.y = (foot + .1235 * tilt) * this.scale / Math.hypot(1, tilt);
    return Math.floor(.5 - phase / Math.PI) > Math.floor(.5 - before / Math.PI);
  }
}
