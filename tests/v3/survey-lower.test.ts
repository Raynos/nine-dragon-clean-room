import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { windows } from '../../src/districts/black-streets/windows';
import { card as foundry } from '../../src/districts/foundry/card';
import { CHANNEL, FLOOR, outOf } from '../../src/districts/foundry/where';
import { HIGH, LOW, level } from '../../src/districts/riverside/tide';
import { CARDS, whose } from '../../src/zone/city/district';
import { lower, streets } from './survey-doors';

test('each bank has its own shortcuts, rings, trades, homes and receipts', async () => {
  const sites = (await streets(lower)).flatMap(b => b.rooms);
  for (const id of ['riverside', 'foundry']) {
    const bank = sites.filter(q => q.owner === id);
    const uses = (purpose: string) => bank.filter(q => q.purpose === purpose).length;
    expect(bank).toHaveLength(40);
    expect([uses('route'), uses('fight'), uses('trade'), uses('home'), uses('secret')]).toEqual([10, 7, 8, 9, 6]);
  }
  expect(sites.filter(q => q.owner === 'black-streets' && q.purpose === 'home')).toHaveLength(7);
});

test('the quay stays above high water and the casting channel and the mission gate stay clear', async () => {
  const tide = Array.from({ length: 96 }, (_, i) => level(i / 4));
  expect(Math.min(...tide)).toBeCloseTo(LOW);
  expect(Math.max(...tide)).toBeCloseTo(HIGH);
  const gate = foundry.spots.gate!.at;
  const noLower = CARDS.filter(c => !lower.includes(c.id));
  expect(whose(gate, null)?.id).toBe(whose(gate, null, noLower)?.id);
  for (const { card, work, rooms, zone } of await streets(lower)) {
    if (card.partOf === 'black-streets') continue;
    const check = ({ x, y, z }: Vec, id: string) => {
      if (card.partOf === 'riverside') {
        expect(y, id).toBeGreaterThanOrEqual(HIGH + .095);
      } else if (Math.abs(y - FLOOR) < 2) {
        const { s, q } = outOf(x, z);
        const ds = Math.max(CHANNEL.from - s, s - CHANNEL.to, 0);
        const dq = Math.max(Math.abs(q - CHANNEL.q) - CHANNEL.half - CHANNEL.kerb, 0);
        expect(Math.hypot(ds, dq), id).toBeGreaterThan(.6);
        expect(Math.hypot(x - gate.x, z - gate.z), id).toBeGreaterThan(3);
      }
    };
    for (const [i, q] of work.entries()) {
      const [x, y, z] = rooms[i].foot;
      for (const p of [q.door, { x, y, z }, q.at, q.back]) if (p) check(p, q.id);
    }
    for (const { id, at } of zone.inside ?? []) check(at, id);
  }
});

test('all forty watch windows keep their approach and owner on the dark quay', async () => {
  const noLower = CARDS.filter(c => !lower.includes(c.id));
  expect(windows.all).toHaveLength(40);
  expect(new Set(windows.all.map(p => p.id)).size).toBe(40);
  for (const { card } of await streets(lower)) for (const { at, id } of windows.all) {
    expect(whose(at, null)?.id, id).toBe(whose(at, null, noLower)?.id);
    for (const { min, max } of card.walk!) {
      const near = at.x >= min.x && at.x <= max.x && at.z >= min.z && at.z <= max.z &&
        at.y >= min.y && at.y <= max.y;
      expect(near, id + ' ' + card.id).toBe(false);
    }
  }
});
