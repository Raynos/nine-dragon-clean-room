import { describe, expect, it } from 'vitest';
import cook from '../../pages/day/cook.json';
import { NET, PLACES } from '../../pages/day/ground';
import { Days, since, type Resident, type Where } from '../../src/residents/day';
import { LIVES, passersBy } from '../../src/residents/lives';
import { Residents, type Person } from '../../src/residents/residents';
import { Track, Ways } from '../../src/residents/ways';
import { Clock, DAY } from '../../src/zone/clock';

const COOK = cook as unknown as Person, days = new Days(new Ways(NET), PLACES), clock = (t = 0): Clock => new Clock({ t, seed: 7 });
const gap = (a: Where, b: Where): number => Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y, a.pos.z - b.pos.z);
/** somebody, looked at every so many seconds: each time they are farther off than they can have walked, or come or go where one can see it */
function odd(at: (t: number) => Where, pace: number, from: number, secs: number, step: number): string[] {
  const out: string[] = []; let was = at(from);
  for (let t = from + step; t < from + secs; t += step) {
    const w = at(t), d = gap(w, was);
    if (d > pace * step + 0.02) out.push(`${t.toFixed(1)}: ${d.toFixed(2)} m in ${step} s`);
    if (w.inside !== was.inside && PLACES.every((p) => !p.inside || Math.hypot(w.pos.x - NET.points[p.id][0], w.pos.y - NET.points[p.id][1], w.pos.z - NET.points[p.id][2]) > pace * step + 0.02)) out.push(`${t.toFixed(1)}: comes or goes, and there is no door`);
    was = w;
  }
  return out;
}

