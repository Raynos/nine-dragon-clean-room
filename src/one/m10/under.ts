// The end of the tenth mission: a man hangs over the casting pit, and Tao waits, whatever is pressed; and, once her cheek is cut, she walks him back under the
// gate with their blades locked, until he slides. The last picture is a lamp that comes rolling in under it.
import { LOCK } from '../../duel/clips';
import * as THREE from 'three/webgpu';
import type { Beat, Extra } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Less } from '../../kit/less';
import { LessBody } from '../../kit/less-body';
import type { HeroBody } from '../../yard/bodies';
import { shot } from '../m2/talks';
import { Standing } from '../standing';
import { burns, HAND, YARD } from './gate';
import { cityOf } from './where';
import { LO } from './lo-view';
import { cheekOf, locks, Stands, works } from './sister';
import type { HeroState } from '../../hero/state';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), ease = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
/** s: when the rope snaps, she has him, she has him up, her sword goes back to her, and it is over; how much of the way to the floor one press takes his point */
export const LIP = { snaps: 0.5, slides: 1.6, holds: 2.6, up: 9, back: 11, over: 17, press: 0.34 } as const;
/** how far his point has sunk after so many presses, 0 to 1 */
export const lowered = (presses: number): number => Math.min(1, presses * LIP.press);
/** the walk back: s from one step to the next, m a step, and what a press of his costs him (m); how low the leaf must hang before he may slide, and where nobody gets under it any more (m) */
export const BACK = { every: 1.15, step: 0.42, press: 0.3, from: V(0, 0, 4.4), line: 1.35, slide: 1.5, least: 0.35 } as const;

/** a sword of hers, lying on the plates */
function lying(hers: Stands): THREE.Object3D { const s = hers.body?.sword, o = s ? new THREE.Mesh(s.geometry, s.material) : new THREE.Group(); o.castShadow = true; o.visible = false; return o; }
/** one of the foundry's men: her helper's build in a leather coat, till The Foundry's own people stand here */
const MAN = { ...LO, seed: 1043, params: { ...LO.params, sex: 0 as const, age: 34, height: 1.72 }, outfit: { ...LO.outfit, coat: { ...LO.outfit.coat!, col: [0.13, 0.075, 0.04] as const }, hair: { col: [0.02, 0.018, 0.016] as const, style: 'short' as const, grey: 0 } } } as unknown as typeof LO;

