// Where foes go: the nav's three answers, dens as volumes, the leash over stairs, perches and giving up.
import { beforeAll, describe, expect, it } from 'vitest';
import { FLOOR } from '../../src/combat/arena';
import { FOES } from '../../src/foes/data';
import { pathLength, type Nav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { Bot, box } from '../bot';
import { arenaRing, ring, type Ring } from './ring';

const at = (x: number, y: number, z: number) => ({ x, y: FLOOR + y, z });

it('a friend who came for a call and goes home again leaves the world in one piece', async () => {
  const r = await ring({ level: 2, dens: [{ id: 'd', name: 'd', level: 2, box: { min: { x: -5, y: 49, z: -25 }, max: { x: 5, y: 55, z: -15 } }, foes: [{ kind: 'cleaver_boy', at: { x: 0, y: 50, z: -20 } }], callAt: { x: 3, y: 50, z: -20 } }] });
  r.run(0.1);
  const [den] = r.fight.dens.of('d');
  r.fight.call(den);
  const friend = r.fight.foes.find((f) => f.friend)!;
  r.run(0.5);
  r.fighter.alive = false; // nobody left to fight: home
  expect(r.run(20, () => !r.fight.foes.includes(friend))).toBe(true);
  r.run(1);
  expect(r.fight.foes).toEqual([den]);
});

describe('the nav', () => {
  let nav: Nav;
  let r: Awaited<ReturnType<typeof arenaRing>>;
  beforeAll(async () => { r = await arenaRing(3); nav = r.fight.nav; });

  it('finds every den foe its floor, and a way from the spawn to all but the perches', () => {
    for (const d of r.arena.dens) for (const f of d.foes) {
      expect(nav.nearest(f.at, 0.6), `${d.id} ${f.kind}`).not.toBeNull();
      if (!f.perch) expect(nav.path(r.arena.geo.spawn, f.at), `${d.id} ${f.kind}`).not.toBeNull();
    }
  });
  it('goes up two flights to the landing above, by the stairs', () => {
    const from = at(17, 0, 28), to = at(30, 2 * M.storeyHeight, 27), way = nav.path(from, to)!;
    expect(way).not.toBeNull();
    expect(pathLength(from, way)).toBeGreaterThan(25);
    expect(way.some((w) => w.drop)).toBe(false);
    expect(nav.lineClear(from, to)).toBe(false);
  });
  it('comes down by stepping off an edge when that is shorter, and never up one', () => {
    const top = at(17, 6.5, -14), street = at(20.5, 0, -14);
    expect(nav.path(street, top)).toBeNull();
    const deck = at(24, M.storeyHeight, 14), way = nav.path(deck, at(24, 0, 9));
    expect(way?.some((w) => w.drop)).toBe(true);
  });
  it('a wall is not a clear line; open ground is', () => {
    expect(nav.lineClear(at(-28, 0, 4), at(-28, 0, -4))).toBe(false);
    expect(nav.lineClear(at(-5, 0, 20), at(5, 0, -20))).toBe(true);
  });
  it('the hero\'s own feet can walk every way it gives', async () => {
    for (const to of [at(30, 2 * M.storeyHeight, 27), at(-28, 0, -31.5), at(30.5, 0, -20), at(0, 0, -48)]) {
      const b = new Bot(r.fight.place, r.arena.geo.spawn), way = nav.path(b.hero.pos, to)!;
      const ok = b.run(40, () => {
        const w = way[0], d = Math.hypot(w.x - b.hero.pos.x, w.z - b.hero.pos.z);
        if (d < 0.4) { if (way.length === 1) return true; way.shift(); }
        b.stick((way[0].x - b.hero.pos.x) / (Math.hypot(way[0].x - b.hero.pos.x, way[0].z - b.hero.pos.z) || 1), (way[0].z - b.hero.pos.z) / (Math.hypot(way[0].x - b.hero.pos.x, way[0].z - b.hero.pos.z) || 1));
        return false;
      });
      expect(ok, JSON.stringify([to, b.hero.pos, way])).toBe(true);
      b.remove();
    }
  });
});

describe('dens', () => {
  it('wake when the hero steps into the volume, not when they pass over or under it', async () => {
    const r = await arenaRing(3, { at: at(17, 0, 28) });
    const over = r.arena.dens.find((d) => d.id === 'toll')!;
    r.run(0.2);
    expect(r.fight.foes.length).toBeGreaterThan(0);
    r.hero.teleport({ x: -20, y: over.box.max.y + 6, z: -20 });
    r.run(0.3);
    expect(r.of('wake').filter((w) => w.den === 'toll').length).toBe(0);
    r.hero.teleport(at(-20, 0.03, -14));
    r.run(0.2);
    expect(r.of('wake').filter((w) => w.den === 'toll').length).toBe(1);
  });
  it('wake whole when one is shot from outside', async () => {
    const r = await arenaRing(3, { at: at(-9, 0.03, -19) });
    r.run(0.2);
    const f = r.fight.dens.of('toll').find((x) => x.kind.id === 'cleaver_boy')!;
    f.hit({ amount: 1, poise: 0, knock: 0, heavy: false, dx: -1, dz: 0, bolt: true });
    expect(r.fight.dens.of('toll').every((x) => x.awake)).toBe(true);
  });
  it('a fallen hero finds every den whole again', async () => {
    const r = await arenaRing(2, { at: at(-20, 0.03, -14) });
    r.run(2);
    r.fight.dens.of('toll')[0].hit({ amount: 10, poise: 0, knock: 0, heavy: false, dx: 1, dz: 0 });
    r.fight.revive(r.arena.geo.spawn);
    r.run(0.1);
    expect(r.fighter.hp).toBe(r.fighter.maxHp);
    expect(r.fight.fighting).toBe(false);
    expect(r.fight.foes.every((f) => f.hp === f.maxHp)).toBe(true);
  });
});

/** walk the hero along the nav to a place; the foes do as they like */
function walk(r: Ring, to: { x: number; y: number; z: number }, secs: number): boolean {
  const way = r.fight.nav.path(r.hero.pos, to)!;
  return r.run(secs, () => {
    const p = r.hero.pos;
    while (way.length > 1 && Math.hypot(way[0].x - p.x, way[0].z - p.z) < 0.4) way.shift();
    const x = way[0].x - p.x, z = way[0].z - p.z, l = Math.hypot(x, z);
    if (way.length === 1 && l < 0.5) { r.hand.move.x = r.hand.move.y = 0; return true; }
    r.hand.move.x = x / l; r.hand.move.y = -z / l; // the camera looks north
    return false;
  });
}

describe('the chase', () => {
  it('follows up two storeys of stairs: height alone is no escape on foot', async () => {
    const r = await arenaRing(3, { at: at(17, 0.03, 29), dens: [] });
    const f = r.fight.spawn('cleaver_boy', 3, at(13, 0, 30));
    f.begin = () => {}; // it only follows
    f.wake();
    expect(walk(r, at(30, 2 * M.storeyHeight, 27), 30)).toBe(true);
    r.run(6, () => Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z) < 3);
    expect(f.pos.y).toBeCloseTo(FLOOR + 2 * M.storeyHeight, 0);
    expect(f.st).toBe('fight');
    expect(r.of('give_up').length).toBe(0);
  });
  it('a gang three levels above him lets him go after 25 m, one of his own level comes on', async () => {
    const gone = async (level: number) => { const r = await ring({ level: 10, at: { x: 0, y: 50, z: -26 } }), f = r.fight.spawn('cleaver_boy', level, { x: 0, y: 50, z: -28 }); f.wake(); f.hurtAt = -Infinity; r.run(12, () => { Object.assign(r.hero.pos, { x: 0, z: Math.min(27, f.pos.z + 5) }); f.hurtAt = -Infinity; return r.of('give_up').length > 0; }); return r.of('give_up').length ? f.pos.z + 28 : null; };
    const strong = await gone(13); expect(strong).toBeGreaterThan(23); expect(strong).toBeLessThan(33); expect(await gone(10)).toBeNull();
  });
  it('who stands on the main way lets a weaker one by, until he strikes', async () => {
    const met = async (level: number) => { const r = await ring({ level, at: { x: 0, y: 50, z: -12 }, dens: [{ id: 'd', name: 'd', level: 19, lets: 17, box: { min: { x: -5, y: 49, z: -25 }, max: { x: 5, y: 55, z: -10 } }, foes: [-1, 1].map((x) => ({ kind: 'cleaver_boy' as const, at: { x, y: 50, z: -18 } })) }] }); r.run(4); return r; };
    const weak = await met(17); expect(weak.fight.foes.some((f) => f.awake)).toBe(false); weak.fight.foes[0]!.hit({ amount: 1, poise: 1, knock: 1, heavy: false, dx: 0, dz: -1 }); weak.run(1); expect(weak.fight.foes.every((f) => f.awake)).toBe(true);
    expect((await met(18)).fight.foes.every((f) => f.awake)).toBe(true);
  });
  it('gives up 40 m off or 15 m up for three seconds, goes home, heals, and takes no harm on the way', async () => {
    for (const off of [at(0, 0.03, -52), at(-20, 22, 30)]) {
      const r = await arenaRing(3, { at: at(-20, 0.03, 30), dens: [], });
      const f = r.fight.spawn('cleaver_boy', 3, at(-24, 0, 28));
      f.begin = () => {};
      f.wake(); f.hp = 10;
      r.run(1);
      // the hero hangs up there: a rope nobody can follow
      r.run(FOES.loseTime + 0.5, () => { r.hero.teleport(off); return false; });
      expect(r.of('give_up').length).toBe(1);
      expect(f.open).toBe(false);
      r.run(12, () => f.st === 'idle');
      expect(f.st).toBe('idle');
      expect(f.hp).toBe(f.maxHp);
    }
  });
  it('a foe with no way up and nothing to throw goes home; bolts from up there only hurry it', async () => {
    const boxes = [box(0, 52.5, 0, 2, 2.5, 2)];
    const quiet = await ring({ level: 3, boxes, at: { x: 0, y: 55.03, z: 0 } }), a = quiet.fight.spawn('cleaver_boy', 3, { x: 0, y: 50, z: -8 });
    a.wake(); quiet.run(FOES.loseNoWay - 1);
    expect(a.awake).toBe(true); // long enough to drop on him
    quiet.run(2);
    expect(quiet.of('give_up').length).toBe(1);
    const loud = await ring({ level: 3, boxes, at: { x: 0, y: 55.03, z: 0 } }), b = loud.fight.spawn('cleaver_boy', 3, { x: 0, y: 50, z: -8 });
    b.wake(); loud.play(undefined, 1, { ranged: true, hook: false });
    loud.run(30, () => loud.of('give_up').length > 0 || !b.alive);
    expect(b.alive).toBe(true);
  });
  it('a shooter on a perch ducks what comes from further than he can shoot', async () => {
    const r = await ring({ level: 3, boxes: [box(0, 52, -20, 3, 2, 2)], at: { x: 0, y: 50.03, z: 27 } });
    const f = r.fight.spawn('toll_shooter', 3, { x: 0, y: 54, z: -19 }, { perch: true });
    expect(f.hit({ amount: 50, poise: 0, knock: 0, heavy: false, dx: 0, dz: -1, bolt: true }).amount).toBe(0);
    r.hero.teleport({ x: 0, y: 50.03, z: 0 });
    expect(f.hit({ amount: 5, poise: 0, knock: 0, heavy: false, dx: 0, dz: -1, bolt: true }).amount).toBeGreaterThan(0);
  });
});

