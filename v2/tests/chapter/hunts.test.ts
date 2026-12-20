import { expect, it } from 'vitest';
import { CONNECTION_FLAGS } from '../../src/chapter/connections';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { districtAt } from '../../src/chapter/connections';
import { floorNear, GATES, ORDER, point, role } from '../../src/ground/atlas';
import { vec } from '../../src/ground/city';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const strike = { amount: 9999, poise: 3, knock: 0, heavy: true, dx: 1, dz: 0 };
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

async function start(seconds = 0) {
  await walk('load hunting plan');
  const save = freshSave();
  save.progress.level = 6;
  save.quests.done.push('dead-drop', 'price-on-your-arm');
  save.quests.flags.push(...CONNECTION_FLAGS);
  save.seconds = seconds;
  return walk('hunting grounds', save);
}
function place(s: Play, at: Vec): void {
  s.hero.teleport({ ...at, y: at.y + .12 });
  s.tick(22);
}
function anchor(s: Play, id: string): Vec { return s.game.at(role(point(id))); }
async function restored(s: Play): Promise<Play> {
  const got = read(write(s.game.kept()));
  if (!got || got === 'newer') throw Error('lost hunting save');
  return walk('restored hunts', got.save);
}

it('fills the three distinct camps and one elite of every unlocked district on reachable terrain', async () => {
  const s = await start(), { dens } = s.game.fight, { hunts } = s.game.chapter!;
  for (const district of ORDER) {
    for (const id of [`${district}-den-1`, `${district}-den-2`, `${district}-den-3`, `${district}-elite`]) {
      const at = hunts.campAt(id) ?? anchor(s, id);
      expect(districtAt(at), id).toBe(district);
      const board = s.game.chapter!.contracts.boardAt(district);
      const floor = floorNear(at)?.id;
      const entries = GATES.filter((g) => g.from === floor || g.to === floor).map((g) => vec(g.at));
      expect(s.nav.path(board, at, 14000) || entries.some((p) => s.nav.path(p, at, 1600)), id).toBeTruthy();
      place(s, at);
      const foes = dens.of(id);
      expect(foes.length, id).toBeGreaterThanOrEqual(id.endsWith('elite') ? 1 : 3);
      expect(foes.length, id).toBeLessThanOrEqual(id.endsWith('elite') ? 1 : 6);
      for (const [i, foe] of foes.entries()) {
        expect(s.nav.nearest(foe.home, .8), id).toBeTruthy();
        expect(s.nav.path(at, foe.home, 1200), id).toBeTruthy();
        expect(foes.slice(0, i).every((f) => distance(f.home, foe.home) > 1.08), id).toBe(true);
        if (district !== 'square') expect(foe.awake, id).toBe(false);
      }
      if (id.endsWith('elite')) expect(foes[0].rank, id).toBe('elite');
    }
  }
}, 30000);

it('keeps a camp cleared through reload and refills from its entrance only when the player leaves', async () => {
  const s = await start(), id = 'station-den-1', at = anchor(s, id), { dens } = s.game.fight;
  place(s, at);
  expect(s.game.prompt?.text).toContain('Challenge Parcels');
  s.hand.tap('interact');
  s.tick();
  expect(dens.of(id).every((f) => f.awake)).toBe(true);
  for (const f of dens.of(id)) f.hit(strike);
  s.tick(20);
  expect(dens.cleared(id)).toBe(true);
  const next = await restored(s), to = next.game.fight.dens;
  place(next, at);
  expect(to.cleared(id)).toBe(true);
  expect(to.returnIn(id)).toBeGreaterThan(60);
  next.tick(66 * 60);
  expect(to.of(id)).toHaveLength(0);
  place(next, next.game.at('through-tower-station:yard-gate'));
  const returned = to.of(id);
  expect(returned).toHaveLength(3);
  expect(returned.some((f) => !!f.race || distance(f.home, f.pos) > 1)).toBe(true);
}, 30000);

it('reports the actual visit, records a sighting, and awards the Blue Rupture gear through the bypass encounter', async () => {
  const s = await start(62), { game } = s, { hunts } = game.chapter!, { dens } = game.fight;
  expect(hunts.report('vein')).toContain(point('vein-rare-2').name);
  place(s, anchor(s, 'vein-rare-2'));
  const f = dens.of('blue-rupture')[0];
  expect(f?.variant).toBe('blue_rupture');
  expect(f.rank).toBe('rare');
  expect(hunts.reports.find((r) => r.id === 'blue-rupture')?.rewarded).toBe(false);
  const valve = hunts.bypass;
  expect(valve).toBeTruthy();
  expect(s.nav.path(s.hero.pos, valve!, 1200)).toBeTruthy();
  place(s, valve!);
  f.wake();
  f.begin(f.kind.attacks.find((a) => a.id === 'freeze')!, game.fight.time + 2.55);
  s.tick();
  expect(game.prompt?.text).toBe('Open the pressure bypass');
  s.hand.tap('interact');
  s.tick();
  expect(f.act).toBeNull();
  expect(f.st).toBe('stagger');
  f.hit(strike);
  s.tick();
  expect(game.save.gear.rewards).toContain('blue-rupture');
  expect(hunts.reports.find((r) => r.id === 'blue-rupture')?.rewarded).toBe(true);
  const next = await restored(s);
  place(next, anchor(next, 'vein-rare-2'));
  expect(next.game.fight.dens.of('blue-rupture')).toHaveLength(0);
  expect(next.game.chapter!.hunts.reports.find((r) => r.id === 'blue-rupture')?.sightings).toEqual([point('vein-rare-2').name]);
}, 30000);
