import { expect, it } from 'vitest';
import type { Row } from '../../src/menu/data';
import { title } from '../../pages/one/title';

const names = (rows: readonly unknown[]): string[] => (rows as Row[]).map((r) => ('act' in r ? r.act : 'go' in r ? r.go : ''));
const page = (been: boolean, seen: string[]) => title({ shelf: null, mission: 'm3', been, city: () => seen.push('city'), story: () => seen.push('story') });

it('offers the city first, and then the story', () => {
  expect(names(page(false, []).rows())).toEqual(['Enter the city', 'Begin the story', 'Settings', 'Credits']);
  expect(names(page(true, []).rows())).toEqual(['Enter the city', 'Continue', 'Settings', 'Credits']);
});
it('goes where he says', () => {
  const seen: string[] = []; for (const r of page(true, seen).rows() as Row[]) if ('act' in r) r.do();
  expect(seen).toEqual(['city', 'story']);
});
