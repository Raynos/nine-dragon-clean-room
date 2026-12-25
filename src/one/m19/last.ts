// Mission 19, the last wheel (missions/m16-m20.md, M19, part 3 "The choice" and talk D). She stands alone with her hand on it, and her six streets have come in behind
// him. Two replies with a red edge, held for 1.5 s, and nothing starts selected: that is the talk box's own rule (src/talk/talk.ts). Both ways are as the script has
// them and no word more:
//   kill   one cut, and the picture stays on the paper tag. Her hand is still on the wheel: he has to lift it off, and then turn it. Nobody says a word
//   can    he holds one out from her own stack. She asks a price, and walks to the end of the queue. The old woman with the cat moves her can up a foot, and
//          Mrs Fong has to step forward too. He turns the wheel himself
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { ContactPoint, HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { flat } from '../m2/talks';
import { PUBLIC } from '../m4/folk';
import type { Goes } from '../plain';
import { shot, Standing } from '../standing';
import { CAT, HALL_AT, hallOf, KEYS, TAG, TURN } from './hall';
import { stays } from './stays';
import { HALL, VALVES } from './valves';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), X = HALL.wheels[5], WALL = HALL.z0;
/** where everybody is. The queue goes from her stack back towards the door; the end of it is the old woman with the cat */
export const LAST = {
  him: V(8.95, 0.02, -3.25), her: V(X + 0.1, 0, -3.5), /** its first one stands here, and each one after so far behind */ queue: { x: 9.3, z: 1.3, apart: 0.98, n: 9 },
  /** the old woman moves her can up so far (a foot, m) */ foot: 0.3, /** the picture of the board, and of the tag (s) */ board: 2.8, tag: 3.4, /** the cut comes so long after the picture has gone to the tag (s) */ cut: 0.8, /** her hand comes off the wheel, held so long (s) */ lifts: 1.2,
} as const;
const spot = (i: number): { x: number; z: number } => ({ x: LAST.queue.x - i * LAST.queue.apart, z: LAST.queue.z + (i % 2 ? 0.07 : -0.05) }), END = spot(LAST.queue.n - 1), HERS = { x: END.x - LAST.queue.apart, z: LAST.queue.z };
/** her hand on the wheel's rim, as she stands and as she lies under it */
const RIM = (low: boolean): ContactPoint => (low ? { x: X - 0.1, y: HALL.up - 0.4, z: WALL + 0.36, palm: { fingers: [0, 0.75, -0.65], back: [0, 0.65, 0.75] }, curl: 0.75 } : { x: X - 0.3, y: HALL.up + 0.28, z: WALL + 0.38, palm: { fingers: [0.2, 0.3, -0.93], back: [0, 0.93, 0.3] }, curl: 0.7 });

/** a breathing can, as she lets them by the hour */
function cans(n: number): THREE.InstancedMesh { const g = new THREE.LatheGeometry([[0, 0], [0.052, 0], [0.056, 0.01], [0.056, 0.2], [0.045, 0.225], [0.02, 0.235], [0.02, 0.26], [0.034, 0.27], [0.03, 0.3], [0, 0.305]].map(([x, y]) => new THREE.Vector2(x, y)), 18); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardNodeMaterial({ color: 0x8c9a8e, roughness: 0.42, metalness: 0.7 }), n); m.frustumCulled = false; m.name = 'the cans in the queue'; return m; }

