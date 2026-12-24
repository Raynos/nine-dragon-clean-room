// When the sun's shadow picture has to be drawn anew though he stands still. The light itself does it only when he has gone 8 m (HourLight.follow): what
// comes or goes meanwhile, as after travel, would throw no shadow, and the evening sun would shine through new walls.

/** cells of the city come one after another while he walks: for them it is drawn anew no more often than this (s): at every 0.4 s a lap of the Night Market drew it nearly as often for them as for his way, and whoever walks has a new one after 8 m anyway */
const EVERY = 1.2;
export class Stale {
  private is = false; private since = EVERY; private was: number | null = null;
  /** a district came or went: at the next picture */
  now(): void { this.is = true; this.since = EVERY; }
  /** once a picture. `cells`: a number that changes with what is in; `drawn`: it is drawn anew in this picture anyway. True: draw it anew */
  tick(dt: number, cells: number, drawn: boolean): boolean {
    this.since += dt; if (this.was !== null && cells !== this.was) this.is = true; this.was = cells;
    if (drawn) { this.is = false; this.since = 0; return false; }
    if (!this.is || this.since < EVERY) return false; this.is = false; this.since = 0; return true;
  }
}
