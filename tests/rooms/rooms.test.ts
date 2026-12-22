import { describe, expect, it } from 'vitest';
import { settle } from '../../src/fall/graph';
import { compile, forGame } from '../../src/plan/compile';
import { checkRooms, type RoomRule } from '../../src/plan/rooms/check';
import { alike, type Listed } from '../../src/plan/rooms/sense';
import { faultsOf, passing } from '../../src/plan/rooms/all';
import { circle, type Plan } from '../../src/plan/plan';
import type { Sheet } from '../../src/plan/rooms/sheet';
import { roomSolids } from '../../src/plan/rooms/solids';
import { THINGS } from '../../src/plan/rooms/things';
import { walkRooms } from '../../src/plan/rooms/walk';
import { sheets, withBackLane } from './sheets';

const plan = withBackLane(), g = forGame(plan), say = (f: { sheet: string; rule: string; why: string }[]): string => f.map((q) => `${q.sheet} [${q.rule}]: ${q.why}`).join('\n');
const edit = (n: number, f: (s: Sheet) => void) => (): Sheet[] => { const l = sheets(); f(l[n]); return l; };

describe('five drawn rooms', () => {
  it('pass the checker', () => { expect(say(checkRooms(plan, g, sheets()).faults)).toBe(''); });
  it('and the game’s own route finder gets into every space, and out again', async () => { const r = checkRooms(plan, g, sheets()), w = await walkRooms(plan, g, r.laid); expect(say(w.faults)).toBe(''); expect(w.reached).toBe(w.spaces); expect(w.spaces).toBe(13); }, 60_000);
  it('every wall, floor and table hangs on a piece of the block, and goes when that falls', () => {
    const r = checkRooms(plan, g, sheets()), boxes = r.laid.flatMap(roomSolids); expect(boxes.every((b) => r.of.get(b.piece) !== undefined)).toBe(true); expect(boxes.filter((b) => b.part === 'thing').length).toBe(sheets().reduce((n, s) => n + s.things.split(';').length, 0));
    const dead = Uint8Array.from(g.pieces, (p) => p.s === 0 && p.k >= 2 ? 1 : 0), f = settle(g, dead), lost = new Set(boxes.filter((b) => !f.state.stands[b.piece]).map((b) => r.of.get(b.piece))); expect(lost.has('noodle shop')).toBe(true); expect(lost.has('umbrella mender')).toBe(false);
  });
});

