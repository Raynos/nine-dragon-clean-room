import { expect, it } from 'vitest';
import type { Row } from '../../src/menu/data';
import { HOME, outOf, placeName, PLACES } from '../../pages/one/missions';
import { title } from '../../pages/one/title';

const names = (rows: readonly unknown[]): string[] => (rows as Row[]).map((r) => ('act' in r ? r.act : 'go' in r ? r.go : ''));
const page = (been: boolean, seen: string[], o: Partial<Parameters<typeof title>[0]> = {}) => title({ shelf: null, mission: 'm3', been, midway: been, inCity: !been, ...o, city: () => seen.push('city'), story: () => seen.push('story') });

it('offers the city first, and then the story', () => {
  expect(names(page(false, []).rows())).toEqual(['Enter the city', 'Begin the story', 'Settings', 'Credits']);
  expect(names(page(true, []).rows())).toEqual(['Enter the city', 'Continue the story', 'Settings', 'Credits']);
});
it('says what is really next when a mission is done, and nothing of a story he has played to its end', () => {
  const rows = page(true, [], { midway: false, inCity: true, mission: 'm5' }).rows() as Row[]; expect(names(rows)).toEqual(['Continue in the city', 'Next mission', 'Settings', 'Credits']); expect((rows[1] as { note?: string }).note).toMatch(/^5\. /);
  expect(names(page(true, [], { midway: false, inCity: true, mission: null }).rows())).toEqual(['Continue in the city', 'Settings', 'Credits']);
});
it('goes where he says', () => {
  const seen: string[] = []; for (const r of page(true, seen).rows() as Row[]) if ('act' in r) r.do();
  expect(seen).toEqual(['city', 'story']);
});

it('leads from mission 1 to the Night Market once that is a place, and from the others home', () => {
  expect(outOf('m1')).toBe('night-market' in PLACES ? 'night-market' : HOME); expect(outOf('m2')).toBe(HOME);
  expect([placeName(HOME), placeName('night-market')]).toEqual(['Stair street', 'Night Market']);
});