export const lip: Beat = ({ game }) => {
  const { pit } = YARD, w = works(game), edge = V(pit.x1 + 0.35, 0, 9.4), start = V(0.6, 0, 5.2); w.yard.runs = false; w.yard.pump = null; game.put('lip'); game.hero.facing = Math.atan2(edge.x - game.hero.pos.x, edge.z - game.hero.pos.z);
  const her = new Stands(game, start, 0), man = new Standing(game.scene, MAN, { x: -1.6, y: 0, z: 10.6, facing: -Math.PI / 2 }), sword = lying(her); game.scene.add(sword); const { him } = game, /** (whatever his half sword leaves lies in the city's metres) */ scene = cityOf(game);
  const update = Object.hasOwn(him, 'update') ? him.update : null, had = new Set(scene.children), less = new Less(game.fight); let presses = 0, low = 0; Object.defineProperty(less, 'sunk', { get: () => low * 2 }); new LessBody({ body: him, edge: () => null } as unknown as HeroBody, less, scene); const more = scene.children.filter((o) => !had.has(o));
  const seen: Extra = { draw(dt) { man.draw(dt); }, stop() { /* with the beat */ } }; game.extras.add(seen); let t = 0, stage = 0, said = 0, line: (() => void) | null = null; her.looks = () => man.pos;
  const at = (n: number, when: number): boolean => stage === n && t > when && !!++stage;
  return {
    hands: 'none', skip() { t = 99; }, lens: () => { const e = ease(t / 9); return shot(V(0.9 - 0.3 * e, 1.6, 13 - 0.6 * e), V(edge.x + 0.75, 0.8, edge.z - 0.35), game.camera.aspect < 1 ? 58 : 44); },
    tick(dt) {
      t += dt; if (game.hand.consume('attack') || game.hand.consume('heavy')) { presses++; game.sound('rustle', game.hero.pos); if (lowered(presses) >= 1 && low < 1) game.sound('table_tap', game.hero.pos); } low += (lowered(presses) - low) * Math.min(1, dt * 5);
      if (at(0, LIP.snaps)) { game.sound('grapple_zip', V(-1.6, 1, 10.6)); game.sound('block_fall', man.pos); her.to = edge; her.pace = 4.2; her.bare = true; sword.visible = true; sword.position.set(start.x - 0.4, 0.03, start.z + 0.5); sword.rotation.set(Math.PI / 2, 0, 1.2); game.sound('steel_snap', start); }
      // (he slides on his back, and over the edge as far as his chest)
      if (stage >= 1) { const k = ease((t - LIP.snaps) / (LIP.slides - LIP.snaps)), up = ease((t - LIP.holds - 2) / (LIP.up - LIP.holds - 2)); man.pos.x = -1.6 + (pit.x1 - 0.45 + 1.6) * k + 1.5 * up; man.pos.z = 10.6 + (edge.z - 10.6) * k; man.pos.y = (k < 1 ? -0.75 * k * k : -1.15) * (1 - up); man.facing = Math.PI / 2; }
      if (at(1, LIP.holds)) { her.kneels = true; game.sound('groan', edge); } if (stage === 2 && Math.floor(t / 1.7) > Math.floor((t - dt) / 1.7)) game.sound('rustle', her.pos);
      if (at(2, LIP.up)) { her.kneels = false; game.sound('step_metal', edge); her.looks = () => game.hero.pos; }
      // (his foot is on it, and it goes across the plates to her, its handle first)
      if (at(3, LIP.back)) game.sound('hit_metal', sword.position); if (stage === 4) { const k = ease((t - LIP.back) / 0.9); sword.position.set(start.x - 0.4 + (her.pos.x + 0.4 - start.x) * k, 0.03, start.z + 0.5 + (her.pos.z - 0.35 - start.z - 0.5) * k); sword.rotation.set(Math.PI / 2, 0, 1.2 + 2.4 * k); if (k >= 1 && her.bare && t > LIP.back + 1.5) { her.bare = false; sword.visible = false; } }
      if (said === 0 && t > LIP.back + 1.8) { said = 1; line = game.says('m10/locked.waiting'); } if (said === 1 && t > LIP.back + 4.6) { said = 2; line = game.says('m10/locked.know'); } return t > LIP.over ? 'done' : 'on';
    },
    stop() { line?.(); her.stop(); man.stop(); less.end(); sword.removeFromParent(); for (const o of more) scene.remove(o); game.extras.delete(seen); if (update) him.update = update; else delete (him as { update?: unknown }).update; if (him.sword) him.sword.visible = true; w.yard.runs = true; },
  };
};

/** how far he is pushed, and what is asked of him; numbers alone */
export class Walked {
  t = 0; z: number = BACK.from.z; private next = BACK.every; steps = 0;
  /** `pushed`: he pressed something, and it cost him a step. The step it is now, or 0 */
  tick(dt: number, pushed: boolean): number { this.t += dt; const was = this.z; if (pushed) this.z -= BACK.press; if ((this.next -= dt) <= 0) { this.next = BACK.every; this.z -= BACK.step; this.steps++; } this.z = Math.max(BACK.line, this.z); return was - this.z; }
  /** may he slide: the line is behind him, and the leaf hangs low enough that nobody walks under it */ asks(gap: number): boolean { return this.z < BACK.line + 0.6 && gap < BACK.slide; }
}