/** her six streets, one after the other with a can before them, and the woman at the end with a cat under her arm. There from the first picture on, under the floor */
class Streets implements Extra {
  readonly people: Standing[]; readonly cans = cans(LAST.queue.n + 1); /** how far the last one's can has gone, 0 to 1 */ moved = 0; /** who has the can that he took from the stack */ held: THREE.Object3D | null = null; on = false; private readonly o = new THREE.Object3D();
  constructor(private readonly game: Game) {
    this.people = Array.from({ length: LAST.queue.n }, (_, i) => { const role = i === LAST.queue.n - 1 ? PUBLIC[1]! : PUBLIC[(i * 3 + 2) % PUBLIC.length]!, s = new Standing(game.scene, { ...role, seed: role.seed + 40 * i }, { ...spot(i), facing: PI / 2 }); s.idle = game.camera; s.hide(true); return s; }); game.scene.add(this.cans); game.extras.add(this); this.lays();
  }
  get last(): Standing { return this.people.at(-1)!; }
  comes(): void { if (this.on) return; this.on = true; for (const [i, s] of this.people.entries()) { s.hide(false); const p = spot(i); s.put(p.x, p.z, PI / 2); s.looks = () => (hallOf(this.game).fong.pos); } }
  private lays(): void {
    const { o } = this; for (let i = 0; i < LAST.queue.n; i++) { const p = spot(i); o.position.set(p.x + 0.34 + (i === LAST.queue.n - 1 ? this.moved * LAST.foot : 0), this.on ? 0 : -40, p.z - 0.24); o.rotation.set(0, i, 0); o.updateMatrix(); this.cans.setMatrixAt(i, o.matrix); }
    if (this.held) { this.held.updateWorldMatrix(true, false); o.position.setFromMatrixPosition(this.held.matrixWorld); o.position.y -= 0.13; this.cans.parent?.worldToLocal(o.position); } else o.position.y = -40; o.rotation.set(0, 0, 0); o.updateMatrix(); this.cans.setMatrixAt(LAST.queue.n, o.matrix); this.cans.instanceMatrix.needsUpdate = true;
  }
  tick(dt: number): void { for (const s of this.people) s.tick(dt); }
  draw(dt: number): void {
    const { last } = this; if (this.on) { const s = Math.sin(last.facing), c = Math.cos(last.facing), at = V(last.pos.x + s * 0.2 + c * 0.16, 1.0, last.pos.z + c * 0.2 - s * 0.16); last.st.contact = { weight: 1, left: { x: at.x + s * 0.05, y: at.y - 0.03, z: at.z + c * 0.05, palm: { fingers: [-c * 0.7 + s * 0.6, 0.1, s * 0.7 + c * 0.6], back: [0, -1, 0] }, curl: 0.4 } }; Object.assign(CAT, { x: at.x, y: at.y, z: at.z, turn: last.facing }); }
    for (const s of this.people) s.draw(dt); this.lays();
  }
  stop(): void { for (const s of this.people) s.stop(); this.game.scene.remove(this.cans); CAT.y = -40; }
}
export const streetsOf = stays((game: Game) => new Streets(game));

const still = (game: Game, more: Partial<HeroState>): HeroState => ({ pos: { ...game.hero.pos, y: game.hero.pos.y - M.bodySkin }, facing: game.hero.facing, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: false, action: null, blow: null, clip: null, ...more });
const turnsTo = (game: Game, at: Vec, dt: number): void => { const { hero } = game, to = Math.atan2(at.x - hero.pos.x, at.z - hero.pos.z), off = Math.atan2(Math.sin(to - hero.facing), Math.cos(to - hero.facing)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); };
/** the hall as this part of it begins: five wheels open, the lamps on, and she at the sixth */
function sets(game: Game): { fong: Standing; streets: Streets } {
  const hall = hallOf(game), { fong } = hall, streets = streetsOf(game); hall.lampsOut(false); hall.open = 5; for (let i = 0; i < 5; i++) TURN[i] = 1; TURN[5] = 0; for (const p of hall.works.steam) p.kill(); hall.works.rises(0, VALVES.falls);
  streets.comes(); return { fong, streets };
}
const stands = (fong: Standing): void => { fong.put(LAST.her.x, LAST.her.z, PI); fong.st.contact = { weight: 1, right: RIM(false) }; fong.looks = null; };

