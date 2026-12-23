// Brother Shek's fight (src/one/m8/shek.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { ShekFight, type ShekEvent } from '../../src/one/m8/shek';

const V = (x: number, z: number) => ({ x, y: 0, z });
const yard = { id: 'shek', level: 8, yard: () => ({ solids: [block(-9, 9, -1, 0, -10, 10, 'floor'), block(-9, -8.4, 0, 3, -10, 10), block(8.4, 9, 0, 3, -10, 10), block(-9, 9, 0, 3, -10, -9.4), block(-9, 9, 0, 3, 9.4, 10)], spawn: { x: 0, y: 0, z: 5 }, facing: Math.PI }) } as unknown as Bout;
const WHERE = { at: V(0, -2), trough: V(0, -7.4), pipe: V(2.2, -8.6), spots: [V(-6, 5), V(6, 5), V(-6.5, -3), V(6.5, -3)] };
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0) {
  const s = await open(yard, seed), told: { e: ShekEvent['type']; t: number }[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const w = new ShekFight(s.fight, { ...WHERE, tries, on: (e) => told.push({ e: e.type, t }) });
  return { ...s, w, told, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(); t += M.tick; }, count: (e: ShekEvent['type']) => told.filter((x) => x.e === e).length };
}
function to(b: Fight, x: number, z: number, near = 0.2): boolean {
  const p = b.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(b.look.yaw), s = Math.sin(b.look.yaw), m = b.hand.move; m.x = m.y = 0; if (d < near) return true;
  m.x = (c * dx - s * dz) / d; m.y = (-s * dx - c * dz) / d; return false;
}
/** `heeds`: so many blows he sees coming; `late`: s until he acts on what he sees; `knows`: from which Wrap on, or which time wound, he turns with it by himself; `pipe`: s until he thinks of the pipe */
interface Who { heeds: number; late: number; knows: number; pipe: number; shown?: number; /** once he has done it: so often he does it again */ keeps?: number; only?: boolean }
function player(b: Fight, o: Who): () => void {
  const { rng, w, hand, hero } = b, seen = new Map<object, { how: 'miss' | 'parry' | 'dodge' | 'jump'; at: number }>(); let next = 0, since = -1, bound = -1, times = 0, does = false, dry = 0;
  return () => {
    const act = w.foe.act, p = hero.pos, f = w.foe.pos, d = Math.hypot(p.x - f.x, p.z - f.z); b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
    if (o.only) { to(b, f.x, f.z, 1.3); if (b.t > next) { hand.tap('attack'); next = b.t + 0.22; } return; }
    if (w.wound) {
      if (bound < 0) { bound = b.t; times++; does = w.wound.met && (times > o.knows || rng.next() < (w.wraps_ ? (o.keeps ?? 0.75) : w.offer ? (o.shown ?? 0.8) : 0)); }
      if (b.t - bound > o.late + 0.15) { if (does) hand.tap('heavy'); else if (w.stage === 1 || !w.wound.met) to(b, f.x, f.z, 0.3); else to(b, 2 * p.x - f.x, 2 * p.z - f.z, 0); } return;
    }
    bound = -1;
    if (act && !act.tell.struck) {
      let q = seen.get(act); if (!q) { const id = act.a.id, r = rng.next(); seen.set(act, (q = { how: rng.next() > o.heeds ? 'miss' : id === 'low' ? (r < 0.6 ? 'jump' : 'parry') : id === 'high' ? (w.stage > 1 || r < 0.5 ? 'parry' : 'dodge') : 'dodge', at: rng.range(0.08, 0.2) })); }
      if (q.how !== 'miss' && act.tell.strikeAt - b.fight.time < q.at) { if (q.how === 'dodge') hand.move.x = 1; hand.tap(q.how as Action); q.how = 'miss'; return; }
    }
    if (w.less.lies) { to(b, w.less.lies.x, w.less.lies.z, 0.3); return; }
    if (w.dries) dry += M.tick;
    if (w.dries && dry > o.pipe) { if (to(b, WHERE.pipe.x, WHERE.pipe.z + 1.2, 0.3)) { b.look.yaw = 0; if (b.t > next) { hand.tap('attack'); next = b.t + 0.4; } } return; }
    const soft = w.mind.open > 0 || w.wrapped > 0 || (w.stage === 1 && w.mind.walking); since = soft ? (since < 0 ? b.t : since) : -1;
    if (soft && b.t - since > o.late) { to(b, f.x, f.z, 1.5); if (d < 2.3 && b.t > next) { hand.tap('attack'); next = b.t + 0.3; } return; }
    if (d < 3) to(b, 2 * p.x - f.x, 2 * p.z - f.z, 0); else if (d > 4.3) to(b, f.x, f.z, 4);
  };
}
const played = async (seed: number, o: Who, tries = 0, secs = 260) => { const b = await bout(seed, tries), think = player(b, o); while (b.w.state === 'on' && b.t < secs) { think(); b.step(); } return b; };
const WHO: Record<'knows' | 'new' | 'clumsy' | 'cuts', Who> = {
  knows: { heeds: 0.95, late: 0.15, knows: 0, pipe: 1 }, new: { heeds: 0.65, late: 0.4, knows: 99, pipe: 6 }, clumsy: { heeds: 0.4, late: 0.6, knows: 99, pipe: 12, shown: 0.55, keeps: 0.5 }, cuts: { heeds: 0, late: 0, knows: 99, pipe: 0, only: true },
};
async function table(who: keyof typeof WHO, many: number) {
  const all = [];
  for (let s = 1; s <= many; s++) { const t: number[] = []; let won = false, n = 0, b!: Fight; for (; n < 3 && !won; n++) { b = await played(s * 10 + n, WHO[who], n); won = b.w.state === 'won'; t.push(Math.round(b.t)); } all.push({ won, n, t, hp: Math.round(100 * Math.max(0, b.fight.fighter.hp) / b.fight.fighter.maxHp), stage: b.w.stage, wraps: b.w.wraps_, lost: b.w.lost }); }
  console.log(`SHEK ${who}: won 1st ${all.filter((a) => a.won && a.n === 1).length}, 2nd ${all.filter((a) => a.won && a.n === 2).length}, 3rd ${all.filter((a) => a.won && a.n === 3).length}, never ${all.filter((a) => !a.won).length}\n` + all.slice(0, 8).map((a) => JSON.stringify(a)).join('\n')); return all;
}
const part = (a: { won: boolean; n: number }[], by: number): number => a.filter((x) => x.won && x.n <= by).length / a.length;
/** stands four metres off and does nothing until the strap is round his sword; then the stick that way (1 towards him, -1 back), or the heavy button */
async function bound(does: 1 | -1 | 'heavy' | 'nothing' | 'parries') {
  const b = await bout(1); let had = false;
  while (b.t < 60 && !(had && !b.w.wound)) {
    const p = b.hero.pos, f = b.w.foe.pos; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); b.hand.move.x = b.hand.move.y = 0;
    // (the Wrap comes out of a blade that was up in time)
    const act = b.w.foe.act; if ((does === 'heavy' || does === 'parries') && act?.a.id === 'high' && !act.tell.struck && act.tell.strikeAt - b.fight.time < 0.12) b.hand.tap('parry');
    if (b.w.wound) { had = true; if (does === 'heavy') b.hand.tap('heavy'); else if (typeof does === 'number') b.hand.move.y = does; }
    b.step();
  }
  return b;
}
describe('Brother Shek', () => {
  it('falls to whoever knows the Wrap, and to somebody new and somebody clumsy within three tries', async () => {
    for (const a of await table('knows', 3)) expect(a.won && a.n === 1).toBe(true);
    expect(part(await table('new', 6), 3)).toBeGreaterThanOrEqual(0.9); expect(part(await table('clumsy', 6), 3)).toBeGreaterThanOrEqual(0.7);
  }, 240_000);
  it('does not fall to cuts alone, nor to one button', async () => {
    for (const a of await table('cuts', 1)) expect(a.won).toBe(false);
    for (const [k, on] of [['heavy', true], ['parry', false], ['heavy', false]] as [Action, boolean][]) {
      const b = await bout(2); let next = 0;
      while (b.w.state === 'on' && b.t < 90) { const p = b.hero.pos, f = b.w.foe.pos; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); b.hand.move.x = b.hand.move.y = 0; if (on) to(b, f.x, f.z, 1.4); if (b.t > next) { b.hand.tap(k); next = b.t + 0.3; } b.step(); }
      expect(b.w.state, k).not.toBe('won');
    }
  }, 120_000);
  it('takes the sword of whoever pulls back or does nothing, and gives it back to whoever fetches it', async () => {
    for (const does of [-1, 'nothing'] as const) { const b = await bound(does); expect(b.count('torn')).toBe(1); expect(b.w.less.armed).toBe(false); }
    const b = await bound(-1); while (!b.w.less.lies) b.step(); const at = b.w.less.lies; for (let i = 0; i < 900 && b.w.less.lies; i++) { to(b, at.x, at.z, 0.2); b.step(); } expect(b.w.less.armed).toBe(true);
  }, 60_000);
  it('does not take the sword of whoever parried as the sign asked and then stands still, as long as nobody has shown him the Wrap', async () => {
    const b = await bound('parries'); expect(b.count('wound')).toBe(1); expect(b.count('torn')).toBe(0); expect(b.count('loose')).toBe(1); expect(b.w.less.armed).toBe(true);
  }, 60_000);
  it('shows no number for a cut that costs him nothing', async () => {
    const b = await bout(1), { foe } = b.w; foe.hp = Math.ceil(foe.maxHp * 2 / 3); expect(b.w.spent).toBe(true); expect(b.w.mind.blow({ amount: 40 } as never)).toMatchObject({ amount: 0, blocked: true });
  }, 60_000);
  it('lets go of whoever goes with it, and cannot let go of whoever turns with it', async () => {
    const a = await bound(1); expect(a.count('loose')).toBe(1); expect(a.w.less.armed).toBe(true);
    const b = await bound('heavy'); expect(b.count('wrapped')).toBe(1); expect(b.w.wrapped).toBeGreaterThan(2); for (let i = 0; i < 40; i++) b.step(); expect(Math.hypot(b.hero.pos.x - b.w.foe.pos.x, b.hero.pos.z - b.w.foe.pos.z)).toBeLessThan(1.8);
  }, 60_000);
  it('dries with every throw: the fourth slides off, and then he walks to the water', async () => {
    const b = await bout(3); while (b.count('soak') === 0 && b.t < 60) { b.w.fight.fighter.hp = b.w.fight.fighter.maxHp; b.step(); }
    expect(b.count('throw')).toBe(4); expect(b.told.map((x) => x.e).indexOf('slides')).toBeGreaterThan(b.told.map((x) => x.e).lastIndexOf('throw')); expect(b.count('soak')).toBe(1);
  }, 60_000);
  it('leaves nothing of itself behind', async () => { const b = await bout(1); b.w.stop(); expect(b.fight.moves).toBeNull(); expect(b.fight.foes).toHaveLength(0); expect(b.fight.fighter.instead).toBeNull(); }, 60_000);
});
