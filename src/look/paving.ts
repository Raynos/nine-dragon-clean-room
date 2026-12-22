// The Square, the steam lanes below Warm Row and Gauge Yard share a single mirror.
// Change its plane and the contact field together. Never reflect the wrong deck.
import * as THREE from 'three/webgpu';
import type { Footprints } from './footprints';
import type { PlaceInput, PlacePart } from './place';

export const PAVING_MIRROR = 3;
/** How far over his middle a floor may be and still be the one he is
 * stepping up to, and how far under it the one he stands on (m). */
const UP = .6, STOREY = 3;
type Position = { x: number; y: number; z: number };
interface Deck { y: number; panels: PlacePart[]; start: number; count: number; sphere: THREE.Sphere }

function distance(deck: Deck, p: Position): number {
  let d = Infinity;
  for (const f of deck.panels) {
    const x = Math.max(0, Math.abs(p.x - f.x) - f.hx), z = Math.max(0, Math.abs(p.z - f.z) - f.hz);
    d = Math.min(d, x * x + z * z);
    if (d === 0) break;
  }
  return Math.sqrt(d + (p.y - deck.y) ** 2);
}

export class Paving {
  readonly geometry = new THREE.BufferGeometry();
  private readonly decks: Deck[] = [];
  private active?: Deck;
  get panels(): readonly PlacePart[] { return this.active?.panels ?? []; }
  get height(): number { return this.active?.y ?? this.home; }
  constructor(builds: readonly PlaceInput[], private readonly home: number, private readonly contact?: Footprints) {
    const pos: number[] = [], idx: number[] = [];
    for (const y of contact?.pages?.keys() ?? [home]) {
      const panels: PlacePart[] = [], bounds = new THREE.Box3(), start = idx.length;
      for (const b of builds) for (const f of b.parts) {
        if (f.shade !== 'floor' || f.rot || f.ghost || f.hx < 1.5 || f.hz < 1.5 || Math.abs(f.y + f.hy - y) > .06) continue;
        const k = pos.length / 3, h = y + .03;
        pos.push(f.x - f.hx, h, f.z + f.hz, f.x + f.hx, h, f.z + f.hz, f.x + f.hx, h, f.z - f.hz, f.x - f.hx, h, f.z - f.hz);
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
        bounds.expandByPoint(new THREE.Vector3(f.x - f.hx, h, f.z - f.hz));
        bounds.expandByPoint(new THREE.Vector3(f.x + f.hx, h, f.z + f.hz));
        panels.push(f);
      }
      if (panels.length) this.decks.push({ y, panels, start, count: idx.length - start, sphere: bounds.getBoundingSphere(new THREE.Sphere()) });
    }
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    this.geometry.setIndex(idx);
    this.choose(this.decks[0]);
  }
  private choose(deck?: Deck): void {
    if (!deck || deck === this.active) return;
    this.active = deck;
    this.geometry.setDrawRange(deck.start, deck.count);
    this.geometry.boundingSphere = deck.sphere;
    const page = this.contact?.pages?.get(deck.y);
    if (page) {
      this.contact!.origin.copy(page.origin);
      this.contact!.scale.copy(page.scale);
    }
  }
  follow(p: Position): number {
    if (this.decks.length > 1) {
      // A jump, ride or a camera cut must not change planes every other frame.
      // An approaching lane can win within twelve metres. The incumbent has
      // two metres of grace on the return across a landing.
      let nearest = this.decks[0], best = Infinity;
      // Another street close overhead shows him its underside. While he has
      // a floor under him it is not his, however near his hat it is.
      const stands = this.decks.some(o => p.y - o.y > -UP && p.y - o.y < STOREY && distance(o, { ...p, y: o.y }) === 0);
      for (const deck of this.decks) {
        if (stands && deck.y - p.y > UP) continue;
        const d = distance(deck, p) - (deck === this.active ? 2 : 0);
        if (d <= 12 && d < best) { nearest = deck; best = d; }
      }
      this.choose(nearest);
    }
    return this.height;
  }
}
