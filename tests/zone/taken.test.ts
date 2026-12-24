// The contract he has chosen stays on the screen in every district between the board and the place where it is done.
import { expect, it, vi } from 'vitest';
import { Mmo } from '../../src/mmo/state';
import { followed } from '../../src/mmo/hud/quests';
import { CARDS } from '../../src/zone/city/district';
import { jobs } from '../../src/districts/dragon-gate/work';
import { zoneNow } from '../../src/districts/red-door/zone';
import type { Task } from '../../src/mmo/state';
import type { Zone } from '../../src/zone/open';
import taken, { goalOf } from '../../src/zone/open/taken';
import jobsPart from '../../src/zone/parts/jobs';

it('leads him on through the district between, and is silent where the contract speaks for itself', async () => {
  const mmo = new Mmo(), hero = jobsPart.fresh(), him = { x: 18, y: 247, z: 90 }, o = { mmo, game: { hero: { pos: him } }, haul: { level: 1 }, visit: { quests: { save: { tracked: null } }, file: { hero: { get: () => hero } } }, tasks: (all: readonly Task[]) => { mmo.tasks = all; } } as unknown as Zone, run = await taken.begin(o); run.tick!(); expect(mmo.tasks).toEqual([]);
  hero.on['red-door'] = { id: 'red-door.no-toll', have: 1 }; mmo.job = 'red-door.no-toll'; await vi.waitFor(() => { run.tick!(); expect(mmo.tasks).toHaveLength(1); }, 20_000);
  expect(mmo.tasks[0]).toMatchObject({ name: 'Nobody pays to climb', lines: [{ have: 1, of: 4 }, { text: 'At Red Door' }] }); expect(followed(mmo)?.id).toBe('red-door.no-toll'); expect(mmo.pins.map((p) => p.name)).toEqual(['Nobody pays to climb']);
  const own: Task = { id: 'red-door.no-toll', kind: 'contract', name: 'x', lines: [], at: him }; mmo.tasks = [own]; o.tasks = (all) => { mmo.tasks = [own, ...all]; }; run.tick!(); expect(mmo.tasks).toEqual([own]); expect(mmo.pins).toHaveLength(0);
  mmo.tasks = []; o.tasks = (all) => { mmo.tasks = all; }; run.tick!(); expect(mmo.tasks).toHaveLength(1); delete hero.on['red-door']; run.tick!(); expect(mmo.tasks, 'it is done').toEqual([]);
});
it('is there again when the page is opened anew, unless he follows a story', async () => {
  const opens = async (tracked: string | null): Promise<string | null> => { const mmo = new Mmo(), hero = jobsPart.fresh(); hero.on['red-door'] = { id: 'red-door.no-toll', have: 1 }; await taken.begin({ mmo, visit: { quests: { save: { tracked } }, file: { hero: { get: () => hero } } } } as unknown as Zone); return mmo.job; };
  expect(await opens(null)).toBe('red-door.no-toll'); expect(await opens('seven-doors')).toBe(null);
});
it('sends him to their gang: each contract of the square that is done elsewhere ends inside that district', () => {
  const redDoor = zoneNow(), box = CARDS.find((c) => c.id === 'red-door')!.box; for (const j of jobs.filter((x) => x.in === 'red-door')) { const its = redDoor.jobs.find((x) => x.id === j.id)!, p = goalOf(its, redDoor, { x: 18, y: 247, z: 90 }); expect(p.x > box.min.x - 5 && p.x < box.max.x + 5 && p.z > box.min.z - 5 && p.z < box.max.z + 5, j.id).toBe(true); expect(p.y).toBeLessThan(230); }
});
