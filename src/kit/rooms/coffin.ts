// K7, one corner of a coffin (M8, step 1): a steep lane, steps, a turn, a low beam, a line of guards, a slip, and the last steps.
import type { ThumbKit } from '../../ui/touch';
import * as THREE from 'three/webgpu';
import type { Built } from '../../page/ground';
import type { Page } from '../../page/engine';
import type { Look } from '../../actors/mover';
import type { Place } from '../../core/place';
import type { Carrier } from '../carry';
import { Coffin, COFFIN_SHOT } from '../coffin';
import { Crowd, type One } from '../crowd';
import { block, steps } from '../grey';
import { K } from '../numbers';
import { KitPad, type Buttons } from '../pad';
import type { LadenBody } from '../people';
import type { Game, Offer, Room } from '../room';
import { Sounds } from '../sounds';

// north up the lane, east round the corner, under the beam, past the guards, and up to the wall
const UP = 1.02, TOP = UP + 0.85;
function built(): Built {
  const solids = [
    block(-4, 4, -1, 0, -1, 16, 'floor'), ...steps(0, 0, -1, '-z', 6, 0.17, 0.42, 4), block(-4, 40, -1, UP, -18, -3.5, 'floor'),
    // the lane's two sides, 3.4 m apart, and the corner
    block(-4, -1.7, 0, 5, -16, 16), block(1.7, 4, 0, 5, -9.4, 16), block(-4, 40, 0, 6, -18, -13.2), block(4, 40, 0, 5, -9.4, -7),
    // the beam: 1.72 m over the lane. The lid goes at 1.92
    block(11.6, 12, UP + 1.72, UP + 2.1, -13.4, -9.2, 'fail'),
    ...steps(27, UP, -11.3, 'x', 5, 0.17, 0.45, 2), block(29.2, 40, -1, TOP, -14, -8, 'floor'), block(35, 36, 0, 8, -14, -8),
  ];
  return { geo: { solids, anchors: [], updrafts: [], labels: [{ text: 'The wall', x: 34.9, y: TOP + 3.4, z: -11.3, turn: -Math.PI / 2 }], spawn: { x: 0, y: 0, z: 12 } }, stations: [{ id: 'lane', name: 'Temple Street', at: { x: 0, y: 0, z: 12 }, facing: Math.PI }] };
}

const SLIP_AT = 14.5, LIFT_AT = 26.6, END = 33.6, GUARDS_AT = 21;
export class Funeral implements Game {
  readonly goal = 'Carry Kang to the wall';
  readonly said: string[] = [];
  readonly shot = COFFIN_SHOT;
  ended: Game['ended'] = null;
  readonly coffin: Coffin;
  readonly guards: One[] = Array.from({ length: 7 }, (_, i) => ({ x: GUARDS_AT, y: UP, z: -12.8 + i * 0.5, facing: -Math.PI / 2, stance: 'wait' }));
  private lifted = false; private slipped = false; private aside = -1;
  t = 0;
  constructor(place: Place, readonly hero: Carrier) {
    this.coffin = new Coffin(place, { x: 0, y: 0, z: 11 }, Math.PI);
    hero.corner = { how: 'corner', heavy: 0.35, tired: 0 };
    this.coffin.onEvent = (e) => {
      const s = Sounds.now;
      if (e.type === 'slip') { s?.play('cart', { volume: 0.5, pitch: 1.5 }); this.said.push(''); }
      else if (e.type === 'planted') s?.play('parry');
      else if (e.type === 'knock') { s?.play('step_wood', { volume: 1, pitch: 0.55 }); this.said.push('Easy. Easy.'); }
      else if (e.type === 'down') { s?.play('land_heavy', { volume: 1, pitch: 0.7 }); this.said.push('The singing stops.'); if (this.coffin.downs >= 2) this.ended = 'failed'; }
      else if (e.type === 'up') this.said.push('Together. Up.');
      else if (e.type === 'step') s?.play('step_wood', { volume: 0.3, pitch: 0.7 });
    };
  }
  get offer(): Offer | null {
    if (this.coffin.wait) return { press: 'interact', text: 'Lift together' };
    return Math.abs(this.coffin.x - 10.6) < 2.6 && this.coffin.x < 12 && this.coffin.z < -8 ? { press: 'interact', text: 'Let it down', hold: 1, far: this.coffin.low } : null;
  }
  /** Under the box there is nothing to jump, dodge or hook with, only to plant. When a foot goes there is no word (M8): the disc lights */
  get thumbs(): ThumbKit { return this.coffin.slip ? PLANT_NOW : PLANT; }
  get heading(): number { return this.coffin.yaw; }
  tick(c: Buttons, look: Look): void {
    const k = this.coffin; this.t += 1 / 60;
    if (!this.slipped && k.x > SLIP_AT) { this.slipped = true; k.slipNow(3); }
    if (!this.lifted && k.x > LIFT_AT) { k.wait = true; if (c.consume('interact')) { this.lifted = true; k.wait = false; Sounds.now?.play('step_wood', { volume: 0.8, pitch: 0.6 }); } }
    k.tick(this.hero, k.wait ? QUIET : c, look);
    const b = k.bearers[0], p = this.hero.corner!;
    p.heavy = b.heavy; p.brace = b.brace; p.low = b.low;
    // the guards: one steps aside, then the rest, two by two
    if (this.aside < 0 && k.x > GUARDS_AT - 6.5 && !k.slip) this.aside = 0;
    if (this.aside >= 0) { this.aside += 1 / 60; this.guards.forEach((g, i) => { const go = this.aside - (i === 3 ? 0 : 0.9 + Math.abs(i - 3) * 0.35); if (go > 0) { const to = i < 4 ? -13.0 + (i % 2) * 0.05 : -9.6; g.z += Math.max(-1.5 / 60, Math.min(1.5 / 60, to - g.z)); g.x += Math.max(-1 / 60, Math.min(1 / 60, GUARDS_AT + (i < 4 ? i - 1.5 : i - 5) * 0.8 - g.x)); g.facing = i < 4 ? 0 : Math.PI; } }); }
    if (k.x > END) this.ended = 'done';
  }
}
const PLANT: ThumbKit = { shown: ['parry'], names: { parry: 'Plant' } }, PLANT_NOW: ThumbKit = { ...PLANT, lit: ['parry'] };
const QUIET: Buttons = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };

