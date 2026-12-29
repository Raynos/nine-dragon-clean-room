// Which open districts a new player can walk to from the square, by the ways in their cards: between two that are open a way named by either side is free (only a shut one gets a
// shutter), unless a mission still locks it. The cards say it, not a body: that a way can really be walked is for tools/walks.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS, type Box, type Interior } from '../../src/zone/city/district';
import { doors, long, otherEnd, road } from '../../src/zone/city/road';
import type { WorkPoint } from '../../src/zone/rooms/street/work';
import { all as floors } from './follows';

/** a hall behind one door of an open district, and the mission that opens this door: it waits by design, and is reached on foot after it */
const WAITS: Readonly<Record<string, string>> = { 'first-station-wheels': 'm12' };
const open = CARDS.filter((c) => c.open), gates = doors(CARDS, () => false), spot = (id: string, name: string) => CARDS.find((c) => c.id === id)!.spots[name]!.at;
const reached = (to: typeof gates): Set<string> => { const seen = new Set(['dragon-gate']), todo = [...seen]; while (todo.length) for (const w of to.get(todo.pop()!) ?? []) if (!seen.has(w.to)) { seen.add(w.to); todo.push(w.to); } return seen; };
it('from the square he can walk to every open district but the one that waits for a mission', () => {
  const seen = reached(gates), not = open.map((c) => c.id).filter((id) => !seen.has(id)).sort(), locked = open.flatMap((c) => (c.ways ?? []).filter((w) => w.until).map((w) => `${c.id} to ${w.to} after ${w.until}`));
  console.log(`ON FOOT ${seen.size} of ${open.length} open cards; not: ${not.join(', ')}\nlocked: ${locked.join('; ')}`); expect(not).toEqual(Object.keys(WAITS).sort());
  for (const [id, mission] of Object.entries(WAITS)) expect(reached(doors(CARDS, (m) => m === mission)).has(id), `${id} after ${mission}`).toBe(true);
});
// (Kitchen Line named the Hanging Village, 83 m over its gate, and Porters' Row the market halls, 200 m away: with both sides open neither had a shutter, 23 December 2026)
it('a gate without a shutter stands at the district that it names, or that one names it too', () => {
  const off = (p: Vec, b: Box): number => Math.hypot(...(['x', 'y', 'z'] as const).map((k) => Math.max(0, b.min[k] - p[k], p[k] - b.max[k]))), bad: string[] = [];
  for (const c of open) for (const w of c.ways ?? []) { const there = open.find((q) => q.id === w.to); if (!there || w.until || otherEnd(c, w, there)) continue; const d = Math.min(...(there.walk ?? [there.box]).map((b) => off(w.at, b))); if (d > 3) bad.push(`${c.id}: ${w.to} is ${d.toFixed(0)} m from the gate at ${[w.at.x, w.at.y, w.at.z].map((v) => v.toFixed(0)).join(', ')}`); }
  expect(bad).toEqual([]);
});
// The same loading block can hold homes on different streets. It is not itself a
// public passage. Check each measured entrance twice on its own storey, and a
// through room all the way out the far side. Both ends must stand in the real
// gate graph. Check traditional street connections separately below.
function across(room: Interior, a: Vec, b: Vec): boolean {
  const [x, y, z] = room.centre;
  const near = (p: Vec) => {
    const f = floors.nearestId(p, .78);
    return f >= 0 && Math.abs(floors.point(f).y - p.y) < .39 ? f : -1;
  };
  const start = near(a), end = near(b);
  if (start < 0 || end < 0 || start === end) return false;
  const seen = new Set([start]);
  for (const i of seen) {
    if (i === end) return true;
    for (const j of floors.beside(i)) {
      if (j < 0 || seen.has(j)) continue;
      const p = floors.point(j), dx = p.x - x, dz = p.z - z;
      if (Math.abs(p.y - y) > .49 || Math.abs(dx * room.cos - dz * room.sin) > room.half ||
        Math.abs(dx * room.sin + dz * room.cos) > room.deep + 2) continue;
      seen.add(j);
    }
  }
  return false;
}

