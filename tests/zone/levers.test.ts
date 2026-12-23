// A lever is offered with its own word, does what its place says, and is let go when he leaves.
import { expect, test } from 'vitest';
import type { Offer, Zone } from '../../src/zone/open';
import part from '../../src/zone/open/levers';

const lever = { id: 'a', at: { x: 0, y: 0, z: 0 }, on: 'Pull', off: 'Let go', show: 'some.brake' };
function begun(knows = true, levers: unknown = [lever]) { let offers: readonly Offer[] = []; const told: string[] = [], run = part.begin({ ground: { levers }, game: { show: (n: string, how: string) => { told.push(`${n} ${how}`); return knows; } }, offers: (all: readonly Offer[]) => { offers = all; } } as unknown as Zone); return { told, run: run as { end(): void } | undefined, first: () => offers[0] }; }
test('it is pulled and let go in turn, by a hold, and never in a fight', () => { const b = begun(); expect(b.first()).toMatchObject({ word: 'Pull', hold: 1.2 }); expect(b.first()!.shut).toBeTruthy(); expect(b.first()!.always).toBeFalsy(); b.first()!.press(); expect(b.first()!.word).toBe('Let go'); b.first()!.press(); expect(b.first()!.word).toBe('Pull'); expect(b.told).toEqual(['some.brake on', 'some.brake off']); });
test('whoever leaves while it is pulled lets it go; one that is not pulled is left alone', () => { const b = begun(); b.first()!.press(); b.run!.end(); expect(b.told).toEqual(['some.brake on', 'some.brake off']); const c = begun(); c.run!.end(); expect(c.told).toEqual([]); });
test('if nothing answers to its name the word stays, and a place without levers has no part', () => { const b = begun(false); b.first()!.press(); expect(b.first()!.word).toBe('Pull'); expect(begun(true, []).first()).toBeUndefined(); });
