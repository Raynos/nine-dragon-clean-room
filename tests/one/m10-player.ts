// Those who play mission 10 with the keys, for its tests and for the run through the whole of it (m10-through.test.ts): Master Lo's guest, and Tao at the gate
// before Zhen. No test is in here.
import { Bot, type Hand, ORDINARY } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import type { Action } from '../../src/core/input';
import { Rng } from '../../src/core/rng';
import type { OneOnOne } from '../../src/duel/one';
import type { OneHand } from '../../src/duel/zhen';
import type { Foe } from '../../src/foes/foe';
import { HOT } from '../../src/one/m10/hot';
import type { LoFight } from '../../src/one/m10/lo';
import type { Works, Yard } from '../../src/one/m10/works';
import { flat, type Now, walks } from './m10-walks';

/** what he sees and holds: the fight, his own hands and where he looks */
export interface Hands { rng: Rng; hand: Hand; hero: { readonly pos: Vec }; look: { yaw: number; pitch: number }; fight: Fight; readonly t: number }
export interface Plays extends Hands { w: LoFight }

export function to(b: Hands, x: number, z: number, near = 0.2): boolean {
  const p = b.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(b.look.yaw), s = Math.sin(b.look.yaw), m = b.hand.move; m.x = m.y = 0; if (d < near) return true;
  m.x = (c * dx - s * dz) / d; m.y = (-s * dx - c * dz) / d; return false;
}
/** `heeds`: so many blows he sees coming; `late`: s until he acts on what he sees; `reads`: so many bright blades he strikes at; `wraps`: so many of those he has turned aside he takes; `brave`: so many of her light ones he goes into */
export interface Who { heeds: number; late: number; reads: number; wraps: number; brave: number; only?: Action; stands?: boolean }
export function player(b: Plays, o: Who): () => void {
  const { rng, w, hand, hero } = b, seen = new Map<object, { how: 'miss' | 'parry' | 'dodge' | 'heavy'; at: number }>(); let next = 0, bare = -1, met = -1, does = false, was = 0, reads = false, blades = -1, begun = 0;
  return () => {
    const { mind, foe } = w, { act } = foe, p = hero.pos, f = foe.pos, d = Math.hypot(p.x - f.x, p.z - f.z), { iron } = mind.look; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
    if (o.only) { if (!o.stands) to(b, f.x, f.z, 1.3); if (b.t > next) { hand.tap(o.only); next = b.t + 0.25; } return; }
    if (act && !act.tell.struck) {
      let q = seen.get(act); if (!q) { const id = act.a.id; seen.set(act, (q = { how: id === 'flick' && d < 2.8 && rng.next() < o.brave ? 'heavy' : rng.next() > o.heeds ? 'miss' : id === 'push' ? 'dodge' : 'parry', at: rng.range(0.08, 0.2) })); }
      const left = act.tell.strikeAt - b.fight.time;
      if (q.how === 'heavy' && left < 0.3) { hand.tap('heavy'); q.how = 'miss'; return; }
      if ((q.how === 'parry' || q.how === 'dodge') && left < q.at) { if (q.how === 'dodge') hand.move.x = 1; hand.tap(q.how); q.how = 'miss'; return; }
    }
    if (w.kept > was) { was = w.kept; met = b.t; does = rng.next() < o.wraps; }
    if (met >= 0) { if (b.t - met > o.late * 0.5) { if (does) hand.tap('heavy'); met = -1; } return; }
    if (w.plates.some((q) => q.soles('tao') > 0.35)) { const x = p.x > 2 ? -1 : 1; to(b, p.x + x * 2, p.z, 0); return; }
    bare = mind.bare ? (bare < 0 ? b.t : bare) : -1;
    if (bare >= 0 && b.t - bare > o.late) { to(b, f.x, f.z, 1.4); if (d < 2.1 && b.t > next) { hand.tap('attack'); next = b.t + 0.3; } return; }
    if (iron === 'soft' && w.stage === 1 && mind.does === 'fights') {
      const n = w.folded + w.dulled; if (n !== blades) { blades = n; reads = rng.next() < o.reads; begun = b.t + o.late + 0.6; }
      if (reads && b.t > begun) { to(b, f.x, f.z, 1.9); if (d < 2.8 && b.t > next && !act) { hand.tap('heavy'); next = b.t + 1; } return; }
    }
    if (d < 2) to(b, 2 * p.x - f.x, 2 * p.z - f.z, 0); else if (d > (w.stage === 3 ? 2.4 : 3.2)) to(b, f.x, f.z, 2.2);
  };
}
/** as good as three kinds of people */
export const WHO = { knows: { heeds: 0.95, late: 0.15, reads: 1, wraps: 1, brave: 0.7 }, new: { heeds: 0.65, late: 0.4, reads: 0.6, wraps: 0.5, brave: 0.35 }, clumsy: { heeds: 0.42, late: 0.6, reads: 0.4, wraps: 0.35, brave: 0.3 } } as const satisfies Record<string, Who>;

/** Tao before Zhen: he turns what he sees a blow away, steps out of the long one's line, and hits her when her sword is no longer there. In the first part
 *  that is only by way of what moves: he goes along behind it, and comes out on her left */
