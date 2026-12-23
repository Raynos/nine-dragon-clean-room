// What the sign over a boss says has to be true: whoever does it at any moment between the light and a third of a second later is not hurt by that blow, in the
// middle of a cut of his own too. All blows of the bosses that say what to do against them (`does`, src/foes/data.ts), in their own fights, one after the other.
import { describe, expect, it } from 'vitest';
import type { Cue, Playing } from '../../pages/one/types';
import { Hand, ORDINARY } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import { lukIn, Rice } from '../../src/foes/bosses/luk';
import { Ropes, tsangIn } from '../../src/foes/bosses/tsang';
import type { Act } from '../../src/foes/mind';
import type { Foe } from '../../src/foes/foe';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { HANDS } from '../../src/kit/less';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m4';
import { WuFight } from '../../src/one/m5-wu';
import { ShekFight } from '../../src/one/m8/shek';
import { Rider, Run } from '../../src/rides/run';
import { fights as kangs } from '../one/kang-stair';
import { Bare } from '../one/m4-bare';
import type { Plays } from '../one/m4-player';
import { yard } from './yard';

/** the sign lights so long before the blow (mmo/hud/target.ts); and so long after the light he presses (s), by turns, every second time out of a cut */
const LIGHT = 0.42, AFTER = [0, 0.1, 0.22, 0.35] as const;
interface One { act: Act; n: number; at: number; cuts: boolean; done: boolean; hurt: boolean; since: number; log: string }
/** Gives the right answer to each blow, and keeps the book */
class Answers {
  private readonly count = new Map<string, number>(); readonly wrong: string[] = []; one: One | null = null;
  constructor(private readonly fight: Fight, private readonly foe: () => Foe, private readonly hand: Hand) { fight.on((e) => { if (this.one && ((e.type === 'hurt' && e.tell === this.one.act.tell) || e.type === 'scathed')) this.one.hurt = true; }); }
  times(id: string): number { return this.count.get(id) ?? 0; }
  /** true: his hands are full with it */
  tick(): boolean {
    const { fight, hand } = this, foe = this.foe(), a = foe.act, h = fight.hero;
    if (this.one && (a !== this.one.act || a!.tell.struck) && (this.one.since += M.tick) > 0.25) {
      const { one } = this; this.one = null; hand.release('parry'); if (one.act.tell.struck) { this.count.set(one.act.a.id, one.n); if (one.hurt) this.wrong.push(one.log); }
    }
    if (a && !this.one && !a.tell.struck && a.a.does && !a.a.feint) { const n = this.times(a.a.id) + 1, first = a.tell.strikeAt - fight.time; this.one = { act: a, n, at: Math.min(first, LIGHT) - AFTER[(n - 1) % 4]!, cuts: (n - 1) % 8 > 3, done: false, hurt: false, since: 0, log: '' }; }
    const { one } = this; if (!one) return false; if (one.done) return true;
    const left = one.act.tell.strikeAt - fight.time, does = one.act.a.does!;
    if (one.cuts && left <= one.at + 0.12) { one.cuts = false; hand.tap('attack'); }
    if (left > one.at) return left < LIGHT + 0.15;
    one.done = true; const out = Math.hypot(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z);
    one.log = `${one.act.a.id}: ${does} ${left.toFixed(2)} s before it, ${out.toFixed(1)} m from him${fight.fighter.act ? ', out of a cut' : ''}`;
    if (does === 'hold') hand.press('parry'); else if (does !== 'clear') hand.tap(does); return true;
  }
}
interface Stage { fight: Fight; foe(): Foe; hand: Hand; look: { yaw: number; pitch: number }; tick(): void; far: readonly number[]; /** something else to do first */ busy?(t: number): boolean }
function plays(s: Stage, secs: number, ids: readonly string[], least = 4): void {
  const { fight, hand, look } = s, { hero, fighter } = fight, by = new Answers(fight, s.foe, hand);
  for (let t = 0; t < secs && ids.some((id) => by.times(id) < 8); t += M.tick) {
    hand.now += M.tick; const f = s.foe(), dx = f.pos.x - hero.pos.x, dz = f.pos.z - hero.pos.z, d = Math.hypot(dx, dz); look.yaw = Math.atan2(-dx, -dz); hand.move.x = hand.move.y = 0; fighter.hp = fighter.maxHp;
    if (!by.tick() && !s.busy?.(t)) { const to = s.far[Math.floor(t / 9) % s.far.length]!; if (d > to + 0.3) hand.move.y = 0.9; else if (d < to - 0.4) hand.move.y = -0.6; }
    s.tick();
  }
  expect(by.wrong).toEqual([]); for (const id of ids) expect(by.times(id), id).toBeGreaterThanOrEqual(least);
}
const V = (x: number, z: number) => ({ x, y: 0, z }), LONG = { timeout: 100_000 };

