// K4b, the ward (M14, step 2): twenty beds, forty machines that breathe together, and two men with lamps. He can't fight in
// here. Down from the window, along under the beds, over the glass, and a man on the way who must not make a sound.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Place } from '../../core/place';
import { M } from '../../metrics';
import type { Page } from '../../page/engine';
import type { Built } from '../../page/ground';
import type { Carrier } from '../carry';
import { block } from '../grey';
import { Many } from '../hazard-view';
import { HUSH, Hush, type Patch, Watch } from '../hush';
import { HushView } from '../hush-view';
import { KitPad, type Buttons } from '../pad';
import type { LadenBody } from '../people';
import type { Game, Offer, Room } from '../room';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const LEDGE = 1.75, DOOR = V(0, 0, -25.4), GLASS: Patch = { x: 0, z: -13.6, hx: 4.6, hz: 0.42 };
const BEDS: Patch[] = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10].flatMap((i) => [-2.95, 2.95].map((x) => ({ x, z: -1.9 - i * 2.15, hx: 1.05, hz: 0.52 })));
function built(): Built {
  const solids = [
    block(-4.6, 4.6, -1, 0, -26.4, 9, 'floor'), block(-4.6, -1.6, 0, LEDGE, 1.6, 9, 'floor'),
    // (room behind him for the lens, or it turns aside before he has begun; and too high to climb out over)
    block(-5, -4.6, 0, 7, -26.4, 9), block(4.6, 5, 0, 7, -26.4, 9), block(-4.6, 4.6, 0, 7, 9, 9.4), block(-4.6, 4.6, 0, 7, -26.8, -26.4),
  ];
  return { geo: { solids, anchors: [], updrafts: [], labels: [{ text: 'The white room', x: 0, y: 2.7, z: -26.35 }], spawn: V(-3, LEDGE, 2.8) }, stations: [{ id: 'window', name: 'The window', at: V(-3, LEDGE, 2.8), facing: Math.PI }] };
}

export class Ward implements Game {
  readonly goal = 'Follow the blood'; readonly said: string[] = [];
  ended: Game['ended'] = null;
  t = 0;
  readonly hush: Hush;
  constructor(place: Place, readonly hero: Carrier) {
    this.hush = new Hush(hero, place, [
      new Watch('near', { way: [V(0, 0, -10.6), V(0, 0, -1.2)], stands: 2.2 }), new Watch('far', { way: [V(0.3, 0, -23), V(0.3, 0, -16)], stands: 2 }),
    ]);
    this.hush.beds.push(...BEDS); this.hush.glass.push(GLASS);
    this.hush.onEvent((e) => {
      if (e.type === 'turns') this.say('A torch comes round.');
      if (e.type === 'laid') this.say('Down. Softly.');
      if (e.type === 'found') { this.say('There are people in these beds.'); this.ended = 'failed'; }
    });
  }
  say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  get offer(): Offer | null { return this.hush.offer; }
  tick(c: Buttons): void {
    this.t += M.tick; this.hush.tick(c);
    if (!this.ended && this.hero.pos.z < DOOR.z + 0.6 && Math.abs(this.hero.pos.x) < 1.4) this.ended = 'done';
  }
}

/** 'well' does it all on the click; 'runs' runs up the middle; 'early' takes his man when he gets to him, click or no click; 'glass' walks over it as if it were floor */
function bot(g: Game, hero: Carrier, how: string) {
  const pad = new KitPad(), w = g as Ward, { hush } = w, SIDE = -2.6;
  let man = 0, after = false;
  return { pad, think(look: { yaw: number }) {
    const h = hero.pos, l = look as never, stop = () => { pad.move.x = pad.move.y = 0; }, to = (x: number, z: number) => pad.to(h, x, z, l), left = HUSH.every - hush.t;
    pad.release('sprint'); stop();
    if (how === 'runs') { pad.press('sprint'); if (h.z > 0) to(0, h.y > 1 ? 1 : -1); else to(0, DOOR.z); return; }
    // down from the ledge: off it so that his feet meet the floor on the click
    if (h.y > 1) { if (!hero.grounded) { to(h.x, -1); return; } if (h.z > 1.62) { if (to(-3, 1.6) < 1.4 && h.z < 1.95 && (left > 0.5 || left < 0.42)) stop(); } else to(-3, -1); return; }
    if (hush.held) { if (hush.click && hush.heldT > 0.5) pad.tap('interact'); return; }
    const m = hush.watches[man];
    if (m && !m.up) { man++; after = false; return; }
    // under the beds, up to where that one will come by
    const wait = man === 0 ? -6.2 : -19.1, past = !!m && Math.abs(m.pos.z - wait) < 9 && m.pos.z > h.z + 0.5 && Math.cos(m.facing) > 0.8 && m.st === 'walks';
    if (past && h.z < wait + 1.2) after = true;
    if (m && after) {
      const d = to(m.pos.x - Math.sin(m.facing) * 0.95, m.pos.z - Math.cos(m.facing) * 0.95);
      if (hush.near && (how === 'early' || hush.click)) pad.tap('interact');
      if (d < 0.12) stop();
      return;
    }
    const near = GLASS.z + GLASS.hz;
    if (man > 0 && h.z > near && h.z < near + 0.55 && how !== 'glass' && (left > 0.24 || left < 0.12)) { if (h.z < near + 0.3) return; }
    if (m) { if (h.x > SIDE + 0.25) to(SIDE, h.z - 0.4); else if (h.z > wait) to(SIDE, wait - 0.1); return; }
    to(0, DOOR.z);
  } };
}