describe('one resident, followed for a whole day', () => {
  const c = clock(), start = since(c), at = (t: number): Where => days.at(COOK, days.leg(COOK, t), t);
  it('goes everywhere the day says, on foot all the way, and is never seen to come or go but at a door', () => {
    expect(odd(at, COOK.pace, start, DAY + 60, 0.1)).toEqual([]);
    // the known bad one: somebody who is simply put where they should be
    const put = (t: number): Where => { const l = days.leg(COOK, t); return days.at(COOK, l, Math.max(t, l.there)); };
    expect(odd(put, COOK.pace, start, DAY, 0.1).length).toBeGreaterThan(5);
  });
  it('is put in place behind the loading screen: after that the first tick moves nobody further than a tick does', () => {
    const c = clock(600), all = new Residents(days, c, [COOK]), eye = { x: 0, y: 0, z: 0 }; all.settle(eye); const was = { ...all.one(COOK.id)!.pos }; c.tick(1 / 60); all.tick(eye); const now = all.one(COOK.id)!.pos;
    expect(Math.hypot(now.x - was.x, now.z - was.z)).toBeLessThan(COOK.pace / 60 + 1e-6); expect(all.street.length).toBe(new Residents(days, clock(600), [COOK]).tick(eye).length);
  });
  it('is at each thing of the day when its hour has come, walks there first, and does it for most of the time', () => {
    const seen: string[] = []; let there = 0;
    for (let t = start; t < start + DAY; t += 1) { const w = at(t); if (!w.onWay) { there++; const s = `${w.hour.at}: ${w.hour.do}`; if (seen[seen.length - 1] !== s) seen.push(s); } }
    expect(seen).toEqual(['kitchen: cooks', 'table 2: plays mahjong', 'upstairs 5: sleeps', 'store: works', 'kitchen: cooks', 'stall 2: buys', 'kitchen: cooks', 'eating 1: eats', 'upstairs 5: sleeps', 'kitchen: cooks']);
    expect(there / DAY).toBeGreaterThan(0.75);
    expect(days.where(COOK, clock(DAY * (3 + (24 - 18.5)) / 24)).inside).toBe(true);
  });
  it('is at the same place for everybody who asks at that moment, however they came to it, and the next day not quite at the same minute', () => {
    const long = new Residents(days, c, [COOK]), eye = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < 600; i++) { c.tick(1); long.tick(eye); }
    expect(new Residents(days, clock(600), [COOK]).one(COOK.id)!.pos).toEqual(long.one(COOK.id)!.pos);
    expect(days.leg(COOK, start + 600 + DAY).from).not.toBeCloseTo(days.leg(COOK, start + 600).from + DAY, 1);
  });
});
describe('what cannot be lived is said', () => {
  const who = (day: Resident['day'], id = 'x'): Resident => ({ id, seed: 3, pace: 1.2, day });
  it('a place that is not there, a way that is too long for the time, two on one stool', () => {
    expect(days.faults([COOK])).toEqual([]);
    expect(days.faults([who([{ from: 6, at: 'the moon', do: 'eats' }, { from: 20, at: 'home 0', do: 'sleeps' }])])).toEqual(['x: there is no place "the moon"']);
    expect(days.faults([who([{ from: 6, at: 'table 0', do: 'eats' }, { from: 6.5, at: 'home 0', do: 'sleeps' }])])[0]).toMatch(/^x: it is \d+ s to "home 0", and there are 60$|^x: it is \d+ s to "table 0"/);
    expect(days.faults([who([{ from: 9, at: 'home 0', do: 'sleeps' }, { from: 6, at: 'home 1', do: 'sleeps' }])])).toEqual(['x: the hours are not in order']);
    const goes = (stands: number, till: number): Resident[] => [who([{ from: 6, at: 'street 4', do: 'sweeps', stands }, { from: till, at: 'home 0', do: 'sleeps' }])];
    expect(days.faults(goes(5, 9))).toEqual([]); expect(days.faults(goes(500, 7))).toEqual(['x: no time to go round once from "street 4"']);
    expect(new Days(new Ways(NET), PLACES.map((p) => (p.id === 'street 4' ? { ...p, round: ['nowhere'] } : p))).faults(goes(5, 9))).toEqual(['x: the round from "street 4" cannot get to "nowhere"']);
    const sits: Resident['day'] = [{ from: 6, at: 'table 0', spot: 1, do: 'eats' }, { from: 20, at: 'home 0', do: 'sleeps' }];
    expect(days.faults([who(sits, 'a'), who(sits, 'b')])).toEqual(['b: sits where a sits, at "table 0 1"']);
  });
});
describe('a street full of them', () => {
  const folk = [COOK, ...passersBy(days, 120, 5, [COOK])];
  it('can all live like that: nobody jumps, nobody sits on somebody else', () => {
    expect(folk.length).toBeGreaterThan(110); expect(days.faults(folk)).toEqual([]);
    // (some of them really go round: a day where everybody stood still would pass all the rest)
    expect(folk.filter((p) => p.day.some((h) => h.stands !== undefined && days.leg(p, DAY * 2 + (h.from + 0.4) * DAY / 24).rounds > 0)).length).toBeGreaterThan(30);
    const bad = folk.flatMap((p) => odd((t) => days.at(p, days.leg(p, t), t), p.pace, since(clock()), DAY * 1.2, 0.5).map((s) => `${p.id} ${s}`));
    expect(bad.slice(0, 5)).toEqual([]);
  }, 60_000);
  it('changes four times a day: sweepers, trade, food and mahjong, a thin night', () => {
    const at = (hour: number) => { const all = new Residents(days, clock(((hour - 18.5 + 24) % 24) / 24 * DAY), folk).tick({ x: 0, y: 0, z: -40 }); return { all: all.length, of: (kind: string) => all.filter((a) => a.who.id.startsWith(kind)).length }; };
    const early = at(6), noon = at(11), evening = at(20.5), night = at(3);
    expect(early.of('sweeper')).toBeGreaterThan(early.all / 2); expect(noon.of('trader') + noon.of('porter') + noon.of('shopper')).toBeGreaterThan(noon.all / 2);
    expect(evening.all).toBeGreaterThan(20); expect(evening.of('sweeper')).toBe(0); expect(night.all).toBeGreaterThan(0); expect(night.all).toBeLessThan(evening.all / 5);
  });
  it('whoever is made up for a wide place is thought of again until the day can be walked, or is left out', () => {
    const wide = (k: number): Days => new Days(new Ways({ links: NET.links, points: Object.fromEntries(Object.entries(NET.points).map(([id, [x, y, z, b]]) => [id, [x, y, z * k, b] as const])) }), PLACES.map((p) => ({ ...p, spots: p.spots?.map((s) => ({ ...s, at: [s.at[0], s.at[1], s.at[2] * k] as const })) })));
    for (const k of [1.6, 40]) { const d = wide(k), all = passersBy(d, 60, 2); expect(d.faults(all)).toEqual([]); expect(all.length).toBeLessThanOrEqual(k === 40 ? 30 : 60); }
  });
  it('costs little however many are near: hardly anybody is worked out anew in a tick, and they are still where the clock says', () => {
    const c = clock(DAY * 0.05), many = passersBy(days, 1500, 9), r = new Residents(days, c, many), eye = { x: 0, y: 0, z: -40 }; r.tick(eye);
    let most = 0, all = 0, off = 0, asked = 0; const n = 1200, real = days.at.bind(days); days.at = (...a) => { asked++; return real(...a); };
    try {
      for (let i = 0; i < n; i++) {
        c.tick(1 / 60); asked = 0; const street = r.tick(eye); most = Math.max(most, asked); all += asked;
        if (i % 50 === 0) for (const a of street) { const p = many.find((x) => x.id === a.who.id)!, t = since(c), w = real(p, days.leg(p, t), t); off = Math.max(off, Math.hypot(a.pos.x - w.pos.x, a.pos.y - w.pos.y, a.pos.z - w.pos.z)); }
      }
    } finally { days.at = real; }
    // (as it was, everybody near was worked out in every tick: 1,500 of them)
    expect(many.length).toBeGreaterThan(1200); expect(most).toBeLessThan(120); expect(all / n).toBeLessThan(60); expect(off).toBeLessThan(0.45);
  }, 30_000);
  it('every kind of life is one of those that can be made up, and its voices are the street\'s', () => { expect(Object.keys(LIVES).length).toBeGreaterThan(5); expect(new Set(folk.slice(1).map((p) => p.id)).size).toBe(folk.length - 1); });
  it('nobody is ever handed over who is behind a door, and whoever is far off costs next to nothing', () => {
    const c = clock(), r = new Residents(days, c, folk);
    for (let i = 0; i < 300; i++) { c.tick(3); for (const a of r.tick({ x: 0, y: 0, z: -40 })) expect((a as unknown as { where: Where }).where.inside).toBe(false); }
    expect(r.tick({ x: 900, y: 0, z: 0 })).toHaveLength(0);
  });
});
describe('a way', () => {
  it('goes over the stair, and keeps to the right only where there is room', () => {
    const p = new Ways(NET).path('street 1', 'upstairs 5')!; expect(p).toContain('stair head'); expect(p[p.length - 1]).toBe('upstairs 5');
    const t = new Track([[0, 0, 0, 3], [0, 0, -10, 3], [0, 0, -20, 0]], 1); expect(t.at.map((v) => Math.round(v.x * 10) / 10)).toEqual([1, 1, 0]);
    expect(new Ways({ points: { a: [0, 0, 0], b: [1, 0, 0] }, links: [] }).path('a', 'b')).toBeNull();
  });
  it('is the shortest one, there and back, from everywhere to everywhere', () => {
    const ids = Object.keys(NET.points), at = new Map(ids.map((id, i) => [id, i])), n = ids.length, d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    const long = (a: string, b: string): number => { const p = NET.points[a], q = NET.points[b]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
    for (const [a, b] of NET.links) d[at.get(a)!][at.get(b)!] = d[at.get(b)!][at.get(a)!] = long(a, b);
    // (every point between every two: slow, and too simple to be wrong)
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
    const w = new Ways(NET); let worst = 0;
    for (const a of ids) for (const b of ids) { const p = w.path(a, b)!; worst = Math.max(worst, Math.abs(p.slice(1).reduce((s, x, i) => s + long(p[i], x), 0) - d[at.get(a)!][at.get(b)!])); }
    expect(worst).toBeLessThan(1e-6);
  });
});
