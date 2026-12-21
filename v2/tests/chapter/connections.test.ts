import { describe, expect, it } from 'vitest';
import { CONNECTION_FLAGS, districtAt } from '../../src/chapter/connections';
import { G_WORLD } from '../../src/core/physics';
import { read, settleIn, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { DISTRICTS, GATES, ORDER, legs, onFloor } from '../../src/ground/atlas';
import { vec } from '../../src/ground/city';
import { PLATFORMS } from '../../src/ground/stack-rail';
import { walk } from './walk';

describe('district connections', () => {
  it('walks to the station and back before train service starts', async () => {
    const { game, hero, hand, look, tick } = await walk('station door');
    hero.teleport({ x: 13, y: 250.1, z: -14 });
    look.yaw = 0;
    hand.move.y = -1;
    tick(90);
    expect(game.log.flag('bounty')).toBe(false);
    tick(90);
    expect(hero.pos.z).toBeGreaterThan(-6);
    expect(districtAt(hero.pos)).toBe('station');
    hand.move.y = 1;
    tick(185);
    expect(districtAt(hero.pos)).toBe('square');
  });

  it('opens every walking crossing immediately while jobs and stops follow the campaign', async () => {
    const { game, rides, phys, tick } = await walk('all joins');
    const connections = game.connections!, ride = rides.get('monorail');
    expect(connections.doors.map(d => d.id)).toEqual(['square:platform']);
    expect(connections.crossings).toHaveLength(GATES.filter((g) => legs(g.from)[0].district !== legs(g.to)[0].district).length);
    for (let i = 0; i < ORDER.length; i++) {
      if (i) game.log.raise(CONNECTION_FLAGS[i - 1]);
      tick(2);
      expect(ORDER.filter((d) => connections.isOpen(d))).toEqual(ORDER.slice(0, i + 1));
      expect(ride.spec.stops.filter((_, j) => ride.isOpen(j)).map((s) => s.id))
        .toEqual(PLATFORMS.filter((p) => i >= Math.max(1, ORDER.indexOf(p.district))).map((p) => DISTRICTS[p.district].name));
      for (const { id, to, at, bounds, axis } of connections.doors) {
        const from = { ...at, [axis]: at[axis] - .3 };
        const hit = phys.cast(from.x, bounds.y, from.z, Number(axis === 'x'), 0, Number(axis === 'z'), .6, G_WORLD);
        if (!connections.isOpen(to)) expect(hit?.t, id).toBeDefined();
      }
    }
    expect(connections.closed).toHaveLength(0);
  });

  it('guards the Square platform before the escape and carries the courier to every open stop', async () => {
    const { game, hero, hand, look, rides, tick } = await walk('platform entrance');
    const ride = rides.get('monorail'), square = PLATFORMS.findIndex((p) => p.district === 'square'), station = PLATFORMS.findIndex((p) => p.district === 'station');
    const start = vec(PLATFORMS[square].wait);
    look.yaw = 0;
    hero.teleport({ ...start, y: start.y + .1 });
    tick(60);
    expect(hero.grounded).toBe(true);
    expect(ride.at).toBe(square);
    expect(ride.doorOpen.flat().some(Boolean)).toBe(false);
    expect(ride.send(DISTRICTS.station.name)).toBe(false);
    hand.move.y = -1;
    tick(60);
    expect(rides.carrying).toBeNull();
    expect(hero.pos.z).toBeLessThan(PLATFORMS[square].towards(PLATFORMS[square].edge)[2]);
    hand.move.y = 0;
    game.log.raise('bounty');
    tick(2);
    const across = (i: number, direction: number) => {
      hand.move.x = PLATFORMS[i].sideX * direction;
      hand.move.y = -PLATFORMS[i].sideZ * direction;
    };
    const board = (i: number) => {
      ride.dwell({ least: 4 });
      tick(60);
      across(i, -1);
      for (let n = 0; n < 90 && rides.carrying !== ride; n++) tick();
      expect(rides.carrying, `boarding at ${ride.spec.stops[i].id}`).toBe(ride);
      tick(8);
      hand.move.x = hand.move.y = 0;
    };
    const travel = (i: number) => {
      const stop = ride.spec.stops[i].id;
      expect(ride.send(stop), stop).toBe(true);
      for (let n = 0; n < 2200 && (!game.atStop || ride.at !== i); n++) tick();
      expect(ride.at, stop).toBe(i);
      expect(game.atStop, stop).toBe(true);
      ride.dwell({ least: 4 });
      across(i, 1);
      tick(65);
      hand.move.x = hand.move.y = 0;
      expect(rides.carrying, `leaving at ${stop}`).toBeNull();
      expect(districtAt(hero.pos)).toBe(PLATFORMS[i].district);
    };
    board(square);
    expect(ride.send(DISTRICTS.market.name)).toBe(false);
    travel(station);
    let at = station;
    for (const d of ['market', 'steps', 'square'] as const) {
      if (d !== 'square') game.log.raise(`${d}-open`);
      tick(2);
      board(at);
      at = PLATFORMS.findIndex((p) => p.district === d);
      travel(at);
    }
  });

  it('lets a courier land in Eighteen Steps before Iron Han and walk back out without advancing the story', async () => {
    const { game, hero, tick, nav } = await walk('early descent');
    tick(25);
    const before = game.log.tracked()!.step.text;
    const f = legs('E3')[0], at = vec(onFloor(f, .68, .58));
    hero.teleport({ ...at, y: at.y + 5.5 });
    tick(150);
    expect(hero.grounded).toBe(true);
    expect(districtAt(hero.pos)).toBe('steps');
    expect(hero.pos.y).toBeCloseTo(at.y, 0);
    expect(game.log.flag('steps-open')).toBe(false);
    expect(game.log.tracked()?.step.text).toBe(before);
    expect(game.connections!.closed.map(d=>d.id)).toEqual(['square:platform']);
    const back = game.directions.preview({kind:'street', name:'Covered Road', at:vec(onFloor(legs('S1')[0])), district:'square'});
    expect(back.path,back.reason).toBeTruthy();
    expect(back.path!.ways.line(hero.pos,nav)!.length).toBeGreaterThan(1);
  });

  it('keeps a safe landing on an early visit, including after reloading it without story flags', async () => {
    const { game, hero, nav, tick } = await walk('landing');
    const market = vec(onFloor(legs('K1')[0]));
    hero.teleport({ ...market, y: market.y + 4 });
    tick(120);
    expect(hero.grounded).toBe(true);
    expect(districtAt(hero.pos)).toBe('market');
    expect(game.connections!.isOpen('market')).toBe(false);

    const save = freshSave(), on = DISTRICTS.market.id + ':way-in';
    save.spot = { at: market, on };
    const locked = read(write(save));
    if (!locked || locked === 'newer') throw Error('unreadable save');
    expect(districtAt(settleIn(locked, nav))).toBe('market');
    expect(locked.save.spot.on).toBe(on);
    const early = await walk('landing', locked.save);
    early.tick(60);
    expect(districtAt(early.hero.pos)).toBe('market');
    expect(early.game.connections!.isOpen('market')).toBe(false);
    expect(early.rides.get('monorail').isOpen(PLATFORMS.findIndex(p => p.district === 'market'))).toBe(false);

    save.quests.flags.push('bounty', 'market-open');
    const opened = read(write(save));
    if (!opened || opened === 'newer') throw Error('unreadable save');
    expect(districtAt(settleIn(opened, nav))).toBe('market');
    expect(opened.save.quests.flags).toEqual(['bounty', 'market-open']);
    const back = await walk('landing', opened.save);
    back.tick(30);
    expect(districtAt(back.hero.pos)).toBe('market');
    expect(back.game.connections!.isOpen('station')).toBe(true);
    expect(back.rides.get('monorail').isOpen(PLATFORMS.findIndex((p) => p.district === 'market'))).toBe(true);
  });
});
