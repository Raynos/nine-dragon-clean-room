import type { Vec } from '../core/hook';

/** The bail rubs under a loaded glove. As the pail runs out of travel
 * the loose blades catch the wall, then sit against it for a moment.
 * Use the solved swing relative to the hand, in the moving coach. */
export class Wire {
  private last = -1;
  private peak = 0;
  private wait = .18;

  step(dt: number, hand: Vec, rim: Vec, strike = 0): 'pail-wire' | 'pail-blades' | null {
    const angle = Math.atan2(Math.hypot(rim.x - hand.x, rim.z - hand.z), hand.y - rim.y);
    const was = this.last;
    this.last = angle;
    if (was < 0 || dt > .1 || dt <= 0) { this.peak = 0; this.wait = .18; return null; }
    if ((this.wait -= dt) > 0) return null;
    // A utensil can hit the wall while the pail itself is already
    // level. Several impacts in the same ring are heard as one.
    if (strike > .64) {
      this.peak = 0; this.wait = 1.06;
      return 'pail-blades';
    }
    const speed = (angle - was) / dt;
    if (this.peak) {
      this.peak = Math.max(this.peak, angle);
      // Closed fingers stop a full swing. A smaller swing checks
      // itself at its turning point. Ignore little changes in grip.
      if (angle < .1298 && speed > -.09) return null;
      const hard = this.peak > .069;
      this.peak = 0;
      // A second correction of the wrist finds the blades settled
      // against one another. Give them time to shake free again.
      this.wait = hard ? 1.06 : .27;
      return hard ? 'pail-blades' : null;
    }
    if (angle > .047 && speed > .39) { this.peak = angle; return 'pail-wire'; }
    return null;
  }
}
