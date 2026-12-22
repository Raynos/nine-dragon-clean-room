// The night market of mission 1 (src/look/market): one can stand on every mark, walk down the aisle and through the alley under the west
// roof, and everything that changes in the fight changes only itself.
import * as THREE from 'three/webgpu';
import { beforeAll, describe, expect, it } from 'vitest';
import { HALL } from '../../src/kit/wreck-hall';
import { PLAN } from '../../src/look/market/hall';
import { market, type MarketPlace } from '../../src/look/market/market';
import { Kept } from '../../src/look/market/states';
import { faults } from '../../src/look/street/plan';

let m: MarketPlace;
beforeAll(() => { m = market(); }, 60_000);
/** what a body 0.35 m wide and 1.8 m high would stand in */
const stuck = (x: number, z: number): string[] => m.ground.solids.filter((q) => q.tone === 'wall' && Math.abs(x - q.x) < q.hx + .35 && Math.abs(z - q.z) < q.hz + .35 && q.y - q.hy < 1.8 && q.y + q.hy > .1).map((q) => `${q.x} ${q.z}`);
const footing = (x: number, z: number): boolean => m.ground.solids.some((q) => q.tone === 'floor' && Math.abs(x - q.x) <= q.hx && Math.abs(z - q.z) <= q.hz && q.y + q.hy <= .001);
const filled = (g: THREE.BufferGeometry): number => { const i = g.index!.array, p = g.attributes.position!; let n = 0; for (let k = 0; k < i.length; k += 3) if (i[k] !== i[k + 1] && p.getY(i[k]!) > -10) n++; return n; };

describe('the night market', () => {
  it('can be dressed as it is drawn', () => { expect(faults(PLAN)).toEqual([]); });
  it('has floor under every mark, and nothing solid in it', () => {
    for (const [name, q] of Object.entries(m.marks)) { expect(footing(q.at.x, q.at.z), name).toBe(true); expect(stuck(q.at.x, q.at.z), name).toEqual([]); }
    expect(stuck(4.5, 5), 'the check itself must notice a pillar').not.toEqual([]);
  });
  it('leaves the aisle, the alley in the west and the way to the stair free', () => {
    for (let x = -4.4; x < 16.5; x += .4) expect(stuck(x, -.6), `aisle, x ${x.toFixed(1)}`).toEqual([]);
    for (let z = .5; z < 13; z += .4) expect(stuck(-3.5, z), `alley, z ${z.toFixed(1)}`).toEqual([]);
  });
  it('has every stall and both roofs of the fight, and refuses a wrong word', () => {
    HALL.stalls.forEach((_, i) => { expect(m.states.of(`stall ${i + 1}`)).toBe(i < 3 ? 'broken' : 'whole'); }); for (const r of HALL.roofs) expect(m.states.of(`roof ${r.id}`)).toBe('up');
    expect(() => m.states.show('stall 12', 'broken')).toThrow(); expect(() => m.states.show('stall 4', 'down')).toThrow();
  });
  it('breaks one stall and touches no other', () => {
    const g = m.look.goods.build(), before = filled(g), was = g.index!.array.slice(), at = new THREE.Matrix4(), seen = (): number => m.look.movers.filter((q) => { q.at(0, at); return at.elements[13]! > -100; }).length, shown = seen();
    m.states.show('stall 5', 'broken'); expect(filled(g)).not.toBe(before); expect(seen()).toBe(shown); m.states.show('stall 5', 'whole'); expect(g.index!.array).toEqual(was); expect(filled(g)).toBe(before);
  });
  it('lets a striped roof fall for .42 s, and puts it up again at once', () => {
    const g = m.look.awnings.build(), p = g.attributes.position!, was = p.array.slice(), top = (): number => { const q = g.index!.array; let y = 0; for (let k = 0; k < q.length; k += 3) if (q[k] !== q[k + 1]) for (const i of [q[k]!, q[k + 1]!, q[k + 2]!]) if (p.getX(i) < -2.4 && p.getZ(i) > 3 && p.getZ(i) < 7) y = Math.max(y, p.getY(i)); return y; }, high = top();
    m.states.show('roof west', 'down'); m.states.tick(.21); expect(m.states.of('roof west')).toBe('up'); expect(p.array).not.toEqual(was); m.states.tick(.19); expect(top()).toBeLessThan(high * .7); m.states.tick(.05); expect(m.states.of('roof west')).toBe('down');
    m.states.show('roof west', 'up', true); expect(p.array).toEqual(was); expect(m.states.of('roof west')).toBe('up');
  });
  it('takes in goods drawn by somebody else, and clears them away with their stall', () => {
    const more = new Kept(), lay = (y: number) => () => { const [a, b, c] = ([[0, 0], [1, 0], [0, 1]] as const).map(([x, z]) => more.point([x, y, z], [0, 1, 0], x, z, [1, 1, 1], 0, 0, 0)); more.tri(a!, b!, c!); };
    more.part('stall 5: whole', lay(1)); more.part('stall 5: broken', lay(0)); const g = more.build(), high = (): number[] => { const i = g.index!.array, p = g.attributes.position!, out: number[] = []; for (let k = 0; k < i.length; k += 3) if (i[k] !== i[k + 1]) out.push(p.getY(i[k]!)); return out; };
    m.states.show('stall 5', 'whole', true); m.states.takes(more); expect(high()).toEqual([1]);
    m.states.show('stall 5', 'broken', true); expect(high()).toEqual([0]); m.states.show('stall 5', 'whole', true); expect(high()).toEqual([1]);
  });
  it('stays light enough for a laptop', () => {
    const { shapes, movers, wet, goods, awnings, green, cloth } = m.look, all = { ...Object.fromEntries(Object.entries(shapes).map(([k, s]) => [k, s.triangles])), movers: movers.reduce((n, q) => n + q.shape.triangles, 0), wet: wet.triangles, goods: goods.triangles, awnings: awnings.triangles, green: green.triangles, cloth: cloth.triangles };
    console.log('night market, triangles:', JSON.stringify(all), 'lamps', m.lamps.length); expect(Object.values(all).reduce((a, b) => a + b, 0)).toBeLessThan(420_000); expect(m.lamps.length).toBeLessThan(120);
  });
});
