import { describe, expect, it } from 'vitest';
import { AGAIN, FIRST, okName, PadReader, type PadLike } from '../../src/menu/pad';
import { gearPage } from '../../src/menu/pages/gear';
import { isLive, type Page, type Row } from '../../src/menu/data';
import { EASE, type EaseId } from '../../src/combat/ease';
import { SAYS } from '../../src/menu/pages/ease';
import easePart from '../../src/zone/parts/ease';
import { Director } from '../../src/foes/director';
import { newGear } from '../../src/game/items';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { sample } from './sample';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
const named = (p: Page): string[] => p.rows().filter(isLive).map((r) => ('go' in r ? r.go : 'act' in r ? r.act : 'slide' in r ? r.slide : 'pick' in r ? r.pick : r.key));
const words = (p: Page): string => p.rows().map((r: Row) => Object.values(r).filter((x) => typeof x === 'string').join(' ')).join('\n');

describe('a gamepad in a menu', () => {
  const pad = (down: number[] = [], axes = [0, 0]): PadLike[] => [{ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i) })), axes }];
  it('says a press once, and a held direction again and again', () => {
    const r = new PadReader();
    r.read(pad(), 0);
    expect(r.read(pad([13]), 1)).toEqual(['down']);
    expect(r.read(pad([13]), 1 + FIRST / 2)).toEqual([]);
    expect(r.read(pad([13]), 1.01 + FIRST)).toEqual(['down']);
    expect(r.read(pad([13]), 1.02 + FIRST + AGAIN)).toEqual(['down']);
    r.read(pad(), 3);
    expect(r.read(pad([0]), 4)).toEqual(['ok']);
    expect(r.read(pad([0]), 9)).toEqual([]);
  });
  it('does not take what was held before the menu came', () => {
    const r = new PadReader();
    expect(r.read(pad([0]), 0)).toEqual([]);
    expect(r.read(pad([0]), 5)).toEqual([]);
    expect(r.ok).toBe(false);
    r.read(pad(), 6);
    expect(r.read(pad([0]), 7)).toEqual(['ok']);
  });
  it('reads the stick one way at a time, and not when it trembles', () => {
    const r = new PadReader();
    r.read(pad(), 0);
    expect(r.read(pad([], [0.2, 0.4]), 1)).toEqual([]);
    expect(r.read(pad([], [0.3, 0.9]), 1.1)).toEqual(['down']);
    expect(r.read(pad([], [0.3, 0.45]), 1.2)).toEqual([]);
    expect(r.read(pad([], [0, 0]), 1.3)).toEqual([]);
    expect(r.read(pad([], [-0.9, 0]), 1.4)).toEqual(['left']);
  });
});

describe('easy, normal, hard', () => {
  const choose = (p: Page, id: EaseId): void => { const r = p.rows().find((x) => 'pick' in x); if (!r || !('pick' in r)) throw new Error('no choice'); r.set(id); };
  it('is Normal in a save from before there was a choice, or one that says nonsense', () => {
    for (const raw of [undefined, {}, { level: 'nightmare' }, { level: 'toString' }, { level: 3 }]) expect(easePart.read(raw).level).toBe('normal');
  });
  it('says what each one changes, and says it true', () => {
    for (const id of ['easy', 'normal', 'hard'] as const) expect(SAYS[id].match(/[.!?]/g), id).toHaveLength(1);
    // (the sentences name these: when the numbers move, the words have to)
    expect([1, 3, 4, 20].map((l) => Director.slots(EASE.easy.pace(l)))).toEqual([1, 1, 1, 1]);
    expect([1, 3, 4, 20].map((l) => Director.slots(EASE.normal.pace(l)))).toEqual([1, 1, 2, 2]);
    expect([1, 3, 4, 20].map((l) => Director.slots(EASE.hard.pace(l)))).toEqual([2, 2, 2, 2]);
    expect([EASE.easy.unseen, EASE.hard.unseen, EASE.easy.saves]).toEqual(['never', 'strikes', true]);
    expect(EASE.easy.warns > 1 && EASE.easy.hurts < 1 && EASE.hard.warns < 1 && EASE.hard.hurts > 1).toBe(true);
  });
});

describe('the pages', () => {
  it('puts on the better sword, and keeps the old one', () => {
    const gear = { ...newGear(), worn: { blade: { id: 1, base: 'rail-jian' as const, grade: 0 as const, level: 1 } }, bag: [{ id: 2, base: 'carp-jian' as const, grade: 2 as const, level: 2 }] };
    const sword = gearPage(gear, 2).rows()[0];
    if (!('go' in sword)) throw new Error('the first row is the sword');
    expect(sword.note).toContain('better in the bag');
    const row = sword.open().rows().find((r) => 'act' in r)!;
    if ('act' in row) row.do();
    expect([gear.worn.blade.id, gear.bag[0].id]).toEqual([2, 1]);
  });
  it('calls the button that says yes by what is written on it', () => {
    expect(['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'Wireless Controller', 'Xbox Wireless Controller', 'Pro Controller (Vendor: 057e Product: 2009)', undefined].map((id) => okName(id))).toEqual(['A', '✕', '✕', 'A', 'B', 'A']);
  });
  it('says once how much worse a thing is', () => {
    const s = shelf(); sample(s); const visit = new Visit(new City(s), s), gear = gearPage(visit.gear, 4).rows()[0];
    if (!('go' in gear)) throw new Error('the first row is the sword');
    const notes = gear.open().rows().flatMap((r) => ('note' in r && r.note ? [r.note] : [])).join('\n');
    expect(notes).toMatch(/% (less|more) damage/); expect(notes).not.toMatch(/worse|−/);
  });
});
