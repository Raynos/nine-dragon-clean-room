import { readdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import { boxOf, FINE, Maker } from '../../src/fronts/make';
import { CityFronts, packFronts } from '../../src/fronts/plain';
import { inside } from '../look/inside';
import { Shape } from '../../src/look/parts/shape';
import { die, HALF, packRock, PLACE, rockBehind, rockDie, rockFront, seatOf, SILL, unpackRock, type RockHome } from '../../src/fronts/rock';

const PLAIN = { scan: 'plain', tint: [.2, .2, .2] } as const;
const dir = 'src/zone/city/fronts/', all = unpackRock(new Uint8Array(gunzipSync(readFileSync(`${dir}${readdirSync(dir).find((f) => f === `${now.city}.rock`)!}`))));
const maker = (homes: readonly RockHome[]): { m: Maker; tiles: string[] } => { const m = new Maker(new CityFronts(packFronts([]))); return { m, tiles: m.digs(packRock(homes)) }; };

test('the file holds windows that the rock\'s shader draws too: same place, same die', () => {
  expect(all.length).toBeGreaterThan(1000);
  for (const h of all) { const a = h.turn * Math.PI / 180, along = Math.abs(Math.sin(a)) > Math.abs(Math.cos(a)) ? h.at[2] : h.at[0], cx = Math.floor(along / PLACE.wide), cy = Math.floor(h.at[1] / PLACE.high); const q = rockDie(cx, cy)!; expect([q.own, q.is]).toEqual([h.own, h.is]); expect(Math.abs(along - cx * PLACE.wide - q.x)).toBeLessThan(.01); expect(Math.abs(h.at[1] - cy * PLACE.high - q.y)).toBeLessThan(.01); }
});
test('two of three have a light on, and it is the die\'s', () => {
  const lit = all.filter((h) => rockBehind(h.own).lit > 0); expect(lit.length / all.length).toBeGreaterThan(.6); expect(lit.length / all.length).toBeLessThan(.73); for (const h of lit) expect(h.own / 2 ** 32).toBeGreaterThan(.389);
});
test('where somebody walks past, nothing stands out further than its sill, and it has neither cage nor washing', () => {
  const way = all.filter((h) => h.way).slice(0, 60); expect(way.length).toBeGreaterThan(20);
  for (const h of way) {
    expect(rockFront(h).bays[0]!.hung.every((q) => q.is === 'pipe')).toBe(true); const { m, tiles } = maker([h]), made = m.dug(tiles[0]!), a = h.turn * Math.PI / 180, pos = made.skins.walls!.attrs.find((q) => q.name === 'position')!.array; let out = -9, back = 9;
    for (let i = 0; i < pos.length; i += 3) { const d = (pos[i]! - h.at[0]) * Math.sin(a) + (pos[i + 2]! - h.at[2]) * Math.cos(a); out = Math.max(out, d); back = Math.min(back, d); } expect(out).toBeLessThan(SILL + .05); expect(back).toBeGreaterThan(-.25);
  }
});
test('each has a pane, and costs under 900 triangles without a cage or washing', () => {
  for (const h of all.filter((q) => !q.air).slice(0, 40)) { const { m, tiles } = maker([h]), made = m.dug(tiles[0]!), [low, high] = boxOf(tiles[0]!, FINE); expect(made.panes).toBeTruthy(); expect(made.triangles).toBeLessThan(900); for (let i = 0; i < 3; i++) { expect(h.at[i]!).toBeGreaterThanOrEqual(low[i]!); expect(h.at[i]!).toBeLessThanOrEqual(high[i]!); } }
});
test('the die is the chip\'s own', () => { expect(die(0)).toBe(129708002); expect(die(1)).toBe(2831084092); });
test('no hole leaves its own place, where the shader would cut it off, and they stand three to six together', () => {
  const by = new Map<string, number>(); for (let x = 3000; x < 4500; x++) for (let y = 0; y < 60; y++) { const q = rockDie(x, y); if (!q) continue; const [a, b] = HALF[q.is], k = `${Math.floor(x / 5)} ${Math.floor(y / 3)}`; by.set(k, (by.get(k) ?? 0) + 1);
    expect(q.x - a).toBeGreaterThan(.1); expect(q.x + a).toBeLessThan(PLACE.wide - .1); expect(q.y - b).toBeGreaterThan(0); expect(q.y + b).toBeLessThan(PLACE.high); }
  const n = [...by.values()]; expect(Math.max(...n)).toBeLessThan(7); expect(n.filter((v) => v > 2).length / n.length).toBeGreaterThan(.8);
});
test('one in ten or so is a door, and nothing before it looks as if it bore him: it would not', () => {
  const doors = all.filter((h) => h.is === 'door'); expect(doors.length / all.length).toBeGreaterThan(.04); expect(doors.length / all.length).toBeLessThan(.15);
  for (const h of doors.slice(0, 60)) { const { m, tiles } = maker([h]), pos = m.dug(tiles[0]!).skins.walls!.attrs.find((q) => q.name === 'position')!.array, a = h.turn * Math.PI / 180; expect(rockFront(h).bays[0]!.hung).toEqual([]); let out = -9; for (let i = 0; i < pos.length; i += 3) out = Math.max(out, (pos[i]! - h.at[0]) * Math.sin(a) + (pos[i + 2]! - h.at[2]) * Math.cos(a)); expect(out).toBeLessThan(.5); }
});
test('one looks into a hole: the rock round it stands at least 15 cm before the pane, and faces out', () => {
  for (const h of [...all.filter((q) => q.way).slice(0, 20), ...all.filter((q) => q.air).slice(0, 20), ...all.filter((q) => q.is === 'door' && q.air).slice(0, 20)]) {
    const { m, tiles } = maker([h]), made = m.dug(tiles[0]!), a = h.turn * Math.PI / 180, of = (g: { attrs: { name: string; array: ArrayLike<number> }[] }): number[] => { const p = g.attrs.find((q) => q.name === 'position')!.array, o: number[] = []; for (let i = 0; i < p.length; i += 3) o.push((p[i]! - h.at[0]) * Math.sin(a) + (p[i + 2]! - h.at[2]) * Math.cos(a)); return o; };
    const pane = Math.max(...of(made.panes! as never)), s = new Shape(); expect(pane).toBeGreaterThan(.055); expect(Math.max(...of(made.skins.walls! as never)) - pane).toBeGreaterThan(.13);
    const b = rockFront(h).bays[0]!, q = b.hole!; seatOf([q.x, q.y, q.x + q.wide, q.y + q.high], b.seed, s, { stone: PLAIN, wood: PLAIN, moss: PLAIN, cut: PLAIN, rock: PLAIN }, rockFront(h).rock!); expect(inside(s)).toBeLessThan(.03);
  }
});
