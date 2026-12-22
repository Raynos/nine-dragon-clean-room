// The help of a test room names the keys he has, and no letter is written in it by hand.
import { describe, expect, it } from 'vitest';
import { USUAL } from '../../src/core/keys';
import { allBouts } from '../../src/kit/bout';
import { keysIn, WALKS } from '../../src/kit/keys';
import { allRooms } from '../../src/kit/room';

/** a key written by hand: a letter that stands alone, or the name of one */
const byHand = (text: string): boolean => /\b[B-Z]\b|\bShift\b|\bSpace\b|\bWASD\b/.test(text);
const MINE = /^(K1|K2|K4a|K4b|K5|K7)$/;

describe('the help under a room', () => {
  it('names what he does, and the page writes in the key', async () => {
    const all = [...await allBouts(), ...await allRooms()].filter((r) => MINE.test(r.row));
    expect(all.length).toBeGreaterThan(12);
    for (const r of all) { expect(byHand(r.keys), `${r.id}: ${r.keys}`).toBe(false); expect(keysIn(r.keys, USUAL), r.id).not.toMatch(/[{}]/); }
  });
  it('follows whoever has changed his keys', () => {
    expect(keysIn('Hold {parry}. {grapple} hooks.', USUAL)).toBe('Hold X. Q hooks.');
    expect(keysIn('Hold {parry}.', { ...USUAL, parry: 'KeyG' })).toBe('Hold G.');
    expect(keysIn(WALKS, USUAL)).toBe('W A S D walk, Space jump, Shift dodge and run');
  });
  it('would have caught the line that sent him to the wrong key, and a deed that is none', () => {
    expect(byHand('Hold Q and stand still: the Stop, once for each blow. Click cuts.')).toBe(true);
    expect(() => keysIn('{hook} hooks', USUAL)).toThrow();
  });
});
