// The same town for the game's check, as a plan, and for the slow one, as its own short list
import type { Building, Plan } from '../../src/plan/plan';
import { ByHand, type B, type H } from './byhand';

const houses: H[] = [], bridges: B[] = [];
for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
  const id = `h${i}_${k}`, n = i + k; houses.push({ id, x: i * 30, z: k * 30, ni: 4, nk: 4, storeys: 5 + (i * 7 + k * 5) % 9, mat: n % 4 === 1 ? 'steel' : 'concrete', ...(n % 3 === 2 ? { hole: [1, 1, 3, 3, 4] } : {}) });
  if (n % 2 === 0) houses.push({ id: `r${i}_${k}`, x: i * 30 + 2.5, z: k * 30, ni: 2, nk: 3, storeys: 3, mat: n % 4 ? 'brick' : 'concrete', on: id }); if (n % 5 === 3) houses.push({ id: `o${i}_${k}`, x: i * 30 + 1.5, z: k * 30 + 1, ni: 4, nk: 4, storeys: 2, mat: 'concrete', on: id });
  if (i) bridges.push({ id: `b${i}_${k}`, from: `h${i - 1}_${k}`, to: id, storey: 3 + (i + k) % 3, z: k * 30 + 7.5 });
}
export const hand = (): ByHand => new ByHand(houses, bridges);
export const planned = (): Plan => ({ ground: () => 0, streets: [], lifts: [],
  buildings: houses.map((h): Building => ({ id: h.id, foot: [h.x, h.z, h.x + 5 * h.ni, h.z + 5 * h.nk], on: h.on ? `roof:${h.on}` : 'ground', storeys: h.storeys, mat: h.mat, ...(h.hole ? { voids: [{ bays: [h.hole[0], h.hole[1], h.hole[2], h.hole[3]], from: 0, to: h.hole[4], why: 'a court' }] } : {}) })),
  spans: bridges.map((b) => { const p = houses.find((h) => h.id === b.from)!, q = houses.find((h) => h.id === b.to)!; return { id: b.id, from: `${b.from}@${b.storey}`, to: `${b.to}@${b.storey}`, line: [[p.x + 5 * p.ni, b.z], [q.x, b.z]], wide: 4, mat: 'steel' }; }) });
