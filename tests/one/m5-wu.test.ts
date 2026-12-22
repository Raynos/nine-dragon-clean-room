// Foreman Wu's fight (src/one/m5-wu.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { HALL, WU, WuFight, type WuEvent } from '../../src/one/m5-wu';

const hall = { id: 'wu', level: 5, yard: () => ({ solids: [block(-6, 6, -1, 0, -54, -10, 'floor'), block(-6, -4.4, 0, 4, -54, -14), block(4.4, 6, 0, 4, -54, -14), block(-6, 6, 0, 4, -54.4, -54), block(-6, 6, 0, 4, -14.4, -14)], spawn: { x: 0, y: 0, z: -17 }, facing: Math.PI }) } as unknown as Bout;
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0) {
  const s = await open(hall, seed), said: string[] = [], told: { e: WuEvent; t: number }[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const wu = new WuFight(s.fight, { tries, cue: (c) => said.push(c) }).on((e) => told.push({ e, t }));
  const hits: string[] = []; wu.hazards.onCue((c) => { if (c.what === 'hit') hits.push(`${t.toFixed(0)}s z${s.hero.pos.z.toFixed(1)} front ${wu.frontZ} row ${c.at.z}${wu.moving ? ' moving' : ''} hp ${Math.round(s.fight.fighter.hp)}`); });
  return { ...s, wu, said, told, hits, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); wu.tick(); t += M.tick; } };
}
/** the stick, towards there; true: he is there */
function to(b: Fight, x: number, z: number, near = 0.18): boolean {
  const p = b.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(b.look.yaw), s = Math.sin(b.look.yaw), m = b.hand.move; m.x = m.y = 0; if (d < near) return true;
  m.x = (c * dx - s * dz) / d; m.y = (-s * dx - c * dz) / d; return false;
}
/** An ordinary player: sees a thing 0.3 s late, misses one blow in four, turns some aside and steps out of the way of the rest, and does not always stand quite right */
function ordinary(b: Fight, o: { heeds?: number; late?: number } = {}): () => void {
  const { rng, wu, hand, hero } = b, heeds = o.heeds ?? 0.75, late = o.late ?? 0.3, seen = new Map<object, { how: 'miss' | 'parry' | 'dodge'; at: number }>(); let since = -1, side = 1, next = 0, spot = 1.15;
  return () => {
    const act = wu.foe.act, p = hero.pos; b.look.yaw = Math.atan2(p.x - wu.aims.x, p.z - wu.aims.z); hand.move.x = hand.move.y = 0;
    since = wu.open ? (since < 0 ? b.t : since) : -1; const line = wu.frontZ + spot;
    if (act && !act.tell.struck) {
      let q = seen.get(act); if (!q) seen.set(act, (q = { how: rng.next() > heeds ? 'miss' : rng.next() < 0.35 ? 'parry' : 'dodge', at: rng.range(0.1, 0.24) })); const left = act.tell.strikeAt - b.fight.time;
      if (q.how !== 'miss' && left < q.at) { if (q.how === 'parry') { hand.tap('parry' as Action); q.how = 'miss'; } else { side = p.x > 1 ? -1 : p.x < -1 ? 1 : side; hand.move.x = side; hand.tap('dodge'); q.how = 'miss'; } return; }
    }
    // (the yellow lines behind him: not on them while they sing)
    if (wu.behind.state !== 'off' && p.z > wu.behind.at.z - 1.1) { to(b, p.x, wu.behind.at.z - 1.6); return; }
    if (wu.moving) { to(b, 0, wu.frontZ + 2); return; }
    const x = wu.stage === 1 ? HALL.handle.x - 0.3 : p.x, there = to(b, x, line);
    if (there && b.t > next && (wu.stage === 1 || (since >= 0 && b.t - since > late))) { hand.tap('attack'); next = b.t + 0.45; spot = rng.range(0.95, 1.5); }
  };
}
const played = async (seed: number, hands: (b: Fight) => () => void, secs = 150, tries = 0) => { const b = await bout(seed, tries), think = hands(b); while (b.wu.state === 'on' && b.t < secs) { think(); b.step(); } return b; };

describe('Foreman Wu', () => {
  it('is beaten by an ordinary player, in about a minute, and most of them the first time', async () => {
    const all = []; for (let seed = 1; seed <= 10; seed++) { const b = await played(seed, ordinary); all.push({ seed, state: b.wu.state, t: Math.round(b.t), taken: b.wu.taken, hp: Math.round((100 * b.fight.fighter.hp) / b.fight.fighter.maxHp), boots: b.wu.boots, hits: b.hits }); }
    console.log(JSON.stringify(all)); const won = all.filter((a) => a.state === 'won'), mid = won.map((a) => a.t).sort((a, b) => a - b)[won.length >> 1];
    expect(won.length).toBeGreaterThanOrEqual(7); expect(mid).toBeGreaterThan(45); expect(mid).toBeLessThan(95);
  }, 120_000);
  it('says her lines in the order of the script', async () => {
    const b = await played(2, ordinary, 150, 3); expect(b.wu.state).toBe('won'); expect(b.said[0]).toBe('stage-1'); for (const c of ['stage-1', 'stage-2-again', 'strip-seen']) expect(b.said).toContain(c); expect(b.told.filter((e) => e.e === 'inch')).toHaveLength(WU.takes); expect(b.told.map((e) => e.e)).toContain('dark');
  }, 60_000);
  const only = (a: Action, on: boolean) => (b: Fight) => { let next = 0; return () => { b.look.yaw = 0; to(b, 0, on ? -60 : b.wu.frontZ + 1.1, 0.1); if (b.t > next) { b.hand.tap(a); next = b.t + 0.18; } }; };
  it.each([['attack', true], ['attack', false], ['heavy', true], ['heavy', false], ['dodge', true], ['jump', true]] as [Action, boolean][])('does not fall to one button: %s, walking on: %s', async (a, on) => {
    for (const seed of [1, 2]) { const b = await played(seed, only(a, on), 100); expect(b.wu.state, `${a} ${b.wu.taken} ${b.t}`).not.toBe('won'); }
  }, 60_000);
  it('does not fall to somebody who stands there and strikes', async () => {
    const b = await played(3, (x) => { let next = 0, there = false; return () => { x.look.yaw = 0; there ||= to(x, 0, x.wu.frontZ + 1.1); x.hand.move.x = x.hand.move.y = 0; if (!there) to(x, 0, x.wu.frontZ + 1.1); if (x.t > next) { x.hand.tap('attack'); next = x.t + 0.2; } }; }, 60);
    expect(b.wu.state).not.toBe('won');
  }, 60_000);
  it('does not fall to somebody who stands right and cuts, but never answers her pole, however quick he is', async () => {
    for (const late of [0.15, 0.3, 0.5]) { const b = await played(1, (x) => ordinary(x, { heeds: 0, late }), 100); expect(b.wu.state, `${late} s late`).not.toBe('won'); }
  }, 90_000);
  it('hurts nobody who only stands and looks to death within half a minute', async () => {
    const b = await played(4, (x) => () => { to(x, 0, x.wu.frontZ + 2.2); }, 30); expect(b.wu.state).toBe('on');
  }, 60_000);
  it('leaves nothing of itself behind', async () => { const b = await bout(1); b.wu.stop(); expect(b.fight.moves).toBeNull(); expect(b.fight.foes).toHaveLength(0); }, 60_000);
});
