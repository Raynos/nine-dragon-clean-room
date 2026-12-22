// Row R4: guards who look for him, on ten streets one above the other. What they must never do is known as well: a guard who knows
// where he is without having seen him, one who stands before him out of nothing, and one who never gives up.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { Chase, type Told } from '../../src/guards/chase';
import type { Runner } from '../../src/guards/guard';
import { DEEDS, EASE, FOES, R, SAYS, TROUBLES, type Ease } from '../../src/guards/rules';
import { OWN_IDS } from '../../src/foes/kinds';
import { M } from '../../src/metrics';
import { PARTS } from '../../src/zone/all-parts';
import { DAY } from '../../src/zone/clock';
import part from '../../src/zone/parts/guards';
import { level, Run, town, v } from './town';

let t: Awaited<ReturnType<typeof town>>;
beforeAll(async () => { t = await town(); }, 120000);
const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

it('has a word for whatever comes up, and foes that exist', () => {
  for (const on of ['called', 'sees', 'loses', 'hears', 'below', 'crowd', 'sent off', 'told', 'held', 'fined', 'short', 'gives up', 'tired', 'walks behind', 'seen off', 'knows', 'struck']) expect(SAYS.some((s) => s.on === on), on).toBe(true);
  for (const [n, f] of Object.entries(FOES)) { expect(f).toHaveLength(TROUBLES[Number(n) - 1].guards); for (const k of f) expect(OWN_IDS).toContain(k); }
  // the plan's: 2, 4 and 8 (6 on a phone); 20, 40 and 60 s; a fine for the first two, the lifts shut in the third
  expect(TROUBLES.map((x) => [x.guards, x.phone, x.unseen, x.fine !== null, x.lifts])).toEqual([[2, 2, 20, true, false], [4, 4, 40, true, false], [8, 6, 60, false, true]]); expect(DEEDS.theft).toBe(1);
});