export const rooms: Room[] = [{
  id: 'ward', row: 'K4b', name: 'Without a sound', keys: 'He goes softly. The machines breathe in, click, out: what is done on the click is not heard. {interact} takes a man from behind, and lowers him.', built,
  begin: (place, hero) => new Ward(place, hero), bot,
  view: (g, hero, page: Page) => {
    const w = g as Ward, { scene } = page.drawing, body = page.body as LadenBody, machines = BEDS.flatMap((b) => [V(Math.sign(b.x) * 4.25, 1.28, b.z - 0.62), V(Math.sign(b.x) * 4.25, 1.12, b.z - 0.62)]);
    const view = new HushView(w.hush, scene, machines, 'baton'), beds = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.85 }), BEDS.length * 9 + 60, true);
    const m = new THREE.Matrix4(), c = new THREE.Color(), box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, r: number, gr: number, b: number) => beds.add(m.makeScale(sx, sy, sz).setPosition(x, y, z), c.setRGB(r, gr, b));
    scene.add(beds.mesh); beds.begin();
    for (const b of BEDS) {
      const s = Math.sign(b.x);
      box(b.x, 0.98, b.z, 2.1, 0.07, 0.96, 0.3, 0.32, 0.33); box(b.x, 1.07, b.z, 2.02, 0.12, 0.9, 0.62, 0.62, 0.58); box(b.x - s * 0.25, 1.2, b.z, 1.35, 0.17, 0.5, 0.2, 0.33, 0.36); box(b.x + s * 0.72, 1.22, b.z, 0.26, 0.17, 0.2, 0.42, 0.28, 0.2);
      // (a hand, open on the blanket)
      box(b.x - s * 0.1, 1.31, b.z + 0.34, 0.2, 0.05, 0.09, 0.42, 0.28, 0.2);
      for (const k of [-1, 1]) box(b.x + k * 1, 0.48, b.z + 0.42 * k, 0.05, 0.96, 0.05, 0.3, 0.32, 0.33);
      box(s * 4.35, 0.62, b.z - 0.62, 0.36, 1.24, 0.34, 0.24, 0.27, 0.28);
    }
    for (let i = 0; i < 44; i++) { const a = Math.sin(i * 12.9898) * 43758.5453, u = a - Math.floor(a), b = Math.sin(i * 78.233) * 12543.123, v = b - Math.floor(b); beds.add(m.makeRotationY(u * 6).scale(new THREE.Vector3(0.05 + 0.1 * v, 0.012, 0.04 + 0.05 * u)).setPosition((u * 2 - 1) * GLASS.hx, 0.012, GLASS.z + (v * 2 - 1) * GLASS.hz), c.setRGB(0.75, 0.9, 0.95)); }
    beds.end();
    page.drawing.sheet(DOOR.x, 0.02, DOOR.z, 1.3, 0.02, 0.5, 0x9ab8c0);
    return { draw(dt, feet) {
      view.draw(dt);
      const { held, under } = w.hush, s = Math.sin(hero.facing), k = Math.cos(hero.facing);
      const at = (side: number, on: number, y: number) => ({ x: held!.pos.x + side * k + on * s, y: held!.pos.y + y, z: held!.pos.z - side * s + on * k, curl: 0.7 });
      body.more = held ? { contact: { weight: 1, left: at(0.16, -0.12, 1.12), right: at(-0.04, 0.12, 1.5), lean: 0.4 } } : under ? { mode: 'cower', contact: { weight: 0, stance: { x: feet.x, z: feet.z } } } : {};
    } };
  },
}];
