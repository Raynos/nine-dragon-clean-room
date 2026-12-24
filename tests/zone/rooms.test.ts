// The rooms one can go into (src/zone/rooms/card.ts): what can be told of a card without the city.
import { Color, Vector2 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { IN, freeTo } from '../../src/zone/rooms/lens';
import { Shape } from '../../src/look/parts/shape';
import { alone, before, behind, draws, faults, shadeOf, SIDES, solids, stands, thing } from '../../src/zone/rooms/shell';
import { comesIn, faces, goesOut, holds, hull, into, placeIn, type RoomCard } from '../../src/zone/rooms/card';
import { Indoors, SPARE } from '../../src/zone/city/indoors';
import { TOWERS as ROW } from '../../src/districts/porters-row/plan';
import { TOWERS as MARKET } from '../../src/districts/west-market/plan';
import type { Finds } from '../../src/zone/finds';
import { FINISHES } from '../../src/look/things/room';
import { finishOf } from '../../src/zone/rooms/shell';
import type { Kind } from '../../src/zone/rooms/kind';
import { KINDS, roomOf, type KindId } from '../../src/zone/rooms/kinds';
import { HOUSES } from '../../src/districts/west-market/stalls';
import { SHELF, east, spot } from '../../src/districts/west-market/where';

const all = Object.entries(import.meta.glob<readonly RoomCard[]>('../../src/districts/*/indoors.ts', { eager: true, import: 'indoors' })).flatMap(([path, rooms]) => rooms.map((c) => ({ of: path.split('/').at(-2)!, id: c.id, c })));

/** every kind of the kit once more, both ways round, whether a district has it yet or not */
const kit = (Object.keys(KINDS) as KindId[]).flatMap((kind) => [undefined, ...Object.keys((KINDS[kind] as Kind).games ?? {})].map((game, i) => [game, i % 2 === 1] as const).concat(Object.keys((KINDS[kind] as Kind).games ?? {}).length ? [] : [[undefined, true]]).map(([game, mirror]) => ({ of: 'the kit', id: `${kind}${game ? ` with ${game}` : ''}${mirror ? ', the other way round' : ''}`, c: roomOf({ kind, id: kind, name: kind, only: kind, door: { at: [0, 0, 0], out: 0.7 }, who: 'Somebody', says: ['“One.”', '“Two.”'], cloth: [0.3, 0.1, 0.1], light: [1, 0.8, 0.5], find: 'Something.', ...(game && { game }), ...(mirror && { mirror: true as const, seed: 8 }) }) })));
describe.each([...all, ...kit])('$of/$id', ({ c }) => {
  it('keeps the lens inside wherever there is room behind him, and never nearer than its least', () => {
    const him = placeIn(c, 0, 0, 1.6), { out } = c.door, back = freeTo(c, him, { x: Math.sin(out), y: 0, z: Math.cos(out) }); expect(back).toBeCloseTo(c.size[1] / 2 - IN.off); expect(freeTo(c, him, { x: 0, y: 1, z: 0 })).toBeCloseTo(c.size[2] - 1.6 - IN.off);
  });
  it('takes out of the way what stands between the lens and him, and only that', () => {
    for (const p of c.pieces.filter(stands)) { const [x, z] = p.at, tall = 0.3, a = { x: x - 3, y: tall, z }, b = { x: x + 3, y: tall, z }; expect(before(p, a, b)).toBe(true); expect(before(p, { ...a, z: z + 3 }, { ...b, z: z + 3 })).toBe(false); }
  });
  it('takes a deep shelf on the wall out of the way too, when the lens is in it, and not when he only stands under it', () => {
    /* (a crate on a crate is no shelf: nobody stands under it) */ for (const p of c.pieces.filter((q) => alone(q) && !stands(q) && q.up! > 1.2)) { const [x, z] = p.at, y = p.up! + 0.2; expect(before(p, { x, y, z }, { x: 0, y: 1.1, z: 0 })).toBe(true); expect(before(p, { x: 0, y: 1.7, z: 1.4 }, { x, y: 1.1, z })).toBe(false); }
  });
  it('costs next to nothing: few draws, and far less than the 30 MB it may hold', () => {
    const shapes = [...(['middle', ...SIDES] as const).map((side) => { const s = new Shape(); draws(c, s, side); return s; }), ...c.pieces.flatMap((p, i) => { if (!alone(p)) return []; const s = new Shape(); thing(c, s, i); return [s]; })]; let bytes = 0, triangles = 0;
    for (const s of shapes) { const g = s.build(); triangles += s.triangles; for (const a of [...Object.values(g.attributes), g.index]) if (a) bytes += (a.array as Float32Array).byteLength; }
    expect(shapes.length).toBeLessThan(24); expect(bytes / 1e6).toBeLessThan(12); expect(triangles).toBeLessThan(80_000);
  });
  it('lights every wall with a lamp that is thrown back, and is stopped by its own things only', () => {
    for (const b of c.lamps) { const shade = shadeOf(c, b); expect(shade.every((v) => v > 0)).toBe(true); if (b.bare) expect(Math.min(...shade)).toBe(9); }
    expect(c.lamps.some((b) => b.bare)).toBe(true);
  });
  it('has its things where they can stand, and he gets to all he can do', () => { expect(faults(c)).toEqual([]); });
  it('is come into with room round him, and left before its door', () => {
    const { at } = comesIn(c), q = into(c, at); expect(holds(c, at)).toBe(true); expect(q.x).toBeCloseTo(0); expect(q.z).toBeCloseTo(c.size[1] / 2 - 0.7); expect(holds(c, goesOut(c).at, 0.6)).toBe(false);
  });
  it('hides the wall the lens is behind, and no other', () => {
    const [w, d] = c.size, from = (x: number, z: number): string[] => [...behind(c, placeIn(c, x, z, 1.4))].sort();
    expect(from(0, 0)).toEqual([]); expect(from(w, 0)).toEqual(['right']); expect(from(-w, 0)).toEqual(['left']); expect(from(0, d)).toEqual(['door']); expect(from(w, -d)).toEqual(['back', 'right']);
  });
  it('has its floor and ceiling inside its own hull', () => { const h = hull(c); for (const b of solids(c)) expect(Math.abs(b.y - h.y) + b.hy).toBeLessThan(h.hy + 0.01); });
});
/** the solids of the city that rooms lie in so far, by district: each tower is one, from the shelf to its roof */
const houses = HOUSES.map((h) => { const at = (s: number, q: number): [number, number] => { const [x, , z] = spot(s, q); return [x, z]; }, [ax, az] = at(h.from, h.q), [bx, bz] = at(h.to, h.q + 0.3), long = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), e = east((h.from + h.to) / 2) * Math.PI / 180, back = Math.cos(yaw - e) < 0 ? 1 : -1; return { id: h.id, x: (ax + bx) / 2 + Math.sin(yaw) * h.deep / 2 * back, z: (az + bz) / 2 + Math.cos(yaw) * h.deep / 2 * back, hx: long / 2, hz: h.deep / 2, yaw: yaw * 180 / Math.PI, top: SHELF + h.top }; });
const TOWERS: Readonly<Record<string, typeof ROW>> = { 'porters-row': ROW, 'west-market': [...MARKET, ...houses] };
/* (districts whose houses are not listed here: the walk tools/walks/rooms-kit.mjs asks the city itself) */
it.each(all.filter(({ of }) => TOWERS[of]))('$of/$id lies wholly inside one solid of the city', ({ of, c }) => {
  const h = hull(c), { out } = c.door, over = TOWERS[of]!.map((t) => { const a = t.yaw * Math.PI / 180; return Math.max(h.y + h.hy - t.top, SHELF - h.y + h.hy, ...[-1, 1].flatMap((i) => [-1, 1].flatMap((k) => { const x = h.x + Math.cos(out) * h.hx * i + Math.sin(out) * h.hz * k - t.x, z = h.z - Math.sin(out) * h.hx * i + Math.cos(out) * h.hz * k - t.z; return [Math.abs(Math.cos(a) * x - Math.sin(a) * z) - t.hx, Math.abs(Math.sin(a) * x + Math.cos(a) * z) - t.hz]; }))); });
  expect(Math.min(...over)).toBeLessThan(-0.2);
});
/** what lies hidden, by district: E opens the nearer of two, so a thing by a door would be opened in its place */
const FINDS = import.meta.glob<Finds>('../../src/districts/*/finds.ts', { eager: true, import: 'finds' });
it.each(all)('$of/$id has nothing hidden within 3 m of its door', ({ of, c }) => {
  const [x, y, z] = c.door.at; for (const h of FINDS[`../../src/districts/${of}/finds.ts`]?.hidden ?? []) if (h.on) expect(Math.hypot(h.on.at.x - x, h.on.at.y - y, h.on.at.z - z), h.id).toBeGreaterThan(3);
});
// Two rooms of one kind, wherever they lie: another keeper, another find, another cloth, and other walls for as long as there are walls that no room of this kind has.
const far = (a: readonly number[], b: readonly number[]): number => Math.hypot(...a.map((v, i) => v - b[i]!)), WALLS = Object.values(FINISHES).flat().length;
it.each((Object.keys(KINDS) as KindId[]).map((kind) => [kind, all.filter(({ c }) => c.kit?.kind === kind)] as const))('has no %s that is another one over again', (_, rooms) => {
  const twice: string[] = [], had = new Map<unknown, number>(); rooms.forEach((a, i) => { for (const b of rooms.slice(0, i)) { const both = `${a.of}/${a.id} and ${b.of}/${b.id}`; if (a.c.kit!.who === b.c.kit!.who) twice.push(`${both}: the same person`); if (a.c.kit!.find === b.c.kit!.find) twice.push(`${both}: the same find`); if (far(a.c.front!.cloth, b.c.front!.cloth) < 0.09) twice.push(`${both}: nearly the same cloth`); } const f = finishOf(a.c); had.set(f, (had.get(f) ?? 0) + 1); });
  const free = Object.entries(FINISHES).flatMap(([taste, l]) => l.flatMap((f, i) => ((had.get(f) ?? 0) < Math.ceil(rooms.length / WALLS) ? [`taste: '${taste}', finish: ${i}`] : [])));
  for (const [f, n] of had) if (n > Math.ceil(rooms.length / WALLS)) twice.push(`${rooms.filter(({ c }) => finishOf(c) === f).map((q) => `${q.of}/${q.id}`).join(' and ')}: the same walls. Still free for this kind: ${free.join(', ')}`); expect(twice).toEqual([]);
});
// The third teahouse is not the first one over again: whoever goes from one to the nearest other one finds something else for his hands there.
it('has no room with the same thing for his hands as the nearest other one of its kind', () => {
  const same: string[] = [], games = all.filter(({ c }) => c.kit?.game); for (const a of games) { const [b] = games.filter((q) => q !== a && q.c.kit!.kind === a.c.kit!.kind).sort((p, q) => far(p.c.door.at, a.c.door.at) - far(q.c.door.at, a.c.door.at)); if (b && b.c.kit!.game === a.c.kit!.game) same.push(`${a.of}/${a.id} and ${b.of}/${b.id}: both '${a.c.kit!.game}'. Write another \`game\` into one of the lines: ${a.c.kit!.games!.join(', ')}`); }
  expect(same).toEqual([]);
});
it('has no two rooms with one name, or with the same one thing that is true of them', () => {
  for (const k of ['id', 'only', 'name'] as const) { const say = all.map(({ of, c }) => (k === 'id' ? `${of}/${c.id}` : c[k])); expect(new Set(say).size).toBe(say.length); }
});

