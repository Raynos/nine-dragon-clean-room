// The climb: Yun is the legs, he throws the hook and cuts the washing lines (kit/rooms/climb.ts has the rules). Here are the beats that cut it
// into pieces for the words, and the bodies: him on her back, her on the ledge, the torches and the sheets.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Place } from '../../core/place';
import type { Hero } from '../../hero/hero';
import { GANG } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { TAO } from '../../kit/carry';
import { bodyOf, lendHat, seat, setDown } from '../../kit/people';
import { Pair } from '../../kit/rooms/climb';
import type { Line } from '../../kit/torches';
import { bodyState } from '../../move/body';
import { Standing } from '../standing';
import { once } from './talks';
import { TOWER } from './valley';

/** where each piece begins again, and how high he has to stand for the next (m) */
const FROM = { carried: 'foot', burnt: 'first', fair: 'second', alone: 'ledge' } as const, UP = { carried: 19.5, burnt: 30.5 } as const;
/** So long do the words of each piece take (s): it is not over before, or whoever climbs fast never hears them. Meanwhile he climbs on */
const WORDS = { carried: 17, burnt: 9, fair: 9.5, alone: 3 } as const;

/** She talks as she climbs: at the kit's 3.5 m/s they would be up before she has said a third of it. Still faster than he is (2.2) */
const PACE = { up: 2.5, side: 2.2 };

