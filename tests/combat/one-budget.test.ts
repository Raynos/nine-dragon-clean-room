// Two camps that fight him at once, with their shots, share one attack budget. On a bare floor, with nothing of a city.
//
// Eight fights of 15 seconds for each level, in which he is kept alive. Who may attack at once is a rule, and holds in each of
// them. Whether a certain camp comes to its turn, or a blow happens to land from behind the camera, is how one fight went, and
// is asked of all eight together.
import { describe, expect, it } from 'vitest';
import type { KindId } from '../../src/foes/data';
import type { Den } from '../../src/foes/dens';
import { Director } from '../../src/foes/director';
import { M } from '../../src/metrics';
import { tellLive } from '../../src/combat/events';
import type { Fight } from '../../src/combat/fight';
import { ring } from './ring';

const NORTH = 'north', SOUTH = 'south', SECS = 15, FIGHTS = 8;
const camp = (id: string, z: number, level: number, kinds: KindId[]): Den => ({
  id, name: id, level, once: true, box: { min: { x: -14, y: 49, z: -14 }, max: { x: 14, y: 55, z: 14 } },
  foes: kinds.map((kind, i) => ({ kind, rare: false, at: { x: (i - 1) * 2.4, y: 50, z: kind === 'toll_shooter' ? z * 1.7 : z } })),
});

/** the fault this is here to catch: every camp hands out places of its own, and knows nothing of the others' */
function eachItsOwn(fight: Fight): void {
  const all = fight.director, camps = new Map<string, Director>();
  const of = (den: string): Director => { let d = camps.get(den); if (!d) camps.set(den, d = new Director()); return d; };
  all.ask = (foe, attack, wind, now) => of(foe.den).ask(foe, attack, wind, now);
  all.grant = (now, level, start, inView) => {
    for (let i = all.tells.length - 1; i >= 0; i--) if (!tellLive(all.tells[i])) all.tells.splice(i, 1);
    for (const [den, d] of camps) { d.tells.length = 0; d.tells.push(...all.tells.filter((t) => t.foe.den === den)); d.grant(now, level, start, inView); }
  };
}

async function both(level: number, seed: number, broken = false) {
  const r = await ring({ level, seed, dens: [camp(NORTH, -6, level + 1, ['cleaver_boy', 'cleaver_boy', 'cleaver_boy']), camp(SOUTH, 6, level + 1, ['cleaver_boy', 'toll_shooter', 'cleaver_boy'])] });
  const { fight, look } = r, { fighter } = fight;
  if (broken) eachItsOwn(fight);
  const n = { most: 0, cross: 0, overlap: 0, flight: 0, hits: 0, hidden: Infinity, costly: Infinity, untold: 0 }, sources = new Set<string>(), told = new Set<number>();
  fight.on((e) => {
    if (e.type === 'tell') told.add(e.tell.id);
    if (e.type !== 'hurt') return;
    const warned = fight.time - e.tell.t0;
    if (!told.has(e.tell.id)) n.untold++;
    if (!fight.inView(e.tell.foe)) n.hidden = Math.min(n.hidden, warned);
    if (e.amount > fighter.maxHp * 0.25) n.costly = Math.min(n.costly, warned);
    n.hits++;
  });
  for (const id of [NORTH, SOUTH]) fight.dens.engage(id);
  for (let i = 0; i < SECS / M.tick; i++) {
    if (i % 30 === 0) fighter.hp = fighter.maxHp;
    // he looks from one camp to the other, and away from a blow in the moment it lands: so some come from outside the picture
    if (i % 100 === 0) look.yaw = (i / 100) % 2 ? Math.PI : 0;
    const swing = n.hidden === Infinity && fight.director.tells.find((t) => t.locked && !t.struck && !t.done && t.attack.strike === 'arc' && t.strikeAt - fight.time <= 0.05), was = look.yaw;
    if (swing) look.yaw = Math.atan2(swing.foe.pos.x - fight.hero.pos.x, swing.foe.pos.z - fight.hero.pos.z);
    r.tick();
    look.yaw = was;
    const at = new Set(fight.foes.filter((f) => f.act && !f.act.over && f.awake));
    for (const shot of fight.shots.live) if (shot.by !== 'hero') { at.add(shot.by); n.flight++; }
    for (const f of at) sources.add(f.den);
    n.most = Math.max(n.most, at.size);
    if (new Set([...at].map((f) => f.den)).size > 1) n.cross++;
    if ([NORTH, SOUTH].every((id) => fight.foes.some((f) => f.awake && f.den === id))) n.overlap++;
  }
  return { ...n, down: fighter.down, sources: [...sources].sort() };
}

describe('two camps at once', () => {
  it.each([3, 6])('share one attack budget at level %d (eight fights of 15 s, in which he is kept alive)', { timeout: 120_000 }, async (level) => {
    const all: Awaited<ReturnType<typeof both>>[] = [], slots = level <= 3 ? 1 : 2;
    for (let seed = 1; seed <= FIGHTS; seed++) {
      const f = await both(level, seed), which = `seed ${seed}`;
      all.push(f);
      expect(f.down, which).toBe(false); expect(f.untold, which).toBe(0);
      expect(f.overlap, which).toBeGreaterThan(60);
      expect(f.most, which).toBeLessThanOrEqual(slots);
      if (level <= 3) expect(f.cross, which).toBe(0);
      expect(f.hidden, which).toBeGreaterThanOrEqual(0.6 - 1e-6);
      expect(f.costly, which).toBeGreaterThanOrEqual(1.2 - 1e-6);
    }
    const some = (is: (f: (typeof all)[number]) => boolean): number => all.filter(is).length;
    expect(some((f) => f.most === slots)).toBeGreaterThan(0);
    if (level > 3) expect(some((f) => f.cross > 0), 'both at once, where there are two places').toBeGreaterThan(0);
    expect(some((f) => f.sources.length === 2), 'both camps came to their turn').toBeGreaterThanOrEqual(FIGHTS - 1);
    expect(some((f) => f.hidden < Infinity), 'a blow from outside the picture').toBeGreaterThan(0);
    expect(some((f) => f.costly < Infinity), 'a blow that cost a quarter').toBeGreaterThan(0);
    expect(some((f) => f.flight > 0), 'a shot on its way').toBeGreaterThan(0);
    expect(some((f) => f.hits > 0), 'a blow that landed').toBeGreaterThan(0);
  });
  it.each([3, 6])('and a budget for each camp is seen at level %d', { timeout: 60_000 }, async (level) => {
    const f = await both(level, 1, true);
    expect(f.most).toBeGreaterThan(level <= 3 ? 1 : 2);
    if (level <= 3) expect(f.cross).toBeGreaterThan(0);
  });
});
