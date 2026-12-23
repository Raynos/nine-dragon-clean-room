// The hands that play the fourth mission by themselves: in the test (m4.test.ts), and on its page for whoever looks or listens (they load this file).
// They walk where the goal says, press the one button there is, and fight as an ordinary player does. No picture is needed, and no test is in here.
import { Bot, Hand, ORDINARY } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { Carrier } from '../../src/kit/carry';
import { M } from '../../src/metrics';
import type { M4Beat } from '../../src/one/m4';
import { STAIR } from '../../src/one/m4/places';
import type { Rain } from '../../src/one/m4/rain';

const DT = M.tick;
/** what they need to see of a game */
export interface Seen { fight: Fight; hero: Carrier; hand: Hand; cam: { yaw: number; pitch: number }; readonly marks: Readonly<Record<string, { at: Vec; facing: number }>> }
/** towards there with the stick; true: he is there */
export function to(g: Seen, at: { x: number; z: number }, near = 0.5): boolean { const p = g.hero.pos, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz), m = g.hand.move; m.x = m.y = 0; if (d < near) return true; g.cam.yaw = Math.atan2(-dx, -dz); m.y = 1; return false; }
export interface Plays { [k: string]: unknown; use?(): { word: string; press(): void } | null; rain?(): Rain | null }

/** Goes, presses and fights; where he goes is what a player sees: the goal of each beat */
export function player(o: { stair?: 'kept' | 'lost'; /** how he presses the one button there is: by the key, or straight away as in the test */ press?(): void } = {}): (beat: M4Beat, g: Seen, p: Plays, t: number) => void {
  let bot: Bot | null = null, of: Seen | null = null, way: Vec[] = [], was = '', wait = 0, listens: Hands | null = null; const rng = new Rng(44);
  return (beat, g, p) => {
    const { hand, hero } = g; if (beat !== was) { was = beat; way = []; hand.move.x = hand.move.y = 0; for (const a of ['jump', 'parry', 'attack'] as const) hand.release(a); if (beat === 'seat') way = [{ x: 0.2, y: 0, z: 0.6 }, { ...g.marks.aisle.at }, { ...g.marks.seat.at }]; if (beat === 'passage') way = [{ x: 9.6, y: 0, z: 1 }, { ...g.marks.grille.at }]; if (beat === 'home') way = [{ x: 0, y: 0, z: 5 }, { ...g.marks.steps.at }]; }
    if ((p as { hands?: string }).hands === 'none') return; const u = p.use?.(); if (u && (wait += DT) > 0.35) { wait = 0; if (o.press) o.press(); else u.press(); if (beat === 'seat') way = [{ ...g.marks.aisle.at }, { x: 0, y: 0, z: 0.8 }]; return; }
    if (beat === 'glide') { to(g, hero.pos.z < -11.8 ? { x: hero.pos.x > 1.6 ? 2 : 2.4, z: hero.pos.x > 1.6 ? 0 : -14.4 } : { x: 0, z: 140 }, 0.3); if (hero.grounded) hand.release('jump'); if (hero.grounded && (hero.pos.z > -1.2 && hero.pos.z < 0 || [37, 71, 105].some((z) => hero.pos.y > 2 && hero.pos.z > z - 0.6 && hero.pos.z < z + 1))) hand.press('jump'); if (!hero.grounded && !hand.isHeld('jump')) hand.press('jump'); return; }
    if (beat === 'rain') { const r = p.rain?.() ?? null; if (r && !r.beaten) (listens ??= ordinary())(g, r, p, rng); else { hand.move.y = 0; hand.release('parry'); } return; }
    if (g.fight.foes.some((f) => f.alive && f.awake && !f.yielded)) {
      if (beat === 'queue' && o.stair === 'kept' && hero.pos.z > STAIR.z - 12 && !g.fight.foes.some((f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < 5)) { to(g, { x: 0, z: STAIR.z - 14 }); return; }
      if (beat === 'queue' && o.stair === 'lost' && hero.pos.z < STAIR.z + 0.6 && !g.fight.foes.some((f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < 2.5)) { to(g, { x: 0, z: STAIR.z + 1.4 }); return; }
      if (of !== g) { of = g; bot = new Bot(g.fight, ORDINARY, `m4 ${beat}`, { ranged: false, hook: false, heavy: true }, hand); } bot!.think(); hand.now -= DT; g.cam.yaw = bot!.look.yaw; g.cam.pitch = bot!.look.pitch; return;
    }
    if (beat === 'queue') { to(g, (p.party as { men: unknown[] }).men.length ? { x: 0, z: 146 } : { x: 0, z: STAIR.z - 4 }); return; }
    if (beat === 'leaves') { to(g, g.marks.out.at); return; }
    if (way.length) { if (to(g, way[0], 0.6)) way.shift(); } else hand.move.x = hand.move.y = 0;
  };
}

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
