// The hands that fight Madam Rain (src/one/m4/rain.ts) as an ordinary player does, and those that know only one button: for the tests that measure her, and for whoever plays
// mission 4 in the running page (m4-hands.ts). No picture is needed, and no test is in here.
import type { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import type { Rng } from '../../src/core/rng';
import type { Carrier } from '../../src/kit/carry';
import { M } from '../../src/metrics';
import type { Rain } from '../../src/one/m4/rain';

const DT = M.tick;
/** what they need to see of a game */
export interface Seen { fight: Fight; hero: Carrier; hand: Hand; cam: { yaw: number; pitch: number }; readonly marks: Readonly<Record<string, { at: Vec; facing: number }>> }
/** towards there with the stick; true: he is there */
export function to(g: Seen, at: { x: number; z: number }, near = 0.5): boolean { const p = g.hero.pos, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz), m = g.hand.move; m.x = m.y = 0; if (d < near) return true; g.cam.yaw = Math.atan2(-dx, -dz); m.y = 1; return false; }
export interface Plays { [k: string]: unknown; use?(): { word: string; press(): void } | null; rain?(): Rain | null }

// ---------------------------------------------------------------- Madam Rain by herself
export type Hands = (g: Seen, r: Rain, p: Plays, rng: Rng) => void;
/** looks where the ring began or where a blow is told, holds the blade up when he hears one coming, and cuts once when she is near: late, and not always */
export function ordinary(): Hands {
  let since = 0, lastCut = -9, holds = 0; const seen = new Map<object, { how: 'miss' | 'parry' | 'hold'; at: number }>();
  return (g, r, _p, rng) => {
    const { fight, hand, hero } = g, f = r.f, dx = f.pos.x - hero.pos.x, dz = f.pos.z - hero.pos.z, d = Math.hypot(dx, dz), act = f.act; since += DT; hand.move.x = hand.move.y = 0; const face = (): void => { g.cam.yaw = Math.atan2(-dx, -dz); };
    if (act && !act.tell.struck) {
      let q = seen.get(act); const left = act.tell.strikeAt - fight.time; if (!q) seen.set(act, (q = { how: rng.next() < 0.25 ? 'miss' : r.stage > 0 ? 'hold' : 'parry', at: rng.range(0.06, 0.26) }));
      if (q.how === 'parry' && left < q.at) { hand.tap('parry'); q.how = 'miss'; } if (q.how === 'hold') hand.press('parry'); return;
    }
    if (r.open > 0) { hand.release('parry'); face(); if (d > 1.7) hand.move.y = 1; if (since - lastCut > 0.42) { hand.tap('attack'); lastCut = since; } return; }
    // (in the later stages he stands with his blade up most of the time, as he has been told)
    if (r.stage > 0) { holds += DT; if (holds % 9 < 7) { hand.press('parry'); return; } hand.release('parry'); }
    if (r.gone <= 0 && d < 2.3 && since - lastCut > 1.3 && rng.next() < 0.02) { hand.release('parry'); face(); hand.tap('attack'); lastCut = since; }
  };
}
export const masher: Hands = (g, r) => { const { hero, hand } = g, dx = r.f.pos.x - hero.pos.x, dz = r.f.pos.z - hero.pos.z; g.cam.yaw = Math.atan2(-dx, -dz); hand.move.x = 0; hand.move.y = Math.hypot(dx, dz) > 1.6 ? 1 : 0; if (Math.round(g.fight.time * 60) % 13 === 0) hand.tap('attack'); };
