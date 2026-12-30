// When the sun's shadow picture has to be drawn anew though he stands still. The light itself does it only when he has gone 8 m (HourLight.follow): what
// comes or goes meanwhile, as after travel, would throw no shadow, and the evening sun would shine through new walls.
import * as THREE from 'three/webgpu';
import type { Box, Card } from './district';

/** A street can load well beyond the last shadow map. Ask the sun, not the
 *  player's lens. At dusk even distant towers can stand across its rays.
 *  The next move of the sun or the map draws the whole city in range again. */
export function reachesMap(shadow: THREE.LightShadow | undefined, card: Pick<Card, 'box' | 'covers' | 'gone'>): boolean {
  if (!shadow?.map) return true;
  const view = shadow.getFrustum(), box = new THREE.Box3();
  const reaches = ({ min, max }: Box): boolean => {
    box.min.set(min.x, min.y, min.z); box.max.set(max.x, max.y, max.z);
    return view.intersectsBox(box.expandByScalar(2)); // room for overhanging eaves
  };
  return reaches(card.box) || !!card.covers?.some(reaches) || !!card.gone?.some(reaches);
}

/** cells of the city come one after another while he walks: for them it is drawn anew no more often than this (s): at every 0.4 s a lap of the Night Market drew it nearly as often for them as for his way, and whoever walks has a new one after 8 m anyway */
const EVERY = 1.2;
export class Stale {
  private is = false; private since = EVERY; private was: number | null = null;
  // On a phone the plain city has one background map. Let a stream
  // of new cells settle before redrawing it. Movement still renews
  // this map independently, at every 12 m on the district deck.
  private settled = 0;
  /** a district came or went: at the next picture */
  now(): void { this.is = true; this.since = EVERY; this.settled = 0; }
  /** once a picture. `cells`: a number that changes with what is in; `drawn`: it is drawn anew in this picture anyway. True: draw it anew */
  tick(dt: number, cells: number, drawn: boolean, background = false): boolean {
    this.since += dt; this.settled += dt;
    if (this.was !== null && cells !== this.was) { this.is = true; this.settled = 0; }
    this.was = cells;
    if (drawn) { this.is = false; this.since = 0; return false; }
    if (!this.is || this.since < EVERY || (background && this.settled < .65)) return false; this.is = false; this.since = 0; return true;
  }
}
