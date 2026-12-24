// Brother Shek's fight (src/one/m8/shek.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import type { Nav } from '../../src/foes/nav';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { ShekFight, type ShekEvent } from '../../src/one/m8/shek';
import { player, to, WHO, type Who } from './m8-player';

const V = (x: number, z: number) => ({ x, y: 0, z });
const yard = { id: 'shek', level: 8, yard: () => ({ solids: [block(-9, 9, -1, 0, -10, 10, 'floor'), block(-9, -8.4, 0, 3, -10, 10), block(8.4, 9, 0, 3, -10, 10), block(-9, 9, 0, 3, -10, -9.4), block(-9, 9, 0, 3, 9.4, 10)], spawn: { x: 0, y: 0, z: 5 }, facing: Math.PI }) } as unknown as Bout;
const WHERE = { at: V(0, -2), trough: V(0, -7.4), pipe: V(2.2, -8.6), spots: [V(-6, 5), V(6, 5), V(-6.5, -3), V(6.5, -3)] };
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0, nav?: Nav) {
  const s = await open(yard, seed), told: { e: ShekEvent['type']; t: number }[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const w = new ShekFight(s.fight, { ...WHERE, tries, ...(nav ? { nav } : {}), on: (e) => told.push({ e: e.type, t }) });
  return { ...s, w, told, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(); t += M.tick; }, count: (e: ShekEvent['type']) => told.filter((x) => x.e === e).length };
}
const played = async (seed: number, o: Who, tries = 0, secs = 260) => { const b = await bout(seed, tries), think = player(b, o); while (b.w.state === 'on' && b.t < secs) { think(); b.step(); } return b; };
async function table(who: keyof typeof WHO, many: number) {
  const all = [];
  for (let s = 1; s <= many; s++) { const t: number[] = []; let won = false, n = 0, b!: Fight; for (; n < 3 && !won; n++) { b = await played(s * 10 + n, WHO[who], n); won = b.w.state === 'won'; t.push(Math.round(b.t)); } all.push({ won, n, t, hp: Math.round(100 * Math.max(0, b.fight.fighter.hp) / b.fight.fighter.maxHp), stage: b.w.stage, wraps: b.w.wraps_, lost: b.w.lost }); }
  console.log(`SHEK ${who}: won 1st ${all.filter((a) => a.won && a.n === 1).length}, 2nd ${all.filter((a) => a.won && a.n === 2).length}, 3rd ${all.filter((a) => a.won && a.n === 3).length}, never ${all.filter((a) => !a.won).length}\n` + all.slice(0, 8).map((a) => JSON.stringify(a)).join('\n')); return all;
}
const part = (a: { won: boolean; n: number }[], by: number): number => a.filter((x) => x.won && x.n <= by).length / a.length;
/** stands four metres off and does nothing until the strap is round his sword; then the stick that way (1 towards him, -1 back), or the heavy button */
async function bound(does: 1 | -1 | 'heavy' | 'turns' | 'nothing' | 'parries', /** he has done it before in this fight */ knows = false) {
  const b = await bout(1); if (knows) b.w.wraps_ = 1; let had = false;
  while (b.t < 60 && !(had && !b.w.wound)) {
    const p = b.hero.pos, f = b.w.foe.pos; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); b.hand.move.x = b.hand.move.y = 0;
    // (the Wrap comes out of a blade that was up in time)
    const act = b.w.foe.act; if ((does === 'heavy' || does === 'parries') && act?.a.id === 'high' && !act.tell.struck && act.tell.strikeAt - b.fight.time < 0.12) b.hand.tap('parry');
    if (b.w.wound) { had = true; if (does === 'heavy' || does === 'turns') b.hand.tap('heavy'); else if (typeof does === 'number') b.hand.move.y = does; }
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
  it('takes the sword of whoever pulls back, and once he knows the Wrap of whoever does nothing, and gives it back to whoever fetches it', async () => {
    for (const [does, knows] of [[-1, false], [-1, true], ['nothing', true]] as const) { const b = await bound(does, knows); expect(b.count('torn')).toBe(1); expect(b.w.less.armed).toBe(false); }
    const b = await bound(-1); while (!b.w.less.lies) b.step(); const at = b.w.less.lies; for (let i = 0; i < 900 && b.w.less.lies; i++) { to(b, at.x, at.z, 0.2); b.step(); } expect(b.w.less.armed).toBe(true);
  }, 60_000);
  it('does not take the sword of whoever parried as the sign asked and then stands still, as long as nobody has shown him the Wrap', async () => {
    const b = await bound('parries'); expect(b.count('wound')).toBe(1); expect(b.count('torn')).toBe(0); expect(b.count('loose')).toBe(1); expect(b.w.less.armed).toBe(true);
  }, 60_000);
  it('teaches the Wrap himself: the first throws for the blade come slowly, say what to press, and hold still until he turns with one', async () => {
    const b = await bout(1); while (b.w.foe.act?.a.id !== 'high') { b.w.fight.fighter.hp = b.w.fight.fighter.maxHp; b.step(); } const slow = b.w.foe.act.tell.strikeAt - b.fight.time;
    expect(slow).toBeGreaterThan(1.7); while (!b.w.wound) b.step(); expect(b.w.offer).toMatchObject({ press: 'heavy' });
    // (whoever only looks at it loses nothing, and gets the next one as slowly)
    const n = await bound('nothing'); expect(n.count('loose')).toBe(1); expect(n.w.less.armed).toBe(true); expect(n.w.learns).toBe(true);
    // (blocked in time or not: the heavy button does it, and from then on he throws as he throws)
    const t = await bound('turns'); expect(t.count('wrapped')).toBe(1); expect(t.w.offer).toBeNull(); while (t.w.foe.act?.a.id !== 'high') { t.w.fight.fighter.hp = t.w.fight.fighter.maxHp; t.step(); } expect(t.w.foe.act.tell.strikeAt - t.fight.time).toBeLessThan(1.3);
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
it('is there and can be beaten though the ways he was given know nothing of his yard: he and the pipe were lost as they landed, and "Cut the pipe" stood there for good', async () => {
  const b = await bout(3, 0, { nearest: () => null, path: () => null, lineClear: () => false } as unknown as Nav); for (let i = 0; i < 60 * 5; i++) b.step(); expect(b.w.foe.alive).toBe(true); expect(b.w.pipe.alive).toBe(true); expect(b.w.dries).toBe(false);
  const think = player(b, WHO.knows); while (b.w.state === 'on' && b.t < 260) { think(); b.step(); } expect(b.w.stage).toBeGreaterThan(1);
}, 120_000);