export function sister(b: Hands, o: { foe: Foe; her: OneHand; yard: Yard; part: 'wall' | 'comes' | 'last'; offer(): boolean }): () => void {
  const { hand, hero, look, fight } = b, { foe, her, yard, part } = o; let pressed: object | null = null, side = 0, next = 0; const by = goes(yard);
  return () => {
    const p = hero.pos, f = foe.pos, act = foe.act, d = flat(p, f); look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0; if ((side -= 1 / 60) > 0) hand.move.x = 1;
    if (act && !act.tell.struck && d < 4.5) { const left = act.tell.strikeAt - fight.time; /* (the Break: into her cut, with the heavy one already on its way up) */ if (part === 'last' && act.a.id !== 'long') { if (o.offer() && left < 0.26 && pressed !== act.tell) { pressed = act.tell; hand.tap('heavy'); } return; } if (pressed !== act.tell && left <= 0.17) { pressed = act.tell; if (act.a.id === 'long') { hand.move.x = 1; side = 0.25; hand.tap('dodge'); } else hand.tap('parry'); } if (left < 0.35) return; }
    const cuts = (): void => { if (b.t > next) { hand.tap('attack'); next = b.t + 0.3; } };
    if (part === 'last') { if (d > 2.2) hand.move.y = 1; return; }
    if (part === 'comes') { if (her.guard.held) { if (d > 1.7) hand.move.y = 1; else cuts(); } else if (d > 3.6) hand.move.y = 1; return; }
    const open = !her.guard.covers(foe.facing, Math.atan2(p.x - f.x, p.z - f.z)), way = by(p, f); if (d < 2.1 && open) { cuts(); if (d > 1.5) hand.move.y = 1; return; }
    if (way) { to(b, way.x, way.z, 0.1); if (way.runs) hand.press('sprint'); else if (hand.isHeld('sprint')) hand.release('sprint'); }
  };
}
/** Where he goes: behind the drum by its far end, and from there to her left; and once the drum has rolled off, along behind the next pump, and round its tail */
const ROUND = [{ x: 1.4, z: 8 }, { x: 3.1, z: 7.3 }, { x: 5.2, z: 6.8 }, { x: 5.2, z: 5 }] as const;
function goes(yard: Yard): (p: Vec, her: Vec) => { x: number; z: number; runs: boolean } | null {
  let n = 0; return (p, her) => {
    if (yard.pump !== null && yard.pump - 3.5 < 9 && yard.pump + 3.5 > -1.5) { const tail = yard.pump + 3.5; return tail > 0.25 ? { x: 1.95, z: yard.pump - 3.5 > 1 ? 2.9 : -0.2, runs: false } : { x: her.x - 0.4, z: her.z - 1.4, runs: true }; }
    if (yard.drum !== null && !yard.rolls) { while (n < ROUND.length && flat(p, ROUND[n]) < 0.3) n++; return n < ROUND.length ? { ...ROUND[n], runs: false } : { x: her.x + 1.4, z: her.z - 0.3, runs: true }; }
    n = 0; return { x: 1.95, z: 5, runs: false };
  };
}

const his = (n: Now): Hands => ({ rng: new Rng(20 + n.tries), hand: n.g.hand, hero: n.g.hero, look: n.g.cam, fight: n.g.fight, get t() { return n.t; } });
/** the torch men first; then ladle by ladle, a jump from the middle of each */
const floor = (n: Now) => {
  const { g } = n, { hero, hand, cam, fight } = g, bot = new Bot(fight, ORDINARY, `m10 floor ${n.tries}`, { ranged: false, hook: false }, hand), over = [{ x: -1.4, y: 0, z: HOT.trench[1] + 0.9 }, ...HOT.ladles, { x: -0.9, y: 0, z: HOT.trench[0] - 0.8 }]; let next = 0, held = 0;
  return () => {
    const h = hero.pos, foe = fight.foes.find((f) => f.alive && !f.gone && !f.yielded && flat(f.pos, h) < 7 && Math.sign(f.pos.z - 6) === Math.sign(h.z - 6)); if (hand.isHeld('jump') && (held += 1 / 60) > 0.2) hand.release('jump');
    if (foe && !foe.awake) { next = 0; walks(n, foe.pos); return; }
    if (foe && hero.grounded && (h.z > HOT.trench[1] || h.z < HOT.trench[0])) { hand.now -= 1 / 60; bot.think(); cam.yaw = bot.look.yaw; cam.pitch = bot.look.pitch; next = 0; return; }
    if (h.z < HOT.trench[0]) { const use = n.p.use?.(); if (use) use.press(); else walks(n, HOT.door); return; }
    if (h.z > HOT.trench[1] + 0.3 && next > 1 && hero.grounded) next = 0; const a = over[next]; if (!a) return; if (flat(h, a) < 0.35 && hero.grounded) { next++; return; }
    cam.yaw = Math.atan2(h.x - a.x, h.z - a.z); hand.move.y = Math.min(1, flat(h, a) / 0.6); if (next > 0 && hero.grounded && flat(h, a) > 1.4 && !hand.isHeld('jump')) { const from = over[next - 1]; if (flat(h, from) > 0.35) { hand.press('jump'); held = 0; } }
  };
};
const zhen = (part: 'wall' | 'comes' | 'last') => (n: Now) => { const { one, works } = n.p as unknown as { one: OneOnOne; works: Works }; return sister(his(n), { foe: one.foe, her: one.her, yard: works.yard, part, offer: () => !!n.p.prompt }); };
/** his own hands for each beat that asks for more than walking and pressing */
export const thinks10: Partial<Record<string, (n: Now) => () => void>> = {
    floor, lo: (n) => { const { lo } = n.p as unknown as { lo: LoFight }, own = player(Object.assign(his(n), { w: lo }) as never, WHO.knows); return () => { if (n.p.hands !== 'none') own(); }; }, wall: zhen('wall'), comes: zhen('comes'), cheek: zhen('last'),
    lip: (n) => () => { if (n.t - n.pressed > 1.5) { n.pressed = n.t; n.g.hand.tap('attack'); } },
};
