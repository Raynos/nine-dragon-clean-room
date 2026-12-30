import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import { type CellId } from '../../src/core/space';
import { type Bay, type Front, faults, inCity } from '../../src/fronts/form';
import { Maker } from '../../src/fronts/make';
import { Passages } from '../../src/fronts/passages';
import { CityFronts, keyOf } from '../../src/fronts/plain';
import type { Plain } from '../../src/look/far/cells';
import type { Board } from '../../src/look/parts/shape';
import { EVERY } from '../../src/zone/city/district';
import { ROOMS } from '../../src/zone/city/cuts-now';
import { atSite, depthOf, type StreetSite } from '../../src/zone/rooms/street/plan';
import { rooms as school } from '../../src/districts/bell-school/site';
import { rooms as linen } from '../../src/districts/linen-walk/site';
import { rooms as moon } from '../../src/districts/moon-yard/site';
import { courts } from './survey-courts';
import { fitters, lower, railway, streets, village } from './survey-doors';
// @ts-expect-error Offline triangle inspection is shared with the volume tool.
import { indexSites } from '../../tools/survey/v3/rooms/surfaces.mjs';

const parts = import.meta.glob('../../src/fronts/parts/*.ts');
const doors = new Passages(ROOMS, EVERY.flatMap(c => c.interiors ?? []));
const city = new CityFronts(gunzipSync(readFileSync('src/zone/city/fronts/' + now.city + '.fronts')));

function mouth(q: StreetSite, back = false) {
  const [x, y, z] = atSite(q, 0, q.hole.high / 2, back ? -depthOf(q) - .475 : .475);
  const a = q.turn * Math.PI / 360;
  return { id: q.id + (back ? ' rear' : ''), affected: [],
    room: { x, y, z, hx: q.hole.wide / 2 - .123, hy: q.hole.high / 2 - .06, hz: .969,
      rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } } };
}

function roomVolume(q: StreetSite) {
  const depth = depthOf(q), p = mouth(q);
  const [x, y, z] = atSite(q, q.aside ?? 0, q.high / 2, -depth / 2);
  return { ...p, id: q.id + ' room', room: { ...p.room, x, y, z,
    hx: q.wide / 2 - .047, hy: q.high / 2 - .05, hz: depth / 2 - .168 } };
}

// Ask the real worker builder for only the bays within sight of a door.
// The walls and all fillers, including boards, counters, awnings and
// lettering, keep their actual transforms, random seeds and dimensions.
function nearby(points: ReturnType<typeof mouth>[]) {
  const map = new Map<CellId, Front[]>();
  const close = (f: Front, b: Bay, near: typeof points) => {
    const [x, y, z] = inCity(f, [b.x + b.wide / 2, b.y + b.high / 2, 0]);
    const reach = b.wide / 2 + 5.8;
    return near.some(p => Math.abs(p.room.y - y) < b.high / 2 + 2.45 &&
      Math.abs(p.room.x - x) < reach && Math.abs(p.room.z - z) < reach);
  };
  for (const cell of city.cells) {
    const [i, j, k] = cell.split(',').map(Number);
    const near = points.filter(({ room: b }) => Math.abs(b.x - (i! - 3.5) * 64) < 99 &&
      Math.abs(b.y - (j! + .5) * 64) < 99 && Math.abs(b.z - (k! - 3.5) * 64) < 99);
    if (!near.length) continue;
    const fronts: Front[] = [];
    for (const f of city.in(cell)) {
      const bays = f.bays.filter(b => close(f, b, near));
      if (!bays.length) continue;
      const q = { ...f, bays };
      if (doors.bands(q).length) expect(faults({ ...q, bays: doors.bays(q) })).toEqual([]);
      fronts.push(q);
    }
    if (fronts.length) map.set(cell, fronts);
  }
  return map;
}

function inspect(map: Map<CellId, Front[]>, points: ReturnType<typeof mouth>[], phone: boolean, old = false) {
  const maker = new Maker({ in: cell => map.get(cell) ?? [] }, phone, old ? undefined : doors);
  const { probes, test: triangle } = indexSites(points), far = new Set<string>(), near = new Set<string>();
  let n = 0;
  const face = new Float64Array(9);
  const read = (mesh: Plain | undefined, id: string) => {
    if (!mesh) return;
    const p = mesh.attrs.find(a => a.name === 'position')!.array, first = n;
    for (let i = 0; i < mesh.index.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const v = mesh.index[i + j]! * 3;
        for (let k = 0; k < 3; k++) face[3 * j + k] = p[v + k]!;
      }
      triangle(face, 0, { id }, n++, phone ? 'phone' : 'desktop');
      if (process.env.SAYS && !old && !phone && i === mesh.index.length - 3)
        for (const { q, fault } of probes) if (fault && fault.face >= first && fault.face < n) {
          const { x, y, z, rot } = q.room, c = 1 - 2 * rot.y * rot.y, s = 2 * rot.y * rot.w;
          const values = [];
          for (let k = 0; k < 3; k++) {
            const v = 3 * mesh.index[(fault.face - first) * 3 + k]!, u = p[v]! - x, w = p[v + 2]! - z;
            values.push([c * u - s * w, p[v + 1]! - y, s * u + c * w].map(a => a.toFixed(3)).join(','));
          }
          console.log(q.id, id, ...values);
        }
    }
  };
  const board = (b: Board) => {
    const point = (x: number, y: number) => b.at.map((n, i) => n + b.right[i]! * b.wide * x + b.up[i]! * b.tall * y);
    const a = point(0, 0), c = point(1, 1);
    for (const edge of [point(0, 1), point(1, 0)]) triangle([...a, ...edge, ...c], 0, { id: b.id }, n++, 'sign');
  };
  for (const [cell, fronts] of map) {
    maker.stands(cell, fronts.map(f => [keyOf(f), 0, 0x938474]));
    const flat = maker.flat(cell, [0, 0, 0]);
    for (const k of Object.keys(flat.parts)) far.add(k);
    read(flat.attrs, 'flat');
    read(flat.bars?.attrs, 'bars');
  }
  for (const [keys, level] of [[far, 'far'], [near, 'near']] as const) for (const tile of keys) {
    const made = maker[level](tile);
    if (level === 'far') for (const k of Object.keys(made.parts.walls)) near.add(k);
    read(made.panes, level + ' glass');
    for (const [name, mesh] of Object.entries(made.skins)) read(mesh, level + ' ' + name);
    for (const q of made.boards) board(q);
  }
  const hit: string[] = [];
  for (const { q, fault } of probes) if (fault) hit.push([q.id, fault.source.id, fault.face].join(' '));
  return { n, hit };
}

