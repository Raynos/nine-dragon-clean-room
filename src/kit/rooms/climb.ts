// K7, up a cliff on somebody's back (M2, step 1): Yun is the legs, Tao throws the hook and cuts the washing lines. Near the
// top she lets him down, and he does the last wall by himself, on a bad leg.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import type { Place } from '../../core/place';
import type { Look } from '../../actors/mover';
import type { Built } from '../../page/ground';
import type { Page } from '../../page/engine';
import { type Carrier, TAO, YUN } from '../carry';
import { Crowd, type One } from '../crowd';
import { block } from '../grey';
import { K } from '../numbers';
import { KitPad, type Buttons } from '../pad';
import type { LadenBody } from '../people';
import type { Game, Offer, Room } from '../room';
import { Sounds } from '../sounds';
import { type Line, Torches } from '../torches';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
// the wall goes back a step at 20 m and at 31 m; the top is at 40 m, and the last wall 6 m more
const LINES: Line[] = [{ id: 'one', a: V(-3.2, 13.6, 2.2), b: V(3.4, 13.6, 2.2), drop: 4.2 }, { id: 'two', a: V(-4, 39.4, -4.2), b: V(4, 39.4, -4.2), drop: 4.6 }];
function built(): Built {
  const solids: Solid[] = [block(-14, 14, -1, 0, -10, 10, 'floor'), block(-14, 14, 0, 20, -10, 0), block(-14, 14, 20, 31, -10, -3), block(-14, 14, 31, 40, -10, -6), block(-14, 14, 40, 46, -14, -9),
    // the walkways the guards are on, across the gap
    block(-14, 14, 7.6, 8, 15, 17, 'floor'), block(-14, 14, 33.6, 34, 13, 15, 'floor')];
  // balconies: shade from below, and something to look at
  for (const [x, y] of [[-8, 5], [8, 7], [-9, 12], [-8, 17], [10, 14]] as const) solids.push(block(x - 1.8, x + 1.8, y, y + 0.18, 0, 1.3), block(x - 1.8, x + 1.8, y, y + 1, 1.22, 1.3));
  return {
    geo: { solids, anchors: [{ id: 'his', x: 2, y: 31.2, z: -2.9, land: { x: 2, y: 31, z: -4 } }], updrafts: [], labels: [{ text: 'Hers', x: 1, y: 7.3, z: 0.1 }, { text: 'His, with the hook', x: 2, y: 26, z: -2.9 }, { text: 'The last wall, alone', x: 0, y: 45, z: -8.9 }], spawn: V(0, 0, 4) },
    catches: { holds: [
      { id: 'a', x: 0, z: 0, nx: 0, nz: 1, half: 1.6, y0: 0, y1: 6.4 }, { id: 'b', x: 1, z: 0, nx: 0, nz: 1, half: 1.8, y0: 8.4, y1: 15 }, { id: 'c', x: 6.6, z: 0, nx: 0, nz: 1, half: 1.5, y0: 11.5, y1: 20 },
      { id: 'd', x: 0, z: -6, nx: 0, nz: 1, half: 2.4, y0: 31, y1: 40 }, { id: 'e', x: 0, z: -9, nx: 0, nz: 1, half: 1.6, y0: 40.6, y1: 46 }] },
    stations: [{ id: 'foot', name: 'The foot of the wall', at: V(0, 0, 3), facing: Math.PI }],
  };
}

export class Pair implements Game {
  readonly said: string[] = ['You throw the hook. I\'ll be the legs.'];
  readonly torches: Torches;
  readonly shot = { rise: 0.5, tilt: 0.14, boom: 1.35, side: 0 };
  ended: Game['ended'] = null;
  seen = 0;
  /** she has let him down: where she stands */
  yun: { at: Vec; facing: number } | null = null;
  private letting = 0; private crawl = 0;
  /** her last sure hold: she goes back to it when a bolt comes */
  private last: Vec;
  constructor(place: Place, readonly hero: Carrier) {
    this.torches = new Torches(place, [
      { id: 'low', from: V(3, 9.6, 16), over: [V(0, 9.5, 0), V(1.5, 12.5, 0), V(5.5, 13.5, 0), V(1.5, 12, 0)], round: 9, half: 0.125, far: 40 },
      { id: 'high', from: V(-3, 35.6, 14), over: [V(-1.5, 34, -6), V(1, 37, -6), V(0.5, 35, -6)], round: 7.5, half: 0.12, far: 40 },
    ], LINES);
    hero.trade = YUN; hero.take({ id: 'tao', kilos: 73, how: 'back' }, true); this.last = { ...hero.pos };
    const heard = hero.onCarry;
    hero.onCarry = (e) => { heard?.(e); if (e.type === 'leapt') Sounds.now?.play('jump', { volume: 0.5, pitch: 0.8 }); };
    this.torches.onSeen = (t) => {
      this.seen++; this.said.push('There! On the wall!');
      Sounds.now?.play('land_heavy', { volume: 0.8, pitch: 1.6 });
      // it hits the wall beside him and cuts him. She has them down a body's length before the next
      hero.hurt(K.boltHurt); void t;
      if (hero.st === 'climb' && hero.hold) hero.teleportHold(Math.max(hero.hold.y0 + 0.1, hero.pos.y - 2.2));
      if (this.seen >= 5) this.ended = 'failed';
    };
  }
  get goal(): string { return this.yun ? 'The last wall, alone' : 'Climb to the station'; }
  get offer(): Offer | null {
    if (this.yun) return null;
    const l = this.torches.near(this.mid);
    return l ? { press: 'attack', text: 'Cut the washing line' } : null;
  }
  private get mid(): Vec { const p = this.hero.pos; return V(p.x, p.y + 1.2, p.z); }
  tick(c: Buttons, _look: Look): void {
    const h = this.hero;
    if (!this.yun) {
      this.torches.tick(this.mid);
      const l = this.torches.near(this.mid);
      if (l && c.consume('attack')) { this.torches.cut(l); Sounds.now?.play('jian_swing', { volume: 0.7 }); Sounds.now?.play('land', { volume: 0.6, pitch: 0.6 }); }
      if (h.grounded && h.pos.y > 39.5 && h.st === 'move') {
        h.rooted = true; this.letting += 1 / 60;
        if (this.letting > 0.6) { h.empty(); h.rooted = false; h.trade = TAO; h.limp = 1; const f = h.facing; this.yun = { at: { ...h.pos }, facing: f + 0.6 }; const x = h.pos.x + (h.pos.x > 0 ? -1.1 : 1.1); h.teleport(V(x, h.pos.y + 0.02, h.pos.z), f); this.said.push('Hold on to something. There.'); }
      }
    } else if (h.grounded && h.pos.y > 45.5) this.ended = 'done';
    void this.crawl; void this.last;
    if (h.dead) this.ended = 'failed';
  }
}

