// General Mok's fight (src/one/m17/mok.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { open } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { MokFight, type MokEvent, type Stage } from '../../src/one/m17/mok';
import { swordsman, WHO, type Who } from './m17-swordsman';

const lawn = { id: 'mok', level: 17, yard: () => ({ solids: [block(-9, 9, -1, 0, -9, 9, 'floor'), block(-9.4, -9, 0, 3, -9, 9), block(9, 9.4, 0, 3, -9, 9), block(-9, 9, 0, 3, -9.4, -9), block(-9, 9, 0, 3, 9, 9.4)], spawn: { x: 0, y: 0, z: 5 }, facing: Math.PI }) } as unknown as Parameters<typeof open>[0];
async function bout(seed: number, tries = 0, from: Stage = 'cut') {
  const s = await open(lawn, seed), told: (MokEvent & { t: number })[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0; const took: number[] = [];
  const w: MokFight = new MokFight(s.fight, { at: { x: 0, y: 0, z: 0 }, tries, from, on: (e) => { told.push({ ...e, t }); if (e.type === 'break') w.goes(); } }); if (from === 'hers') w.goes(); s.fight.on((e) => { if (e.type === 'hurt') took.push(e.amount / s.fight.fighter.maxHp); });
  return { ...s, w, told, took, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(); t += M.tick; }, count: (k: MokEvent['type']) => told.filter((x) => x.type === k).length };
}
const played = async (seed: number, o: Who, tries = 0, from: Stage = 'cut', secs = 170) => { const b = await bout(seed, tries, from), think = swordsman(b, o); while (b.w.state === 'on' && b.t < secs) { think(); b.step(); } return b; };
async function table(who: keyof typeof WHO, many: number) {
  const all: { won: boolean; n: number; t: number[]; hp: number; firsts: number; fell: number; at: string }[] = [];
  for (let s = 1; s <= many; s++) { let won = false, n = 0, from: Stage = 'cut', b!: Awaited<ReturnType<typeof bout>>; const t: number[] = []; for (; n < 5 && !won; n++) { b = await played(s * 10 + n, WHO[who], n, from); won = b.w.state === 'won'; from = b.w.stage; t.push(Math.round(b.t)); } all.push({ won, n, t, hp: Math.round(100 * Math.max(0, b.fight.fighter.hp / b.fight.fighter.maxHp)), firsts: b.w.firsts, fell: b.w.fell, at: b.w.stage }); }
  console.log(`MOK ${who}\n` + all.map((a) => JSON.stringify(a)).join('\n')); return all;
}
describe('General Mok', () => {
  it('falls to whoever watches the water, and to somebody new and somebody clumsy after some tries', async () => {
    const k = await table('knows', 4), f = await table('fresh', 5), c = await table('clumsy', 5);
    expect(k.filter((a) => a.won && a.n === 1).length).toBeGreaterThanOrEqual(3); expect(f.filter((a) => a.won && a.n <= 3).length).toBeGreaterThanOrEqual(4); expect(c.filter((a) => a.won).length).toBeGreaterThanOrEqual(3);
  }, 110_000);
  it.each(['attack', 'heavy', 'parry'] as const)('does not fall to %s alone', async (only) => { const b = await played(2, { ...WHO.knows, only }, 0, 'cut', 90); console.log(only, b.w.stage, b.w.state, Math.round(b.t)); expect(b.w.state).not.toBe('won'); }, 60_000);
  it('tells whoever strikes first twice to let him cut first, until one of his has been turned aside', async () => {
    const b = await bout(6), said = (): string | undefined => b.w.offer?.text; expect(said()).toBeUndefined();
    b.w.first(); expect(said()).toBeUndefined(); b.w.first(); expect(said()).toMatch(/^Let him cut first/); b.w.stopped('cut'); expect(said()).toBeUndefined(); expect((await bout(6, 1)).w.offer).toBeNull();
  }, 60_000);
  it('says when, long enough before: a ring before every cut', async () => { const b = await played(3, WHO.knows); const rings = b.told.filter((e) => e.type === 'ring'); expect(rings.length).toBeGreaterThan(5); for (const r of rings) if (r.type === 'ring' && r.blow === 'cut') expect(r.in).toBeGreaterThan(0.5); }, 60_000);
  it('has the last part end only when he goes on holding, and shows it until then', async () => {
    const no = await played(4, { ...WHO.knows, holds: -99 }, 0, 'hers', 40); console.log(no.told.map((e) => (e.type === 'second' ? e.how : e.type)).join(' ')); expect(no.w.state).not.toBe('won'); expect(no.count('second')).toBeGreaterThan(1);
    const yes = await played(4, WHO.knows, 0, 'hers', 40); expect(yes.w.state).toBe('won'); expect(yes.told.filter((e) => e.type === 'hide')).toHaveLength(1);
  }, 60_000);
  it('gives the Draw back when it is over', async () => { const b = await bout(1), was = b.fight.moves; b.w.stop(); expect(b.fight.moves).toBeNull(); expect(was).not.toBeNull(); expect(b.fight.foes).toHaveLength(0); }, 60_000);
});
