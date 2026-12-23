// Mission 12, back among the wheels: up on the rim of a slow one, the two handwheels of the water gate that have to turn together, and what comes of it.
// Built plainly: of the six shots of C9 the three that belong to this hall are here (the wheel gives, the river comes down, he stands before it).
import * as THREE from 'three/webgpu';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clearWay } from '../../town/clearing';
import { flat, once, shot } from '../m2/talks';
import { LATE } from '../m4/folk';
import { Standing } from '../standing';
import { people } from './captain';
import { GANTRY, RUNS } from './nave';
import { among } from './supper';
import { WALK } from './walkway';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), TAU = Math.PI * 2, LAST = WALK.gaps[2], HUB = V(LAST.at.x + LAST.aside, LAST.at.y + LAST.up, LAST.at.z);
/** where he steps on, rad up the wheel from level; between which two he can step off; and past which it has carried him over */
export const RIM = { on: -0.19, off: [1.4, 1.75], over: 1.85, r: 15.35, high: 0.62 } as const;
/** feet on the rim: on a bucket at first, and on its outer ring at the top */
export const onRim = (a: number): Vec => { const k = Math.max(0, Math.sin(a)), r = RIM.r + RIM.high * k; return V(HUB.x + Math.cos(a) * r, HUB.y + Math.sin(a) * r, HUB.z); };
const wen = once((game: Game) => { const s = new Standing(game.scene, LATE, { x: 0, z: -13, facing: 0 }); s.hide(true); game.extras.add(s); game.light.edge?.on(s.body.group); return s; });
/** before the place is seen: whoever comes later is made here */
export const later = (game: Game): void => { wen(game); };
const empty = (game: Game): ReturnType<typeof people> => { const p = people(game); p.yip.hide(true); p.kit.hide(true); wen(game).hide(true); p.warns.fight = null; RUNS.open = 1; return p; };