describe('what the sign says is true', () => {
  it('of Tsang', LONG, async () => {
    const Y = 50, r = await yard({ level: 3, seed: 7 }), ropes = new Ropes(r.fight.phys, { x: 0, y: Y, z: -1.2 }); r.fighter.instead = HANDS; const { foe, tsang } = tsangIn(r.fight, 3, { x: 0, y: Y, z: -2.6 }, 0, { ropes }); foe.wake();
    plays({ fight: r.fight, foe: () => foe, hand: r.hand, look: r.look, tick: () => r.fight.tick(r.hand, r.look), far: [1.2], busy: (t) => { const want = t > 110 ? 3 : t > 40 ? 2 : 1; if (tsang.round < want) { tsang.open = 1; foe.hit({ amount: foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }); } return false; } }, 200, ['jab', 'cross', 'body', 'spring', 'rise']);
  });
  it('of Luk', LONG, async () => {
    const Y = 50, r = await yard({ level: 2, seed: 7 }), rice = new Rice(r.fight.phys, { x: 0, y: Y, z: 0 }), { foe, luk } = lukIn(r.fight, 2, { x: 0, y: Y, z: -4 }, 0, { rice }), spent = luk as unknown as { spent: number }; foe.wake();
    plays({ fight: r.fight, foe: () => foe, hand: r.hand, look: r.look, tick: () => r.fight.tick(r.hand, r.look), far: [2.2, 1], busy: (t) => { const want = t > 130 ? 3 : t > 65 ? 2 : 1; if (luk.part < want) { spent.spent = 1; foe.hit({ amount: foe.maxHp / 6, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }); } return false; } }, 260, ['cans', 'hammer', 'hook', 'bare', 'yoke'], 2);
  });
  it('of Shek', LONG, async () => {
    const place = { id: 'shek', level: 8, yard: () => ({ solids: [block(-9, 9, -1, 0, -10, 10, 'floor'), block(-9, -8.4, 0, 3, -10, 10), block(8.4, 9, 0, 3, -10, 10), block(-9, 9, 0, 3, -10, -9.4), block(-9, 9, 0, 3, 9.4, 10)], spawn: { x: 0, y: 0, z: 5 }, facing: Math.PI }) } as unknown as Bout;
    const s = await open(place, 7), hand = new Hand(), look = { yaw: 0, pitch: 0 }, w = new ShekFight(s.fight, { at: V(0, -2), trough: V(0, -7.4), pipe: V(2.2, -8.6), spots: [V(-6, 5), V(6, 5), V(-6.5, -3), V(6.5, -3)] }); let next = 0;
    // (the strap round his sword, met with the blade up, is the right answer: then he turns with it. And if it is gone he fetches it)
    plays({ fight: s.fight, foe: () => w.foe, hand, look, tick: () => { s.fight.tick(hand, look); w.tick(); w.foe.hp = w.foe.maxHp; }, far: [3.8, 1.4], busy: (t) => {
      if (w.wound) { expect(w.wound.met).toBe(true); if (t > next) { hand.tap('heavy'); next = t + 0.3; } return true; }
      const l = w.less.lies; if (!l) return false; const p = s.hero.pos, x = l.x - p.x, z = l.z - p.z, d = Math.hypot(x, z) || 1, c = Math.cos(look.yaw), q = Math.sin(look.yaw); hand.move.x = (c * x - q * z) / d; hand.move.y = (-q * x - c * z) / d; return true;
    } }, 240, ['low', 'high', 'shoulder'], 3);
  });
  it('of Foreman Wu', LONG, async () => {
    const hall = { id: 'wu', level: 5, yard: () => ({ solids: [block(-6, 6, -1, 0, -54, -10, 'floor'), block(-6, -4.4, 0, 4, -54, -14), block(4.4, 6, 0, 4, -54, -14), block(-6, 6, 0, 4, -54.4, -54), block(-6, 6, 0, 4, -14.4, -14)], spawn: V(0, -17), facing: Math.PI }) } as unknown as Bout;
    const s = await open(hall, 7), hand = new Hand(), look = { yaw: 0, pitch: 0 }, w = new WuFight(s.fight, {});
    plays({ fight: s.fight, foe: () => w.foe, hand, look, tick: () => { s.fight.tick(hand, look); w.tick(); }, far: [3.9] }, 200, ['thrust']);
  });
  it('of Madam Rain, seen and unseen', LONG, async () => {
    for (const [stage, id] of [[0, 'slash'], [1, 'slash'], [2, 'long']] as const) {
      const g = await Bare.open('hall'), p = (await mission.starts.rain!({ game: g, place: g, fresh: true, tries: 0, other: () => null } as unknown as Cue)) as unknown as Plays & Playing; for (let i = 0; i < 60; i++) { g.tick(p as never); p.tick(M.tick); }
      const r = p.rain!()!; plays({ fight: g.fight, foe: () => r.f, hand: g.hand, look: g.cam as never, tick: () => { g.tick(p as never); p.tick(M.tick); r.f.hp = Math.round(r.f.maxHp * [1, 0.6, 0.3][stage]!); r.listens = 0; }, far: [2.2] }, 110, [id], 3); p.stop();
    }
  });
  it('of Kang', LONG, async () => {
    for (const from of [0, 2]) {
      let was = false, n = from, first = 0, since = 0, stopped = 0; const r = await kangs((s) => {
        const { hand } = s, comes = s.left < 9; if (comes && !was) { first = Math.min(s.left, LIGHT); n++; } if (!comes && was) { stopped++; since = s.t; } was = comes;
        if (comes) { if (s.left <= first - AFTER[(n - 1) % 4]!) hand.press('parry'); return; } if (s.t - since > 0.3) hand.release('parry');
        if (!s.breathes && Math.abs(s.d - 2.2) > 0.2) hand.move.y = Math.sign(s.d - 2.2) * 0.6;
      }, { cap: 60, tries: 1 }); expect(r.hurts).toBe(0); expect(r.throws).toBe(0); expect(stopped).toBeGreaterThanOrEqual(4);
    }
  });
  it('of the Rail King', LONG, async () => {
    const run = await Run.open({ line: { crossings: 3, power: true }, against: 'blade', level: 2, seed: 'answers' }), rider = new Rider(run, ORDINARY, 'answers'), by = new Answers(run.fight, () => run.king!, rider.hand); rider.forgets = 0; run.onTurn = (y) => { rider.look.yaw += y; };
    // (the rider ducks the beams and stays on the roof by himself; at the King's blade his hands are taken from him)
    while (run.time < 200 && !run.arrived && (by.times('slash') < 8 || by.times('backhand') < 4)) {
      const k = run.king!, { hand } = rider; run.fight.fighter.hp = run.fight.fighter.maxHp; if (k.hp < k.maxHp * 0.5) k.hp = k.maxHp;
      rider.think(); if (k.act && !k.act.tell.struck) { for (const b of ['dodge', 'parry', 'jump', 'attack', 'heavy'] as const) { hand.release(b); hand.consume(b, 9); } hand.move.x = hand.move.y = 0; } by.tick(); run.tick(hand, rider.look);
    }
    expect(by.wrong).toEqual([]); expect(by.times('slash')).toBeGreaterThanOrEqual(4); expect(by.times('backhand')).toBeGreaterThanOrEqual(2);
  });
});