class Climb implements Extra {
  /** she waves at somebody across the gap: for so long already (s), or not */ waves = -1; /** the guards' torches are drawn: not while one looks at the city */ torch = true; pair!: Pair; readonly yun: Hero = bodyOf('yun'); private reach = 0; private state: HeroState | null = null; private readonly rider: Hero;
  private readonly cones: { c: THREE.Mesh; s: THREE.Mesh }[] = []; private readonly sheets: { l: Line; all: THREE.Mesh[] }[] = []; private readonly guards: Standing[] = []; private readonly group = new THREE.Group();
  constructor(private readonly game: Game) {
    const { him } = game, { group } = this; game.scene.add(this.yun.group, group); this.begins();
    // (the page draws him; so what the seat says about him is kept, and handed to it)
    this.rider = { rig: him.rig, carried: him.carried.bind(him), update: (_dt: number, st: HeroState) => { this.state = st; } } as unknown as Hero;
    const { torches } = this.pair, beam = new THREE.MeshBasicNodeMaterial({ color: 0xffc27a, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), spot = new THREE.MeshBasicNodeMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const t of torches.torches) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(Math.tan(t.half), 0.004, 1, 20, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), beam), s = new THREE.Mesh(new THREE.CircleGeometry(1, 28), spot); group.add(c, s); this.cones.push({ c, s });
      this.guards.push(new Standing(group, GANG.cleaver_boy[0], { x: t.from.x, y: t.from.y - 1.6, z: t.from.z, facing: Math.PI }));
    }
    const cloth = new THREE.MeshStandardNodeMaterial({ color: 0xd8dde0, roughness: 0.9, side: THREE.DoubleSide }), rope = new THREE.MeshStandardNodeMaterial({ color: 0x3a342c });
    for (const l of torches.lines) { const w = l.b.x - l.a.x, r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, 0.03), rope); r.position.set((l.a.x + l.b.x) / 2, l.a.y, l.a.z); group.add(r); this.sheets.push({ l, all: Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 4 - 0.06, 1), cloth); m.castShadow = true; m.position.set(l.a.x + (w / 4) * (i + 0.5), l.a.y, l.a.z); group.add(m); return m; }) }); }
    game.extras.add(this);
  }
  /** how long the words of each piece have had by now (s), however often he fell */ readonly said = { carried: 0, burnt: 0, fair: 0, alone: 0 };
  /** the highest floor he has stood on with her: there he begins again */ private top = 0;
  /** she has let him down on the ledge: whoever is caught after that begins there, without her */ parted = false;
  /** where a piece begins (again) */
  from(id: keyof typeof FROM): string { return id === 'alone' || this.parted ? FROM.alone : this.top > UP.burnt ? FROM.fair : this.top > UP.carried ? FROM.burnt : FROM[id]; }
  stands(): void { const { hero } = this.game; if (hero.grounded && !this.pair.yun) this.top = Math.max(this.top, hero.pos.y); }
  /** from the very foot, with all its words */
  anew(): void { this.top = 0; this.parted = false; for (const k of Object.keys(this.said) as (keyof typeof FROM)[]) this.said[k] = 0; this.begins(); }
  /** on her back again, wherever he stands */
  begins(): void { const { hero } = this.game; hero.empty(); hero.onCarry = null; hero.limp = 0; hero.rooted = false; this.pair = new Pair((this.game as Game & { place: Place }).place, hero); hero.trade = { ...hero.trade, ...PACE }; }
  /** she has let him down already, on the ledge */
  apart(): void { const { hero, marks } = this.game; this.begins(); hero.empty(); hero.trade = TAO; hero.limp = 1; this.pair.yun = { at: { ...marks.ledge.at, x: marks.ledge.at.x + 1.3 }, facing: Math.PI + 0.6 }; }
  draw(dt: number): void {
    const { torches: T, yun } = this.pair, { hero } = this.game;
    for (const { c, s } of this.cones) c.visible = s.visible = this.torch;
    T.torches.forEach((t, i) => { const a = T.aim[i], { c, s } = this.cones[i], d = Math.hypot(a.x - t.from.x, a.y - t.from.y, a.z - t.from.z); c.position.set(t.from.x, t.from.y, t.from.z); c.lookAt(a.x, a.y, a.z); c.scale.setScalar(d); s.position.set(a.x, a.y, a.z + 0.08); s.scale.setScalar(Math.tan(t.half) * d); const g = this.guards[i]; g.facing = Math.atan2(a.x - t.from.x, a.z - t.from.z); if (Math.abs(g.pos.y - hero.pos.y) < 16) g.draw(dt); });
    for (const { l, all } of this.sheets) { const left = T.down.get(l.id), open = left === undefined ? 0.28 : left > 0 ? 1 : 0; all.forEach((m, j) => { const to = l.drop * open; m.scale.y += (to - m.scale.y) * (1 - Math.exp(-(6 + j) * dt)); m.visible = m.scale.y > 0.05; m.position.y = l.a.y - m.scale.y / 2; m.rotation.x = 0.05 * Math.sin(T.t * 1.7 + j); }); }
    if (yun) { lendHat(this.game.him, null); setDown(this.yun, yun.at, yun.facing); const p = hero.pos; this.yun.update(dt, { pos: yun.at, facing: yun.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', load: null, action: this.waves >= 0 && this.waves < 1.6 ? { name: 'beckon', t: this.waves } : null, lookAt: this.waves > -1 ? { x: TOWER.x, y: 40, z: TOWER.z } : { x: p.x, y: p.y + 1.5, z: p.z } } as HeroState); }
  }
  /** her body under him, and how he sits on it */
  carried(dt: number): HeroState | null {
    const { game: { hero, him }, yun, pair } = this; if (pair.yun) return null; const feet = (this.game as Game & { feet: Vec }).feet, wind = { x: 0.6, y: hero.grounded ? 0 : -hero.vel.y * 0.4, z: 0.3 };
    yun.update(dt, { ...bodyState(hero, feet, { wind }), load: hero.pose }); lendHat(him, yun); this.reach += ((hero.zip || (hero.hook && hero.st === 'climb') ? 1 : 0) - this.reach) * (1 - Math.exp(-10 * dt));
    this.state = null; seat(this.rider, yun, 'onBack', hero.facing, dt, this.reach, wind); return this.state && Object.assign(this.state as HeroState, { action: null, clip: null, blow: null });
  }
  /** he gets up from her back where he stands */
  stop(): void { lendHat(this.game.him, null); this.game.scene.remove(this.yun.group, this.group); }
}
export const climbOf = once((game: Game) => new Climb(game));

/** a piece of the wall on her back, or the last one without her */
export const climbs = (id: keyof typeof FROM): Beat => ({ game, fresh }) => {
  const climb = climbOf(game), { hero } = game; if (fresh) { game.put(climb.from(id)); if (id === 'alone' || climb.parted) climb.apart(); else climb.begins(); }
  let far = false, hangs = 0;
  return {
    // (a deadly fall: from the highest ledge again, with Yun and her load, and not where he lies)
    hands: 'walk', fallLoses: true, get offer() { return climb.pair.offer ? { press: 'attack' as const, text: 'Cut the washing line' } : null; },
    // (the first holds end where the next are to the right of them: whoever only pushes up hangs there)
    get prompt() { return hangs > 1.5 ? { press: 'walk' as const, text: 'Climb right' } : null; }, body: (dt) => climb.carried(dt),
    tick(dt) {
      const { pair } = climb; pair.tick(game.hand, game.cam); if (pair.yun) climb.parted = true; if (pair.ended === 'failed') return 'lost';
      climb.stands(); hangs = !pair.yun && hero.st === 'climb' && hero.hold?.id === 'b' && hero.pos.y > hero.hold.y1 - 2.2 ? hangs + dt : 0;
      const told = (climb.said[id] += dt) >= WORDS[id];
      if (id === 'fair') { if (pair.yun) { if (!far) setDown((climb as unknown as { rider: Hero }).rider, hero.pos, hero.facing); far = climb.parted = true; } return far && told ? 'done' : 'on'; }
      if (id === 'alone') return pair.ended === 'done' && told ? 'done' : 'on';
      return told && (pair.yun || (hero.grounded && hero.pos.y > UP[id])) ? 'done' : 'on';
    }, stop() {},
  };
};
