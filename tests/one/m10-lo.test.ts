// Master Lo's fight (src/one/m10/lo.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { LoFight, type LoEvent } from '../../src/one/m10/lo';
import { player, to, WHO, type Who } from './m10-player';

const V = (x: number, z: number) => ({ x, y: 0, z });
const room = { id: 'lo', level: 10, yard: () => ({ solids: [block(-7, 7, -1, 0, -8, 7, 'floor'), block(-7, -6.4, 0, 3, -8, 7), block(6.4, 7, 0, 3, -8, 7), block(-7, 7, 0, 3, -8, -7.4), block(-7, 7, 0, 3, 6.4, 7)], spawn: { x: 0, y: 0, z: 4 }, facing: Math.PI }) } as unknown as Bout;
const WHERE = { at: V(0, -1.5), rack: V(0, -6.2), trough: V(-3.6, -5.6), wall: V(3.4, -6.4), half: 0.97, plates: [-4, -2, 0, 2, 4].flatMap((x) => [-3, -1, 1, 3].map((z) => V(x, z))) };
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0) {
  const s = await open(room, seed), told: { e: LoEvent; t: number }[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const w = new LoFight(s.fight, { ...WHERE, tries, on: (e) => told.push({ e, t }) });
  return { ...s, w, told, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(); t += M.tick; }, count: (e: LoEvent['type']) => told.filter((x) => x.e.type === e).length };
}
const played = async (seed: number, o: Who, tries = 0, secs = 240) => { const b = await bout(seed, tries), think = player(b, o), parts = [0, 0, 0]; while (b.w.state === 'on' && b.t < secs) { think(); b.step(); parts[b.w.stage - 1] += M.tick; } return { b, parts: parts.map(Math.round) }; };
async function table(who: keyof typeof WHO, many: number) {
  const all = [];
  for (let s = 1; s <= many; s++) { const t: number[] = []; let won = false, n = 0, last!: Awaited<ReturnType<typeof played>>; for (; n < 3 && !won; n++) { last = await played(s * 10 + n, WHO[who], n); won = last.b.w.state === 'won'; t.push(Math.round(last.b.t)); } const { w, fight } = last.b; all.push({ won, n, t, parts: last.parts, hp: Math.round(100 * Math.max(0, fight.fighter.hp) / fight.fighter.maxHp), stage: w.stage, folded: w.folded, dulled: w.dulled, kept: w.kept }); }
  console.log(`LO ${who}: won 1st ${all.filter((a) => a.won && a.n === 1).length}, 2nd ${all.filter((a) => a.won && a.n === 2).length}, 3rd ${all.filter((a) => a.won && a.n === 3).length}, never ${all.filter((a) => !a.won).length}\n` + all.map((a) => JSON.stringify(a)).join('\n')); return all;
}
const part = (a: { won: boolean; n: number }[], by: number): number => a.filter((x) => x.won && x.n <= by).length / a.length;
/** straight into the third part, with half a sword */
async function third(seed = 1) { const b = await bout(seed); b.w.breaks(); b.w.takes(); while (b.w.mind.look.iron !== 'good' && b.t < 12) b.step(); return b; }

