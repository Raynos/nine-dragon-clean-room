import { expect, it } from 'vitest';
import { CONNECTION_FLAGS } from '../../src/chapter/connections';
import { readHunts } from '../../src/chapter/hunts';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { districtAt } from '../../src/chapter/connections';
import { floorNear, GATES, ORDER, point, POINTS, role } from '../../src/ground/atlas';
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
      const entrance = hunts.entrance(id)!;
      expect(s.nav.nearest(entrance, .65), id).toBeTruthy();
      expect(s.nav.path(entrance, at, 3400), id).toBeTruthy();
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
        expect(foe.awake, id).toBe(false);
      }
      if (id.endsWith('elite')) expect(foes[0].rank, id).toBe('elite');
    }
  }
}, 30000);

it('dispatches all cleared camps and resident elites through real lanes and leaves them passive on arrival', async () => {
  const s = await start(), { dens } = s.game.fight, { hunts } = s.game.chapter!;
  for (const district of ORDER) for (const [slot, wait] of [['den-1', 65], ['den-2', 75], ['den-3', 85], ['elite', 90]] as const) {
    const id = `${district}-${slot}`, post = hunts.campAt(id)!, door = hunts.entrance(id)!;
    place(s, post);
    const number = dens.of(id).length;
    expect(number, id).toBeGreaterThanOrEqual(slot === 'elite' ? 1 : 3);
    for (const f of dens.of(id)) {
      f.hit(strike);
      if (f.st === 'fallen') f.hit(strike);
    }
    s.tick(5);
    expect(dens.cleared(id), id).toBe(true);
    expect(dens.returnIn(id), id).toBeGreaterThan(wait - 1);
    expect(dens.returnIn(id), id).toBeLessThanOrEqual(wait);
    s.game.fight.time += 91;
    s.game.save.seconds += 91;
    s.tick(2);
    expect(dens.of(id), id).toHaveLength(0);
    const candidates = [10, 14, 20].flatMap((r) => Array.from({ length: 32 }, (_, i) => {
      const a = Math.PI * i / 16;
      return s.nav.nearest({ x: post.x + Math.sin(a) * r, y: post.y, z: post.z + Math.cos(a) * r }, 3);
    }));
    const off = candidates.find((q) => q && districtAt(q) === district && distance(q, post) > 9 && distance(q, door) > 6 && s.nav.path(q, post, 4000));
    expect(off, id).toBeTruthy();
    place(s, off!);
    s.tick(55);
    const back = dens.of(id);
    expect(back, id).toHaveLength(number);
    expect(back.every((f) => !f.awake), id).toBe(true);
    expect(back.some((f) => f.race || distance(f.home, f.pos) > 1), id).toBe(true);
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

it('preserves a partially cleared camp and finishes its cooldown even when saved on the kill frame', async () => {
  const s = await start(), id = 'station-den-1', at = anchor(s, id), { dens } = s.game.fight;
  place(s, at);
  const [beaten, ...remaining] = dens.of(id);
  expect(remaining).toHaveLength(2);
  const places = remaining.map((f) => f.place);
  beaten.hit(strike);
  const coins = s.game.progress.save.coins;
  expect(s.game.save.hunts?.partial[id].missing).toEqual([beaten.place]);

  const next = await restored(s), resumed = next.game.fight.dens;
  place(next, at);
  expect(resumed.of(id).map((f) => f.place)).toEqual(places);
  expect(next.game.progress.save.coins).toBe(coins);
  for (const f of resumed.of(id)) f.hit(strike);
  expect(next.game.save.hunts?.partial[id]).toBeUndefined();

  const last = await restored(next);
  place(last, at);
  expect(last.game.fight.dens.cleared(id)).toBe(true);
  expect(last.game.fight.dens.of(id)).toHaveLength(0);
  expect(last.game.fight.dens.returnIn(id)).toBeGreaterThan(60);
}, 30000);

it('reads older camp saves and accepts only unexpired partial rosters of known camps', () => {
  const returnAt = { 'station-den-3': 140 };
  expect(readHunts({ returnAt }, 100)).toEqual({ returnAt, partial: {}, defeated: {} });
  const partial = {
    'station-den-1': { missing: [1, 1, -1, 2.3, 6, '0'], replaceAt: 500 },
    'station-den-2': { missing: [0], replaceAt: 99 },
    'station-den-3': { missing: [0], replaceAt: 130 },
    'station-elite': { missing: [0], replaceAt: 130 },
    'unknown-den-1': { missing: [0], replaceAt: 130 },
  };
  expect(readHunts({ returnAt, partial }, 100).partial).toEqual({
    'station-den-1': { missing: [1], replaceAt: 190 },
  });
});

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

it('moves Red Thread between real sites and keeps the existing grip reward across reload', async () => {
  const s = await start(0), { hunts } = s.game.chapter!, { dens } = s.game.fight;
  const first = anchor(s, 'square-rare-1'), second = anchor(s, 'square-rare-2');
  expect(hunts.report('square')).toContain(point('square-rare-1').name);
  expect(hunts.report('square')).toContain('Lv 2 Rare');
  expect(hunts.reports.some((r) => r.id === 'red-thread')).toBe(false);
  place(s, first);
  expect(s.game.log.flag('thread-seen')).toBe(true);
  const f = dens.of('red-thread')[0];
  expect(f?.variant).toBe('red_thread');
  expect(f.awake).toBe(false);
  f.hit(strike);
  s.tick(11);
  expect(s.game.log.flag('thread-grip')).toBe(true);
  expect(s.game.save.gear.rewards).toContain('red-thread');
  const next = await restored(s);
  place(next, first);
  expect(next.game.fight.dens.of('red-thread')).toHaveLength(0);
  next.game.save.seconds = 123;
  place(next, second);
  expect(distance(next.game.fight.dens.of('red-thread')[0].home, second)).toBeLessThan(1);
  const r = next.game.chapter!.hunts.reports.find((p) => p.id === 'red-thread');
  expect(r?.sightings).toEqual([point('square-rare-1').name, point('square-rare-2').name]);
  expect(r?.rewarded).toBe(true);
}, 30000);

it('reports a visitor away between visits and records the new site when the Courier finds it', async () => {
  const s = await start(64), { game } = s, { hunts } = game.chapter!, { dens } = game.fight;
  const first = anchor(s, 'square-rare-1'), second = anchor(s, 'square-rare-2');
  place(s, first);
  expect(hunts.report('square')).toContain(point('square-rare-1').name);
  game.save.seconds = 66;
  s.tick();
  expect(hunts.report('square')).toContain(point('square-rare-1').name);
  place(s, anchor(s, 'square-den-2'));
  expect(hunts.report('square')).toBe('Red Thread · Away · Next visit in 54 s');
  expect(dens.of('red-thread')).toHaveLength(0);
  game.save.seconds = 120;
  place(s, second);
  expect(hunts.report('square')).toContain(point('square-rare-2').name);
  expect(hunts.reports.find((r) => r.id === 'red-thread')?.sightings).toEqual([
    point('square-rare-1').name, point('square-rare-2').name,
  ]);
}, 30000);

it('reports a visitor lost to the city through reload and withholds the player reward', async () => {
  const s = await start(), { game } = s, { hunts } = game.chapter!, { dens } = game.fight;
  const first = anchor(s, 'square-rare-1');
  place(s, first);
  dens.of('red-thread')[0].overboard();
  expect(hunts.report('square')).toContain('Away');
  expect(game.save.gear.rewards).not.toContain('red-thread');
  const next = await restored(s);
  place(next, first);
  expect(next.game.chapter!.hunts.report('square')).toContain('Away');
  expect(next.game.fight.dens.of('red-thread')).toHaveLength(0);
}, 30000);

it('records and pays the other four named sightings in their own districts', async () => {
  const s = await start(1), { dens } = s.game.fight, { hunts } = s.game.chapter!;
  const visits = { station: 'night-porter', market: 'glass-eel', steps: 'bell-runner', ward: 'pale-sister' } as const;
  for (const [district, id] of Object.entries(visits)) {
    const p = point(`${district}-rare-1`);
    place(s, anchor(s, p.id));
    const f = dens.of(id)[0];
    expect(f?.rank, id).toBe('rare');
    expect(f.awake, id).toBe(false);
    expect(hunts.reports.find((r) => r.id === id)?.sightings, id).toContain(p.name);
    f.hit(strike);
    s.tick(8);
    expect(s.game.save.gear.rewards, id).toContain(id);
    expect(hunts.reports.find((r) => r.id === id)?.rewarded).toBe(true);
  }
}, 30000);

it('finds each named visitor at every advertised site and can use the local devices there', async () => {
  const s = await start(), { game } = s, { dens } = game.fight, { hunts } = game.chapter!;
  const ids = ['red-thread', 'night-porter', 'glass-eel', 'bell-runner', 'pale-sister', 'blue-rupture'];
  let round = 0;
  for (const [districtIndex, district] of ORDER.entries()) {
    const id = ids[districtIndex], sites = POINTS.filter((p) => p.kind === 'rare' && p.district === district);
    expect(sites.length, district).toBeGreaterThan(1);
    for (const [siteIndex, p] of sites.entries()) {
      while (++round % sites.length !== siteIndex) { /* advance to this visitor's round */ }
      game.save.seconds = round * 120 + 1 - districtIndex * 13;
      const at = anchor(s, p.id);
      expect(districtAt(at), p.id).toBe(district);
      expect(s.nav.nearest(at, .8), p.id).toBeTruthy();
      place(s, at);
      const foe = dens.of(id)[0];
      expect(foe?.rank, p.id).toBe('rare');
      expect(distance(foe.home, at), p.id).toBeLessThan(1);
      expect(hunts.report(district), p.id).toContain(p.name);
      expect(hunts.reports.find((r) => r.id === id)?.sightings, p.id).toContain(p.name);
      expect(game.prompt?.text, p.id).toContain(foe.name);
      if (district === 'vein') {
        const bypass = hunts.bypass;
        expect(bypass && s.nav.lineClear(foe.home, bypass), p.id).toBeTruthy();
      }
      if (district === 'ward') {
        dens.engage(id);
        expect(foe.mirror?.alive, p.id).toBe(true);
      }
      foe.hit(strike);
      s.tick(8);
    }
  }
}, 30000);

it('keeps Pale Sister’s broken mirror through streaming and reload, then equips a new one next visit', async () => {
  const s = await start(68), id = 'pale-sister', { dens } = s.game.fight;
  const first = anchor(s, 'ward-rare-2'), second = anchor(s, 'ward-rare-1');
  place(s, first);
  dens.engage(id);
  const sister = dens.of(id)[0], mirror = sister.mirror;
  expect(mirror?.alive).toBe(true);
  mirror!.hit(strike);
  expect(sister.mirror).toBeNull();
  const coins = s.game.progress.save.coins;

  place(s, anchor(s, 'vein-rare-1'));
  s.tick(17 * 60);
  expect(dens.of(id)).toHaveLength(0);
  place(s, first);
  expect(dens.of(id)[0]).not.toBe(sister);
  dens.engage(id);
  expect(dens.of(id)[0].mirror).toBeNull();

  const next = await restored(s), fresh = next.game.fight.dens;
  place(next, first);
  fresh.engage(id);
  expect(fresh.of(id)[0].mirror).toBeNull();
  expect(next.game.progress.save.coins).toBe(coins);
  fresh.of(id)[0].hit(strike);
  expect(next.game.save.gear.rewards).toContain(id);
  next.game.save.seconds = 189;
  place(next, second);
  fresh.engage(id);
  expect(fresh.of(id)[0].mirror?.alive).toBe(true);
}, 30000);