export const under: Beat = ({ game, fresh, tries }) => {
  const w = works(game), { yard } = w, walk = new Walked(), her = new Stands(game, V(0, 0, BACK.from.z + LOCK.apart), Math.PI), light = game.scene.getObjectByName(HAND)!, LINES = ['crew', 'clock', 'goods', 'windows'], WHEN = [1.2, 3.6, 6.4, 8.8]; if (fresh || tries) game.put('under'); cheekOf(game, true); Object.assign(yard, { runs: false, pump: null, drum: null, shut: 0, falls: true });
  let said = 0, line: (() => void) | null = null, slid = -1, rung = 0; her.looks = () => (said === 1 || said === 2 ? V(0, 1, -6) : game.hero.pos); burns(game, true); light.rotation.x = 0; light.position.set(1.3, 0.06, 2.6); game.put({ at: V(0, 0, BACK.from.z), facing: 0 });
  let back = 0; const slides = (): void => { slid = 0; her.locked = null; game.sound('slap', game.hero.pos); }, ready = (): boolean => slid < 0 && walk.asks(yard.gap);
  return {
    get hands() { return slid > 1.2 ? 'walk' as const : 'none' as const; }, get prompt() { return ready() ? { text: 'Slide', press: 'dodge' as const } : null; }, skip() { if (slid < 0) { yard.shut = Math.max(yard.shut, 0.75); slides(); } else slid = 99; },
    lens: () => { if (slid < 0) { const e = ease(walk.t / 9); return shot(V(4.6 - 0.8 * e, 1.25, walk.z + 0.9), V(0, 1.15, walk.z + 0.1), 46); } return slid < 1.2 ? shot(V(2.6, 0.45, -3.6), V(0, 0.5, 0.4), 50) : null; },
    /** the blades locked, and back he goes; and then on his back, feet to the gate, till he is through and up again */
    body: () => { const { hero } = game, is = { pos: { ...hero.pos }, facing: 0, grounded: true, armed: true, tied: true }; return (slid < 0 ? { ...is, vel: V(0, 0, back), mode: 'move', ...locks(walk.t, true) } : slid < 1.75 ? { ...is, vel: V(0, 0, 0), mode: 'down', down: { t: slid + 0.25, up: 1.2, way: 'back' } } : null) as HeroState | null; },
    tick(dt) {
      const { hero } = game; if (rung < 3 && walk.t > rung * 1.1) { rung++; game.sound('bell', V(0, 6, 1)); } if (said < 4 && walk.t > WHEN[said]) line = game.says(`m10/backwards.${LINES[said++]}`);
      if (slid < 0) {
        const pushed = (['attack', 'heavy', 'parry'] as const).some((k) => game.hand.consume(k)); if (walk.tick(dt, pushed) > 0.1) game.sound(pushed ? 'parry' : 'step_metal', hero.pos); back = (walk.z - hero.pos.z) / dt; her.locked = -back; her.t = walk.t; hero.teleport(V(0, hero.pos.y, walk.z), 0); her.pos.z = walk.z + LOCK.apart;
        if (ready() && game.hand.consume('dodge')) slides(); return yard.gap < BACK.least ? 'lost' : 'on';
      }
      const from = slid; slid += dt; if (slid < 0.75) { const k = ease(slid / 0.75); hero.teleport(V(0, hero.pos.y, walk.z + (-2.4 - walk.z) * k), 0); } else if (from < 0.75) game.sound('grapple_zip', hero.pos);
      // (he can see her boots; one of them comes up beside the lamp)
      if (slid > 1.4) { yard.falls = yard.gap > 0.16 || slid > 5.2; const k = ease((slid - 2.6) / 2.2); if (from < 2.6 && slid >= 2.6) game.sound('table_tap', light.position); light.position.z = 1.3 - 3.2 * k; light.rotation.x = -k * 38; } return slid > 9 && yard.gap < 0.03 ? 'done' : 'on';
    },
    stop() { line?.(); her.stop(); burns(game, false); yard.falls = false; yard.shut = 0; },
  };
};
