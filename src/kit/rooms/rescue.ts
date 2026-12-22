// K7, the rescues in the falling block (M6, steps 11 and 13): a baby in his arms for two seconds, Mrs Peng from under her
// wardrobe, and a child on each arm to the hatch. What he carries is never hurt; being late costs him.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Place, Solid } from '../../core/place';
import type { Built } from '../../page/ground';
import type { Page } from '../../page/engine';
import type { Carrier } from '../carry';
import { block } from '../grey';
import { K } from '../numbers';
import { KitPad, type Buttons } from '../pad';
import type { LadenBody } from '../people';
import type { Game, Offer, Room } from '../room';
import { Sounds } from '../sounds';
import { Waiters } from '../waiting';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const DOOR = V(2.1, 0, 4), PENG = V(-1.2, 0, -6), OUT = V(0, 0, -12.6), KIDS = [V(-1.1, 0, -21), V(1.1, 0, -21)], HATCH = V(0, 0, -33);
function built(): Built {
  const solids: Solid[] = [block(-3, 3, -1, 0, -24, 12, 'floor'), block(-3, 3, -1, 0, -36, -26.2, 'floor'), block(-3, 3, -5, -4, -26.2, -24, 'fail'),
    block(-3.4, -3, 0, 3.4, -36, 12), block(3, 3.4, 0, 3.4, 5, 12), block(3, 3.4, 0, 3.4, -36, 3), block(-3, 3, 0, 3.4, -36.4, -36)];
  return {
    geo: { solids, anchors: [], updrafts: [], labels: [{ text: 'The hatch', x: 0, y: 2.6, z: -35.9 }], spawn: V(0, 0, 10) },
    stations: [{ id: 'corridor', name: 'Floor 12', at: V(0, 0, 10), facing: Math.PI }],
  };
}

export class Rescue implements Game {
  readonly said: string[] = [];
  ended: Game['ended'] = null;
  /** the baby: 0 the mother has her, 1 he has, 2 she has her back */
  baby = 0; private babyT = 0;
  /** seconds since Mrs Peng was lifted: the wardrobe folds at `FOLD` */
  fold = -1; folded = false;
  /** seconds since each rescue could begin, and how long each took */
  readonly took: Record<string, number> = {};
  private from = 0; private t = 0;
  readonly wait: Waiters;
  private kids = false;
  constructor(_place: Place, readonly hero: Carrier) {
    this.wait = new Waiters([{ person: { id: 'peng', kilos: 61, how: 'front' }, at: PENG, facing: Math.PI / 2 }], [{ at: OUT, r: 2, ids: ['peng'] }, { at: HATCH, r: 2.2, ids: ['lok', 'sister'] }], false);
    this.wait.onSafe = (id) => { this.took[id] = this.t - this.from; if (id === 'peng') { this.kids = true; this.wait.list.push({ person: { id: 'lok', kilos: 27, how: 'arm' }, at: KIDS[0], facing: 0, as: 'cower' }, { person: { id: 'sister', kilos: 18, how: 'arm' }, at: KIDS[1], facing: 0, as: 'cower' }); } };
  }
  get goal(): string { return this.baby < 2 ? 'Get them out' : !this.kids ? 'Get Mrs Peng out from under it' : 'Take them both to the hatch'; }
  private get atDoor(): boolean { return this.baby === 0 && Math.hypot(this.hero.pos.x - DOOR.x, this.hero.pos.z - DOOR.z) < K.liftReach; }
  get offer(): Offer | null { return this.atDoor ? { press: 'interact', text: 'Take the baby' } : this.baby === 2 ? this.wait.offer(this.hero) : null; }
  tick(c: Buttons): void {
    this.t += 1 / 60;
    const h = this.hero;
    if (this.atDoor && c.consume('interact')) { this.baby = 1; this.babyT = 0; h.rooted = true; h.people.push({ id: 'baby', kilos: 4, how: 'front' }); h.facing = Math.PI / 2; }
    if (this.baby === 1) { this.babyT += 1 / 60; if (this.babyT >= 2) { this.baby = 2; h.rooted = false; h.empty(); this.from = this.t; } }
    if (this.baby === 2) {
      this.wait.tick(h, c);
      if (this.fold < 0 && h.people.some((p) => p.id === 'peng')) this.fold = 0;
    }
    if (this.fold >= 0 && !this.folded) {
      this.fold += 1 / 60;
      if (this.fold > FOLD) {
        this.folded = true; Sounds.now?.play('boss_slam', { volume: 1 });
        // the ceiling comes down behind him: whoever is still under it is thrown clear, and it costs him
        if (h.pos.z > -8.6 && h.pos.z < -3) { h.hurt(40); h.teleport(V(0, 0.02, -9.4), Math.PI); this.said.push('It folds on his heels.'); }
      }
    }
    if (this.wait.safe.includes('lok') && this.wait.safe.includes('sister')) this.ended = 'done';
    if (h.pos.y < -2) { h.hurt(25); h.teleport(V(0, 0.02, -22), Math.PI); this.said.push('Up. Both of them. Again.'); if (h.vital.hp < 50) this.ended = 'failed'; }
  }
}
/** the wardrobe stands this long after she has been lifted away (s): a walk is enough, a rest is not */
const FOLD = 2.6;

