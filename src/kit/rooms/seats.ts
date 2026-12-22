// K4b, a child on each arm (M6, step 14): the theatre. The floor has tilted, the way out is uphill, the seats come down it, and
// at the top the night shutter has stopped at his knees. He can run, jump and slide, and that is all he can do.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Place, Solid } from '../../core/place';
import { M } from '../../metrics';
import type { Page } from '../../page/engine';
import type { Built } from '../../page/ground';
import type { Carrier } from '../carry';
import { block } from '../grey';
import { Many } from '../hazard-view';
import { KitPad } from '../pad';
import type { Game, Room, Shot } from '../room';
import { SEATS, Seats, type Slope } from '../seats';
import { Sounds } from '../sounds';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const TILT = 0.21, LONG = 28, TOP = -LONG * Math.cos(TILT), HIGH = LONG * Math.sin(TILT), SHUT = TOP - 4.2, GAP = 1.1, LAST = 34;
const SLOPE: Slope = { top: TOP, foot: 0, lanes: [-2.55, -0.85, 0.85, 2.55], y: (z) => (z > 0 ? 0 : z < TOP ? HIGH : -z * Math.tan(TILT)) };
function built(): Built {
  const mid = LONG / 2, thick = 0.5, c = Math.cos(TILT), s = Math.sin(TILT);
  // (a slab whose upper side is the floor)
  const floor: Solid = { x: 0, y: mid * s - thick * c, z: -mid * c - thick * s, hx: 3.6, hy: thick, hz: mid, tone: 'floor', rot: { x: Math.sin(TILT / 2), y: 0, z: 0, w: Math.cos(TILT / 2) } };
  const solids = [
    floor, block(-3.6, 3.6, -1, 0, 0, 5, 'floor'), block(-3.6, 3.6, HIGH - 1, HIGH, SHUT - 7, TOP, 'floor'),
    block(-4, -3.6, 0, HIGH + 3.4, SHUT - 7, 5), block(3.6, 4, 0, HIGH + 3.4, SHUT - 7, 5), block(-3.6, 3.6, 0, 4, 5, 5.4),
    block(-3.6, 3.6, HIGH + GAP, HIGH + 3.4, SHUT - 0.1, SHUT + 0.1, 'pass'),
  ];
  return { geo: { solids, anchors: [], updrafts: [], labels: [{ text: 'Out', x: 0, y: HIGH + 2.2, z: SHUT + 0.13 }], spawn: V(0, 0, 3) }, stations: [{ id: 'stage', name: 'The stage', at: V(0, 0, 3), facing: Math.PI }] };
}

export class Theatre implements Game {
  readonly goal = 'Take them both out'; readonly said: string[] = [];
  ended: Game['ended'] = null;
  readonly seats: Seats;
  t = 0;
  constructor(_place: Place, readonly hero: Carrier, seed = 1) {
    hero.take({ id: 'lok', kilos: 27, how: 'arm' }, true); hero.take({ id: 'sister', kilos: 18, how: 'arm' }, true);
    this.seats = new Seats(hero, SLOPE, seed);
    this.seats.onEvent = (e) => {
      const at = V(SLOPE.lanes[e.seat.lane], SLOPE.y(e.seat.z), e.seat.z), s = Sounds.now;
      if (e.type === 'shakes') s?.play('step_wood', { pos: at, volume: 0.9, pitch: 0.6 }); else if (e.type === 'goes') s?.play('cart', { pos: at, volume: 0.6, pitch: 0.9 }); else { s?.play('land_heavy', { volume: 1 }); this.say('Hold on to me.'); }
    };
  }
  /** At the shutter the lens comes down behind him, or it stays on the wrong side of it: from there it sees what he sees, the light underneath */
  get shot(): Partial<Shot> { const z = this.hero.pos.z; return z < SHUT + 5.5 && z > SHUT - 3 ? { rise: -0.85, tilt: 0.2, boom: 0.8 } : {}; }
  say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  /** how much of the light under the shutter is left */
  get left(): number { return LAST - this.t; }
  get count(): string { return `${Math.max(0, Math.ceil(this.left))}`; }
  tick(): void {
    this.t += M.tick; this.seats.tick();
    const h = this.hero.pos;
    if (h.z < TOP && h.z > SHUT) this.say('Under it.');
    if (h.z < SHUT - 1 && !this.hero.low) this.ended = 'done';
    else if (this.left <= 0) { this.say('The bar gives.'); this.ended = 'failed'; } else if (this.seats.hits >= 3) this.ended = 'failed';
  }
}

