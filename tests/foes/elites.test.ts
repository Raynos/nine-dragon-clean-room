// The two strong ones of the stair street (src/foes/elites.ts): each asks for something of his own, and gives something for it.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import type { BoxCol } from '../../src/core/physics';
import { Collector, Marshal, MARSHAL, TOLL } from '../../src/foes/elites';
import type { Foe } from '../../src/foes/foe';
import { yard } from './yard';

const KIND = { toll_collector: 'red_pole', stair_marshal: 'visor_blade' } as const, LEVEL = { toll_collector: 3, stair_marshal: 4 } as const;
async function meets(id: keyof typeof KIND, z = -5, seed = 7, boxes?: BoxCol[]) {
  const r = await yard({ level: LEVEL[id], seed, boxes }), foe = r.fight.spawn(KIND[id], LEVEL[id], { x: 0, y: 50, z }, { variant: id, facing: 0 }); foe.wake(); return { r, foe };
}
/** a cut at him: 0 from his front, PI from behind */
const cut = (f: Foe, side = 0, heavy = false): number => f.hit({ amount: 20, poise: 1, knock: 0, heavy, dx: -Math.sin(f.facing + side), dz: -Math.cos(f.facing + side) }).amount;
async function bout(id: keyof typeof KIND, skill: Skill, seed: number) {
  const { r, foe } = await meets(id, -5, seed), t0 = r.fight.time; r.play(skill, seed, { ranged: false, hook: false, heavy: true }); r.run(150, () => !foe.alive || r.fighter.down);
  return { won: !foe.alive, t: r.fight.time - t0, hp: r.fighter.hp / r.fighter.maxHp, m: foe.mind };
}

describe('the strong ones', () => {
  it('the Toll Collector: his plate stops light cuts, breaks at the third heavy one, and then he is quick', async () => {
    const { foe } = await meets('toll_collector'), m = foe.mind as Collector; expect(m).toBeInstanceOf(Collector);
    expect(cut(foe)).toBeLessThan(5); expect(cut(foe, Math.PI)).toBeGreaterThan(15);
    for (let i = 0; i < TOLL.cracks; i++) { expect(m.plated).toBe(true); cut(foe, 0, true); }
    expect(m.plated).toBe(false); expect(foe.st).toBe('stagger'); expect(cut(foe)).toBeGreaterThan(18);
  });
  it('his charge that hits nobody leaves him open, and a wall cracks his plate', async () => {
    const { r, foe } = await meets('toll_collector', -7, 7, [{ x: 0, y: 51, z: 1.6, hx: 4, hy: 1, hz: 0.3 }]), m = foe.mind as Collector;
    r.run(25, () => { r.fighter.hp = r.fighter.maxHp; const a = foe.act; if (a?.a.id === 'toll_rush' && a.tell.locked) r.to(5, -1); else r.to(0, 0); return m.open > 0; });
    expect(m.open).toBeGreaterThan(1); expect(m.cracks).toBe(1);
  });
  it('the Stair Marshal: three steps, then the sweep; at his feet one is under it, and the shield stands open', async () => {
    const { r, foe } = await meets('stair_marshal', -7), m = foe.mind as Marshal; expect(m).toBeInstanceOf(Marshal); expect(cut(foe)).toBeLessThan(5);
    let most = 0; r.run(15, () => { most = Math.max(most, m.steps); return foe.act?.a.id === 'shield_line'; }); expect(foe.act?.a.id).toBe('shield_line'); expect(most).toBe(MARSHAL.steps);
    const hp = r.fighter.hp; r.hero.pos.x = foe.pos.x + 0.9; r.hero.pos.z = foe.pos.z + 0.9; r.run(4, () => m.open > 0);
    expect(m.open).toBeGreaterThan(1); expect(r.fighter.hp).toBe(hp); expect(cut(foe)).toBeGreaterThan(15);
  });
  it('are beaten in a fight that is neither short nor long', { timeout: 100_000 }, async () => {
    for (const id of ['toll_collector', 'stair_marshal'] as const) for (const [who, skill] of [['ordinary', ORDINARY], ['careless', CARELESS]] as const) {
      const all: Awaited<ReturnType<typeof bout>>[] = []; for (let s = 1; s <= 5; s++) all.push(await bout(id, skill, s));
      if (process.env.SAY) console.log('ELITE', id, who, all.map((x) => `${x.won ? 'won' : 'lost'} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)}${x.m instanceof Collector ? ` cracks ${x.m.cracks}` : ''}`).join(' | '));
      if (who === 'ordinary') expect(all.filter((x) => x.won).length, id).toBeGreaterThanOrEqual(4);
      for (const x of all) expect(x.t, id).toBeLessThan(120);
    }
  });
});
