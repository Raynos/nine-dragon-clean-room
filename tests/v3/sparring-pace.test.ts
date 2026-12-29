import { expect, it } from 'vitest';
import { EASE } from '../../src/combat/ease';
import { KINDS } from '../../src/foes/data';
import { ring } from '../combat/ring';

it('a long city visit can forget retired partners, including the last to swing, before a revive', async () => {
  const r = await ring({ level: 6 });
  try {
    const { fight } = r, { director } = fight;
    fight.ease = EASE.hard;
    const [cut] = KINDS.cleaver_boy.attacks, [shot] = KINDS.toll_shooter.attacks;
    const who = () => fight.spawn('cleaver_boy', 6, { ...fight.hero.pos, z: 2 });
    // Even while the test itself holds references, the director must not own
    // a growing collection of bodies. GC scheduling is deliberately irrelevant.
    const close = () => Reflect.get(director, 'close') as WeakSet<ReturnType<typeof who>>;
    const first = who();
    director.ask(first, cut, cut.wind, fight.time);
    expect(close().has(first)).toBe(true);
    const given: number[] = [];
    director.grant(fight.time, 6, f => given.push(f.id), () => false);
    expect(given).toEqual([first.id]);
    fight.remove(first);
    for (let i = 0; i < 30; i++) {
      const partner = who();
      director.ask(partner, cut, cut.wind, fight.time);
      director.grant(fight.time, 6, () => {});
      fight.remove(partner);
    }
    expect(fight.foes).toHaveLength(0);
    expect(close()).toBeInstanceOf(WeakSet);
    expect(Object.values(Reflect.get(director, 'blow'))).not.toContain(first);
    const next = who();
    director.ask(next, cut, cut.wind, fight.time);
    expect(close().has(next)).toBe(true);
    director.ask(next, shot, shot.wind, fight.time);
    expect(close().has(next)).toBe(false);
    director.ask(next, cut, cut.wind, fight.time);
    fight.revive({ ...fight.hero.pos });
    expect(close().has(next)).toBe(false);
    expect(director.waiting).toBeNull();
    expect(director.attackers).toBe(0);
    expect(Reflect.get(director, 'blow')).toBeNull();
  } finally { r.fight.phys.world.free(); }
});

it('applies the additional spacing to the next attacker, never to a second turn of the same one', async () => {
  const r = await ring();
  try {
    const { fight } = r, { director } = fight;
    const [a, b] = r.face(['cleaver_boy', 'cleaver_boy'], 2);
    const [cut] = KINDS.cleaver_boy.attacks, turns: number[] = [];
    const ask = (f: typeof a, now: number) => {
      director.ask(f, cut, cut.wind, now);
      director.grant(now, 1, x => turns.push(x.id));
    };
    director.apart = () => 10;
    ask(a, 0);
    ask(b, 3);
    ask(a, 4);
    ask(b, 15);
    expect(turns).toEqual([a.id, a.id, b.id]);
  } finally { r.fight.phys.world.free(); }
});
