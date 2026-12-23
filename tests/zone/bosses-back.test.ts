// A head of a district stands there again half an hour of play after he was beaten; a sure piece he leaves only the first time.
import { describe, expect, it } from 'vitest';
import type { Zone } from '../../src/zone/open';
import luk from '../../src/zone/open/luk';
import tsang from '../../src/zone/open/tsang';
import type { Shelf } from '../../src/zone/saves';
import { City, HEAD_BACK, Visit } from '../../src/zone/visit';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const visitOf = (s: Shelf): Visit => new Visit(new City(s), s);

describe('a head of a district who was beaten', () => {
  it('is back after half an hour of play, and a page closed in between changes nothing', () => {
    const s = shelf(), v = visitOf(s); expect(v.headBack('yiu')).toBe(0); v.earner.person.played = 500; v.beatHead('yiu'); expect(v.headBack('yiu')).toBe(HEAD_BACK);
    const w = visitOf(s); w.earner.person.played = 500 + HEAD_BACK - 1; expect(w.headBack('yiu')).toBe(1); w.earner.person.played += 1; expect(w.headBack('yiu')).toBe(0);
    // (beaten once more it begins anew, and his name is there once)
    w.beatHead('yiu'); expect(w.headBack('yiu')).toBe(HEAD_BACK); expect(w.won.heads).toEqual(['yiu']);
  });
  it('is there at once in a save that knows the win and not when it was; and a broken time does no harm', () => {
    const s = shelf(), v = visitOf(s); v.won.heads.push('luk'); expect(v.headBack('luk')).toBe(0);
    v.beatHead('tsang'); v.earner.person.played = 0; expect(v.headBack('tsang')).toBeLessThanOrEqual(HEAD_BACK);
  });
  it.each([['luk', luk], ['tsang', tsang]] as const)('%s keeps to it', (id, part) => {
    const v = visitOf(shelf()), at = { at: { x: 0, y: 0, z: 0 }, facing: 0 }, o = { game: { marks: { [id]: at } }, visit: v } as unknown as Zone;
    expect(part.begin(o)).toBeTruthy(); v.beatHead(id); expect(part.begin(o)).toBeUndefined(); v.earner.person.played += HEAD_BACK; expect(part.begin(o)).toBeTruthy();
  });
});