describe('twenty chases over three streets', () => {
  it('nobody gets stuck, nobody leaves the floor, and each of them ends', () => {
    const dice = new Rng(4), ends: Record<string, number> = {}, long: number[] = []; let met = 0, most = 0;
    for (let n = 0; n < 20; n++) {
      const from = 1 + (n % 6), up = n % 2 ? 1 : -1, first = Math.max(0, Math.min(9, from + (up > 0 ? 0 : 2))), r = new Run(t, v(10, level(first), 10), { seed: n + 1 }), deed = (['theft', 'theft', 'blows', 'squad'] as const)[n % 4];
      // he runs to the third street from there, and then to and fro on it, walking or running, for as long as they look for him
      r.chase.begin(deed, { at: { ...r.him.pos }, dir: null }); r.wait((n % 4) * 1.5); r.go(v(dice.range(-28, 28), level(first + up * 2), dice.next() < 0.5 ? 12 : -12), n % 3 ? M.runSpeed : 5.2);
      const seen = new Set<number>(); let stuck = 0;
      while (!r.end && r.t < 400) {
        r.tick(); for (const g of r.chase.guards) { seen.add(Math.round((g.pos.y - 60) / 8)); stuck = Math.max(stuck, g.stuck); }
        if (!r.way.length && n % 5 && r.chase.phase === 'hunt') r.go(v(dice.range(-28, 28), level(first + up * 2), dice.next() < 0.5 ? 12 : -12), 6);
      }
      expect(r.end, `chase ${n}`).toBeTruthy(); expect(stuck, `chase ${n}`).toBe(0); expect(r.off, `chase ${n}`).toBeLessThan(0.8); expect(r.t).toBeLessThan(R.most + 30);
      ends[r.end!] = (ends[r.end!] ?? 0) + 1; long.push(Math.round(r.t)); most = Math.max(most, seen.size); if (r.has('sees')) met++;
      // and they go home, out of the world where nobody sees it
      r.go(v(r.him.pos.x > 0 ? -29 : 29, r.him.pos.y, 0), M.walkSpeed); r.until(() => !r.chase.guards.length, 200); expect(r.chase.phase).toBe('quiet');
    }
    // (in most of them he has to shake them off, over three streets; some end by the collar, and none is over at once or goes on for ever)
    expect(met).toBeGreaterThanOrEqual(12); expect(most).toBe(3); expect(ends.caught).toBeGreaterThan(0); expect(ends.away).toBeGreaterThan(10); expect(Math.min(...long)).toBeGreaterThan(20); expect(Math.max(...long)).toBeLessThanOrEqual(R.most + 1);
    // (who only runs to and fro before their eyes runs until they are tired: that is the exception)
    expect(ends.tired ?? 0, JSON.stringify({ ends, long, met })).toBeLessThanOrEqual(2);
  }, 240000);
  it('are harder on hard, and easier on easy: twenty routes on one floor at his run, the same twenty for each', () => {
    // (the routes are drawn before the chase and differ from each other: the seed alone changes nothing, so the same route twice is no second run)
    const runs = (ease: Ease): Record<string, number> => {
      const ends: Record<string, number> = { caught: 0, away: 0, tired: 0 };
      for (let n = 0; n < 20; n++) {
        const dice = new Rng(100 + n), goals = Array.from({ length: 60 }, () => v(dice.range(-28, 28), level(3), [13, -13, 27, -27][Math.floor(dice.next() * 4)])), r = new Run(t, v(dice.range(-20, 20), level(3), 13), { seed: n + 1, ease: () => ease });
        r.chase.begin('theft', { at: { ...r.him.pos } }); r.until(() => r.chase.phase === 'hunt', 60);
        for (let i = 0; !r.has('held') && !r.end && r.t < 200; r.tick()) if (!r.way.length && i < goals.length) r.go(goals[i++], M.runSpeed);
        ends[r.has('held') ? 'caught' : r.end!]++;
      }
      return ends;
    };
    const easy = runs('easy'), normal = runs('normal'), hard = runs('hard'), all = JSON.stringify({ easy, normal, hard });
    expect(hard.caught, all).toBeGreaterThanOrEqual(normal.caught + 3); expect(easy.away, all).toBeGreaterThanOrEqual(normal.away + 3); expect(EASE.hard[0] * R.run).toBeLessThan(M.runSpeed);
  }, 60000);
  it('and one who is stuck is counted', () => {
    const r = new Run(t, v(10, level(3), 10)); r.street.way = (a, _b, done) => { done([{ ...a }], false); }; r.chase.begin('theft', { at: v(10, level(3), 10) }); r.wait(9); expect(Math.max(...r.chase.guards.map((g) => g.stuck))).toBeGreaterThan(0);
  });
});

describe('fair play', () => {
  /** loses them, then hides here or there: does what they do depend on it? */
  const apart = (Kind: typeof Chase): number => {
    const runs = [v(-29, level(3), 0), v(29, level(7), 29)].map((hide) => { const r = new Run(t, v(10, level(3), 10), { seed: 3 }, Kind); r.chase.begin('theft', { at: v(10, level(3), 10), dir: v(1, 0, 0) }); r.him.pos = hide; return r; });
    let far = 0; for (let i = 0; i < 9 / M.tick; i++) { for (const r of runs) r.tick(); runs[0].chase.guards.forEach((g, k) => { const o = runs[1].chase.guards[k]; if (o) far = Math.max(far, dist(g.pos, o.pos)); }); } return far;
  };
  it('they do the same wherever he hides, as long as nobody has seen or heard him; and a cheat is found out', () => {
    class Cheat extends Chase { override tick(dt: number, him: Runner): void { if (this.last) this.last.at = { ...him.pos }; super.tick(dt, him); } }
    // (both hide farther than any guard sees or hears, on the far side of houses)
    expect(apart(Chase)).toBeLessThan(0.01); expect(apart(Cheat)).toBeGreaterThan(5);
  });
  it('none of them comes or goes where he could see it', () => {
    const wrong = (Kind: typeof Chase): number => { const r = new Run(t, v(0, level(3), 14), {}, Kind); let n = 0, had = new Map<number, Vec>(); r.chase.begin('squad', { at: v(8, level(3), 14) }); for (let i = 0; i < 100 / M.tick; i++) { if (i % 600 === 0) r.go(v((i / 600) % 2 ? 24 : -24, level(3), 14), 6); r.tick(); const now = new Map(r.chase.guards.map((g) => [g.n, { ...g.pos }])); for (const [k, p] of now) if (!had.has(k) && r.street.shows(p, r.him)) n++; for (const [k, p] of had) if (!now.has(k) && r.street.shows(p, r.him)) n++; had = now; } return n; };
    class Pops extends Chase { override begin(deed: 'theft', o: { at: Vec }): void { super.begin(deed, { ...o, here: [{ pos: v(4, level(3), 14), facing: 0 }] }); } }
    expect(wrong(Chase)).toBe(0); expect(wrong(Pops as unknown as typeof Chase)).toBeGreaterThan(0);
  });
  it('the whistle goes before they come, and he can hear that they have him in sight', () => {
    const r = new Run(t, v(10, level(3), 10)); r.chase.begin('theft', { at: v(10, level(3), 10) }); expect(r.has('whistle', { why: 'called' })!.t).toBe(0); expect(r.chase.guards).toHaveLength(0); r.wait(R.calls - 0.2); expect(r.chase.guards).toHaveLength(0);
    r.until(() => !!r.has('sees'), 40); expect(r.has('whistle', { why: 'sees' })).toBeTruthy(); expect(r.chase.phase).toBe('hunt');
  });
});

