// Mission 12, back among the wheels: up on the rim of a slow one, the two handwheels of the water gate that have to turn together, and what comes of it.
// Of the six shots of C9 the four that belong to the nave are here: the wheel gives, the river comes down, the pumps start, he stands before it. The light and the
// dial are the hall's (supper.ts, `light`), so they come after the shot from high up and not round it.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clearWay } from '../../town/clearing';
import type { Contact, HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { flat, shot } from '../m2/talks';
import { people } from './captain';
import { RUNS } from '../../districts/first-station-wheels/runs';
import { city, faces, GANTRY, PUMPS, WALK } from '../../districts/first-station-wheels/where';

/** all numbers here are the wheels' hall's own metres (where.ts); `V` says where that is in the city */
const V = (x: number, y: number, z: number): Vec => city({ x, y, z }), TAU = Math.PI * 2, LAST = WALK.gaps[2]!, HUB: Vec = { x: LAST.at.x + LAST.aside, y: LAST.at.y + LAST.up, z: LAST.at.z };
/** where he steps on, rad up the wheel from level; between which two he can step off; and past which it has carried him over */
export const RIM = { on: -0.19, off: [1.4, 1.75], over: 1.85, r: 15.35, high: 0.62 } as const;
/** feet on the rim: on a bucket at first, and on its outer ring at the top */
const rimAt = (a: number): Vec => { const k = Math.max(0, Math.sin(a)), r = RIM.r + RIM.high * k; return { x: HUB.x + Math.cos(a) * r, y: HUB.y + Math.sin(a) * r, z: HUB.z }; };
export const onRim = (a: number): Vec => city(rimAt(a));
const empty = (game: Game): ReturnType<typeof people> => { const p = people(game); p.yip.hide(true); p.kit.hide(true); p.yip.st.contact = undefined; RUNS.pumps = 0; RUNS.warns.fill(0); RUNS.open = 1; return p; };

export const rim: Beat = ({ game }) => {
  empty(game); game.put('after'); game.light.reset(); RUNS.turns = null; RUNS.water = RUNS.hands = 0; const at = V(WALK.hx - 0.4, 0, LAST.at.z + 0.95), speed = TAU / LAST.arms / LAST.every; let a: number | null = null, done = false;
  const { hero } = game, near = (): boolean => flat(hero.pos, at) < 1.7, back = (): void => { a = null; hero.rooted = false; hero.teleport(at, faces(Math.PI / 2)); game.sound('step_wet', at); };
  const off = (): void => { a = null; hero.rooted = false; done = true; game.put('gantry'); game.sound('step_metal', hero.pos); };
  return {
    get hands() { return a === null ? 'walk' as const : 'none' as const; }, to: at, skip: off, use: () => (a === null && !done && near() ? { at: V(WALK.hx + 0.6, 0.9, LAST.at.z), word: 'Step on the rim', press() { a = RIM.on; hero.rooted = true; game.sound('step_metal', at); } } : null),
    get prompt() { return a !== null && a > RIM.off[0] && a < RIM.off[1] ? { press: 'jump' as const, text: 'Step off' } : null; },
    tick(dt) { if (a !== null) { a += speed * dt; hero.teleport(onRim(a), faces(-Math.PI / 2)); if (a > RIM.off[0] && a < RIM.off[1] && game.hand.isHeld('jump')) off(); else if (a > RIM.over) back(); } return done ? 'done' : 'on'; },
    draw() { if (a !== null) { const p = hero.pos; clearWay(game.camera.position, { x: p.x, y: p.y + 1, z: p.z }); } },
    // (on the way up from outside the wheel and in its own plane, so that its pipes stand to the left and right of him and not across him. Near the top from the middle of the nave, where the gantry is seen)
    lens() {
      if (a === null) return null; const p = rimAt(a), q = Math.min(1, Math.max(0, (a - 0.75) / 0.45)), k = q * q * (3 - 2 * q), mix = (x: number, y: number): number => x + (y - x) * k;
      return shot(V(mix(p.x + Math.cos(a) * 4.2, 0.3 * p.x - 0.9), p.y + mix(1.25 + Math.max(0, Math.sin(a)) * 3, 1.5), HUB.z + mix(0, 1.9)), V(p.x, p.y + 1.0, p.z), 58);
    },
    stop() { hero.rooted = false; clearWay({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); },
  } as Playing;
};
/** Both hands on the rim of a handwheel that is `k` round, for whoever stands on the grating beside it, looking at it: they go with the iron for a hand's breadth, and take hold again */
export const grips = (z: number, k: number): Contact => {
  const q = (k * 6) % 1, a = 0.45 - 0.9 * (q < 0.8 ? q / 0.8 : (1 - q) / 0.2), r = 0.41, x = GANTRY.x + 0.36, y = GANTRY.y + 1.05, c = Math.cos(a) * r, s = Math.sin(a) * r;
  return { weight: 1, left: { ...V(x, y + s, z + c), curl: 0.85 }, right: { ...V(x, y - s, z - c), curl: 0.85 } };
};
/** a step nearer than where he lays the sword down: his arms are not long enough from there */
const HOLDS_AT = 0.86, holds = (game: Game, k: number): HeroState => { const p = game.hero.pos; return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: faces(-Math.PI / 2), vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, action: null, clip: null, blow: null, lookAt: V(GANTRY.x + 0.3, GANTRY.y + 1.05, GANTRY.mine), contact: grips(GANTRY.mine, k) } as HeroState; };
/** his sword on the grating, at his feet. What it gives back puts it away */
function lays(game: Game): () => void {
  const { sword } = game.him; if (!sword) return () => undefined; const lies = sword.clone(true); /* (a clone's userData is dead JSON, and the blade reads its numbers there: without this it lies there black) */ const own: THREE.Object3D[] = []; sword.traverse((o) => own.push(o)); let n = 0; lies.traverse((o) => { o.userData = { ...own[n++]!.userData }; }); const on = V(GANTRY.x + 1.15, GANTRY.y + 0.03, GANTRY.mine + 0.7); lies.position.set(on.x, on.y, on.z); lies.rotation.set(0, faces(0.5), Math.PI / 2); lies.visible = true; game.scene.add(lies); sword.visible = false; return () => { lies.removeFromParent(); sword.visible = true; };
}
/** They have to turn together, and the iron won't move for one hand: he lays his sword down first */
export const gate: Beat = ({ game, fresh }) => {
  const { yip } = empty(game); if (fresh) game.put('gantry'); game.light.reset(); RUNS.water = RUNS.hands = 0; const { mine, hers, y } = GANTRY, at = V(GANTRY.x + HOLDS_AT, y, mine), was = game.armed; yip.hide(false); const by = V(GANTRY.x + HOLDS_AT, y, hers); yip.put(by.x, by.z, faces(-Math.PI / 2)); yip.pos.y = by.y; yip.looks = () => game.hero.pos;
  let up: (() => void) | null = null, k = 0, creak = 0, laid = false; const lay = (): void => { laid = true; game.armed = false; game.sound('hit_metal', at); game.hero.teleport(at, faces(-Math.PI / 2)); up = lays(game); };
  return {
    get hands() { return laid ? 'none' as const : 'walk' as const; }, to: at, skip() { k = 1; }, use: () => (!laid && flat(game.hero.pos, at) < 1.6 ? { at: V(GANTRY.x, y + 1, mine), word: 'Lay the sword down', press: lay } : null),
    get prompt() { return laid ? { press: 'interact' as const, text: 'Turn it with her', hold: 4, far: k } : null; },
    tick(dt) { if (laid && game.hand.isHeld('interact')) { k = Math.min(1, k + dt / 4); if ((creak -= dt) < 0) { creak = 0.9; game.sound('groan', at); } } RUNS.hands = k; if (laid) yip.st.contact = grips(hers, k); return k >= 1 ? 'done' : 'on'; }, body: () => (laid ? holds(game, k) : null),
    /* (she stands 25 m on, at the other wheel. Upright neither of them was in it: there it looks past his shoulder along the grating to her) */ lens: () => (laid ? game.camera.aspect < 1 ? shot(V(GANTRY.x + 1.5, y + 1.95, mine - 1.8), V(GANTRY.x + 0.98, y + 1.55, mine + 1.2), 66) : shot(V(GANTRY.x + 3.1, y + 1.75, mine - 1.9), V(GANTRY.x + 0.5, y + 1.05, mine + 1.6), 48) : null),
    stop() { up?.(); game.armed = was; yip.looks = null; yip.st.contact = undefined; },
  } as Playing;
};
/** He opens a gate, and a drowned machine runs: four shots of the six. The wheels go from their slow walk to a blur. When each begins (s), and when it is over */
export const C9 = { falls: 3, pumps: 7, high: 10, over: 13.5 } as const;
export const c9: Beat = ({ game }) => {
  empty(game); game.light.reset(); game.put('gantry'); game.hero.teleport(V(GANTRY.x + HOLDS_AT, GANTRY.y, GANTRY.mine), faces(-Math.PI / 2)); let up: (() => void) | null = lays(game), t = 0, left = false; const turns = WALK.gaps.map((g) => ({ turn: g.from * (TAU / g.arms) })), slow = TAU / LAST.arms / LAST.every; RUNS.turns = turns; RUNS.hands = 1;
  const heard = new Set<string>(), at = (when: number, id: string, where: Vec): void => { const key = id + when; if (t < when || heard.has(key)) return; heard.add(key); game.sound(id, where); }, down = (): void => { if (!up) return; up(); up = null; game.put('after'); };
  return {
    hands: 'none', skip() { left = true; }, stop() { down(); RUNS.turns = null; RUNS.water = 1; RUNS.pumps = 0; }, body: () => (t < C9.falls ? holds(game, 1 + 0.12 * Math.min(1, t / 2)) : null),
    tick(dt) {
      t += dt; RUNS.hands = 1 + 0.12 * Math.min(1, t / 2); at(0.2, 'groan', V(GANTRY.x, GANTRY.y, GANTRY.mine)); at(C9.falls, 'block_fall', V(GANTRY.x, 10, GANTRY.falls)); at(C9.falls, 'groan', city(HUB)); at(C9.pumps, 'lever', V(PUMPS.x, 1, PUMPS.from)); at(C9.pumps + 0.7, 'groan', V(PUMPS.x, 1, 0)); if (t > C9.falls) down();
      RUNS.water = Math.min(1, Math.max(0, (t - C9.falls) / 0.9)); const cough = t - C9.pumps; RUNS.pumps = cough < 0 ? 0 : cough < 0.35 ? 1 : cough < 0.7 ? 0.15 : Math.min(1, (cough - 0.4) / 0.6);
      const k = Math.max(0, t - C9.falls - 0.6) / 7; turns.forEach((w, i) => { w.turn = (w.turn + dt * slow * (1 + 26 * Math.max(0, k - i * 0.12) ** 2)) % TAU; }); return left || t > C9.over ? 'done' : 'on';
    },
    lens() {
      const { x, y, mine, falls } = GANTRY; if (t < C9.falls) return shot(V(x + 0.55, y + 1.62, mine + 1.55), V(x + 0.45, y + 0.86, mine + 0.05), 44);
      if (t < C9.pumps) { // (from between the first two wheels, through its arms at the curtain; then from over it along all three)
        const k = t - C9.falls; return k < 2 ? shot(V(-19 + 0.4 * k, 4.6, 0.6), V(x, 13 - 3.5 * k, falls), 64) : shot(V(-7.6, 16.8 - 0.5 * (k - 2), 13.7), V(-13, 1.5, -7), 66); }
      if (t < C9.high) { const k = (t - C9.pumps) / 3; return shot(V(PUMPS.x - 1.5, 1.25, PUMPS.from + 2.6 - 0.5 * k), V(PUMPS.x - 0.1, 0.75, PUMPS.from - 3), 50); }
      const k = (t - C9.high) / 3.5; return shot(V(1.4, 21 + 3 * k, 11.5), V(-1.6 * (1 - k), 1, WALK.far + 2.6), 54 + 4 * k);
    },
  } as Playing;
};