describe('sheets that would not work are refused, each with its reason', () => {
  const bad: Record<string, [RoomRule, string, () => Sheet[]]> = {
    'a line left out': ['line', "'enter' is not filled in", edit(3, (s) => { s.enter = ''; })],
    'a line put off': ['line', "'one' is not filled in", edit(3, (s) => { s.one = 'TODO: think of something'; })],
    'a gift of nothing': ['line', "'gives' names one of", edit(3, (s) => { s.gives = 'atmosphere'; })],
    'a table in the doorway': ['door', 'stands in the doorway', edit(0, (s) => { s.things += '; crate 1.6 3.5'; })],
    'a door through no wall': ['door', 'is not in a wall between', edit(0, (s) => { s.doors[1].at = 'KS z4 1-2.4'; })],
    'a door half in a corner': ['door', 'is not in a wall between', edit(0, (s) => { s.doors[1].at = 'KS z3 6-7.6'; })],
    'a narrow door': ['door', 'needs 1.2 by 2.5', edit(3, (s) => { s.doors[1].at = 'UN z7 1.4-2.3'; })],
    'a shop with a house’s door': ['door', 'A shop’s front needs 2.4', edit(0, (s) => { s.doors[0].at = 'S z10 3-4.4'; })],
    'a door to a room nobody drew': ['door', 'nobody has drawn', edit(3, (s) => { s.doors.push({ at: 'U x0 3-4.4', to: 'flat 12' }); })],
    'a door the next room does not have': ['door', 'has no door there', edit(1, (s) => { s.doors[0].at = 'A x0 7.4-8.8'; })],
    'a street door on an inner wall': ['door', 'not in an outer wall', edit(3, (s) => { s.doors.push({ at: 'U x0 3-4.4', to: 'street:side alley' }); })],
    'a street door over the street': ['door', 'below its door', edit(3, (s) => { s.storey = 3; })],
    'a street that does not pass': ['door', 'does not pass its door', edit(3, (s) => { s.doors[0].to = 'street:back lane'; s.doors[0].at = 'U x5 5.4-6.8'; })],
    'a space with no way in': ['lost', 'no way from any street', edit(0, (s) => { s.doors.splice(2, 1); })],
    'a room with no way in': ['door', 'has no door out', edit(4, (s) => { s.doors.shift(); })],
    'two rooms in one bay': ['place', 'shares bay', edit(3, (s) => { s.bays = [2, 0, 3, 2]; s.storey = 2; })],
    'a room above the roof': ['place', 'is not in block', edit(3, (s) => { s.storey = 8; })],
    'a plan that does not fit its bays': ['place', 'a letter is about a metre', edit(3, (s) => { s.bays = [3, 0, 4, 1]; })],
    'one letter in two places': ['plan', 'two places called', edit(0, (s) => { s.plan[0] = s.plan[0].replace('KKKKKKKTTT', 'KKKKKKKTTS'); })],
    'a bed through a wall': ['thing', 'goes through a wall', edit(4, (s) => { s.things = s.things.replace('bed 8.9 9.2', 'bed 6.5 9.2'); })],
    'two things in one place': ['thing', 'share a place', edit(3, (s) => { s.things += '; stool 2.4 3.6'; })],
    'a thing nobody made': ['thing', 'no such thing', edit(3, (s) => { s.things += '; hovercraft 2 5'; })],
    'boxes on the stairs': ['thing', 'is on the stairs', edit(1, (s) => { s.things += '; boxes 1 6'; })],
    'a fight in a cupboard': ['size', 'too small to fight', edit(3, (s) => { s.foes = { how: 'group', in: 'U' }; })],
    'a fight with one way out': ['door', 'it needs two', edit(2, (s) => { s.doors = s.doors.filter((d) => d.to !== 'back stair'); })],
    'a pillar in a fight': ['size', 'a pillar stands in the middle', edit(2, (s) => { s.plan[0] = s.plan[0].split('\n').map((r, k) => k === 5 ? 'MMMM#MMMMM' : r).join('\n'); })],
    'a tall thing in the middle of a fight': ['thing', 'in the middle of a fight', edit(2, (s) => { s.things += '; shelf 3 5.5'; })],
    'a passage too narrow': ['size', 'less than 2 m wide', edit(4, (s) => { s.plan[0] = s.plan[0].split('\n').map((r, k) => k > 4 ? r.replace('RJJJJ', 'QJJJJ') : r).join('\n'); s.doors[1].at = 'QJ x6 7-8.4'; s.doors.push({ at: 'RQ x5 7-8.4' }); })],
    'a stair with a wall up its middle': ['stair', 'wall between its flights', edit(1, (s) => { s.plan[0] = s.plan[0].split('\n').map((r, k) => k >= 4 && k <= 7 ? 'AA#AA' : r).join('\n'); s.flights![1].from[0] = s.flights![1].to[0] = 3.9; })],
    'a stair with no hole over it': ['stair', 'is not open over the flight', edit(1, (s) => { s.plan[1] = s.plan[1].replaceAll('....B', 'BBBBB'); })],
    'a stair like a ladder': ['stair', 'too steep', edit(1, (s) => { s.flights![0].from[1] = 5; })],
    'a route on one level': ['door', 'doors on two of its floors', edit(1, (s) => { s.doors[3] = { at: 'A x5 5-6.4', to: 'street:side alley' }; })],
    'a near copy': ['copy', 'much like umbrella mender', () => { const l = sheets(), c = structuredClone(l[3]); l.push({ ...c, id: 'kite mender', storey: 1, who: 'A kite mender with one good eye and a bad temper', one: 'A kite as big as the room, folded', enter: 'She throws a spool of thread at you', outside: 'A kite’s tail out of the window', things: c.things.replace('stool', 'crate') }); return l; }],
    'the same furniture and a dozen buckets': ['copy', 'much like umbrella mender', () => { const l = sheets(), c = structuredClone(l[3]); l.push({ ...c, id: 'bucket mender', storey: 1, who: 'A mender of buckets, and a talker', one: 'The buckets hum when a train goes by', enter: 'She hands you a bucket to hold', outside: 'A bucket on a rope beside the door', things: `${c.things}; bucket 1 2; bucket 1 2.6; bucket 1 3.2; bucket 1.5 2; bucket 1.5 2.6; bucket 4 1; bucket 4.4 1; bucket 4.4 1.5; bucket 4 1.5; bucket 1 7.6; bucket 1.5 7.6` }); return l; }],
    'two doors in one place': ['door', 'same piece of wall', edit(3, (s) => { s.doors.push({ at: 'U x5 3.5-4.8', to: 'street:side alley' }); })],
    'a flat with ten toilets': ['sense', "of 'toilet', where 1 would do", edit(4, (s) => { s.things += '; toilet .4 5; toilet .4 6; toilet .4 7'; })],
    'a home with nowhere to sleep': ['sense', 'without somewhere to sleep', edit(3, (s) => { s.things = s.things.replace('bunk 3.7 9.3; ', ''); })],
    'a toilet beside the stove': ['sense', 'needs a space of its own', edit(3, (s) => { s.things += '; toilet 2 9.5'; })],
    'a dozen fans and no reason': ['sense', 'should say so', edit(4, (s) => { s.things += Array.from({ length: 9 }, (_, i) => `; fan ${1 + i % 3} ${5 + Math.floor(i / 3)}`).join(''); })],
    'the same words twice': ['copy', "'who' says the same as", edit(3, (s) => { s.who = sheets()[4].who; })],
  };
  for (const [name, [rule, says, make]] of Object.entries(bad)) it(name, () => { const f = checkRooms(plan, g, make()).faults; expect(f.filter((q) => q.rule === rule).map((q) => q.why).join('\n'), say(f)).toContain(says); });
  it('the empty tower alone may repeat its rooms', () => { const l = bad['a near copy'][2](); expect(checkRooms(plan, g, l).faults.some((f) => f.rule === 'copy')).toBe(true); expect(checkRooms(plan, g, l, new Set(['block'])).faults.some((f) => f.rule === 'copy')).toBe(false); });
  it('a room in a lift’s shaft', () => { const p = { ...plan, lifts: [{ id: 'coin lift', in: 'block', bay: [3, 1] as [number, number], stops: ['low lane', '5'] }] }; expect(say(checkRooms(p, compile(p).graph, sheets()).faults)).toContain('with coin lift'); });
  const walk = async (l: Sheet[]): Promise<string> => { const r = checkRooms(plan, g, l); expect(say(r.faults)).toBe(''); return say((await walkRooms(plan, g, r.laid)).faults); };
  it('a wall of furniture that every line of the paper lets through is caught by walking, whichever side of it is drawn as a room', async () => {
    const racks = '; rack 1 6.2; rack 2.25 6.2; rack 3.5 6.2; rack 4.75 6.2'; expect(await walk(edit(4, (s) => { s.things += racks; })())).toContain('radio girl [lost]: nobody can walk to space J');
    // the same letter on both sides: some of it is reached, and the bed is not
    const l = edit(4, (s) => { s.plan = [Array(10).fill('RRRRRRRRRR').join('\n')]; s.doors.pop(); s.things = `desk .5 2 e; shelf 9.6 2.6 e; tv 9.4 4 e; stool 1.3 2.6; bed 8.8 9.2; wardrobe 6.8 9.6${racks}; lockers 6 6.2; counter 7.4 6.2; cabinet 8.7 6.2; plant 9.5 6.2`; })(), w = await walk(l); expect(w).toMatch(/part of space R is cut off/); expect(w).toContain('nobody can get to its bed');
  }, 60_000);
  it('a corner boxed in by furniture, and a door that opens onto the side of a stair', async () => {
    expect(await walk(edit(2, (s) => { s.things += '; bench 9.1 5.2; bench 7.9 6.1 e'; })())).toMatch(/^mah-jong den \[lost\]: part of space M is cut off, at [\d. ]+: a person fits there and cannot get there$/); expect(await walk((() => { const l = sheets(); l[0].doors[3].at = 'S x10 6-7.4'; l[1].doors[0].at = 'A x0 6-7.4'; return l; })())).toContain("nobody can stand before its door 'A x0 6-7.4'");
  }, 60_000);
});