/** Talk D. First the board: the keys go off their hooks before she turns round */
export const lastWheel: Beat = ({ game }) => {
  game.put('last'); const { fong, streets } = sets(game), { hero } = game; stands(fong); KEYS.gone = 0; let t = 0, talk: Playing | null = null, line: string | null = null, since = 0, given = false; fong.speaks = () => ['supper', 'hour', 'much', 'after'].includes(game.line ?? '');
  const taker = streets.people[0]!, hook = (): Vec => V(HALL_AT.key.x, HALL_AT.key.y, HALL_AT.key.z + Math.min(5, KEYS.gone) * HALL_AT.key.apart); taker.put(HALL.hx - 0.62, HALL_AT.key.z + 0.6, PI / 2);
  const his = (l: string | null): boolean => l === 'fish' || l === 'dead' || l === 'ticket' || l === 'ask';
  return {
    hands: 'none', skip() { if (talk) talk.skip?.(); else t = LAST.board; }, draw: (dt, k) => talk?.draw?.(dt, k),
    tick(dt) {
      t += dt; since += dt; if (!talk) {
        const gone = Math.min(6, Math.max(0, Math.floor((t - 0.5) / 0.32))); if (gone > KEYS.gone) { KEYS.gone = gone; game.sound('clack', hook()); } taker.st.contact = { weight: Math.min(1, t * 3), right: { ...hook(), curl: 0.6 } };
        if (t < LAST.board) return 'on'; KEYS.gone = 6; taker.st.contact = undefined; const p = spot(0); taker.goes(p.x, p.z, PI / 2); talk = game.talk('m19/the-last-wheel');
      }
      if (game.line !== line) { line = game.line; since = 0; if (line === 'supper') { fong.st.contact = { weight: 1, right: RIM(false) }; fong.looks = () => hero.pos; } if (line === 'much') streets.held = game.him?.sockets.gripL ?? null; }
      // (she takes it after his "Ask them.", and passes him with it)
      if (line === 'after' && !given) { given = true; streets.held = fong.body.sockets.gripR; fong.st.contact = undefined; fong.goes(LAST.him.x + 0.5, LAST.him.z + 1.3, -PI / 2, 0.8); }
      turnsTo(game, fong.pos, dt); return talk.tick(dt);
    },
    body: () => {
      if (line !== 'much' && line !== 'ask') return still(game, { lookAt: { x: fong.pos.x, y: 1.6, z: fong.pos.z } });
      // from the stack at his left hand, and out to her
      const k = line === 'ask' ? 1 : Math.min(1, since / 0.8), e = k * k * (3 - 2 * k), a = HALL_AT.stack, b = V(hero.pos.x + 0.62, 1.22, hero.pos.z - 0.08); return still(game, { lookAt: { x: fong.pos.x, y: 1.6, z: fong.pos.z }, contact: { weight: 1, left: { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z + (b.z - a.z) * e, palm: { fingers: [0.9, 0, -0.43], back: [-0.43, 0, -0.9] }, curl: 0.65 } } });
    },
    lens(): Lens {
      const a = game.camera.aspect, h = hero.pos, f = fong.pos; if (!talk) return shot(V(HALL.hx - 2.3, 1.7, HALL_AT.key.z + 2.3), V(HALL.hx - 0.2, 1.4, HALL_AT.key.z + 0.55), 40, a);
      if (line === 'much') return shot(V(9.7, 1.55, -0.9), V(9.75, 1.25, -3.35), 40, a); if (line === 'after') return shot(V(h.x - 1.1, 1.6, h.z + 3.1), V(h.x + 0.55, 1.3, h.z + 0.7), 42, a);
      // (from behind her one sees the streets that stand there, all of them, over his shoulder)
      if (his(line)) return shot(V(f.x + 0.42, 1.62, f.z - 0.5), V(h.x, 1.42, h.z + 0.32), 46, a); return shot(V(h.x + 0.1, 1.62, h.z + 0.66), V(f.x, 1.5, f.z), 40, a);
    },
    stop() { talk?.stop(); fong.speaks = null; taker.st.contact = undefined; },
  };
};