describe('losing them', () => {
  const seen = (at: Vec, o = {}): Run => { const r = new Run(t, at, o); r.chase.begin('theft', { at: { ...at } }); r.until(() => r.chase.phase === 'hunt', 60); return r; };
  it('over a roof: they stand below, look up, and after twenty seconds without him they go', () => {
    const r = seen(v(14, level(9), 10)); r.him.pos = v(16.5, level(9) + 7.3, 22.5); r.wait(4); expect(r.chase.guards.some((g) => g.sees)).toBe(false); expect(r.chase.phase).toBe('search');
    r.wait(6); for (const g of r.chase.guards) expect(g.pos.y).toBeLessThan(level(9) + 1); r.until(() => !!r.end, 40); expect(r.end).toBe('away'); expect(r.has('over')!.trouble).toBe(1);
  });
  it('among people: they walk past him, and he who runs there is seen', () => {
    const some = [v(6, level(3), 13), v(5, level(3), 14.5), v(7.5, level(3), 14), v(6.5, level(3), 15.5), v(5.5, level(3), 12.6)], go = (pace: number): Run => { const r = new Run(t, v(6, level(3), 14), { crowd: () => some, seed: 2 }); r.chase.begin('theft', { at: v(-14, level(3), 12), dir: v(-1, 0, 0) }); r.way = []; if (pace) { const to = [v(7, level(3), 14.4), v(5.4, level(3), 13.6)]; for (let i = 0; i < 200; i++) r.way.push(to[i % 2]); r.pace = pace; } for (let i = 0; i < 60 / M.tick && !r.end && r.chase.phase !== 'hunt'; i++) r.tick(); return r; };
    expect(go(0).end).toBe('away'); expect(go(M.runSpeed).has('sees')).toBeTruthy();
  });
  it('and he who walks in among them while they are after him is one of many, until one of them stands beside him', () => {
    const some = [v(6, level(3), 13), v(5, level(3), 14.5), v(7.5, level(3), 14), v(6.5, level(3), 15.5), v(5.5, level(3), 12.6)], r = new Run(t, v(-12, level(3), 13), { crowd: () => some }); r.chase.begin('theft', { at: v(-12, level(3), 13) }); r.until(() => r.chase.phase === 'hunt', 60);
    r.go(v(5.8, level(3), 14), M.sprintSpeed); r.until(() => !r.way.length, 10); expect(r.chase.crowded(r.him)).toBe(true); r.wait(1); expect(r.chase.phase).toBe('search'); expect(r.has('says', { on: 'crowd' })).toBeTruthy();
    r.chase.guards[0].pos.x = 7; r.chase.guards[0].pos.z = 14.6; r.chase.guards[0].facing = Math.atan2(-1.2, -0.6); r.chase.guards[0].halt(); r.wait(0.5); expect(r.chase.phase).toBe('search');
  });
  it('in a home that likes him: its people say he is not there, and the time goes twice as fast; one that does not calls them in', () => {
    const at = v(10, level(3), 10), inn = (likes: boolean): Run => { const r = new Run(t, at, { home: (p) => (Math.abs(p.y - level(3)) < 2 && dist(p, v(28, level(3), 12)) < 2.5 ? { id: 'x', likes, door: v(25, level(3), 12) } : null) }); r.chase.begin('theft', { at }); r.until(() => r.chase.phase === 'hunt', 60); r.him.pos = v(28, level(3), 12); r.t = 0; r.until(() => !!r.end || !!r.has('held'), 120); return r; };
    const good = inn(true), bad = inn(false); expect(good.end).toBe('away'); expect(good.t).toBeLessThan(R.keeps + 20 / R.home + 1); expect(good.has('says', { on: 'sent off' })).toBeTruthy(); expect(bad.has('says', { on: 'told' })).toBeTruthy(); expect(bad.has('held')).toBeTruthy();
  });
  it('a noise brings them near, and only near', () => {
    const r = new Run(t, v(10, level(3), 14)); r.chase.begin('theft', { at: v(-10, level(3), 14), dir: v(-1, 0, 0) }); r.him.pos = v(-13, level(3), 25.5); r.until(() => r.chase.guards.some((g) => dist(g.pos, v(-10, level(3), 14)) < 3), 30);
    r.him.landed = 5; r.tick(); r.tick(); r.tick(); r.him.landed = 0; const known = (r.chase as unknown as { last: { at: Vec; heard: boolean } }).last; expect(known.heard).toBe(true); expect(dist(known.at, r.him.pos)).toBeCloseTo(R.ears, 1);
  });
  it('and at the latest after three minutes, whatever they see', () => {
    // he stands on a ledge in full sight, where nobody can get at him
    const r = seen(v(14, level(9), 10)); while (!r.end && r.t < 300) { r.him.pos = v(14, level(9) + 3.4, 12); r.him.vel = v(0, 0, 0); r.tick(); } expect(r.end).toBe('tired'); expect(r.t).toBeLessThan(R.most + 1);
    r.wait(20); expect(r.chase.on_).toBe(false);
    // (but nobody says that he is out of reach while he only runs up a stair)
    const s = seen(v(10, level(3), 10)); s.go(v(10, level(4), 10), 5); s.wait(9); expect(s.has('says', { on: 'below' })).toBeUndefined();
  });
});