describe('walked on turned and round ground', () => {
  const home = (s: Partial<Sheet>): Sheet => ({ ...sheets()[3], ...s });
  const walked = async (p: Plan, s: Sheet): Promise<string> => { const m = compile(p); expect(m.faults.map((f) => f.why).join('\n')).toBe(''); const r = checkRooms(p, m.graph, [s]); return say(r.faults) || say((await walkRooms(p, m.graph, r.laid)).faults); };
  const flat = (p: Partial<Plan>): Plan => ({ ground: () => 0, buildings: [], streets: [], spans: [], lifts: [], ...p });
  it('a block turned 30 degrees', async () => {
    const c = Math.cos(Math.PI / 6), q = .5, to = (x: number, z: number): [number, number, number] => [x * c + z * q, -x * q + z * c, 0];
    expect(await walked(flat({ buildings: [{ id: 'block', foot: [-10, -10, 10, 10], turn: 30, on: 'ground', storeys: 4, mat: 'concrete' }], streets: [{ id: 'side alley', line: [to(13, -30), to(13, 30)], wide: 5, on: 'ground' }] }), home({}))).toBe('');
  });
  it('homes in a ring, off a street round its well', async () => {
    const p = flat({ buildings: [{ id: 'ring', ring: { mid: [0, 0], in: 25.4, out: 36, around: 24 }, on: 'ground', storeys: 4, mat: 'concrete', bay: 5.3 }], streets: [{ id: 'ring street', line: circle([0, 0], 22.6).map(([x, z]) => [x, z, 0]), wide: 4, on: 'ground' }] });
    const s = home({ in: 'ring', bays: [22, 0, 24, 1], plan: [Array(5).fill('UUUUUUUUUNNNNN').join('\n')], doors: [{ at: 'U z0 3-4.6', to: 'street:ring street' }, { at: 'UN x9.4 2-3.4' }], things: 'bench 2 4.6; bunk 12 4.4; stool 7 4; stove 1.2 .6' });
    expect(await walked(p, s)).toBe('');
  });
  it('a stair without its middle landing leads nowhere', async () => {
    const l = sheets(); l[1].landings = []; l[1].flights = l[1].flights!.slice(0, 1); const r = checkRooms(plan, g, l), w = await walkRooms(plan, g, r.laid); expect(say(w.faults)).toContain('back stair [lost]: nobody can walk to space B on plan 1');
  });
});

