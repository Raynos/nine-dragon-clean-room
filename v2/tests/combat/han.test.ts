import { expect, it } from 'vitest';
import { hanCleaverHits } from '../../src/combat/boss';
import type { Tell } from '../../src/combat/events';
import type { Den } from '../../src/foes/dens';
import { ring } from './ring';

const den: Den = {
  id: 'west-market:han', name: 'Iron Han', level: 3, once: true, coming: true,
  box: { min: { x: -8, y: 48, z: -8 }, max: { x: 8, y: 54, z: 8 } },
  foes: [{ kind: 'red_pole', boss: true, at: { x: 0, y: 50, z: -3.2 } }],
};
const hit = { amount: 9000, poise: 3, knock: 0, heavy: true, dx: 0, dz: -1 };

async function begin() {
  const r = await ring({ level: 3, dens: [den] });
  const foe = r.fight.dens.of(den.id)[0];
  expect(foe.name).toBe('Iron Han');
  expect(r.fight.boss.foe).toBe(foe);
  return { r, foe };
}

it('locks the overhead into a prop-sized arc and a struck weight opens the real guard', async () => {
  const { r, foe } = await begin(), { boss } = r.fight;
  const before = r.fighter.hp;
  let overhead: Tell | undefined;
  r.fight.on((e) => {
    if (e.type !== 'strike' || e.tell.attack.id !== 'han_overhead') return;
    overhead = e.tell;
    const { yaw } = e.tell;
    const prop = (along: number, up: number) => ({
      x: foe.pos.x + Math.sin(yaw) * along, y: foe.pos.y + up, z: foe.pos.z + Math.cos(yaw) * along,
    });
    expect(hanCleaverHits(e.tell, prop(2.3, 0.6), 0.2)).toBe(true);
    expect(hanCleaverHits(e.tell, prop(-2.3, 1), 0.3)).toBe(false);
    expect(hanCleaverHits(e.tell, prop(2.3, 4.2), 0.2)).toBe(false);
    expect(boss.hitWeight(e.tell, prop(2.3, 2.6), 0.2)).toBe(true);
    expect(boss.hitWeight(e.tell, prop(2.3, 2.6), 0.2)).toBe(false);
  });
  expect(r.run(5, () => foe.broken)).toBe(true);
  expect(overhead?.locked).toBe(true);
  expect(overhead!.strikeAt - overhead!.t0).toBeGreaterThanOrEqual(1.2);
  expect(r.of('broken').map((e) => e.foe)).toEqual([foe]);
  expect(foe.act).toBeNull();
  expect(r.fighter.hp).toBe(before);
  expect(r.of('hurt')).toHaveLength(0);
});

it('keeps the attack slot across a delayed backswing and accepts a timed parry', async () => {
  const { r, foe } = await begin();
  expect(r.run(5, () => foe.act?.a.id === 'han_back')).toBe(true);
  const back = foe.act!.tell;
  const wind = back.strikeAt - back.t0;
  expect(wind).toBeGreaterThan(1);
  expect(back.attack.heavy).not.toBe(true);
  r.hero.teleport({ x: foe.pos.x, y: foe.pos.y, z: foe.pos.z + 2.1 });
  expect(r.run(2, () => back.strikeAt - r.fight.time <= 0.06)).toBe(true);
  r.hand.tap('parry');
  expect(r.run(.3, () => r.of('parry').some((e) => e.tell === back))).toBe(true);
  expect(r.of('parry').find((e) => e.tell === back)?.near).toBe(true);
  expect(r.fighter.counter).toBeGreaterThan(0);
});

it.each(['spare', 'finish'] as const)('offers a live verdict before the chapter decides to %s Han', async (choice) => {
  const { r, foe } = await begin(), { boss, dens } = r.fight;
  expect(foe.hit(hit).killed).toBe(false);
  r.tick();
  expect(boss.part).toBe(1);
  expect(foe.hit(hit).killed).toBe(false);
  r.tick();
  expect(r.of('kill')).toHaveLength(0);
  expect(r.of('boss_yield').map((e) => e.foe)).toEqual([foe]);
  expect(r.fight.fighting).toBe(false);
  expect(dens.cleared(den.id)).toBe(true);
  expect(boss.verdict).toBe(foe);
  expect(foe.alive).toBe(true);
  expect(foe.open).toBe(false);
  expect(foe.hit(hit).amount).toBe(0);
  boss.hideVerdict(true);
  expect(foe.staged).toBe(true);
  r.run(8);
  expect(boss.verdict).toBe(foe);
  expect(foe.st).toBe('down');
  expect(boss.resolve(choice, den.id)).toBe(true);
  expect(boss.resolve(choice, den.id)).toBe(false);
  expect(dens.cleared(den.id)).toBe(true);
  expect(r.of('kill')).toHaveLength(choice === 'finish' ? 1 : 0);
  expect(r.of('kill').some((e) => e.credited)).toBe(false);
  expect(boss.verdict).toBeNull();
});

it('accepts a chapter choice after loading beyond the fight without fabricating a kill', async () => {
  const r = await ring({ level: 3 });
  expect(r.fight.boss.verdict).toBeNull();
  expect(r.fight.boss.resolve('finish', den.id)).toBe(true);
  expect(r.fight.boss.resolve('finish', den.id)).toBe(false);
  expect(r.of('kill')).toHaveLength(0);
});

it('leaves Red Poles of a legacy quest as the original enemy', async () => {
  const r = await ring({ level: 3 });
  const foe = r.fight.spawn('red_pole', 3, { x: 0, y: 50, z: -3 }, { boss: true, den: 'west-market:heart' });
  expect(foe.boss).toBeNull();
  expect(foe.name).toBe('Red Pole');
  expect(foe.rank).toBe('elite');
});