describe('Master Lo', () => {
  it('falls to whoever knows her iron, and to somebody new and somebody clumsy within three tries', async () => {
    for (const a of await table('knows', 3)) { expect(a.won && a.n === 1).toBe(true); expect(Math.max(...a.parts)).toBeLessThan(75); }
    expect(part(await table('new', 6), 3)).toBeGreaterThanOrEqual(0.8); expect(part(await table('clumsy', 5), 3)).toBeGreaterThanOrEqual(0.6);
  }, 200_000);
  it('does not fall to one button', async () => {
    for (const [only, stands] of [['attack', false], ['heavy', false], ['parry', true]] as [Action, boolean][]) { const { b } = await played(3, { ...WHO.new, only, stands }, 0, 100); expect(b.w.state, only).not.toBe('won'); }
  }, 120_000);
  it('folds under a heavy blow while the iron is bright, and rings under the same blow once it is dull', async () => {
    const b = await bout(1); b.w.mind.look.heat = 1; const h = b.fight.fighter; const strike = async () => { for (let i = 0; i < 240; i++) { h.hp = h.maxHp; const p = b.hero.pos, f = b.w.foe.pos; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(b, f.x, f.z, 1.7); if (i % 60 === 30) b.hand.tap('heavy'); b.step(); if (b.count('folds') || b.count('rings')) return; } };
    await strike(); expect(b.count('folds')).toBe(1); expect(b.w.mind.look.iron).toBeNull();
    const c = await bout(1); c.w.mind.look.iron = 'dull'; for (let i = 0; i < 240 && !c.count('rings'); i++) { const p = c.hero.pos, f = c.w.foe.pos; c.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(c, f.x, f.z, 1.7); if (i % 60 === 30) c.hand.tap('heavy'); c.step(); } expect(c.count('rings')).toBeGreaterThan(0); expect(c.count('folds')).toBe(0);
  }, 60_000);
  it('breaks his sword whatever he does, and he goes on with half of it', async () => {
    const b = await bout(2); while (b.count('snaps') === 0 && b.t < 90) { b.fight.fighter.hp = b.fight.fighter.maxHp; b.step(); }
    expect(b.count('snaps')).toBe(1); expect(b.w.dulled).toBe(2); expect(b.w.less.blade).toBe('half'); expect(b.w.stage).toBe(2); expect(b.w.steam).toBe(1);
  }, 60_000);
  it('says by her clogs where she is, and by their stopping that she comes', async () => {
    const b = await bout(4); b.w.breaks(); while (b.told.filter((x) => x.e.type === 'swings').length < 3 && b.t < 30) { b.fight.fighter.hp = b.fight.fighter.maxHp; b.step(); }
    const at = b.told.map((x) => x.e.type), first = at.indexOf('swings'); expect(at.slice(0, first).filter((x) => x === 'clog').length).toBeGreaterThan(3); expect(at[first - 1]).toBe('hush');
  }, 60_000);
  it('lets half a sword through her wall only by the Break: he is hurt a little, and goes on', async () => {
    const b = await third(); let hurt = 0; b.fight.fighter.hp = b.fight.fighter.maxHp;
    for (let i = 0; i < 60 * 30 && !b.w.through; i++) { const p = b.hero.pos, f = b.w.foe.pos, { act } = b.w.foe; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(b, f.x, f.z, 1.5); if (act?.a.id === 'flick' && !act.tell.struck && act.tell.strikeAt - b.fight.time < 0.3) b.hand.tap('heavy'); b.step(); hurt = 1 - b.fight.fighter.hp / b.fight.fighter.maxHp; }
    expect(b.w.through).toBe(1); expect(hurt).toBeGreaterThan(0); expect(hurt).toBeLessThan(0.5);
    const c = await third(2); for (let i = 0; i < 60 * 20; i++) { c.fight.fighter.hp = c.fight.fighter.maxHp; const p = c.hero.pos, f = c.w.foe.pos; c.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(c, f.x, f.z, 1.2); if (i % 18 === 0) c.hand.tap('attack'); c.step(); } expect(c.w.through).toBe(0); expect(c.w.foe.hp).toBeGreaterThan(1);
  }, 60_000);
  it('leaves nothing of itself behind', async () => { const b = await bout(1); b.w.stop(); expect(b.fight.moves).toBeNull(); expect(b.fight.foes).toHaveLength(0); expect(b.fight.fighter.instead).toBeNull(); }, 60_000);
});
/** a phone's hand: one button for both, and the heavy one is that button held for 17 ticks (by-fingers.ts) */
class Thumb extends Hand { private left = 0; override tap(a: Action): void { if (a === 'heavy') { this.release('attack'); this.press('attack'); this.left = 17; } else if (a !== 'attack' || !this.left) super.tap(a); } ticks(): void { if (this.left && --this.left === 0) this.release('attack'); } }
it('falls to a thumb too, whose one button is the light blow and, held, the heavy one: folded, wrapped and gone through', async () => {
  let won = 0; for (const seed of [1, 2, 3, 4, 5, 6]) {
    const b = await bout(seed), hand = new Thumb(), think = player({ ...b, hand, get t() { return b.t; } } as never, WHO.knows); b.fight.thumb = true;
    while (b.w.state === 'on' && b.t < 200) { think(); hand.ticks(); Object.assign(b.hand, { move: hand.move, down: (hand as never as { down: unknown }).down, pressed: (hand as never as { pressed: unknown }).pressed }); b.step(); hand.now = b.hand.now; }
    console.log(`thumb ${seed}: ${b.w.state}, stage ${b.w.stage}, through ${b.w.through}, ${b.t.toFixed(0)} s, hp ${Math.round(b.fight.fighter.hp)}`); if (b.w.state === 'won') won++;
  } expect(won).toBeGreaterThanOrEqual(5);
}, 120_000);
