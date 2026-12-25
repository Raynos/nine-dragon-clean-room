// The bodies of enemies who have gone wait for the next man of their kind, but only so many of them (src/yard/spare.ts).
import { expect, it, vi } from 'vitest';
import type { Foe } from '../../src/foes/foe';
import type { FoeBody } from '../../src/yard/bodies';
import { EACH, FAR_OFF, FLOWN, mayWait, MOST, MOST_PHONE, oneTooMany, STAND, whoStands, worn } from '../../src/yard/spare';

const body = (id: string, look?: string): FoeBody => ({ foe: { kind: { id, ...(look && { look }) } } }) as unknown as FoeBody;
const sheds = (spare: FoeBody[], most: number): FoeBody[] => { const gone: FoeBody[] = []; for (let b = oneTooMany(spare, most); b && gone.length < 999; b = oneTooMany(spare, most)) gone.push(b); return gone; };

it('keeps so many of one kind and look, and the one who has waited longest goes first', () => {
  const all = Array.from({ length: EACH + 3 }, () => body('cleaver')), other = body('cleaver', 'green-coats'), spare = [other, ...all]; for (const b of spare) worn(b);
  expect(sheds(spare, MOST)).toEqual(all.slice(0, 3)); expect(spare).toEqual([other, ...all.slice(3)]);
});
it('keeps so many of all kinds, fewer on a phone', () => {
  const all = Array.from({ length: 60 }, (_, i) => body(`kind ${i}`)), spare = [...all]; for (const b of all) worn(b);
  expect(sheds(spare, MOST)).toEqual(all.slice(0, 60 - MOST)); expect(sheds(spare, MOST_PHONE)).toHaveLength(MOST - MOST_PHONE); expect(spare).toEqual(all.slice(-MOST_PHONE));
});
it('leaves whoever was made for a fight still to come, for nobody has worn him yet', () => {
  const ready = Array.from({ length: 6 }, () => body('docker')), spare = [...ready]; expect(sheds(spare, 2)).toEqual([]); const had = [body('spear'), body('hound'), body('rifle')]; for (const b of had) { worn(b); spare.push(b); }
  expect(sheds(spare, 2)).toEqual([had[0]]); expect(spare).toEqual([...ready, had[1], had[2]]);
});
it('gives a body to everybody, and of far too many to the nearest who live; the log says it once', () => {
  const said = vi.spyOn(console, 'error').mockImplementation(() => undefined), man = (x: number, alive = true): Foe => ({ pos: { x, y: 0, z: 0 }, alive, den: 'some-men', kind: { id: 'cleaver' } }) as unknown as Foe, him = { x: 0, y: 0, z: 0 };
  const few = [man(9), man(1)]; expect(whoStands(few, him, STAND)).toBe(few); expect(said).not.toHaveBeenCalled();
  const dead = Array.from({ length: 300 }, () => man(1, false)), live = Array.from({ length: STAND + 5 }, (_, i) => man(100 - i)), got = whoStands([...dead, ...live], him, STAND); expect(new Set(got)).toEqual(new Set(live.slice(5))); whoStands([...dead, ...live], him, STAND);
  expect(said).toHaveBeenCalledTimes(1); expect(said.mock.calls[0]![0]).toContain(`${300 + STAND + 5} of some-men, cleaver`); said.mockRestore();
});
it('lets a man wait for his body only where nobody misses him', () => {
  const him = { x: 0, y: 0, z: 0 }, man = (x: number, y: number, more: object = {}): Foe => ({ pos: { x, y, z: 0 }, act: null, struck: null, awake: false, ...more }) as unknown as Foe, seen = (): boolean => true, unseen = (): boolean => false;
  const plays = {}, walks = { roams: true, flies: false }, flies = { roams: true, flies: true };
  // far off he may, and far below too; whoever strikes or was struck never
  expect(mayWait(man(FAR_OFF + 1, 0), him, plays, seen)).toBe(true); expect(mayWait(man(3, -FAR_OFF), him, plays, seen)).toBe(true);
  for (const he of [plays, walks, flies]) for (const more of [{ act: {} }, { struck: {} }]) expect(mayWait(man(99, 0, more), him, he, unseen)).toBe(false);
  // near him he may only in the free city, unseen and with no notion of him: in a mission's film another lens may look at him
  expect(mayWait(man(12, 0), him, plays, unseen)).toBe(false); expect(mayWait(man(12, 0), him, walks, unseen)).toBe(true); expect(mayWait(man(12, 0), him, walks, seen)).toBe(false); expect(mayWait(man(12, 0, { awake: true }), him, walks, unseen)).toBe(false);
  // who flies over a gang does not miss it
  expect(mayWait(man(9, -22), him, flies, seen)).toBe(true); expect(mayWait(man(FLOWN - 1, 0), him, flies, seen)).toBe(false);
});