const sites = import.meta.glob<{ work: WorkPoint[] }>('../../src/districts/*/site.ts');
it('each street entrance has a walking floor to the room and back through its own doorway', async () => {
  const bad: string[] = [];
  let asked = 0;
  for (const c of open) if (c.interiors) {
    const { work } = await sites['../../src/districts/' + c.id + '/site.ts']!();
    expect(work.length, c.id).toBe(c.interiors.length);
    expect(c.joins?.length, c.id).toBe(c.interiors.length);
    expect(c.ways ?? [], c.id).toEqual([]);
    expect(Object.keys(c.stops ?? {}), c.id).toEqual([]);
    for (const [i, room] of c.interiors.entries()) {
      const { at, to } = c.joins![i]!;
      // Stand where one can talk to the keeper, in front of the counter.
      const { at: inside, back, door } = work[i]!;
      expect(at).toEqual(door);
      expect(!!back).toBe(!!room.through);
      const name = c.id + ' at ' + [at.x, at.y, at.z].map(n => n.toFixed(1)).join(', ');
      if (!gates.get(c.id)?.some(g => g.room === room && g.to === to) ||
          !gates.get(to)?.some(g => g.room === room && g.to === c.id)) bad.push(name + ' lacks a return address');
      for (const end of back ? [at, back] : [at]) {
        asked += 2;
        if (!across(room, end, inside)) bad.push(name + (end === at ? ' in front' : ' in back'));
        if (!across(room, inside, end)) bad.push(name + (end === at ? ' out front' : ' out back'));
      }
    }
  }
  expect(asked).toBeGreaterThan(0);
  expect(bad).toEqual([]);
});

