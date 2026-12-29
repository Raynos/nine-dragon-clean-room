import { expect, it } from 'vitest';
import { EASE } from '../../src/combat/ease';
import type { Offer, Zone } from '../../src/zone/open';
import sparring from '../../src/zone/open/sparring';
import { onFloor, ready } from '../../src/zone/sparring/floor';
import { partner, rematch } from '../../src/zone/sparring/partners';
import { Round } from '../../src/zone/sparring/round';
import { floors, mat, rows } from './sparring-floor';

it('offers a distinct spar on every streamed practice floor and nowhere else, without idle work', async () => {
  const places = [...new Set(floors.map(f => f.district))];
  expect(places).toContain('tongue-court');
  expect(places).toContain('linen-walk');
  expect(new Set(floors.map(f => f.q.id)).size).toBe(floors.length);
  expect(sparring.places).toEqual(expect.arrayContaining(places));
  expect(sparring.beside).toBe(true);
  for (const { district, work } of rows) {
    let offers: readonly Offer[] = [];
    const o = { place: district, marks() {}, offers: (v: Offer[]) => { offers = v; },
      visit: { file: { mine: { get: () => ({ rooms: {} }) } } } } as unknown as Zone;
    if (!work.length) continue;
    const run = await sparring.begin(o);
    const wanted = work.filter(q => q.purpose === 'fight').map(q => 'spar/' + q.id);
    expect(offers.map(a => a.id)).toEqual(wanted);
    expect(run?.tick).toBeUndefined();
    expect(run?.draw).toBeUndefined();
    run?.end?.();
    expect(offers).toEqual([]);
  }
  const people = floors.map(({ q }) => partner(q.id));
  expect(new Set(people.map(p => p.hello)).size).toBe(people.length);
  expect(new Set(people.map(({ style, rhythm, pause, side }) => [style, rhythm, pause, side].join('/'))).size).toBe(people.length);
  expect(partner('future-street-watchmaker')).toEqual(partner('future-street-watchmaker'));
});

it.each(floors)('plays on the real $q.id floor and protects a one-HP beginner', async floor => {
  const { q } = floor, r = await mat(floor);
  try {
    const hearing = r.fight.heard;
    expect(onFloor(q, q.door)).toBe(false);
    expect(onFloor(q, { ...q.at, y: q.at.y + 3 })).toBe(false);
    const spot = ready(r.fight, q);
    expect(spot).toBeTruthy();
    r.fighter.hp = 1;
    const round = new Round(r.fight, q, partner(q.id), spot!);
    expect(r.fight.heard).toBe(hearing + 1);
    r.run(20, () => !!round.outcome());
    expect([round.outcome(), round.you, round.them]).toEqual(['lost', 0, 3]);
    expect(r.of('tell').map(e => e.tell.attack.name)).toEqual(round.blows.map(a => a.name));
    expect(r.fighter.hp).toBe(1);
    expect(r.fighter.down).toBeFalsy();
    expect(round.foe.rewarded).toBe(true);
    round.end(); round.end();
    expect(r.fight.heard).toBe(hearing);
    expect(r.fight.foes).toHaveLength(0);
  } finally { r.fight.phys.world.free(); }
});

const bouts = floors.flatMap(f => (['spar', 'clean'] as const).map(mode => ({ ...f, mode })));
it.each(bouts)('can win $q.id $mode with ordinary timed inputs on the marked floor', async floor => {
  const { q } = floor, r = await mat(floor, 7);
  try {
    const p = partner(q.id), opponent = floor.mode === 'clean' ? rematch(p, 1) : p;
    const round = new Round(r.fight, q, opponent, ready(r.fight, q)!, floor.mode);
    let last = -Infinity, cut = -Infinity;
    r.run(35, () => {
      const { foe } = round, t = foe.act?.tell, now = r.fight.time;
      r.look.yaw = Math.atan2(r.hero.pos.x - foe.pos.x, r.hero.pos.z - foe.pos.z);
      r.hand.move.x = r.hand.move.y = 0;
      if (t && !t.struck && t.strikeAt !== last && t.strikeAt - now < (t.attack.low ? .31 : .125)) {
        last = t.strikeAt;
        if (t.attack.low) r.hand.tap('jump');
        else if (t.attack.heavy) {
          r.hand.move.x = .5; r.hand.move.y = .85;
          r.hand.tap('dodge');
        } else r.hand.tap('parry');
      }
      if (round.opening && r.hero.grounded && r.hero.st === 'move' && now - cut > .4) {
        r.hand.tap('attack');
        cut = now;
      }
      return !!round.outcome();
    });
    expect([round.outcome(), round.you, round.them]).toEqual(['won', 3, 0]);
    expect(r.of('kill')).toHaveLength(0);
    expect(r.of('finish')).toHaveLength(0);
    expect(r.fighter.hp).toBe(r.fighter.maxHp);
    round.end();
  } finally { r.fight.phys.world.free(); }
});

