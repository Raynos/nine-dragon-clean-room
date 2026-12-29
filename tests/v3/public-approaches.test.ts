// Joined world, rebuilt district floors, and the released city's real collision bodies, including edge rules.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import type { BoxCol } from '../../src/core/physics';
import { bodyBlocked, settle } from '../../src/core/safe-ground';
import { floors as arches } from '../../src/districts/black-streets/floors';
import { floors as towers } from '../../src/districts/four-towers/floors';
import { floors as village } from '../../src/districts/hanging-village/floors';
import { floors as roofs } from '../../src/districts/kite-roofs/floors';
import { solidsOf as hall } from '../../src/districts/porters-row/shapes';
import { floors as riverside } from '../../src/districts/riverside/floors';
import { floors as stairs } from '../../src/districts/rope-street/floors';
import { solidsOf as market } from '../../src/districts/west-market/shapes';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf, hollows } from '../../src/zone/city/bodies';
import { whose } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import { undress } from '../../src/zone/city/undress';
import { freight, freightCrew, garden, incidents, sites, type NewCause } from '../../src/zone/public/sites';
import { FEEDS } from '../../src/zone/public/work';
import { rig } from '../bot';

const film = '.vite/films/' + now.file.split('/').pop()!;
const ids = Object.keys(sites) as NewCause[];
const floors: Record<NewCause, () => BoxCol[]> = {
  'last-boat-up': riverside, 'lamp-line': arches, 'the-knot': village, payday: roofs, runaway: towers,
  blackout: () => market().map(({ yaw, ...q }) => ({ ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } })),
};

test('every public hand has a live district, including the red bridge', () => {
  const displaced: string[] = [];
  for (const id of ids) for (const { at, landmark } of sites[id]) {
    const district = whose(at, null)?.id;
    if (district !== incidents[id].district && !(id === 'payday' && district === 'cloud-gardens')) displaced.push(id + ' ' + landmark + ' in ' + district);
  }
  expect(displaced).toEqual([]);
  expect(whose(garden.at,null)?.id).toBe('four-towers');
  expect(freight.map(s => whose(s.at, null)?.id)).toEqual(['porters-row', 'rope-street', 'rope-street', 'porters-row', 'porters-row']);
});

test.runIf(existsSync(film))('every public hand is reachable on a real floor at its own height, including all isolators', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  undress(file);
  const { geo, land } = builtCity(file, places as never), edges = await edgesOf(now.city);
  const fixed = [...hollows(geo.solids), ...edges, ...await bodiesOf('city')];
  const failures: string[] = [];
  const points = [...ids.flatMap(id => sites[id].map(s => s.at)), ...freight.map(s => s.at), garden.at];
  const verts: number[] = [], idx: number[] = [];
  land.mesh(t => {
    if (t.some(([x, , z]) => points.some(p => Math.abs(x! - p.x) < 8 && Math.abs(z! - p.z) < 8)))
      for (const a of t) { idx.push(idx.length); verts.push(...a); }
  });
  for (const id of ids) {
    const list = id === 'blackout' ? [...sites[id], ...freight] : id === 'runaway' ? [...sites[id],garden] : sites[id];
    const extra = id === 'blackout' ? [...stairs(), ...await bodiesOf('rope-street'), ...await bodiesOf('porters-row'),
      ...hall().map(({ yaw, ...q }) => ({ ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))] : [];
    const near = (q: BoxCol) => !q.hollow && list.some(({ at: p }) =>
      Math.abs(q.y - p.y) < q.hy + 4 && Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(q.hx, q.hz) + 7);
    const { phys } = await rig([...fixed.filter(near), ...floors[id]().filter(near), ...extra.filter(near), ...await bodiesOf(incidents[id].district)]);
    if (idx.length) phys.addStatic([], { verts, idx });
    phys.step(); phys.refreshQueries();
    function reach(a: Vec, name: string, r: number) {
      for (let k = 0; k < r; k += .2) for (let i = 0; i < 16; i++) {
        const x = a.x + k * Math.cos(Math.PI * i / 8), z = a.z + k * Math.sin(Math.PI * i / 8);
        const p = settle(phys, x, a.y, z, .48);
        if (p && Math.abs(p.y - a.y) < .25 && !bodyBlocked(phys, x, p.y + .035, z)) return;
      }
      failures.push(id + '/' + name + ' ' + JSON.stringify(a));
    }
    for (const s of list) reach(s.at, s.landmark, 1.7);
    if (id === 'blackout') FEEDS.forEach((p, i) => reach(p, 'feed ' + i, .9));
    if (id === 'blackout') reach(freightCrew, 'porter relay', 1.6);
  }
  expect(failures).toEqual([]);
}, 120000);