describe('being caught, and what is kept of it', () => {
  it('whoever stands still is held, pays the fine, and is square with them', () => {
    const r = new Run(t, v(10, level(3), 10)); r.chase.begin('theft', { at: { ...r.him.pos }, of: 'dentist' }); r.until(() => !!r.has('held'), 60); expect(r.has('held')).toMatchObject({ fine: 30, short: false, of: 'dentist' }); expect(r.purse.coins).toBe(70);
    r.until(() => !!r.end, 6); expect(r.end).toBe('caught'); expect(r.save).toMatchObject({ wanted: null, caught: 1, away: 0 }); r.go(v(-29, level(3), 0), 2); r.until(() => !r.chase.guards.length, 200);
  });
  it('he who runs faster than they do is not caught by standing beside him for a moment, and with no money he gives what he has', () => {
    const r = new Run(t, v(10, level(3), 10)); r.purse.coins = 12; r.chase.begin('theft', { at: { ...r.him.pos } }); r.until(() => !!r.end, 60); expect(r.has('held')).toMatchObject({ fine: 12, short: true }); expect(r.purse.coins).toBe(0); expect(r.has('says', { on: 'short' })).toBeTruthy();
  });
  it('he who got away is known by his face, a day for a theft and four for a squad; a guard on his round knows him, and later does not', () => {
    const far = (deed: 'theft' | 'squad'): Run => { const r = new Run(t, v(10, level(3), 10)); r.chase.begin(deed, { at: v(-20, level(3), -10) }); r.him.pos = v(29, level(8), 29); r.until(() => !!r.end, 120); expect(r.end).toBe('away'); return r; };
    const a = far('theft'), b = far('squad'); expect(a.save.wanted).toMatchObject({ deed: 'theft', trouble: 1 }); expect((a.save.wanted!.until - a.save.wanted!.at) / DAY).toBeCloseTo(1, 5); expect((b.save.wanted!.until - b.save.wanted!.at) / DAY).toBeCloseTo(4, 5); expect(b.has('lifts', { shut: true })).toBeTruthy(); expect(b.heard.filter((h) => h.type === 'lifts')).toHaveLength(2);
    const meets = (later: number): Run => { const r = new Run(t, v(0, level(3), 13), { save: { ...a.save, wanted: { ...a.save.wanted! } }, clock: { now: a.save.wanted!.at + later } }); r.chase.round([v(-24, level(3), 13), v(24, level(3), 13)]); for (let i = 0; i < 40 / M.tick && !r.chase.on_; i++) r.tick(); return r; };
    expect(meets(DAY / 2).has('says', { on: 'knows' })).toBeTruthy(); expect(meets(DAY * 1.5).chase.on_).toBe(false);
  });
  it('is read back as it was, and nonsense is nothing', () => {
    expect(PARTS.some((p) => p.id === 'guards')).toBe(true); const w = { wanted: { deed: 'theft', trouble: 1, at: 5, until: 90, of: 'dentist' }, away: 2, caught: 1, beat: 0 }; expect(part.read(JSON.parse(JSON.stringify(w)))).toEqual(w);
    expect(part.read({ wanted: { deed: 4, until: 'x' }, away: -3, caught: 'many' })).toEqual(part.fresh()); expect(part.read(null)).toEqual(part.fresh());
  });
});