it('in every open district the felt floors join each gate to an open neighbour with the others and with its stops, both ways', () => {
  const grown = 4, bad: string[] = []; let asked = 0;
  for (const c of open) {
    if (c.interiors) continue; // per-entrance, above
    // (its own gates may stand outside its box: the gardeners' stair begins 17 m under the garden)
    const its = [c.box.min, c.box.max, ...(c.ways ?? []).map((w) => w.at)], all = (k: 'x' | 'y' | 'z'): number[] => its.map((q) => q[k]), boxes = [{ min: { x: Math.min(...all('x')), y: Math.min(...all('y')), z: Math.min(...all('z')) }, max: { x: Math.max(...all('x')), y: Math.max(...all('y')), z: Math.max(...all('z')) } }, ...(c.walk ?? [])], here = (p: Vec): boolean => boxes.some(({ min, max }) => p.x > min.x - grown && p.x < max.x + grown && p.y > min.y - grown && p.y < max.y + grown && p.z > min.z - grown && p.z < max.z + grown);
    const free = (id: string): boolean => !!gates.get(c.id)?.some((g) => g.to === id), theirs = open.flatMap((q) => (q === c || q.interiors ? [] : [...(q.ways ?? []).filter((w) => w.to === c.id && !otherEnd(q, w, c)), /* (and where another's floor joins its own without a gate: a cable car's landing) */ ...(q.joins ?? []).filter((j) => j.to === c.id && !c.joins?.some((k) => k.to === q.id))].map((w) => ({ name: q.id, at: w.at }))));
    const ends = [...[...(c.ways ?? []), ...(c.joins ?? [])].map((w) => ({ name: w.to, at: w.at })), ...theirs].filter(({ name }) => free(name)); for (const n of Object.keys(c.stops ?? {})) ends.push({ name: `its own ${n}`, at: c.spots[n]!.at });
    if (ends.length < 2) continue;
    // every floor within a metre and a half of each end; from one end's floors as far as one comes inside the district, never by a step higher than he climbs. The piece that most ends touch counts
    // (a cage or a hoist joins the floors at its two ends: tools/walks/kite-lift.mjs and mill-roofs.mjs ride both, up and down)
    const hop = new Map((c.rides ?? []).flatMap(([a, b]) => { const f = floors.nearestId(a, 3), g = floors.nearestId(b, 3); return f < 0 || g < 0 ? [] : [[f, g], [g, f]] as const; }));
    const near = ends.map(({ at }) => { const l = new Set<number>(); for (let x = -1.5; x <= 1.5; x += .5) for (let z = -1.5; z <= 1.5; z += .5) { const f = floors.nearestId({ x: at.x + x, y: at.y, z: at.z + z }, 1.2); if (f >= 0) l.add(f); } return [...l]; }), of = new Map<number, number>(); let pieces = 0;
    for (const f of near.flat()) { if (of.has(f)) continue; const n = pieces++, todo = [f]; of.set(f, n); while (todo.length) { const now = todo.pop()!, ride = hop.get(now); if (ride !== undefined && !of.has(ride)) { of.set(ride, n); todo.push(ride); } for (const g of floors.beside(now)) if (g >= 0 && !of.has(g) && (here(floors.point(g)) || (hop.size > 0 && [...ends.map((e) => e.at), /* (and the landings of its own cage) */ ...(c.rides ?? []).flat()].some((e) => Math.hypot(e.x - floors.point(g).x, e.y - floors.point(g).y, e.z - floors.point(g).z) < 4)))) { of.set(g, n); todo.push(g); } } }
    const touch = (n: number): boolean[] => near.map((l) => l.some((f) => of.get(f) === n)), best = Array.from({ length: pieces }, (_, n) => touch(n)).sort((a, b) => b.filter(Boolean).length - a.filter(Boolean).length)[0] ?? [];
    ends.forEach(({ name, at }, i) => { asked++; const what = `${c.id}: ${name}`; if (!best[i]) bad.push(`${what} at ${[at.x, at.y, at.z].map((v) => v.toFixed(0)).join(', ')}${near[i]!.length ? '' : ', no floor there'}`); });
  }
  console.log(`FLOORS: ${asked} gates and stops asked; not joined: ${bad.join('; ') || 'none'}`); expect(bad).toEqual([]);
}, 60_000);
it('the way to Red Door goes round the locked tower, down the stair from the ring road and along the swallow walk, and back the same way', () => {
  const a = spot('dragon-gate', Object.keys(CARDS.find((c) => c.id === 'dragon-gate')!.stops!)[0]!), b = spot('red-door', 'stop'), there = road(a, b, CARDS, gates)!, ids = there.map((d) => d.to);
  expect(ids.slice(-3)).toEqual(['east-stairs', 'swallow-walk', 'red-door']); expect(ids).not.toContain('goodnight-bridge'); expect(ids.some((id) => id === 'letter-walk' || id === 'tower-walk'), ids.join()).toBe(true);
  expect(road(b, a, CARDS, gates)!.map((d) => d.to).reverse().slice(0, 1)).toEqual(['dragon-gate']); expect(long(a, there, b)).toBeGreaterThan(400);
  expect(road(a, a, CARDS, gates)).toEqual([]); const v = spot('hanging-village', 'stop'); expect(road(v, spot('engine-row', 'stop'), CARDS, gates), 'one can walk up to the row').not.toBe(null);
  const without = CARDS.map((c) => (c.id === 'last-stair' || /* (and the car from the terraces) */ c.id === 'sky-cable' ? { ...c, open: undefined } : c)); expect(road(v, spot('engine-row', 'stop'), without, doors(without, () => false)), 'and nobody could without its stair and the lantern car').toBe(null);
});
it('a mission\'s lock bars a gate from both sides until it is done', () => {
  const box = (x: number) => ({ min: { x, y: 0, z: 0 }, max: { x: x + 10, y: 5, z: 10 } }), at = { x: 10, y: 0, z: 5 }, way = { at, facing: 0, wide: 3, high: 3 }, card = (id: string, x: number, more: object) => ({ id, name: id, open: true as const, box: box(x), spots: {}, ...more });
  const two = [card('one', 0, { ways: [{ ...way, to: 'two', until: 'm9' }] }), card('two', 10, { ways: [{ ...way, to: 'one' }] })] as never, p = { x: 2, y: 1, z: 5 }, q = { x: 18, y: 1, z: 5 };
  expect(road(p, q, two, doors(two, () => false))).toBe(null); expect(road(q, p, two, doors(two, () => false))).toBe(null); expect(road(p, q, two, doors(two, (id) => id === 'm9'))!.map((d) => d.to)).toEqual(['two']);
});
it('a lock on one end of a bridge bars the other end too, however long it is, and no other way between the two', () => {
  const box = (x: number) => ({ min: { x, y: 0, z: 0 }, max: { x: x + 10, y: 5, z: 200 } }), way = { facing: 0, wide: 3, high: 3 }, card = (id: string, x: number, ways: object[]) => ({ id, name: id, open: true as const, box: box(x), spots: {}, ways: ways.map((w) => ({ ...way, ...w })) });
  const cards = (more: boolean) => [card('one', 0, [{ at: { x: 10, y: 0, z: 5 }, to: 'two' }, ...(more ? [{ at: { x: 10, y: 0, z: 190 }, to: 'two' }] : [])]), card('two', 60, [{ at: { x: 60, y: 0, z: 5 }, to: 'one', until: 'm17' }, ...(more ? [{ at: { x: 60, y: 0, z: 190 }, to: 'one' }] : [])])] as never, p = { x: 2, y: 1, z: 5 }, q = { x: 68, y: 1, z: 5 };
  for (const [a, b] of [[p, q], [q, p]] as const) { expect(road(a, b, cards(false), doors(cards(false), () => false))).toBe(null); expect(road(a, b, cards(false), doors(cards(false), (id) => id === 'm17'))).toHaveLength(1); expect(road(a, b, cards(true), doors(cards(true), () => false))!.map((d) => d.at.z)).toEqual([190]); }
});
