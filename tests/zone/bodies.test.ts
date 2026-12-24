// The bodies that a tool gave to what is only drawn (src/zone/city/bodies.ts; tests/zone/bounds.test.ts makes them, BAKE=1): each file is a district's, each row a thing with a size, and none stands
// where somebody is put: a spot, a travel stop, the two sides of a way.
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Row } from '../../src/zone/city/bodies';
import { CARDS } from '../../src/zone/city/district';
import { beside } from '../../tools/zone/find-bodies';

const FILES = import.meta.glob<readonly Row[]>('../../src/zone/city/bodies/*/*.json', { eager: true, import: 'default' });
test.each(Object.entries(FILES).filter(([f]) => f.includes(`/${now.city}/`)))('%s', (file, rows) => {
  const card = CARDS.find((c) => file.endsWith(`/${c.id}.json`)); expect(card, 'whose is it?').toBeTruthy();
  for (const r of rows) { expect(r.slice(0, 7).every(Number.isFinite) && r[3] + r[4] + r[5] > .1 && Math.min(r[3], r[4], r[5]) >= 0, String(r)).toBe(true); if (r[7]) expect(r[7].length % 3, 'corners').toBe(0); }
  for (const [name, { at }] of Object.entries(card!.spots)) expect(Math.min(...rows.map((r) => beside(r, at))), name).toBeGreaterThan(.25);
});