describe('blows', () => {
  it('who strikes one of them has a fight, then more of them; who is beaten there is held', () => {
    const start = (): Run => { const r = new Run(t, v(10, level(3), 10)); r.chase.begin('theft', { at: { ...r.him.pos } }); r.until(() => r.chase.guards.some((g) => dist(g.pos, r.him.pos) < 2), 60); r.chase.struck(r.chase.guards[0]); return r; };
    const r = start(), foes = r.has('fight')!.foes; expect(foes.length).toBeGreaterThan(0); expect(foes[0].kind).toBe('baton'); expect(r.chase.phase).toBe('fight'); r.wait(3); expect(r.end).toBeUndefined();
    r.chase.fought('won', { ...r.him.pos }); expect(r.chase.trouble).toBe(3); expect(r.save.beat).toBe(1); r.him.pos = v(29, level(3), 29); r.wait(R.again - 1); expect(r.chase.guards.length).toBeLessThan(2); r.wait(16); expect(r.chase.guards.length).toBeGreaterThanOrEqual(6);
    const l = start(); l.chase.fought('lost', { ...l.him.pos }, [{ pos: v(11, level(3), 10), facing: 0 }]); expect(l.has('held')).toMatchObject({ fine: 100 }); l.until(() => !!l.end, 6); expect(l.save.wanted).toBeNull();
    const f = start(); f.chase.fought('fled', { ...f.him.pos }, [{ pos: v(11, level(3), 10), facing: 0 }]); expect(f.chase.on_).toBe(true); expect(f.chase.trouble).toBe(2);
  });
});
it('walks behind him when he has been put out, and lets go of him a little further on', () => {
  const r = new Run(t, v(10, level(3), 10)); r.chase.behind([{ pos: v(8, level(3), 10), facing: 0 }, { pos: v(7, level(3), 11), facing: 0 }], v(8, level(3), 10)); r.go(v(28, level(3), 10), 1.8); r.wait(4); for (const g of r.chase.guards) { expect(dist(g.pos, r.him.pos)).toBeGreaterThan(2); expect(dist(g.pos, r.him.pos)).toBeLessThan(6.5); }
  r.until(() => !!r.end, 20); expect(r.end).toBe('seen off'); expect(r.save).toEqual(part.fresh());
});
const _: Told['type'] = 'whistle'; void _;