it('likeness: what is added, moved, turned or stretched hides no copy; another room of the same things is less of one', () => {
  const room = (list: [string, number, number][], w = 6, d = 8): Listed => ({ w, d, list: list.map(([name, x, z]) => ({ name, x, z, floor: 0, w: 1 })) }), a: [string, number, number][] = [['bed', 1, 1], ['stool', 4, 2], ['stove', 5, 7], ['table', 2, 5]], junk = Array.from({ length: 11 }, (_, i): [string, number, number] => ['bucket', i / 2, 3]);
  expect(alike(room(a), room(a))).toBe(1); expect(alike(room(a), room([['vat', 1, 1]]))).toBe(0); expect(alike(room(a), room([...a, ...junk]))).toBe(1); expect(alike(room([...a, ...junk]), room(a))).toBe(1); expect(alike(room(a), room(a, 12, 8))).toBe(1);
  expect(alike(room(a), room(a.map(([n, x, z]) => [n, x * 2, z]), 12, 8))).toBe(1); expect(alike(room(a), room(a.map(([n, x, z]) => [n, 6 - x, z])))).toBe(1); expect(alike(room(a), room(a.map(([n, x, z]) => [n, z, x]), 8, 6))).toBe(1);
  expect(alike(room(a), room([['bed', 5, 7], ['stool', 5, 1], ['stove', 1, 4], ['table', 3, 7]]))).toBeLessThan(.9);
});
it('all furniture has a size a room can hold', () => { for (const [n, s] of Object.entries(THINGS)) { expect(n).toMatch(/^[a-z ]+$/); expect(s.every((v) => v > 0 && v <= 2)).toBe(true); } });
it('the city’s own list holds only rooms that pass, and no test sheet', async () => {
  const mine = new Set(sheets().map((s) => s.id)); for (const id of await passing()) expect(mine.has(id), id).toBe(false);
  expect(await faultsOf(plan, sheets())).toEqual([]); expect((await faultsOf(plan, edit(3, (s) => { s.enter = ''; })())).map((f) => f.sheet)).toEqual(['umbrella mender']);
}, 60_000);
