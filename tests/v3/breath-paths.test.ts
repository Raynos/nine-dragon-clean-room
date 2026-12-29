import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { card } from '../../src/districts/engine-row/card';
import chart from '../../src/districts/engine-row/chart.json';
import { AWNING } from '../../src/districts/engine-row/dressing';
import { END } from '../../src/districts/engine-row/keepers';
import { people as row } from '../../src/districts/engine-row/people';
import { GUST } from '../../src/districts/engine-row/where';
import { stops as watch } from '../../src/districts/engine-watch/site';
import { people as cutters } from '../../src/districts/wheel-makers/people';
import { besideOf, postAt } from '../../src/zone/city/stop-post';
import { guests, stops } from '../../src/zone/neighbourhood/engine-row/places';
import { MAN, OI } from '../../src/zone/neighbourhood/engine-row/workers';
import { all as nav } from '../zone/follows';

function floor(p: Vec): Vec {
  const nearest = nav.nearest(p, .68);
  expect(nearest, JSON.stringify(p)).toBeTruthy();
  expect(Math.abs(nearest!.y - p.y), JSON.stringify(p)).toBeLessThan(.25);
  return nearest!;
}

function walk(from: Vec, to: Vec): Vec[] {
  const a = floor(from), b = floor(to), path = nav.path(a, b, 55000, true);
  const end = path?.at(-1);
  expect(end, JSON.stringify([from, to])).toBeTruthy();
  expect(Math.hypot(end!.x - b.x, end!.z - b.z, end!.y - b.y)).toBeLessThan(.55);
  return path!;
}

test('both directions to every working stop have floors. No action starts in the gust', () => {
  for (const stop of Object.values(stops)) {
    walk(stops.tea, stop); walk(stop, stops.tea);
    if (stop.y > 449 && stop.y < 451) {
      expect(stop.z >= GUST.from[1] && stop.z <= GUST.to[1] && Math.abs(stop.x - GUST.from[0]) <= GUST.half).toBe(false);
    }
  }
});

test('the reflected spoke leads up the outside stair to the original stoker without entering the tower', () => {
  const path = [stops.hoop, stops.rise, stops.outside, stops.high, stops.top, watch.bench];
  for (let i = 1; i < path.length; i++) {
    for (const [a, b] of [[path[i - 1], path[i]], [path[i], path[i - 1]]]) {
      const flight = walk(a, b);
      expect(flight.every(p => p.z > -132.5)).toBe(true);
    }
  }
});

test('the family fit around the tea board. The flag is within reach at Six, beyond the gust', () => {
  for (const p of Object.values(guests)) {
    const tile = floor(p);
    expect(Math.hypot(tile.x - p.x, tile.z - p.z)).toBeLessThan(.39);
  }
  walk(guests.child, guests.points); walk(guests.points, guests.child);
  walk(stops.flag, guests.fung);
  expect(guests.fung.z).toBeGreaterThan(GUST.to[1]);
  expect(Math.hypot(guests.child.x - guests.aunt.x, guests.child.z - guests.aunt.z)).toBeGreaterThan(.55);
});

test('the entire chain fits the gap between the travel board and the laundry post', () => {
  const [, , z] = postAt(card.spots.stop!, besideOf(chart.post, 'stop'));
  // The sign is 92 cm across, the rail measure extends 73.4 cm to either side.
  expect(stops.links.z - .734).toBeGreaterThan(z + .46);
  expect(stops.links.z + .734).toBeLessThan(-142 - .06);
});

test('at sunset the aunt and the child clear both awning poles, Oi and the kettles', () => {
  const oi = row.stands.find(person => person.id === 'oi-tea')!.at;
  for (const p of [guests.aunt, guests.child, guests.points]) {
    for (const z of [AWNING.z0 + .05, AWNING.z1 - .05]) {
      expect(Math.hypot(p.x - (AWNING.x1 - .05), p.z - z)).toBeGreaterThan(.45);
    }
    expect(Math.hypot(p.x - oi.x, p.z - oi.z)).toBeGreaterThan(.55);
    expect(p.x - (END.x + END.half + .05)).toBeGreaterThan(.45);
  }
});

test('the fitter and cloth cutter have one outfit, one visible job per hour and connected feet at every stop', () => {
  const people = [...row.stands, ...row.rounds, ...cutters.stands, ...cutters.rounds];
  for (const worker of [OI, MAN]) {
    const roster = people.filter(p => p.is === worker.is);
    for (let hour = 0; hour < 24; hour++) {
      const due = roster.filter(p => {
        const [from, to] = p.hours!;
        return from < to ? hour >= from && hour < to : hour >= from || hour < to;
      });
      expect(due, worker.name + ' hour ' + hour).toHaveLength(1);
      expect(due[0]).toMatchObject(worker);
    }
    for (const person of roster) {
      if ('at' in person) { floor(person.at); continue; }
      for (let i = 1; i < person.along.length; i++) {
        const a = person.along[i - 1], b = person.along[i];
        walk(a, b); walk(b, a);
      }
    }
  }
});