test('the old electric repair screen intersects the cotton gate and all three replacement meshes are clear', async () => {
  const all = [...school, ...linen, ...[...await streets(), ...courts].flatMap(b => b.rooms)];
  const points = all.flatMap(q => [mouth(q), ...q.rear ? [mouth(q, true)] : []]);
  expect(points).toHaveLength(350);
  for (const group of await streets(lower)) for (const q of group.rooms) {
    all.push(q);
    points.push(mouth(q));
    if (q.rear) points.push(mouth(q, true));
  }
  expect(points).toHaveLength(457);
  expect(all).toHaveLength(367);
  for (const group of await streets(railway)) for (const q of group.rooms) {
    all.push(q);
    points.push(mouth(q));
    if (q.rear) points.push(mouth(q, true));
  }
  expect(points).toHaveLength(478);
  expect(all).toHaveLength(386);
  for (const q of moon) {
    all.push(q);
    points.push(mouth(q));
    if (q.rear) points.push(mouth(q, true));
  }
  expect(points).toHaveLength(507);
  expect(all).toHaveLength(407);
  for (const group of await streets(village)) for (const q of group.rooms) {
    all.push(q);
    points.push(mouth(q));
    if (q.rear) points.push(mouth(q, true));
  }
  expect(points).toHaveLength(607);
  expect(all).toHaveLength(487);
  for (const group of await streets(fitters)) for (const q of group.rooms) {
    all.push(q);
    points.push(mouth(q));
  }
  expect(points).toHaveLength(617);
  expect(all).toHaveLength(497);
  points.push(...all.map(roomVolume));
  const bays = nearby(points);
  const original = inspect(bays, points, false, true);
  for (const id of ['tongue-court-cotton', 'sampan-steps-kickboard', 'tile-post-pearl'])
    expect(original.hit.some(hit => hit.startsWith(id + ' ')), id).toBe(true);
  for (const id of ['brace-ends-split', 'coin-steps-penny-turn', 'knot-houses-knuckle', 'fine-wire-peel',
    'fine-wire-bowl', 'fine-wire-winder'])
    expect(original.hit.some(hit => hit.startsWith(id + ' room ')), id).toBe(true);
  // The old tin roof's diagonal strut entered this room even before cutting
  // doors into the front. Use its actual triangle from 4691a28cd^ as the
  // positive control. The high tie must clear it even on the uncut mesh.
  const crossing = 'knot-houses-cross room';
  const site = points.find(p => p.id === crossing)!;
  const check = indexSites([site]);
  check.test([
    -169.64244079589844, 364.7123718261719, -178.47476196289062,
    -168.81410217285156, 365.10235595703125, -178.5415496826172,
    -168.8205108642578, 365.1144104003906, -178.5507354736328,
  ], 0, { id: 'low strut' }, 0, 'desktop');
  expect(check.probes[0].fault?.source.id).toBe('low strut');
  expect(original.hit.some(hit => hit.startsWith(crossing + ' '))).toBe(false);
  const desktop = inspect(bays, points, false), phone = inspect(bays, points, true);
  expect(desktop.n).toBeGreaterThan(10000);
  expect(phone.n).toBeGreaterThan(10000);
  // Default page-only bays carry painted counters and an extra canopy.
  // The worker then registers the real shop and domestic floor plans.
  // Test both orders explicitly, even when a bundler hoists an eager glob.
  await Promise.all(Object.values(parts).map(read => read()));
  const occupied = inspect(bays, points, false), small = inspect(bays, points, true);
  if (process.env.SAYS) console.log('Front tests', original.hit.length, desktop.n, phone.n, occupied.n, small.n);
  expect(occupied.n).not.toBe(desktop.n);
  expect(small.n).not.toBe(phone.n);
  expect(occupied.hit).toEqual([]);
  expect(small.hit).toEqual([]);
  expect(desktop.hit).toEqual([]);
  expect(phone.hit).toEqual([]);
}, 120000);
