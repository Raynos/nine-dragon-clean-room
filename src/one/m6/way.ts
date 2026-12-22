// Mission 6, everything round the roof and the fall: the red door, the race up the wall with Yun as the clock, the hoist, supper, the wall again, the
// theatre with a child on each arm, and the street. The first ones are as short as they can be for now (index.ts, `plain`).
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { rooms, Theatre } from '../../kit/rooms/seats';
import type { View } from '../../kit/room';
import { bodyOf } from '../../kit/people';
import type { Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';
import { black, talk, waits } from '../plain';
import { BLOCK, HOIST } from './ground';
import { AtWork } from './her';
import { COUNT } from './more';

const near = (a: Vec, b: Vec, r: number, up = 1.6): boolean => Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs(a.y - b.y) < up;
/** somebody who only stands there: one of the kit's bodies, until the finished ones come */
class Stands implements Extra {
  private body: Hero | null = null; private readonly st: HeroState;
  constructor(private readonly game: Game, private readonly who: string, at: { at: Vec; facing: number }) { this.st = { pos: { ...at.at }, facing: at.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false }; game.extras.add(this); }
  draw(dt: number): void { if (!this.body) { this.body = bodyOf(this.who, false); this.game.scene.add(this.body.group); } const p = this.game.hero.pos; this.st.lookAt = near(p, this.st.pos, 9, 4) ? { x: p.x, y: p.y + 1.5, z: p.z } : null; this.body.update(dt, this.st); }
  stop(): void { this.body?.group.removeFromParent(); this.game.extras.delete(this); }
}

/** a talk with whoever has a part in it standing there */
const told = (id: string, from: string, who: readonly (readonly [who: string, mark: string])[]): Beat => (c) => {
  const { game } = c; game.put(from); const all = who.map(([w, m]) => new Stands(game, w, game.marks[m])), t = game.talk(id);
  return { ...t, hands: 'none', tick: (dt) => t.tick(dt), stop() { t.stop(); for (const s of all) s.stop(); } };
};
/** Step 1. He walks up to the door, and Kang has opened before he can knock */
export const door: Beat = (c) => {
  const { game } = c; if (c.fresh) game.put('start'); const at = game.marks.door.at, kang = new Stands(game, 'noodle', game.marks.kang); let t: Playing | null = null;
  return { get hands() { return t ? 'none' as const : 'walk' as const; }, tick(dt) { if (!t) { if (near(game.hero.pos, at, 1.7)) t = game.talk('fist-up'); return 'on'; } return t.tick(dt); }, skip() { t ??= game.talk('fist-up'); }, stop() { t?.stop(); kang.stop(); } };
};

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
export const hisPlay = told('his-play', 'door', [['noodle', 'kang']]), supper = told('supper', 'table', [['noodle', 'kang'], ['yun', 'supper']]);

/** C7: the roof drops, and he slides off it into the room below. Black for now, with her two words */
export const c7: Beat = (c) => { const p = black('Inside. Go.', 3.2)(c) as Playing, { game } = c; game.sound('m6/roof-drops.inside'); game.sound('block_fall', { x: 0, y: 0, z: 0 }); return p; };

// ---------------------------------------------------------------- the way out
/** Step 14. Lok and his sister on his arms, the sword on his back, and the shutter at his knees */
export const out: Beat = ({ game, fresh }) => {
  game.put('start'); game.hero.empty(); const g = new Theatre(game.fight.place, game.hero, 1), was = game.armed, own = new THREE.Group(); let view: View | null = null; game.armed = false; game.scene.add(own);
  return {
    // (his arms are full: the kit's carrying keeps his sword and his hook from him)
    /** the kit's own, for a bot */ theatre: g,
    hands: 'walk', count: String(COUNT.all - COUNT.short), offer: { press: 'dodge', text: 'Slide' },
    tick() { g.tick(); if (g.ended === 'failed') return 'lost'; return g.ended === 'done' ? 'done' : 'on'; },
    draw(dt: number) { view ??= rooms[0].view(g, game.hero, { drawing: { scene: own } } as never); view.draw(dt, game.hero.pos); },
    stop() { game.hero.empty(); game.armed = was; own.removeFromParent(); },
  } as Playing;
};
/** C8: three clicks, and Kang under the lintel. His line is on black for now; the clicks come before it, while the number can still be seen */
const CLICKS = 2.6;
export const c8: Beat = (c) => {
  const p = black("You're late, sir. That's everybody.", 5)(c) as Playing, { game } = c; let t = 0, n = 0, late = false, fell = false;
  return {
    hands: 'none', get count() { return String(COUNT.all - COUNT.short + n); }, get black() { return t > CLICKS ? p.black : undefined; }, skip: () => p.skip?.(), stop: () => p.stop(),
    tick(dt: number) {
      t += dt; if (n < COUNT.short && t > 0.5 + 0.7 * n) { n++; game.sound('table_tap'); } if (t < CLICKS) return 'on';
      if (!late) { late = true; game.sound('m6/kang.late'); } if (!fell && t > CLICKS + 3.6) { fell = true; game.sound('block_fall'); } return p.tick(dt);
    },
  } as Playing;
};
/** Step 15. She stands ten metres off and looks at her left hand. There is nothing to press but talk */
export const hand: Beat = ({ game }) => {
  game.put('start'); const her = game.marks.zhen; let t: Playing | null = null, body: AtWork | null = null, wait = 0;
  return {
    get hands() { return t ? 'none' as const : 'walk' as const; }, tick(dt) { wait += dt; if (t) return t.tick(dt); if (near(game.hero.pos, her.at, 2.6)) t = game.talk('another-hand'); return 'on'; }, use: () => (!t && near(game.hero.pos, her.at, 12) && wait > 1 ? { at: her.at, word: 'Talk', press() { t = game.talk('another-hand'); } } : null),
    draw(dt) { if (!game.zhen) return; if (!body) { game.scene.add(game.zhen.group); body = new AtWork(game.zhen, { pos: her.at, facing: her.facing }); } body.draw(dt); }, stop() { t?.stop(); },
  };
};
export { talk, waits };
