import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { film, loadCity } from '../../tools/v3/edges-city';
import { settle, whose } from '../../src/zone/city/district';
import type { Vec } from '../../src/core/hook';
import { area, opens, work } from '../../src/districts/receiving-floors/plan';
import { Bot } from '../bot';
import { step } from './survey-walk';

const at = (x: number, z: number): Vec => ({ x, z, y: 250.05 });

test.runIf(existsSync(film))('the same player meets the solid gate, later enters through the old wedge and returns on foot', async () => {
  const bad: string[] = [];
  try {
    for (const shut of [true, false]) {
      const scene = await loadCity(id => id !== opens || !shut);
      const { place } = await scene(at(105, 141), 36);
      try {
        const start = at(73, 142);
        const bot = new Bot(place, start);
        try {
          bot.run(.3);
          if (shut) {
            bot.stick(1, 0);
            bot.run(2.2);
            expect(bot.hero.pos.x).toBeGreaterThan(74.7);
            expect(bot.hero.pos.x).toBeLessThan(76.64);
            expect(whose(work[0]!.at, null)?.id).not.toBe(area);
            continue;
          }
          const walk = [at(82, 142), at(93.55, 142.09), at(96.54, 142.37), at(97.67, 142.15),
            at(97.67, 143.55), at(109.08, 143.55), at(109.08, 140.84),
            { x: 103.91, y: 251.75, z: 140.84 }, { x: 103.91, y: 251.75, z: 139.16 },
            { x: 109.08, y: 253.45, z: 139.16 }];
          for (const p of [...walk, ...walk.slice(0, -1).reverse(), start]) step(bot, p);
        } finally { bot.remove(); }
        for (const q of work) {
          const a = new Bot(place, { ...q.door });
          try {
            a.run(.19);
            step(a, q.at);
            if (q.back) { step(a, q.back); step(a, q.at); }
            step(a, q.door);
          } catch (e) { bad.push(q.id + ' ' + String(e)); }
          finally { a.remove(); }
        }
      } finally { place.phys.world.free(); }
    }
    expect(bad).toEqual([]);
  } finally { settle(() => false); }
}, 120000);