export const rooms: Room[] = [{
  id: 'climb', row: 'K7', name: 'Up the wall on Yun\'s back', legs: 'yun', keys: 'Forward climbs. {grapple} throws the hook where she cannot reach. A click cuts a washing line.', built,
  begin: (place, hero) => new Pair(place, hero),
  bot: (g, hero, how) => {
    const pad = new KitPad(), f = g as Pair; let hooked = 0;
    return { pad, think(look) {
      look.pitch = -0.05;
      const p = hero.pos, y = p.y;
      pad.move.x = pad.move.y = 0;
      if (hero.leap || hero.busy) return;
      const go = (x: number, up: number) => { pad.world(x, -up, look); };
      const care = how !== 'blind';
      // wait below the light, and cut a line before going into it
      const line = f.torches.near({ x: p.x, y: y + 1.2, z: p.z });
      if (care && !f.yun && line) pad.tap('attack');
      if (f.yun) return go(Math.sign(0 - p.x) * Math.min(1, Math.abs(p.x)), 1);
      if (hero.st === 'climb') {
        const id = hero.hold?.id;
        if (id === 'a') return go(0, 1);
        if (id === 'b') return y < 11.8 ? go(0, 1) : go(1, 0);
        return go(0, 1);
      }
      if (y > 19 && y < 30 && hero.grounded) { look.yaw = 0; look.pitch = 0.75; const d = pad.to(p, 2, -1.2, look); if (d < 0.5) { pad.move.x = pad.move.y = 0; if (hero.hook && pad.now - hooked > 1) { hooked = pad.now; pad.tap('grapple'); } } return; }
      if (y > 30 && y < 32 && hero.grounded) { look.yaw = 0; if (Math.abs(p.x) > 0.6) { pad.to(p, 0, -4.4, look); return; } }
      go(0, 1);
    } };
  },
  view: (g, hero, page: Page) => {
    const f = g as Pair, body = page.body as LadenBody, scene = page.drawing.scene, crowd = new Crowd('torch'), T = f.torches;
    scene.add(crowd.group);
    const beam = new THREE.MeshBasicNodeMaterial({ color: 0xffc27a, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), spot = new THREE.MeshBasicNodeMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending });
    const cones = T.torches.map((t) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(Math.tan(t.half), 0.004, 1, 20, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), beam), s = new THREE.Mesh(new THREE.CircleGeometry(1, 28), spot); scene.add(c, s); return { c, s }; });
    const cloth = new THREE.MeshStandardNodeMaterial({ color: 0xd8dde0, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.5, depthWrite: false }), rope = new THREE.MeshStandardNodeMaterial({ color: 0x3a342c });
    const sheets = LINES.map((l) => { const w = l.b.x - l.a.x, r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, 0.03), rope); r.position.set((l.a.x + l.b.x) / 2, l.a.y, l.a.z); scene.add(r); return Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 4 - 0.06, 1), cloth); m.castShadow = true; m.position.set(l.a.x + (w / 4) * (i + 0.5), l.a.y, l.a.z); scene.add(m); return m; }); });
    const guards: One[] = T.torches.map((t) => ({ x: t.from.x, y: t.from.y - 1.6, z: t.from.z, facing: Math.PI, stance: 'ready' }));
    void hero;
    return { draw(dt) {
      T.torches.forEach((t, i) => {
        const a = T.aim[i], { c, s } = cones[i], d = Math.hypot(a.x - t.from.x, a.y - t.from.y, a.z - t.from.z);
        c.position.set(t.from.x, t.from.y, t.from.z); c.lookAt(a.x, a.y, a.z); c.scale.setScalar(d); s.position.set(a.x, a.y, a.z + 0.08); s.scale.setScalar(Math.tan(t.half) * d);
        guards[i].facing = Math.atan2(a.x - t.from.x, a.z - t.from.z);
      });
      crowd.draw(guards, dt);
      LINES.forEach((l, i) => { const left = T.down.get(l.id), open = left === undefined ? 0.28 : left > 0 ? 1 : 0; sheets[i].forEach((m, j) => { const to = l.drop * open; m.scale.y += (to - m.scale.y) * (1 - Math.exp(-(6 + j) * dt)); m.visible = m.scale.y > 0.05; m.position.y = l.a.y - m.scale.y / 2; m.rotation.x = 0.05 * Math.sin(T.t * 1.7 + j); }); });
      body.walk(f.yun ? 'tao' : 'yun');
      if (f.yun) body.stand('yun', f.yun.at, f.yun.facing, dt, 'move', { lookAt: { x: page.feet.x, y: page.feet.y + 1.5, z: page.feet.z } });
    } };
  },
}];
