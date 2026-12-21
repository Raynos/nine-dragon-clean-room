import { expect, it } from 'vitest';
import { readBestiary } from '../../src/chapter/bestiary';
import { bestiarySheet } from '../../src/game/bestiary-sheet';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { walk } from './walk';

it('discovers visible enemies, separates variants, and keeps the notes and the credited defeat', async () => {
  const s = await walk('Bestiary discovery'), { game: g, hero: h, nav } = s;
  s.tick(12);
  const here = h.pos, eye = g.fight.fighter.eye;
  const sight = Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).flatMap((a) => {
    const p = nav.nearest({ x: here.x + 4 * Math.sin(a), y: here.y, z: here.z + 4 * Math.cos(a) }, .5);
    return p && g.fight.clear(eye, { ...p, y: p.y + 1.1 }) ? [p] : [];
  })[0];
  expect(sight).toBeDefined();
  s.look.yaw = Math.atan2(here.x - sight.x, here.z - sight.z);
  g.fight.spawn('cleaver_boy', 1, sight).wake = () => {};
  const rare = g.fight.spawn('cleaver_boy', 2, sight, { rare: true });
  rare.wake = () => {};
  g.fight.spawn('hopper', 4, { x: 300, y: 250, z: 300 }, { rare: true });
  s.tick(36);
  const notes = g.bestiary!.entries;
  expect(notes.map((e) => e.id)).toEqual(expect.arrayContaining(['cleaver_boy', 'rare:cleaver_boy']));
  expect(notes.some((e) => e.id === 'rare:hopper')).toBe(false);
  const gold = notes.find((e) => e.id === 'rare:cleaver_boy')!;
  expect(gold.related).toContainEqual({ id: 'cleaver_boy', name: 'Cleaver Boy' });
  expect(gold.defeated).toBe(0);
  expect(gold.location).toBe('square');
  const page = bestiarySheet(notes, gold.id);
  expect(page).toContain('Gold-Tooth Bouncer');
  expect(page).toContain('Low cleaver sweep');
  expect(page).toContain('Dragon Gate Square');
  expect(page).not.toContain('Ascended Jiangshi');

  rare.hit({ amount: 999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 });
  const got = read(write(g.kept()));
  if (!got || got === 'newer') throw Error('Bestiary save was lost');
  const again = (await walk('Bestiary return', got.save)).game.bestiary!.entries.find((e) => e.id === gold.id);
  expect(again).toMatchObject({ defeated: 1, level: 2, location: 'square' });
});

it('migrates known bosses and named rare sightings without exposing other foes', async () => {
  await walk('Prepare an older save');
  const save = freshSave();
  save.quests.done = ['dead-drop', 'price-on-your-arm', 'red-pole'];
  save.quests.flags = ['bounty', 'market-open', 'steps-open', 'red-thread-seen-1'];
  save.gear.rewards.push('red-thread');
  const { game } = await walk('Read old sightings', save);
  const notes = game.bestiary!.entries;
  expect(notes.map((e) => e.id).sort()).toEqual(['boss:iron-han', 'red_thread']);
  const ink = bestiarySheet(notes, 'red_thread');
  expect(ink).toContain('Braided grip');
  expect(ink).toContain('Cut the taut thread');
  expect(ink).not.toContain('Neon Hawk');
  expect(bestiarySheet([], null)).toContain('Enemies you spot');
  expect(readBestiary({ cleaver_boy: { at: 100, level: 9, defeated: -2, location: 'none' }, imaginary: { at: 4, level: 2 } }, 20))
    .toEqual({ cleaver_boy: { at: 20, level: 6, defeated: 0, location: null } });
});