/** What comes of it, and the sixth wheel. A save made after the choice begins here, the way he chose */
export const sixth: Beat = ({ game, fresh }) => {
  if (fresh) game.put('last'); const { fong, streets } = sets(game), { hero } = game, kills = game.chose('mrs-fong') === 'kill', tag = game.scene.getObjectByName(TAG), at = V(X, 0, WALL + 0.75), low = { x: X - 0.22, z: WALL + 0.62 };
  let t = 0, part: 'after' | 'hand' | 'wheel' | 'open' = 'after', k = 0, freed = false, cut = false, stood = false; KEYS.gone = 6; if (fresh && kills) stands(fong); if (fresh && !kills) { fong.put(LAST.him.x + 0.5, LAST.him.z + 1.3, -PI / 2); fong.st.contact = undefined; streets.held = fong.body.sockets.gripR; } fong.looks = null; if (!kills) fong.goes(5.4, 0.2, -PI / 2, 1.35);
  const to = (p: typeof part): void => { part = p; t = 0; k = 0; freed = false; }, near = (): boolean => flat(hero.pos, at) < VALVES.near + 0.2;
  const lies = (): void => { fong.put(low.x, low.z, 0); fong.st.mode = 'sit'; fong.st.seat = 0.14; fong.st.lookAt = null; fong.looks = () => V(low.x + 0.1, -1.5, low.z + 0.6); fong.st.contact = { weight: 1, right: RIM(true) }; };
  /** he takes hold of something, and it goes as long as he holds on. True: it is done */
  const holds = (secs: number, dt: number): boolean => { const on = game.hand.isHeld('interact') && near(); if (!on) { freed = !game.hand.isHeld('interact'); k = Math.max(0, k - dt * 2); return false; } if (!freed && k === 0) return false; k = Math.min(1, k + dt / secs); return k >= 1; };
  const queues = (dt: number): boolean => {
    if (!stood && !fong.walking) { if (Math.abs(fong.pos.x - HERS.x) > 0.05) fong.goes(HERS.x, fong.pos.x > HERS.x + 0.6 && fong.pos.z < 0.9 ? HERS.z - 1 : HERS.z, PI / 2, 1.35); else if (fong.pos.z < HERS.z - 0.05) fong.goes(HERS.x, HERS.z, PI / 2, 1.1); else { stood = true; t = 0; } }
    if (!stood) return false; const { last } = streets;
    // she looks round; faces the front; and moves her own can up a foot
    last.looks = () => (t < 1.5 ? fong.pos : V(20, 0, last.pos.z)); if (t > 2.1) { if (streets.moved === 0) { game.sound('clack', last.pos); last.goes(END.x + LAST.foot, END.z, PI / 2, 0.6); } streets.moved = Math.min(1, streets.moved + dt / 0.5); } if (t > 3.1 && fong.pos.x < HERS.x + 0.01 && !fong.walking) fong.goes(HERS.x + LAST.foot, HERS.z, PI / 2, 0.6); return t > 4.6;
  };
  const playing: Goes = {
    get hands() { return part === 'hand' || part === 'wheel' ? 'walk' as const : 'none' as const; }, get count() { return part === 'open' ? 'Wheels 6 of 6' : 'Wheels 5 of 6'; }, get to() { return part === 'hand' || part === 'wheel' ? { ...at, y: HALL.up } : null; },
    get prompt() { return (part !== 'hand' && part !== 'wheel') || !near() ? null : { press: 'interact' as const, text: part === 'hand' ? 'Lift her hand off the wheel' : 'Turn the wheel', hold: part === 'hand' ? LAST.lifts : VALVES.hold, far: k }; },
    skip() { if (part === 'after') { t = 99; if (kills) { cut = true; lies(); } else { stood = true; fong.put(HERS.x + LAST.foot, HERS.z, PI / 2); streets.moved = 1; streets.last.put(END.x + LAST.foot, END.z, PI / 2); } } else if (part === 'open') t = 99; },
    tick(dt) {
      t += dt; if (part === 'after') { if (kills) { if (!cut && t > LAST.cut) { cut = true; lies(); game.sound('enemy_swing', fong.pos); } if (t > LAST.tag) to('hand'); } else if (queues(dt)) to('wheel'); }
      else if (part === 'hand') { const done = holds(LAST.lifts, dt); if (fong.st.contact) fong.st.contact.weight = 1 - k; if (done) { fong.st.contact = undefined; game.sound('cloth', at); to('wheel'); } }
      else if (part === 'wheel') { const done = holds(VALVES.hold, dt); TURN[5] = k; if (done) { TURN[5] = 1; hallOf(game).open = 6; game.sound('wall_fall', at); to('open'); } }
      if (tag) tag.rotation.z = 0.05 + (kills && cut && part === 'after' ? 0.22 * Math.exp(-(t - LAST.cut) * 1.6) * Math.sin((t - LAST.cut) * 9) : 0); return part === 'open' && t > 2.2 ? 'done' : 'on';
    },
    lens(): Lens | null {
      const a = game.camera.aspect; if (part !== 'after') return null; if (kills) return shot(V(X + 0.36, HALL.up - 0.5, WALL + 1.12), V(X + 0.3, HALL.up - 0.56, WALL + 0.42), 34, a);
      return stood ? shot(V(END.x + 1.5, 1.5, END.z - 3.3), V(END.x - 0.45, 0.95, END.z), 40, a) : shot(V(6.4, 1.75, -2.7), V(fong.pos.x, 1.2, Math.max(0, fong.pos.z)), 48, a);
    },
    stop() { if (tag) tag.rotation.z = 0.05; },
  };
  return Object.assign(playing, { sixth: () => ({ part, kills }) });
};