describe('foes that use height', () => {
  it('a Painted Knife waits on its ledge, marks the ground, and lands on the mark', async () => {
    const r = await ring({ level: 4, boxes: [box(3.4, 52.5, -3, 1, 2.5, 1)] });
    const f = r.fight.spawn('painted_knife', 4, { x: 2.8, y: 55, z: -2.6 }, { perch: true });
    f.wake();
    r.run(6, () => r.of('strike').length > 0);
    const tell = r.of('tell')[0].tell;
    expect(tell.attack.strike).toBe('leap');
    expect(r.of('strike')[0].t - r.of('tell')[0].t).toBeGreaterThanOrEqual(0.7);
    expect(Math.hypot(f.pos.x - tell.spot!.x, f.pos.z - tell.spot!.z)).toBeLessThan(0.7);
    expect(f.pos.y).toBeLessThan(50.6);
    expect(f.perched).toBe(false);
  });
  it('a Toll Shooter shoots down from his balcony and stays on it', async () => {
    const r = await ring({ level: 2, boxes: [box(0, 52, -12, 4, 2, 1.5)] });
    const f = r.fight.spawn('toll_shooter', 2, { x: 0, y: 54, z: -11 }, { perch: true });
    f.wake();
    r.run(8);
    expect(r.of('strike').length).toBeGreaterThan(1);
    expect(f.pos.y).toBeGreaterThan(53.9);
  });
  it('a Runner left alone fetches one friend, and only one', async () => {
    const r = await arenaRing(2, { at: at(-20, 0.03, -9), dens: undefined });
    const den = r.arena.dens[0];
    const q = await arenaRing(2, { at: at(-20, 0.03, -9), dens: [{ ...den, foes: den.foes.filter((f) => f.kind === 'runner') }] });
    q.fighter.hurt = () => false;
    q.run(40);
    expect(q.of('called').length).toBe(1);
    expect(q.of('called')[0].friend.kind.id).toBe(FOES.friend);
  });
});
