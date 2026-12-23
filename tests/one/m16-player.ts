// Who plays mission 16 with the keys, for its tests, for the run through the whole of it (m16-through.test.ts) and for its walk. No test is in here.
import { Bot, type Hand, ORDINARY } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { LEDGE, type Keeper } from '../../src/one/m16/ledge';
import { PERCH } from '../../src/one/m16/ridge';
import type { Siu } from '../../src/one/m16/siu';
import { flat, type Now, plain, walks } from './m10-walks';

type At = { x: number; y: number; z: number };
const looks = (n: Now, at: At): void => { const { hero, cam } = n.g; cam.yaw = Math.atan2(hero.pos.x - at.x, hero.pos.z - at.z); cam.pitch = Math.atan2(at.y - hero.pos.y - 1.5, flat(hero.pos, at)); };
/** Up with the hook to where it stands, then off its edge and down on whoever is below: gives false while he is on the ground and has to come nearer first */
function above(n: Now, top: At, foe: Foe): () => void {
  let next = 0, off = 0; return () => {
    const { hero, hand } = n.g, h = hero.pos; if (h.y > top.y - 0.4 && hero.grounded) { looks(n, { ...foe.pos, y: foe.pos.y + 1 }); hand.move.y = 1; off = n.t; next = 0; return; }
    if (!hero.grounded && off && n.t - off < 1.2) { looks(n, { ...foe.pos, y: foe.pos.y + 1 }); hand.move.y = 1; if (n.t > next && h.y > foe.pos.y + 2) { next = n.t + 0.12; hand.tap('attack'); } return; }
    if (hero.grounded && n.t > next) { looks(n, { ...top, y: top.y + 0.7 }); if (Math.hypot(flat(h, top), top.y - h.y) < 3.6) { hand.move.y = -1; return; } next = n.t + 1.6; hand.tap('grapple'); }
  };
}
/** the hired men where they are, and else on to where he is led */
const fights = (n: Now) => { const { g } = n, bot = new Bot(g.fight, ORDINARY, `m16 ${n.id} ${n.tries}`, { ranged: false, hook: false }, g.hand); return () => { const h = g.hero.pos, foe = g.fight.foes.find((f) => f.alive && !f.gone && !f.yielded && flat(f.pos, h) < 7 && Math.abs(f.pos.y - h.y) < 1.5); if (!foe) { plain(n); return; } g.hand.now -= 1 / 60; bot.think(); g.cam.yaw = bot.look.yaw; g.cam.pitch = bot.look.pitch; }; };
const siu = (n: Now) => {
  const { siu: him, foe } = n.p as unknown as { siu: Siu; foe: Foe }, { hand, hero, fight } = n.g, rng = new Rng(`siu walk ${n.tries}`), seen = new Map<object, boolean>(), up = above(n, PERCH, foe); let next = 0, lied = -9;
  return () => {
    const { act } = foe, t = n.t, h = hero.pos, d = flat(h, foe.pos); if (h.y > PERCH.y - 1.5 && him.last_) { up(); return; } looks(n, { ...foe.pos, y: foe.pos.y + 1 });
    if (act && !act.tell.struck && act.a.does) { if (!seen.has(act)) seen.set(act, rng.chance(0.85)); const left = act.tell.strikeAt - fight.time; if (seen.get(act) && left < 0.2 && left > 0.1 && t > next) { next = t + 0.3; if (act.a.does === 'dodge') hand.move.y = -1; hand.tap(act.a.does as 'parry'); } return; }
    if (t < next || !hero.grounded) { if (him.last_ && him.mood === 'crossed') up(); return; } if (him.last_ && him.mood === 'crossed') { up(); return; }
    if (d > 2) { hand.move.y = 1; return; } if (him.open > 0) { hand.tap('attack'); next = t + 0.3; return; }
    if (him.mood === 'open') { if (lied > 0 && t > lied) { hand.tap('attack'); lied = -9; next = t + 0.5; } else if (lied < 0) { hand.tap('heavy'); lied = t + 0.1; } return; } lied = -9;
  };
};
/** he hacks at her five times, sees that it is no good, and comes from above */
const clash = (n: Now) => { const { her, foe } = n.p as unknown as { her: Keeper; foe: Foe }, { hand } = n.g, top = { x: 2.4, y: LEDGE.pipe.y + LEDGE.pipe.r, z: LEDGE.pipe.z }, up = above(n, top, foe); let next = 0, cuts = 0; return () => { if (her.locked) { plain(n); return; } if (cuts < 5) { if (flat(n.g.hero.pos, foe.pos) > 1.8) walks(n, foe.pos, 1.6); else if (n.t > next) { looks(n, foe.pos); hand.tap('attack'); cuts++; next = n.t + 0.4; } return; } up(); }; };
export const thinks16: Partial<Record<string, (n: Now) => () => void>> = { ridge: fights, siu, clash };
export type { Hand };
