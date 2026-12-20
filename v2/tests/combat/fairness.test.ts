import { expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { box } from '../bot';
import { ring } from './ring';

it('gives a short strike a full warning if the player looks away after it starts', async () => {
  const r = await ring({ level: 4 });
  const [knife] = r.face(['painted_knife'], 2.5);
  expect(r.run(2, () => r.of('tell').length > 0)).toBe(true);
  const tell = r.of('tell')[0].tell;
  expect(tell.attack.id).toBe('stab');
  expect(r.fight.inView(knife)).toBe(true);
  r.look.yaw = Math.PI;
  expect(r.run(2, () => r.of('hurt').length > 0)).toBe(true);
  const [hurt] = r.of('hurt');
  expect(hurt.tell).toBe(tell);
  expect(r.fight.inView(knife)).toBe(false);
  expect(hurt.t - tell.t0).toBeGreaterThanOrEqual(.6 - 1e-6);
});

it('stops a shot at thin cover even when its radius reaches the far side', async () => {
  const r = await ring({ boxes: [box(0, 51.25, -.365, 2, 1.25, .025)] });
  const shooter = r.fight.spawn('toll_shooter', 1, { x: 0, y: 50, z: -4 });
  const hits: number[] = [];
  for (const x of [0, 3]) {
    if (x) r.hero.teleport({ x, y: 50.1, z: 0 });
    r.fight.shots.fire({
      by: shooter, p: { x, y: 51.15, z: -4 }, d: { x: 0, y: 0, z: 1 },
      speed: 34, far: 5, r: .12, onHero: () => hits.push(x),
    });
    r.run(.3);
  }
  expect(hits).toEqual([3]);
});

it('warns at least 1.2 seconds before a blow takes more than a quarter of full health', async () => {
  const r = await ring({ level: 3 });
  const [pole] = r.face(['red_pole'], 3.8);
  pole.stayAtPost(true);
  expect(r.run(3, () => r.of('hurt').length > 0)).toBe(true);
  const [hurt] = r.of('hurt');
  expect(hurt.tell.attack.id).toBe('slam');
  expect(hurt.amount).toBeGreaterThan(.25 * r.fighter.maxHp);
  expect(hurt.t - hurt.tell.t0).toBeGreaterThanOrEqual(1.2 - 1e-6);
});

it('does not let the Hawk’s adds hit while his ending owns the controls', async () => {
  const r = await ring({ level: 6 });
  const { fight } = r;
  fight.boss.rememberPart('neon_hawk', 'hawk-test', 2);
  const hawk = fight.spawn('neon_hawk', 6, { x: 5, y: 50, z: 0 }, { boss: true, den: 'hawk-test' });
  hawk.wake();
  const [gun] = r.face(['toll_shooter'], 13);
  expect(r.run(6, () => fight.shots.live.some((s) => s.by === gun))).toBe(true);
  const hp = r.fighter.hp;
  expect(hp).toBe(r.fighter.maxHp);

  hawk.hit({ amount: 5000, poise: 9, knock: 0, heavy: true, dx: 1, dz: 0 });
  expect(fight.boss.st).toBe('end');
  expect(fight.boss.holds).toBe(true);
  r.run(1.4);
  expect(r.fighter.hp).toBe(hp);
  expect(r.of('hurt')).toHaveLength(0);
  expect(fight.shots.live).toHaveLength(0);
  expect(fight.director.attackers).toBe(0);
});

it('shares the attack budget between the Hawk, shooters and an actual reinforcement', async () => {
  const r = await ring({ level: 6, seed: 21 });
  const { fight } = r;
  const [runner] = r.face(['runner'], 9);
  expect(r.run(4, () => r.of('called').length > 0)).toBe(true);
  const [call] = r.of('called');
  expect(call.foe).toBe(runner);
  const den = 'dragon-vein:hawk';
  const hawk = fight.spawn('neon_hawk', 6, { x: 0, y: 50, z: -7 }, { boss: true, den });
  hawk.wake();
  const [gun] = r.face(['visor_gunner'], 13);
  r.play(ORDINARY, 21);
  const sources = new Set<number>();
  let most = 0, together = 0;
  for (let i = 0; i < 1_200 && !r.fighter.down && hawk.alive; i++) {
    r.tick();
    const attacking = new Set(fight.foes.filter(f => f.act && !f.act.over && f.awake));
    for (const shot of fight.shots.live) if (shot.by !== 'hero') attacking.add(shot.by);
    for (const f of attacking) sources.add(f.id);
    most = Math.max(most, attacking.size);
    if (attacking.has(hawk) && [...attacking].some(f => f !== hawk)) together++;
  }
  expect([...sources]).toEqual(expect.arrayContaining([hawk.id, gun.id, call.friend.id]));
  expect(most).toBe(2);
  expect(together).toBeGreaterThan(0);
  console.info('Hawk with adds', { most, together, sources: sources.size });
});
