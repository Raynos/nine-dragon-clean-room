import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { whose } from '../../src/zone/city/district';
import { work as bell } from '../../src/districts/bell-school/site';
import { zone as school } from '../../src/districts/bell-school/zone';
import { work as yard } from '../../src/districts/moon-yard/site';
import { zone as moon } from '../../src/districts/moon-yard/zone';
import { courts } from './survey-courts';
import { lower, railway, streets, village } from './survey-doors';
import { work as linen } from '../../src/districts/linen-walk/site';
import { zone as linenGround } from '../../src/districts/linen-walk/zone';

test('every active room has a two-way walking path from its own sill to the public mark and real activity', async () => {
  const file = process.env.WAYS_FILE ?? 'src/zone/city/ways/' + now.city + '.ways';
  const graph = new Ways(new Uint8Array(gunzipSync(readFileSync(file))).buffer), nav = new TileNav();
  for (const id of graph.ids) {
    const tile = graph.tile(id);
    if (tile) nav.put(id, tile);
  }
  const missed: string[] = [], groups = [...await streets(), ...courts, { work: linen, zone: linenGround },
    { work: bell, zone: school }, { work: yard, zone: moon }, ...await streets([...lower, ...railway, ...village])];
  let count = 0, offers = 0;
  const length = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
  const where = (p: Vec) => [p.x, p.y, p.z].map(v => v.toFixed(2)).join(', ');
  for (const { work, zone } of groups) for (const w of work) {
    count++;
    const near = (p: Vec, name: string, radius: number, inside: boolean): Vec | null => {
      const n = nav.nearest(p, radius);
      if (n && Math.abs(n.y - p.y) < .27 && length(n, p) <= radius && (!inside || whose(n, null)?.id === zone.id)) return n;
      missed.push(w.id + ' ' + name + ' floor at ' + where(p) + (n ? ' closest ' + where(n) : ''));
      return null;
    };
    const path = (a: Vec | null, b: Vec | null, name: string): void => {
      if (!a || !b) return;
      for (const [from, to, way] of [[a, b, 'in'], [b, a, 'back']] as const) {
        const walk = nav.path(from, to, 20000, true);
        const len = walk?.reduce((sum, p, i) => sum + length(i ? walk[i - 1] : from, p), 0);
        if (len === undefined || len > length(a, b) + 3.5) missed.push(w.id + ' ' + name + ' ' + way +
          ' from ' + where(from) + ' to ' + where(to) + (len === undefined ? '' : ' detour ' + len.toFixed(2)));
      }
    };
    const front = near(w.door, 'front', .72, false), inside = near(w.at, 'work', .72, true);
    path(front, inside, 'work');
    if (w.back) path(front, near(w.back, 'rear', .72, false), 'through');
    const use = zone.inside?.find(o => o.id === w.id);
    if (w.id === 'tea-knots-broth') {
      expect(use).toBeDefined();
      expect(length(w.at, use!.at)).toBeLessThan(.001);
    }
    if (use) {
      offers++;
      path(front, near(use.at, use.kind, .84, true), 'use ' + use.kind);
    }
  }
  expect(count).toBe(280 + 87 + 40 + 80);
  expect(offers).toBe(161 + 53 + 23 + 46);
  expect(missed).toEqual([]);
}, 60000);
