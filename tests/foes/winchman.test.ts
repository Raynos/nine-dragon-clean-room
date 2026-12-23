// The lift riggers' foreman: two throws, then a pull; what a cut line costs him, and the brake he is after.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { WINCH, type Winchman } from '../../src/foes/kinds/winchman';
import { watch } from './lessons';
import { yard } from './yard';

const meets = async (seed = 7) => { const y = await yard({ level: 7, seed }), f = y.add('winchman', 0, -6); return { y, f, m: f.mind as Winchman }; };
/** the warning of that blow stands, and its line lies still */
const until = (y: Awaited<ReturnType<typeof meets>>['y'], f: Awaited<ReturnType<typeof meets>>['f'], id: string): boolean => watch(y, 14, () => f.act?.a.id === id && f.act.tell.locked);

describe('the winchman', () => {
  it('throws one, throws the other, and then both come home', async () => {
    const { y, f, m } = await meets(), seen: string[] = []; let most = 0;
    watch(y, 12, () => { most = Math.max(most, m.bitten.length); const id = f.act?.a.id; if (id && id !== seen.at(-1)) seen.push(id); return seen.includes('haul') && !f.act; });
    expect(seen.slice(0, 3)).toEqual(['left', 'right', 'haul']); expect(most).toBe(2); expect(m.bitten).toHaveLength(0); expect(m.look.gone).toEqual([false, false]); expect(m.look.lines).toEqual([null, null]);
  });
  it('one line cut costs him a moment; cut while the other is out, it throws him', async () => {
    const reels = async (id: string): Promise<number> => {
      const { y, f, m } = await meets(); expect(until(y, f, id), id).toBe(true); expect(m.bitten).toHaveLength(id === 'left' ? 0 : 1);
      y.hand.tap('attack'); watch(y, 0.5, () => f.st === 'stagger'); expect(f.st, id).toBe('stagger'); const t = y.fight.time; watch(y, 6, () => f.st !== 'stagger'); return y.fight.time - t;
    };
    const one = await reels('left'), both = await reels('right'); expect(one).toBeLessThan(WINCH.one + 0.4); expect(both).toBeGreaterThan(WINCH.both - 0.4);
  });
  it('off the lines nothing touches one, on them one is brought along', async () => {
    for (const on of [false, true]) {
      const { y, f } = await meets(); expect(until(y, f, 'haul')).toBe(true); const n = y.of('hurt').length;
      if (!on) { y.hero.pos.x += 3; y.fight.phys.step?.(); } watch(y, 1.6); expect(y.of('hurt').length > n, on ? 'on the line' : 'beside it').toBe(on);
    }
  });
  it('left alone he gets to the brake, kept busy he does not', async () => {
    for (const kept of [false, true]) {
      const { y, f, m } = await meets(); m.brake = { x: 0, y: 50, z: -9 }; y.hero.pos.z = kept ? 0 : 9;
      let n = 0; watch(y, 9, () => { if (kept && ++n % 60 === 0) f.hit({ amount: 1, poise: 0.1, knock: 0, heavy: false, dx: 0, dz: -1 }); return m.braked; });
      expect(m.braked).toBe(!kept);
    }
  });
  it('is beaten in a fight that is neither short nor long', { timeout: 100_000 }, async () => {
    for (const [who, skill] of [['ordinary', ORDINARY], ['careless', CARELESS]] as [string, Skill][]) {
      const all: { won: boolean; t: number; hp: number; cuts: number }[] = [];
      for (let s = 1; s <= 5; s++) {
        const { y, f } = await meets(s), t0 = y.fight.time; y.play(skill, s, { ranged: false, hook: false, heavy: true }); y.run(120, () => !f.alive || y.fighter.down);
        all.push({ won: !f.alive, t: y.fight.time - t0, hp: y.fighter.hp / y.fighter.maxHp, cuts: y.of('sever').length });
      }
      if (process.env.SAY) process.stdout.write(`WINCHMAN ${who} ${all.map((x) => `${x.won ? 'won' : 'lost'} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)} cuts ${x.cuts}`).join(' | ')}\n`);
      if (who === 'ordinary') expect(all.filter((x) => x.won).length).toBeGreaterThanOrEqual(4);
      for (const x of all) expect(x.t).toBeLessThan(90);
    }
  });
});