it('changes the opening and the lead foot on a win and holds the sequence on a retry', () => {
  const p = partner('tongue-court-cotton');
  expect(rematch(p, 1).rhythm).toBe('WTT');
  expect(rematch(p, 2).rhythm).toBe('TTW');
  expect(rematch(p, 2)).toEqual(rematch(p, 2));
  expect(rematch(p, 1).side).toBe(-p.side);
  expect(rematch(p, 6)).toEqual(p);
});

it.each(floors)('finds room near the first prompt, the boards and both walls of $q.id', async floor => {
  const { q } = floor, r = await mat(floor);
  try {
    const s = Math.sin(q.facing), c = Math.cos(q.facing);
    for (const [side, depth] of [[0, -1.84], [0, 1.84], [1.84, 0], [-1.84, 0]]) {
      r.hero.teleport({ x: q.at.x + depth * s + side * c, y: q.at.y, z: q.at.z + depth * c - side * s }, q.facing);
      r.run(.15);
      const spot = ready(r.fight, q);
      expect(spot, side + ' ' + depth).toBeTruthy();
      expect(onFloor(q, spot!.at)).toBe(true);
      expect(Math.hypot(spot!.at.x - r.hero.pos.x, spot!.at.z - r.hero.pos.z)).toBeGreaterThanOrEqual(1.48);
    }
  } finally { r.fight.phys.world.free(); }
});

it('checks live floor availability before starting and while a swing is in flight', async () => {
  const floor = floors[0], { q } = floor;
  let live = false;
  const r = await mat(floor, 1, () => live);
  try {
    expect(ready(r.fight, q)).toBeNull();
    live = true;
    const round = new Round(r.fight, q, partner(q.id), ready(r.fight, q)!);
    expect(r.run(3, () => !!round.foe.act)).toBe(true);
    live = false;
    expect(round.outcome()).toBe('interrupted');
    round.end();
    r.run(2);
    expect(r.of('hurt')).toHaveLength(0);
    expect(r.fight.director.tells).toHaveLength(0);
    expect(r.fight.director.waiting).toBeNull();
  } finally { r.fight.phys.world.free(); }
});

it.each(['easy','hard'] as const)('uses ordinary %s rules, and a miss cannot kill or reward either fighter', async difficulty => {
  const floor = floors.find(f => f.q.id === 'wheel-sheds-spring')!, { q } = floor;
  const r = await mat(floor, 20);
  try {
    r.fighter.hp = 1;
    r.fight.ease = EASE[difficulty];
    const round = new Round(r.fight, q, partner(q.id), ready(r.fight, q)!);
    r.run(24, () => !!round.outcome());
    expect(round.outcome()).toBe('lost');
    expect(r.fighter.hp).toBe(1);
    expect(r.of('kill')).toHaveLength(0);
    expect(r.of('hero_down')).toHaveLength(0);
    round.end();
  } finally { r.fight.phys.world.free(); }
});

it('cannot score by swinging into the wind-up', async () => {
  const floor = floors.find(f => f.q.id === 'tongue-court-cotton')!, { q } = floor;
  const r = await mat(floor, 20);
  try {
    const round = new Round(r.fight, q, partner(q.id), ready(r.fight, q)!);
    const { foe } = round;
    r.look.yaw = Math.atan2(r.hero.pos.x - foe.pos.x, r.hero.pos.z - foe.pos.z);
    expect(r.run(3, () => !!foe.act)).toBe(true);
    r.hand.tap('attack');
    r.run(.5);
    expect(r.of('hit')[0]?.hit).toMatchObject({ blocked: true, amount: 0, killed: false });
    expect(foe.hp).toBe(foe.maxHp);
    expect(round.you).toBe(0);
    expect(r.run(2, () => round.them === 1)).toBe(true);
    round.end();
  } finally { r.fight.phys.world.free(); }
});

it('lets an unattended round expire when easy difficulty keeps an unseen partner waiting', async () => {
  const floor = floors.find(f => f.q.id === 'tongue-court-cotton')!, { q } = floor;
  const r = await mat(floor);
  try {
    r.fight.ease = EASE.easy;
    const round = new Round(r.fight, q, partner(q.id), ready(r.fight, q)!);
    const { foe } = round;
    r.look.yaw = Math.atan2(foe.pos.x - r.hero.pos.x, foe.pos.z - r.hero.pos.z);
    r.run(46, () => !!round.outcome());
    expect(round.outcome()).toBe('rest');
    expect([round.you, round.them]).toEqual([0, 0]);
    round.end();
    r.run(.1);
    expect(r.fight.director.waiting).toBeNull();
  } finally { r.fight.phys.world.free(); }
});
