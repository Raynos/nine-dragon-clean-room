// Mission 6, everything round the roof and the fall: the red door, the race up the wall with Yun as the clock, the hoist, supper, the wall again, the
// theatre with a child on each arm, and the street. The first ones are as short as they can be for now (index.ts, `plain`).
import * as THREE from 'three/webgpu';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import { survivors } from './after';
import type { Vec } from '../../core/hook';
import { rooms, Theatre } from '../../kit/rooms/seats';
import type { View } from '../../kit/room';
import { black, talk, waits } from '../plain';
import { BLOCK, HOIST } from './ground';
import { AtWork } from './her';
import { COUNT } from './more';
import { children, shutter, STEEL } from './shutter';
import { Stands, tells, told, type Told } from './talks';

const near = (a: Vec, b: Vec, r: number, up = 1.6): boolean => Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs(a.y - b.y) < up;
/** Step 1. He walks up to the door, and Kang has opened before he can knock */
export const door: Beat = (c) => {
  const { game } = c; if (c.fresh) game.put('start'); const at = game.marks.door.at, kang = new Stands(game, 'kang', game.marks.kang); let t: Playing | null = null;
  const opens = (): Playing => (t ??= tells(game, FIST, [kang]));
  return { get hands() { return t ? 'none' as const : 'walk' as const; }, tick(dt) { if (!t) { if (near(game.hero.pos, at, 1.7)) opens(); return 'on'; } return t.tick(dt); }, skip() { opens().skip?.(); }, draw: (dt, k) => t?.draw?.(dt, k), lens: (dt) => t?.lens?.(dt) ?? null, body: (dt) => t?.body?.(dt) ?? null, stop() { t?.stop(); kang.stop(); } };
};
/** the first line over Kang's shoulder, with the evening behind the one who wanted to knock */
const FIST: Told = { id: 'fist-up', who: [['kang', 'kang']] };

/** up the outside of the block. `race`: Yun is on the stair, and whoever is slower pays ten coins; it goes on either way */
export const RACE = { yun: 75 } as const;
const UP: readonly (readonly [floor: number, cue: string])[] = [[7, 'floor-7'], [9, 'floor-9'], [12, 'floor-12']];
const climbs = (o: { from: string; race?: boolean }): Beat => ({ game, fresh }) => {
  if (fresh || game.hero.pos.y > BLOCK.down + 3) game.put(o.from); const said = new Set<string>(), yun = o.race ? new Stands(game, 'yun', game.marks.yun) : null; let t = 0;
  const cue = (c: string): void => { if (o.race && !said.has(c)) { said.add(c); game.cue(c); } };
  return {
    hands: 'walk', offer: { press: 'grapple', text: 'Hook' },
    tick(dt) {
      t += dt; const p = game.hero.pos; for (const [f, c] of UP) if (p.y > BLOCK.down + (f - 1) * BLOCK.floor) cue(c); if (yun && t > 4) yun.stop();
      if (p.y < -0.4 || !game.hero.grounded || p.z > BLOCK.front) return 'on'; cue('roof-edge'); return 'done';
    }, stop() { yun?.stop(); },
  };
};
export const race = climbs({ from: 'foot', race: true }), wall = climbs({ from: 'table' });