export const rooms: Room[] = [{
  id: 'coffin', row: 'K7', name: 'One corner of a coffin', keys: 'He has the front left corner. {interact}, held, lets it down. When it slips, hold {parry}.', built,
  begin: (place, hero) => new Funeral(place, hero),
  bot: (g, _hero, how) => {
    const pad = new KitPad(), f = g as Funeral;
    // swing wide before the corner. 'asleep' never plants, 'cut' takes the corner close, 'beam' forgets the beam, 'worst' forgets both
    const way: [number, number][] = how === 'cut' ? [[1.0, -8], [2.4, -9.9], [34, -10]] : [[-0.55, -6], [-0.55, -10.6], [0.9, -11.9], [5, -11.7], [9, -11.3], [34, -11.3]];
    let at = 0;
    return { pad, think(look) {
      const k = f.coffin, to = way[at];
      if (Math.hypot(to[0] - k.x, to[1] - k.z) < 0.5 && at < way.length - 1) at++;
      pad.to(k, way[at][0], way[at][1], look);
      if (k.slip && k.slip.t > 0.35 && how !== 'asleep' && how !== 'worst') pad.press('parry'); else pad.release('parry');
      if (k.wait) pad.tap('interact'); else if (k.x > 8.6 && k.x < 14.4 && k.z < -8 && how !== 'beam' && how !== 'worst') pad.press('interact'); else pad.release('interact');
    } };
  },
  view: (g, hero, page: Page) => {
    const f = g as Funeral, body = page.body as LadenBody, scene = page.drawing.scene, box = new THREE.Group(), crowd = new Crowd('baton');
    const wood = new THREE.MeshStandardNodeMaterial({ color: 0x5a2a1c, roughness: 0.45 }), pole = new THREE.MeshStandardNodeMaterial({ color: 0x8a6a42, roughness: 0.8 });
    const put = (w: number, h: number, d: number, y: number, m: THREE.Material, x = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; box.add(b); };
    put(0.6, K.coffinTall - 0.1, K.coffinLong - 0.25, 0, wood); put(0.7, 0.09, K.coffinLong - 0.1, K.coffinTall / 2 - 0.02, wood);
    for (const x of [-1, 1]) put(0.07, 0.07, K.coffinLong + 0.5, -K.coffinTall / 2 + 0.02, pole, x * (K.coffinWide / 2 - 0.02));
    box.rotation.order = 'YXZ'; scene.add(box, crowd.group); void hero;
    const who = ['', 'yun', 'rail', 'noodle'];
    return { draw(dt) {
      const b = f.coffin.box; box.position.set(b.x, b.y, b.z); box.rotation.set(-b.along, b.yaw, -b.across);
      f.coffin.bearers.forEach((m, i) => { if (i) body.stand(who[i], m.at, m.facing, dt, 'move', { vel: { x: Math.sin(m.facing) * m.pace, y: 0, z: Math.cos(m.facing) * m.pace }, load: { how: 'corner', heavy: m.heavy, tired: 0, brace: m.brace, low: m.low, left: i % 2 === 1 } }); });
      crowd.draw(f.guards, dt);
    } };
  },
}];