export const rooms: Room[] = [{
  id: 'rescue', row: 'K7', name: 'Four people out of a falling block', keys: '{interact} takes somebody up and sets them down.', built,
  begin: (place, hero) => new Rescue(place, hero),
  bot: (g, hero, how) => {
    const pad = new KitPad(), f = g as Rescue; let paused = 0;
    return { pad, think(look) {
      const press = () => { pad.move.x = pad.move.y = 0; if (pad.now % 0.5 < 0.02) pad.tap('interact'); };
      if (f.baby === 0) { if (pad.to(hero.pos, DOOR.x - 0.5, DOOR.z, look) < 0.9) press(); return; }
      pad.move.x = pad.move.y = 0;
      if (f.baby === 1 || hero.busy) return;
      if (hero.how === 'front') { if (how === 'slow' && (paused += 1 / 60) < 3) return; if (pad.to(hero.pos, OUT.x, OUT.z, look) < 0.8) press(); return; }
      if (hero.how === 'arms') { const d = pad.to(hero.pos, HATCH.x, HATCH.z, look); if (hero.pos.z < -23.4 && hero.pos.z > -24 && hero.grounded && how !== 'nojump') pad.press('jump'); else if (hero.grounded) pad.release('jump'); if (d < 1.2) press(); return; }
      const next = f.wait.list.filter((w) => !f.wait.safe.includes(w.person.id))[0];
      if (next && pad.to(hero.pos, next.at.x, next.at.z, look) < 1.2) press();
    } };
  },
  view: (g, _hero, page: Page) => {
    const f = g as Rescue, body = page.body as LadenBody, scene = page.drawing.scene;
    const box = (w: number, h: number, d: number, at: Vec, hex: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardNodeMaterial({ color: hex, roughness: 0.8 })); m.position.set(at.x, at.y, at.z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
    const robe = box(1.3, 2, 0.6, V(-2.2, 1, -6), 0x5a3a24), roof = box(6, 0.4, 5.6, V(0, 2.3, -5.8), 0x6d6a64); roof.rotation.z = 0.12;
    page.drawing.sheet(HATCH.x, 0.02, HATCH.z, 1.4, 0.02, 1.4, 0x4a9a70); page.drawing.sheet(OUT.x, 0.02, OUT.z, 1.4, 0.02, 1.4, 0x4a9a70);
    return { draw(dt) {
      const k = f.folded ? Math.min(1, (roof.userData.t = (roof.userData.t ?? 0) + dt) / 0.28) : 0, u = f.fold > 0 && !f.folded ? f.fold / FOLD : 0;
      robe.scale.y = 1 - 0.9 * k * k; robe.position.y = robe.scale.y; robe.rotation.x = 0.05 * u * Math.sin(f.fold * 40);
      roof.position.y = 2.3 - 2.0 * k * k - 0.12 * u; roof.rotation.z = 0.12 + 0.03 * u;
      const out = f.baby === 0 ? 1 : f.baby === 1 ? 0.6 : 0;
      body.stand('mother', V(DOOR.x + 0.2 + out * 0.6, 0, DOOR.z), -Math.PI / 2, dt, 'move', { lookAt: { x: page.feet.x, y: 1.4, z: page.feet.z } });
      for (const w of f.wait.list) body.stand(w.person.id, w.at, w.facing, dt, w.as === 'cower' ? 'cower' : 'move');
    } };
  },
}];
