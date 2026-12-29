import { expect, it } from 'vitest';
import { zone as foundry } from '../../src/districts/bell-round/zone';
import { zone as row } from '../../src/districts/engine-row/zone';
import { lamps } from '../../src/districts/red-door/lamps';
import { Lighting } from '../../src/life/lamps';
import { headAt, HOLDS, Rivets } from '../../src/life/rivets';
import { lampHint, nextLamp } from '../../src/zone/open/lamps';
import { metalPrompt } from '../../src/zone/open/rounds';
import racesPart from '../../src/zone/parts/races';
import { SaveShelf } from './saves/shelf';

it('the show starts facing the canopy and the bearing follows a turn', () => {
  const r = lamps[0]!, next = nextLamp(r, new Set(), r.start);
  expect(next).not.toBeNull();
  const lamp = r.lamps[next!]!;
  expect(lamp.id).toBe('canopy');
  expect(lampHint(lamp, r.start, r.facing + Math.PI)).toMatch(/↗.*canopy.*(up|above)/i);
  expect(lampHint(lamp, r.start, r.facing)).toMatch(/↙.*canopy/i);
  expect(lampHint(lamp, lamp.at, r.facing)).not.toMatch(/above|higher|below|down/i);
});

it('a step near the middle keeps the old bearing, but walking towards the other lamp switches it', () => {
  const r = lamps[0]!, index = (id: string) => r.lamps.findIndex(l => l.id === id);
  const rail = index('rail'), steps = index('south-steps'), a = r.lamps[rail]!.at, b = r.lamps[steps]!.at;
  const along = (k: number) => ({ x: a.x + k * (b.x - a.x), y: a.y, z: a.z + k * (b.z - a.z) });
  const lit = new Set<number>();
  expect(nextLamp(r, lit, along(0.45))).toBe(rail);
  expect(nextLamp(r, lit, along(0.55), rail)).toBe(rail);
  expect(nextLamp(r, lit, along(0.75), rail)).toBe(steps);
  lit.add(steps);
  expect(nextLamp(r, lit, b, steps)).toBe(rail);
});

it.each(lamps)('$name allows a different first lamp, keeps only completed results and never points back to a lit post', r => {
  const shelf = new SaveShelf('new-player');
  const begin = () => {
    const visit = shelf.visit(), saved = visit.file.hero.get(racesPart);
    return { visit, saved, q: new Lighting(r, saved, visit.earner, visit.city.clock) };
  };
  const a = begin();
  expect(a.q.tick(3, r.start)).toBeNull();
  expect(nextLamp(r, a.q.lit, r.start)).not.toBe(0);
  expect(a.q.tick(7, r.lamps[0]!.at)).toBe(0);
  expect(nextLamp(r, a.q.lit, r.lamps[0]!.at, 0)).not.toBe(0);
  a.visit.keep();
  const b = begin();
  expect(b.saved.best[r.id]).toBeUndefined();
  expect(b.q.lit.size).toBe(0);
  // Test the round's input at each post, independently of how the player reaches it.
  let feet = r.start;
  for (let i = 0; i < r.lamps.length; i++) {
    const n = nextLamp(r, b.q.lit, feet);
    expect(n).not.toBeNull();
    expect(b.q.lit.has(n!)).toBe(false);
    const post = r.lamps[n!]!;
    expect(lampHint(post, feet, r.facing)).toMatch(/\d+ m/);
    feet = post.at;
    expect(b.q.tick(6, feet)).toBe(n);
  }
  expect(nextLamp(r, b.q.lit, feet)).toBeNull();
  expect(b.q.over).not.toBeNull();
  b.visit.keep();
  const c = begin();
  expect(c.saved.best[r.id]).toBe(b.q.over!.time);
  expect(c.saved.splits[r.id]).toEqual(b.q.splits);
  expect(c.saved.paid).toEqual(b.saved.paid);
  expect(c.q.lit.size).toBe(0);
});

it.each([row.rounds![0]!, foundry.rounds![0]!])('$name identifies the selected metal and only reports a sound after tapping that piece', r => {
  const q = new Rivets(r, Math.random), name = r.bells ? 'Bell' : 'Rivet';
  const stand = (i: number) => ({ ...headAt(r, i), y: r.start.y });
  const out = { ...r.from, x: r.from.x - 4, z: r.from.z - 4 };
  expect(metalPrompt(q, out, null)?.press).toBe('walk');
  expect(metalPrompt(q, out, null, 0)?.text[0]).toMatch(/[↑↗→↘↓↙←↖]/);
  expect(metalPrompt(q, out, null, 0)?.text[0]).not.toBe(metalPrompt(q, out, null, Math.PI)?.text[0]);
  for (let i = 0; i < r.heads; i++) {
    const at = stand(i), p = metalPrompt(q, at, null);
    expect(q.before(at)).toBe(i);
    expect(p?.press).toBe('interact');
    expect(p?.text.toLowerCase()).toContain((name + ' ' + (i + 1)).toLowerCase());
    expect(p?.hold).toBeUndefined();
    q.hand(0.1, false, i);
    expect(q.hand(0.1, true, i)).toBe('tap');
    const heard = { i, sound: q.tap(i) };
    const said = metalPrompt(q, at, heard);
    if (heard.sound === 'rings') {
      expect(said?.text).toMatch(/rings/i);
      expect(said?.hold).toBeUndefined();
    } else {
      expect(said?.text).toMatch(/dull/i);
      expect(said?.hold).toBe(HOLDS);
    }
    const other = stand((i + 1) % r.heads);
    expect(metalPrompt(q, other, heard)).toEqual(metalPrompt(q, other, null));
  }
  expect(q.found).toBe(0);
  expect(q.wrong).toBe(0);
});