export const rim: Beat = ({ game }) => {
  empty(game); game.put('after'); game.light.reset(); RUNS.turns = null; RUNS.water = RUNS.hands = 0; const at = V(WALK.hx - 0.4, 0, LAST.at.z + 0.95), speed = TAU / LAST.arms / LAST.every; let a: number | null = null, done = false;
  const { hero } = game, near = (): boolean => flat(hero.pos, at) < 1.7, back = (): void => { a = null; hero.rooted = false; hero.teleport(at, Math.PI / 2); game.sound('step_wet', at); };
  const off = (): void => { a = null; hero.rooted = false; done = true; game.put('gantry'); game.sound('step_metal', hero.pos); };
  return {
    get hands() { return a === null ? 'walk' as const : 'none' as const; }, to: at, skip: off, use: () => (a === null && !done && near() ? { at: V(WALK.hx + 0.6, 0.9, LAST.at.z), word: 'Step on the rim', press() { a = RIM.on; hero.rooted = true; game.sound('step_metal', at); } } : null),
    get prompt() { return a !== null && a > RIM.off[0] && a < RIM.off[1] ? { press: 'jump' as const, text: 'Step off' } : null; },
    tick(dt) { if (a !== null) { a += speed * dt; hero.teleport(onRim(a), -Math.PI / 2); if (a > RIM.off[0] && a < RIM.off[1] && game.hand.isHeld('jump')) off(); else if (a > RIM.over) back(); } return done ? 'done' : 'on'; },
    draw() { if (a !== null) { const p = hero.pos; clearWay(game.camera.position, { x: p.x, y: p.y + 1, z: p.z }); } },
    // (on the way up from outside the wheel, over the walkway: from inside, its rim lies across him. Near the top from the middle of the nave, where the gantry is seen)
    lens() {
      if (a === null) return null; const p = onRim(a), q = Math.min(1, Math.max(0, (a - 0.75) / 0.45)), k = q * q * (3 - 2 * q), mix = (x: number, y: number): number => x + (y - x) * k, /* (as he steps on, closer to the wheel's own plane: its front pipe goes up between them) */ early = 1 - Math.min(1, Math.max(0, (a - RIM.on) / 0.45));
      return shot(V(mix(p.x + Math.cos(a) * (2.4 + 1.3 * early), 0.3 * p.x - 0.9), p.y + mix(1.7 + Math.sin(a) * 1.6, 1.5), HUB.z + mix(3.1 - 1.6 * early, 1.9)), V(p.x, p.y + 1.1, p.z), 58);
    },
    stop() { hero.rooted = false; clearWay({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); },
  } as Playing;
};
/** They have to turn together, and the iron won't move for one hand: he lays his sword down first */
export const gate: Beat = ({ game, fresh }) => {
  const { yip } = empty(game); if (fresh) game.put('gantry'); game.light.reset(); RUNS.water = RUNS.hands = 0; const { mine, hers, y } = GANTRY, at = V(GANTRY.x + 0.95, y, mine), was = game.armed; yip.hide(false); yip.put(GANTRY.x + 0.95, hers, -Math.PI / 2); yip.pos.y = y; yip.looks = () => game.hero.pos;
  let lies: THREE.Object3D | null = null, k = 0, creak = 0, laid = false; const { him } = game, lay = (): void => {
    laid = true; game.armed = false; game.sound('hit_metal', at); game.hero.teleport(at, -Math.PI / 2); if (him.sword) { lies = him.sword.clone(true); lies.position.set(at.x + 0.35, y + 0.03, at.z + 0.75); lies.rotation.set(0, 0.5, Math.PI / 2); lies.visible = true; game.scene.add(lies); him.sword.visible = false; }
  };
  return {
    get hands() { return laid ? 'none' as const : 'walk' as const; }, to: at, skip() { k = 1; }, use: () => (!laid && flat(game.hero.pos, at) < 1.6 ? { at: V(GANTRY.x, y + 1, mine), word: 'Lay the sword down', press: lay } : null),
    get prompt() { return laid ? { press: 'interact' as const, text: 'Turn it with her', hold: 4, far: k } : null; },
    tick(dt) { if (laid && game.hand.isHeld('interact')) { k = Math.min(1, k + dt / 4); if ((creak -= dt) < 0) { creak = 0.9; game.sound('groan', at); } } RUNS.hands = k; return k >= 1 ? 'done' : 'on'; },
    lens: () => (laid ? shot(V(GANTRY.x + 3.1, y + 1.75, mine - 1.9), V(GANTRY.x + 0.5, y + 1.05, mine + 1.6), 48) : null),
    stop() { lies?.removeFromParent(); if (him.sword) him.sword.visible = true; game.armed = was; yip.looks = null; },
  } as Playing;
};
/** He opens a gate, and a drowned machine runs. The wheels go from their slow walk to a blur */
export const c9: Beat = ({ game }) => {
  empty(game); game.light.reset(); game.put('gantry'); game.hero.teleport(V(GANTRY.x + 0.95, GANTRY.y, GANTRY.mine), -Math.PI / 2); let t = 0, left = false, low = false; const turns = WALK.gaps.map((g) => ({ turn: g.from * (TAU / g.arms) })), slow = TAU / LAST.arms / LAST.every; RUNS.turns = turns; RUNS.hands = 1;
  return {
    hands: 'none', skip() { left = true; }, stop() { if (!low) game.put('after'); RUNS.turns = null; RUNS.water = 1; },
    tick(dt) { t += dt; if (!low && t > 3) { low = true; game.put('after'); game.sound('block_fall', V(GANTRY.x, 10, GANTRY.falls)); game.sound('groan', HUB); } RUNS.water = Math.min(1, Math.max(0, (t - 3) / 0.9)); const k = Math.max(0, t - 3.6) / 7; turns.forEach((w, i) => { w.turn = (w.turn + dt * slow * (1 + 26 * Math.max(0, k - i * 0.12) ** 2)) % TAU; }); return left || t > 15 ? 'done' : 'on'; },
    lens() { const { x, y, mine, falls } = GANTRY; if (t < 3) return shot(V(x + 0.9, y + 1.7, mine + 3.4), V(x - 0.2, y + 0.95, mine), 40); if (t < 9) { const k = (t - 3) / 6; return shot(V(-1.2, 6.5 - 2.5 * k, 13 - 2 * k), V(x + 1, 12 - 5 * k, falls - 6 * k), 62); } const k = (t - 9) / 6; return shot(V(1.4, 21 + 5 * k, 11.5), V(-1.6 * (1 - k), 1, WALK.far + 2.6), 54 + 6 * k); },
  };
};
export const running: Beat = ({ game }) => { empty(game); RUNS.water = 1; game.put('after'); game.light.reset(); const w = wen(game), h = game.hero.pos; w.hide(false); w.put(h.x - 1.1, h.z + 1.35, 2.4); return among(game, 'running', 'wen', { wen: w }); };
