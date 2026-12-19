// Fights in the real city: the foes' own ground, dens put on it by name, and the chase over streets and edges.
import { beforeAll, describe, expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { PLAN, STORY } from '../../src/city/plan';
import { Rng } from '../../src/core/rng';
import { bodyBlocked } from '../../src/core/safe-ground';
import { cellOf } from '../../src/core/space';
import { CityNav } from '../../src/foes/city-nav';
import { DISTRICTS, FOES } from '../../src/foes/data';
import { pathLength } from '../../src/foes/nav';
import { CityDens, DENS, settle } from '../../src/game/dens';
import { districtOf, groundOf, known } from '../../src/game/where';
import { M } from '../../src/metrics';
import { MAIN } from '../../src/quests/main';
import { PEOPLE } from '../../src/quests/people';
import { SIDES } from '../../src/quests/sides';
import { CITY, GROUND, town, vec, type Town } from '../world/town';
import { Ring } from '../combat/ring';

const cols = CITY.kit.columns, all = CityNav.all(cols), WILD = DISTRICTS.filter((d) => d.kinds.length);
let city: Town;
beforeAll(async () => { city = await town('netsUp'); }, 60000);

/** a hero in the city with its dens round them, and the cells coming and going as they move */
async function play(at: string, level: number) {
  const t = await town('netsUp'), p = groundOf(at, all);
  t.near(p);
  const ready = (q: { x: number; y: number; z: number }) => t.place.phys.hasCell(cellOf(q.x, q.y, q.z)) && t.place.phys.hasCell(cellOf(q.x, q.y - 2, q.z));
  const fight = new Fight({ place: t.place, hero: new Mover(t.place, p), nav: all, level, ready, seed: at }), dens = new CityDens(fight, cols, all), r = new Ring(fight);
  // (a quest's own den waits to be asked for)
  if (DENS.find((d) => d.id === at.replace('@', ':'))?.quest) dens.need(at.replace('@', ':'));
  const tick = r.tick.bind(r);
  let n = 0;
  r.tick = () => { if (n++ % 8 === 0) t.near(fight.hero.pos); dens.tick(); tick(); };
  return Object.assign(r, { dens, t });
}

describe('the foes\' ground', () => {
  it.each(WILD.map((d) => d.id))('%s: a body can stand where the nav says, on the city\'s own graph', (id) => {
    const nav = CityNav.of(cols, id as never), rng = new Rng(id), mine = GROUND.nodes.filter((n) => n.id.startsWith(`${id}/`) && n.kind !== 'piece');
    let good = 0;
    for (let s = 0; s < 150; s++) {
      const p = nav.nearest(vec(rng.pick(mine).at), 1.5);
      if (!p) continue;
      city.near(p);
      const h = city.place.phys.cast(p.x, p.y + 1, p.z, 0, -1, 0, 3);
      if (h && Math.abs(h.t - 1) < 0.4 && !bodyBlocked(city.place.phys, p.x, p.y + 0.1, p.z)) good++;
    }
    expect(good / 150).toBeGreaterThan(0.97);
  });
  it('walks only where the city\'s walk graph does, and falls where it falls', () => {
    const { out } = GROUND.edges(STORY.netsUp), rng = new Rng('ways');
    const nav = CityNav.of(cols, 'eighteen-steps'), mine = GROUND.nodes.filter((n) => n.id.startsWith('eighteen-steps/') && n.kind !== 'piece');
    let legs = 0, drops = 0;
    for (let s = 0; s < 60; s++) {
      const a = vec(rng.pick(mine).at), b = vec(rng.pick(mine.filter((n) => Math.hypot(n.at[0] - a.x, n.at[1] - a.y, n.at[2] - a.z) < 45)).at), way = nav.path(a, b);
      if (!way) continue;
      const from = GROUND.under(a.x, a.y + 0.2, a.z)!, seen = new Set([from]), queue = [from], goal = GROUND.under(b.x, b.y + 0.2, b.z)!;
      for (const k of queue) { if (seen.has(goal)) break; for (const n of out[k]) if (!seen.has(n)) { seen.add(n); queue.push(n); } }
      expect(seen.has(goal), `${JSON.stringify(a)} to ${JSON.stringify(b)}`).toBe(true);
      legs++;
      drops += way.filter((w) => w.drop).length;
    }
    expect(legs).toBeGreaterThan(30);
    expect(drops).toBeGreaterThan(0);
  });
});

describe('the dens', () => {
  it('stand at places the plan has, in Districts whose foes they are, and only the first lesson in the square', () => {
    for (const d of DENS) {
      expect(known(d.at), d.at).toBe(true);
      const district = DISTRICTS.find((x) => x.id === districtOf(d.at))!;
      expect(d.level, d.id).toBeGreaterThanOrEqual(district.level[0]); expect(d.level, d.id).toBeLessThanOrEqual(district.level[1]);
      for (const k of [...d.foes, ...(d.perches ?? [])]) expect(district.kinds, `${d.id} ${k}`).toContain(k);
    }
    const square = DENS.filter((x) => districtOf(x.at) === 'dragon-gate-square');
    expect(square.map((x) => [x.foes.length, x.quest])).toEqual([[2, true]]);
    for (const d of WILD) if (d.id !== 'dragon-gate-square') expect(DENS.filter((x) => districtOf(x.at) === d.id).length, d.id).toBeGreaterThan(2);
  });
  it('settle on firm ground of their own, apart, with a perch that sees and a friend to call', () => {
    const rows: string[] = [];
    let perches = 0, up = 0, calls = 0;
    for (const d of DENS) {
      const nav = CityNav.of(cols, districtOf(d.at)), a = settle(d, nav, cols), b = settle(d, CityNav.of(cols, districtOf(d.at)), cols);
      expect(a.foes.map((f) => f.at), d.id).toEqual(b.foes.map((f) => f.at));
      for (const f of a.foes) {
        city.near(f.at);
        expect(bodyBlocked(city.place.phys, f.at.x, f.at.y + 0.1, f.at.z), `${d.id} ${f.kind} ${JSON.stringify(f.at)}`).toBe(false);
        if (!f.perch) expect(nav.path(f.at, a.foes[0].at), `${d.id} ${f.kind}`).not.toBeNull();
        for (const g of a.foes) if (g !== f) expect(Math.hypot(f.at.x - g.at.x, f.at.y - g.at.y, f.at.z - g.at.z), `${d.id}: two on one spot`).toBeGreaterThan(1.5);
      }
      perches += d.perches?.length ?? 0; up += a.foes.filter((f) => f.perch).length; calls += a.callAt ? 1 : 0;
      rows.push(`${d.id}: ${a.foes.length}, ${a.foes.filter((f) => f.perch).length} up${a.callAt ? '' : ', nobody to call'}`);
    }
    console.info(`${DENS.length} dens, ${up}/${perches} on perches, ${calls} with a call point\n${rows.join('\n')}`);
    expect(calls).toBeGreaterThan(DENS.length * 0.8);
  });
});

describe('where people stand', () => {
  it('no den but a quest\'s own is near enough to spoil a talk', () => {
    const calm = new Set<string>(PEOPLE.map((p) => p.at));
    for (const q of [...MAIN, ...SIDES]) for (const s of q.steps) { for (const at of Object.values(s.cast ?? {})) calm.add(at); if (s.goal.do === 'use' || s.goal.do === 'look') calm.add(s.goal.at); }
    for (const d of DENS) {
      if (d.quest) continue;
      const { min, max } = settle(d, CityNav.of(cols, districtOf(d.at)), cols).box;
      for (const c of calm) { const p = groundOf(c, all), off = Math.hypot(Math.max(min.x - p.x, 0, p.x - max.x), Math.max(min.y - p.y, 0, p.y - max.y), Math.max(min.z - p.z, 0, p.z - max.z)); expect(off, `${d.id} and ${c}`).toBeGreaterThan(14); }
    }
  });
});

describe('a fight in the street', () => {
  it('is won by an ordinary player, and nobody in it leaves their own ground', async () => {
    let won = 0;
    for (const [at, level] of [['through-tower-station:toll-yard', 1], ['west-market:old-works', 2], ['eighteen-steps:heart', 3], ['taiping-ward:heart', 4], ['dragon-vein:main-street', 5]] as const) {
      const r = await play(at, level), bot = r.play(undefined, at), id = at.replace('@', ':');
      bot.goal = groundOf(at, all);
      const nav = r.dens.nav(districtOf(at));
      let off = 0, n = 0;
      r.run(100, () => {
        for (const f of r.fight.foes) if (f.alive && f.awake && f.grounded) { n++; if (!nav.nearest(f.pos, 1.2)) off++; }
        return r.fighter.down || r.fight.dens.cleared(id);
      });
      console.info(`${at}: ${r.fight.dens.cleared(id) ? 'won' : r.fighter.down ? 'lost' : 'not over'} in ${r.fight.time.toFixed(0)} s, off their ground ${off}/${n}`);
      if (r.fight.dens.cleared(id)) won++;
      expect(off / Math.max(1, n), at).toBeLessThan(0.01);
    }
    expect(won).toBeGreaterThanOrEqual(4);
  }, 120000);

  it.each([['up out of their reach', 'through-tower-station:platform'], ['into the next District', 'dragon-gate-square:upper-street']])('ends when the hero gets away %s: the foes a quest sent go home, and what was done to them stays done', async (_, to) => {
    const r = await play('through-tower-station:toll-yard', 1);
    r.run(0.5);
    const foes = [...r.fight.dens.of('through-tower-station:toll-yard')], nav = r.dens.nav('through-tower-station');
    expect(foes.length).toBe(3);
    foes.forEach((f) => { f.wake(); f.hp *= 0.5; });
    const there = groundOf(to, all);
    r.t.near(there);
    r.hero.teleport(there);
    let off = 0;
    expect(r.run(40, () => { for (const f of foes) if (f.grounded && !nav.nearest(f.pos, 1)) off++; return foes.every((f) => !f.awake && f.st === 'idle'); })).toBe(true);
    expect(off).toBe(0);
    for (const f of foes) expect(f.hp).toBe(f.maxHp * 0.5);
    expect(r.fight.fighting).toBe(false);
  });

  it('sleeps with its cells and wakes with them', async () => {
    const r = await play('west-market:old-works', 2);
    r.run(0.5);
    expect(r.fight.dens.of('west-market:old-works').length).toBe(4);
    const away = groundOf('eighteen-steps:road-out', all);
    r.hero.teleport(away); r.t.near(away);
    r.run(0.5);
    expect(r.fight.dens.of('west-market:old-works').length).toBe(0);
    const back = groundOf('west-market:old-works', all);
    r.hero.teleport(back); r.t.near(back);
    r.run(0.5);
    expect(r.fight.dens.of('west-market:old-works').length).toBe(4);
    expect(FOES.spawnFrom).toBeLessThan(M.streamKeep);
  });

  it('leaves the square in peace', async () => {
    for (const p of PLAN.districts.find((d) => d.id === 'dragon-gate-square')!.places) {
      const r = await play(p.id, 1);
      r.run(6);
      expect(r.fight.fighting, p.id).toBe(false);
      expect(r.fighter.hp).toBe(r.fighter.maxHp);
    }
  });
});