it('keeps the city out of every picture while he is in, a new shadow of the sun waits until he is out, and it gives back only what it took', () => {
  const thing = (visible = true, isLight = false) => ({ visible, traverse(f: (o: object) => void) { f({ isLight }); } }), walls = thing(), sun = thing(true, true), away = thing(false), street = thing(), told: number[][] = [];
  const light = { carry: (l: number, ...at: number[]) => { told.push([l, ...at]); }, near: { tint() {}, shade() {} }, sky: { value: new Color(1, 2, 3) }, ground: { value: new Color(1, 1, 1) }, round: { value: new Color(0, 0, 0) }, thrown: { value: 0.4 } }, open = (): number[] => [light.sky.value.g, light.ground.value.r, light.thrown.value], i = new Indoors(), eye = { x: 1, y: 2, z: 6 }, shadow = { needsUpdate: false }, draw = (asked: boolean): void => { shadow.needsUpdate = asked; i.draw(eye, light as never, 7, [street] as never, shadow); }, now = (): boolean[] => [walls, sun, away, street].map((x) => x.visible);
  i.settles({ children: [walls, sun, away] } as never); draw(false); expect(told).toEqual([]);
  i.room = [{ at: [1, 2, 3], colour: [1, 1, 1], power: 5, shade: new Float32Array(1) }]; draw(false); expect(told).toHaveLength(SPARE.length); expect(told[0]).toEqual([7, 1, 2, 3]); expect(told[1]![2]).toBeLessThan(-500); expect(now()).toEqual([false, true, false, false]); expect(open()).toEqual([0, 0, 0]);
  // (the hour has changed while he was in)
  light.sky.value.setRGB(1, 5, 3); draw(false); expect(open()).toEqual([0, 0, 0]);
  // (without the city's walls the sun would shine in, and with them a wall stood before the lens)
  draw(true); expect(now()).toEqual([false, true, false, false]); expect(shadow.needsUpdate).toBe(false); draw(false); expect(shadow.needsUpdate).toBe(false);
  i.room = null; told.length = 0; draw(false); expect(shadow.needsUpdate).toBe(true); expect(open()).toEqual([5, 1, 0.4]); expect(now()).toEqual([true, true, false, true]); expect(told.every((t) => t[2]! < -500)).toBe(true); told.length = 0; draw(false); expect(told).toEqual([]);
  // (nobody said that he has left, but he looks from 40 m off)
  i.room = [{ at: [1, 2, 3], colour: [1, 1, 1], power: 5, shade: new Float32Array(1) }]; draw(false); expect(now()).toEqual([false, true, false, false]); eye.x = 41; draw(false); expect(i.room).toBeNull(); expect(now()).toEqual([true, true, false, true]);
});
it('gives a room a sky of its own, and the city its own back as the hour has it by then', () => {
  const light = { carry() {}, near: { tint() {}, shade() {} }, sky: { value: new Color(1, 2, 3) }, ground: { value: new Color(1, 1, 1) }, round: { value: new Color(0, 0, 0) }, thrown: { value: 0.4 }, lift: { value: new Vector2(1, 0.2) } }, i = new Indoors(), draw = (): void => i.draw({ x: 1, y: 2, z: 6 }, light as never, 7, [], { needsUpdate: false }), is = (): number[] => [...light.sky.value.toArray(), ...light.ground.value.toArray(), ...light.lift.value.toArray()];
  i.settles({ children: [] } as never); i.room = [{ at: [1, 2, 3], colour: [1, 1, 1], power: 5, shade: new Float32Array(1) }]; i.own = { sky: [0.5, 0.6, 0.7], ground: [0.1, 0.2, 0.3] }; for (let n = 0; n < 3; n++) { draw(); expect(is()).toEqual([0.5, 0.6, 0.7, 0.1, 0.2, 0.3, 0, 1]); }
  light.sky.value.setRGB(4, 5, 6); light.lift.value.set(1, 0.4); draw(); expect(is()).toEqual([0.5, 0.6, 0.7, 0.1, 0.2, 0.3, 0, 1]); i.own = { sky: [0, 0, 0.1], ground: [0, 0, 0] }; draw(); expect(is()).toEqual([0, 0, 0.1, 0, 0, 0, 0, 1]);
  i.room = i.own = null; draw(); expect(is()).toEqual([4, 5, 6, 1, 1, 1, 1, 0.4]);
  // (and a sun of its own: the city's is back in its colour, and from where the hour has it)
  const sun = { value: new Color(3, 2, 1) }, from: unknown[] = [], shines = (): void => i.draw({ x: 1, y: 2, z: 6 }, light as never, 7, [], { needsUpdate: false }, sun, { own: (way) => { from.push(way); } }); i.room = [{ at: [1, 2, 3], colour: [1, 1, 1], power: 5, shade: new Float32Array(1) }]; i.own = { sky: [0.5, 0.6, 0.7], ground: [0, 0, 0], sun: { colour: [0.5, 0.25, 0.125], way: [0, 1, -1] } };
  shines(); shines(); expect(sun.value.toArray()).toEqual([0.5, 0.25, 0.125]); sun.value.setRGB(6, 5, 4); shines(); expect(sun.value.toArray()).toEqual([0.5, 0.25, 0.125]); expect(from).toEqual([[0, 1, -1], [0, 1, -1], [0, 1, -1]]); i.room = i.own = null; shines(); expect(sun.value.toArray()).toEqual([6, 5, 4]); expect(from.at(-1)).toBeNull();
});

it('lets him in only from before the door, on its floor, and not through the wall behind it', () => {
  const out = 0.7, door = { at: [10, 5, -3], out } as unknown as RoomCard['door'], at = (on: number, up = 0) => ({ x: 10 + Math.sin(out) * on, y: 5 + up, z: -3 + Math.cos(out) * on });
  expect([at(0.6), at(1.4, 0.3)].every((p) => faces(door, p))).toBe(true); expect([at(-0.5), at(0.6, -2.5), at(0.6, 1.4), at(-1.4)].some((p) => faces(door, p))).toBe(false);
  for (const { c } of all) expect(faces(c.door, goesOut(c).at), c.id).toBe(true);
});
