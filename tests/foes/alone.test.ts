// Each asks one thing of the player when he is alone too: who only holds attack and walks at them is hit, who heeds the warnings
// is not. (The spear and the dash sword used to lose to the first without touching him, 20 times of 20.)
import { expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { yard } from './yard';

const HEEDS: Skill = { ...ORDINARY, heed: 1, heedHard: 1, heedNew: 1, misread: 0 };
const SEEDS = 20, MOST = 14;

async function fights(id: string, skill: Skill, heavy: boolean): Promise<{ hit: number; clean: number }> {
  let hit = 0, clean = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const y = await yard({ level: 6, seed }), f = y.add(id, 0, -12);
    y.play(skill, seed, { ranged: false, hook: false, heavy });
    y.run(60, () => y.beaten(f) || y.fighter.down);
    if (y.of('hurt').length) hit++; else if (y.beaten(f)) clean++;
  }
  return { hit, clean };
}

it.each(['spear', 'dashsword'])('%s alone, from 12 m: mashing costs a hit, heeding the warnings does not', async (id) => {
  expect((await fights(id, CARELESS, false)).hit, 'hit while mashing').toBeGreaterThanOrEqual(MOST);
  expect((await fights(id, HEEDS, true)).clean, 'won unhurt while heeding').toBeGreaterThanOrEqual(MOST);
}, 240_000);

it('a foe with a guard who looks away has no guard up: a light cut goes in, and he reels', async () => {
  for (const away of [false, true]) {
    const y = await yard(), f = y.fight.spawn('visor_blade', 6, { x: 0, y: 50, z: -1.8 });
    f.wake(); y.run(0.1, () => false);
    if (away) f.gape({ x: 6, y: 51, z: -1.8 }, 2);
    const r = f.hit({ amount: 10, poise: 0.1, knock: 0, heavy: false, dx: 0, dz: -1 });
    expect(r.blocked).toBe(!away);
    expect(f.st === 'broken' || f.st === 'stagger').toBe(away);
  }
});
