import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { settle, whose, SPOTS } from '../../src/zone/city/district';
import { Beside } from '../../src/zone/city/beside';
import { shuts } from '../../src/zone/city/edge';
import { card as tower } from '../../src/districts/new-tower/card';
import { solids, walks } from '../../src/districts/new-tower/foot';
import { makSolids, lidSolid } from '../../src/districts/new-tower/mak';
import { area, opens, work } from '../../src/districts/receiving-floors/plan';
import { card } from '../../src/districts/receiving-floors/card';
import { zone } from '../../src/districts/receiving-floors/zone';
import { load } from '../../src/districts/receiving-floors/look';
import { landing } from '../../src/districts/receiving-floors/gate';

test('both lock states protect the spiral and every receiving doorway, including a return to the first save', async () => {
  const file = process.env.WAYS_FILE ?? 'src/zone/city/ways/' + now.city + '.ways';
  const graph = new Ways(new Uint8Array(gunzipSync(readFileSync(file))).buffer), nav = new TileNav();
  for (const id of graph.ids) {
    const tile = graph.tile(id);
    if (tile) nav.put(id, tile);
  }
  const missed: string[] = [], beside = new Beside();
  function floor(p: Vec, name: string): Vec {
    const f = nav.nearest(p, .73);
    if (!f || Math.abs(f.y - p.y) > .23 || Math.hypot(f.x - p.x, f.z - p.z) > .73)
      throw new Error(name + ' at ' + JSON.stringify(p) + ' has no close floor ' + JSON.stringify(f));
    return f;
  }
  function path(a: Vec, b: Vec, want: boolean, name: string, cap = 65000) {
    for (const [from, to] of [[a, b], [b, a]] as const)
      if (!!nav.path(from, to, cap, true) !== want) missed.push(name + ' from ' + JSON.stringify(from) + ' to ' + JSON.stringify(to));
  }
  try {
    for (const shut of [true, false, true]) {
      const done = (id: string) => id === opens && !shut;
      settle(done);
      expect(!!card.open).toBe(!shut);
      expect(Object.keys(SPOTS).filter(k => k.startsWith(area + '/'))).toHaveLength(shut ? 0 : 70);
      nav.open('tower');
      for (const b of [...solids(shut, walks()), ...makSolids(), lidSolid()]) {
        const { min, max, on, core } = shuts(b);
        if (min.y < max.y) nav.close(min, max, 'tower', on, core);
      }
      const gate = floor(tower.spots.bridge.at, 'bridge'), entry = floor(landing, 'old spiral');
      const exit = floor({ x: 105.5, y: 259.55, z: 122.5 }, 'first storey');
      path(gate, entry, !shut, 'existing gate', 235000);
      path(gate, exit, !shut, 'existing climb', 235000);
      if (shut) {
        const look = await load({ done, phone: true });
        expect(look.zone).toBeUndefined();
        expect(look.ground?.solids).toHaveLength(0);
        expect(look.lamps).toHaveLength(0);
        path(gate, floor(work[0]!.door, 'first door'), false, 'no other entry', 235000);
      }
      for (const q of work) {
        expect(beside.at(q.at, [{ card, zone }]).length).toBe(shut ? 0 : 1);
        expect(whose(q.at, null)?.id === area).toBe(!shut);
        if (shut) continue;
        const a = floor(q.door, q.id), b = floor(q.at, q.id);
        expect(whose(b, null)?.id, q.id).toBe(area);
        path(entry, a, true, q.id + ' by gate');
        path(a, b, true, q.id + ' at work');
        if (q.back) path(b, floor(q.back, q.id), true, q.id + ' rear');
        const action = zone.inside?.find(p => p.id === q.id);
        if (action) path(a, floor(action.at, q.id), true, q.id + ' use');
      }
    }
    expect(missed).toEqual([]);
  } finally { settle(() => false); }
}, 90000);