/** Step 3. On to it, and the brake off */
export const hoist: Beat = ({ game, fresh }) => {
  if (fresh) game.put('edge'); let go = false; const at = { x: HOIST.x, y: 0.12, z: HOIST.z };
  return { hands: 'walk', offer: { press: 'interact', text: 'Let the brake off' }, tick: () => (go ? 'done' : 'on'), use: () => (near(game.hero.pos, at, 1.5) ? { at, word: 'Let the brake off', press() { go = true; game.sound('lever', at); game.cue('platform'); } } : null), stop() {} };
};
/** the show's last two lines, through the wood, one after the other */
const after = (...all: Beat[]): Beat => (c) => {
  // (each of them is there at once: nothing is loaded for it)
  let i = 0, on = all[0](c) as Playing;
  return {
    hands: 'none', get black() { return on.black; }, skip() { i = all.length; }, stop() { on.stop(); },
    tick(dt) { if (i >= all.length) return 'done'; if (on.tick(dt) !== 'done') return 'on'; on.stop(); if (++i >= all.length) return 'done'; on = all[i]({ ...c, fresh: false }) as Playing; return 'on'; },
  };
};
export const lastScene = after(black('Who is it?'), black('Su Wan.'));
/** Four bowls on the table. When Kang has said that he stood about, they begin to creep across it */
const bowls = (): Told['line'] => { let how = ''; return (game, line) => { const now = how === 'creeps' || line === 'stood' || line === 'warm' ? 'creeps' : 'out'; if (now !== how) { how = now; game.show('supper', now); } }; };
export const hisPlay = told('door', () => ({ id: 'his-play', who: [['kang', 'kang']], cuts: { play: { eye: 'house-eye', at: 'house-at', up: [1.5, 1.7], fov: 46 } } }));
export const supper = told('table', () => ({ id: 'supper', who: [['kang', 'kang'], ['yun', 'supper'], ['fei', 'fei']], sits: ['tao', 'yun', 'fei'], round: 'middle', cuts: { paid: { eye: 'supper-eye', at: 'middle', up: [1.65, 0.95], fov: 44 }, warm: { eye: 'bowls-eye', at: 'bowls-at', up: [1.62, 0.84], fov: 46 } }, line: bowls() }));

/** C7: the roof drops, and he slides off it into the room below. Black for now, with her two words */
export const c7: Beat = (c) => { const p = black('Inside. Go.', 3.2)(c) as Playing, { game } = c; game.sound('m6/roof-drops.inside'); game.sound('block_fall', { x: 0, y: 0, z: 0 }); return p; };

// ---------------------------------------------------------------- the way out
/** Step 14. Lok and his sister on his arms, the sword on his back, and the shutter at his knees */
export const out: Beat = ({ game, fresh }) => {
  shutter.open = STEEL.knees; void children(game); game.put('start'); game.hero.empty(); const g = new Theatre(game.fight.place, game.hero, 1), was = game.armed, own = new THREE.Group(); let view: View | null = null; game.armed = false; game.scene.add(own);
  return {
    // (his arms are full: the kit's carrying keeps his sword and his hook from him)
    /** the kit's own, for a bot */ theatre: g,
    hands: 'walk', count: String(COUNT.all - COUNT.short), offer: { press: 'dodge', text: 'Slide' },
    tick() { g.tick(); if (g.ended === 'failed') return 'lost'; return g.ended === 'done' ? 'done' : 'on'; },
    draw(dt: number) { view ??= rooms[0].view(g, game.hero, { drawing: { scene: own } } as never); view.draw(dt, game.hero.pos); },
    stop() { game.hero.empty(); game.armed = was; own.removeFromParent(); },
  } as Playing;
};
/** Step 15. She stands ten metres off and looks at her left hand. There is nothing to press but talk */
export const hand: Beat = ({ game }) => {
  game.put('start'); const over = survivors(game); const her = game.marks.zhen; let t: Playing | null = null, body: AtWork | null = null, wait = 0, up = false;
  const opens = (): void => { t ??= tells(game, { id: 'another-hand', who: [['zhen', 'zhen']], /* (she doesn't turn round to him: her face is seen from her other side, unless he stands there) */ ...(near(game.hero.pos, game.marks['zhen-eye'].at, 1) ? {} : { cuts: { know: { eye: 'zhen-eye', at: 'zhen', up: [1.42, 1.38], fov: 36 } } }) }, []); };
  return {
    get hands() { return t ? 'none' as const : 'walk' as const; }, tick(dt) { up = true; wait += dt; if (t) return t.tick(dt); if (near(game.hero.pos, her.at, 2.6)) opens(); return 'on'; }, use: () => (!t && near(game.hero.pos, her.at, 12) && wait > 1 ? { at: her.at, word: 'Talk', press() { opens(); } } : null),
    draw(dt) { if (!game.zhen || !up) return; if (!body) { game.scene.add(game.zhen.group); body = new AtWork(game.zhen, { pos: her.at, facing: her.facing }); } body.draw(dt); }, lens: (dt) => t?.lens?.(dt) ?? null, body: (dt) => t?.body?.(dt) ?? null, stop() { t?.stop(); over(); },
  };
};
export { talk, waits };