export const rooms: Room[] = [{
  id: 'seats', row: 'K4b', name: 'A child on each arm', keys: 'His hands are full: no sword and no hook. {dodge} at the shutter goes under it.', built,
  begin: (place, hero) => new Theatre(place, hero),
  /** 'well' looks where nothing comes down; 'straight' runs up the middle and looks at nothing; 'idle' stands there; 'stands' gets to the shutter and does not think of the Slide */
  bot(g, hero, how) {
    const pad = new KitPad(), f = g as Theatre;
    return { pad, think(look) {
      const h = hero.pos, { seats } = f; pad.move.x = pad.move.y = 0;
      if (how === 'idle') return;
      if (h.z < SHUT + 2.6) { pad.to(h, h.x, SHUT - 3, look); if (how !== 'stands' && h.z < SHUT + 2.3) pad.tap('dodge'); return; }
      if (how === 'straight') { pad.to(h, 0.85, SHUT, look); return; }
      // the lane where the next one is furthest away, and a little for the way there
      const far = (i: number) => Math.min(20, ...seats.list.filter((s) => s.lane === i && s.z < h.z + 0.6).map((s) => h.z - s.z)) - Math.abs(SLOPE.lanes[i] - h.x) * 1.5;
      let best = 0; for (let i = 1; i < 4; i++) if (far(i) > far(best)) best = i;
      const x = SLOPE.lanes[best], off = Math.abs(x - h.x);
      if (h.z < TOP) { pad.to(h, h.x, SHUT, look); return; }
      if (off > 0.35) pad.to(h, x, h.z - (far(best) > 6 ? off : 0.1), look); else pad.to(h, x, h.z - 3, look);
    } };
  },
  view(g, _hero, page: Page) {
    const f = g as Theatre, seats = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.8 }), 220, true), light = new THREE.Mesh(new THREE.PlaneGeometry(7.2, GAP), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(1.9, 1.1, 0.45) }));
    light.position.set(0, HIGH + GAP / 2, SHUT - 6.9); page.drawing.scene.add(seats.mesh, light);
    const m = new THREE.Matrix4(), at = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), red = new THREE.Color(0.32, 0.03, 0.035), iron = new THREE.Color(0.08, 0.08, 0.09), part = new THREE.Matrix4();
    const chair = (x: number, z: number, turn: number, shake: number) => {
      m.compose(p.set(x, SLOPE.y(z), z), q.setFromEuler(e.set(TILT, turn, shake, 'XYZ')), one);
      for (const k of [-0.31, 0.31]) {
        seats.add(at.multiplyMatrices(m, part.makeScale(0.56, 0.14, 0.5).setPosition(k, 0.44, 0.02)), red);
        seats.add(at.multiplyMatrices(m, part.makeScale(0.56, 0.6, 0.12).setPosition(k, 0.76, -0.26)), red);
      }
      seats.add(at.multiplyMatrices(m, part.makeScale(1.2, 0.36, 0.08).setPosition(0, 0.2, 0)), iron);
    };
    return { draw() {
      seats.begin();
      for (const s of f.seats.list) { const u = s.t / SEATS.shakes; chair(SLOPE.lanes[s.lane], s.z, u < 1 ? 0 : s.turn * Math.min(1, s.v / 5), u < 1 ? Math.sin(s.t * 46) * 0.07 * u : 0); }
      // (the row that is still bolted down, at the top)
      seats.end();
    } };
  },
}];
