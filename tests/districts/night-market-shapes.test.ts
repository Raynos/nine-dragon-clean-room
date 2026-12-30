import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { isUp, shapes } from '../../src/districts/night-market/shapes';
import { market } from '../../src/look/market/market';
import { falls, gate } from '../../src/look/market/moves';
import { along } from '../../src/look/market/strips';
import { Kept, States } from '../../src/look/market/states';
import type { Shape } from '../../src/look/parts/shape';
import { hall } from '../../src/night/hall';
import { HOLE } from '../../src/night/stair-house';
import { CARDS, foughtIn, settle } from '../../src/zone/city/district';
import { pack, unpack } from '../../src/zone/city/shapes';

it('the worker draws the market with every stall in its place, no broken one out of sight, and a hole in the floor where the flights go on down', () => {
  const { look, lamps, solids, ground, prints } = shapes({ phone: false }), names = Object.keys(look.shapes), down = CARDS.some((c) => c.id === 'the-well' && !!c.spots['stair-head']);
  expect(names).toEqual(expect.arrayContaining(['market', 'peace'])); expect(names).not.toContain('far'); expect(Object.values(look.shapes).every((s) => s.triangles > 0)).toBe(true);
  expect(lamps!.length).toBeGreaterThan(100); expect(prints.some((q) => q.name as string === 'market')).toBe(true); expect(look.wet!.triangles).toBeGreaterThan(0); expect(look.goods!.triangles).toBeGreaterThan(10_000);
  const x = (HOLE[0] + HOLE[2]) / 2, z = (HOLE[1] + HOLE[3]) / 2, over = (all: readonly { x: number; y: number; z: number; hx: number; hz: number }[]): boolean => all.some((q) => q.y < 0 && Math.abs(q.x - x) < q.hx && Math.abs(q.z - z) < q.hz);
  if (down) { expect(over(solids!)).toBe(false); expect(over(ground.solids)).toBe(false); }
}, 60000);

it('a hall that mission 1 is still fought in comes through the worker the same: its stalls break, its roofs fall and its grille shuts as if it had been drawn here', () => {
  const o = { city: true, phone: false, breaks: true, down: CARDS.some((c) => c.id === 'the-well' && !!c.spots['stair-head']) }, m = market(false, !isUp()); hall(m, o); m.look.awnings.dyed([.6, .47, .42]);
  const d = unpack(structuredClone(pack(shapes({ phone: false, breaks: true })))), all = d.loose!, bars = gate(all.at(-1)!.shape as Shape), goods = Kept.of(d.kept!.goods!), awnings = Kept.of(d.kept!.awnings!), states = new States([goods, awnings]);
  for (const q of all.slice(0, -1)) { const [name, look] = q.name.split(': ') as [string, string]; states.takesIn(name, look, q.shape as Shape); } falls(states); for (const [name, look] of d.standing!) states.show(name, look, true);
  // Each draw of a row still sees the original mutable index and heights.
  const views = [d.kept!.goods!, d.kept!.awnings!].flatMap(({ g, rows }) => {
    const slices = along(g, rows!);
    expect(slices.length).toBeGreaterThan(1); expect(slices.length).toBeLessThan(50);
    let at = 0;
    for (const part of slices) {
      expect(part.index).toBe(g.index); expect(part.attributes.position).toBe(g.attributes.position);
      expect(part.drawRange.start).toBe(at); expect(part.drawRange.count % 3).toBe(0);
      at += part.drawRange.count;
    }
    expect(at).toBe(g.index!.count);
    return slices;
  });
  const p = new THREE.Vector3();
  const covered = (part: THREE.BufferGeometry): boolean => {
    const { start, count } = part.drawRange, list = part.index!.array;
    for (let i = start; i < start + count; i += 3) {
      if (list[i] === list[i + 1] && list[i] === list[i + 2]) continue;
      for (let k = i; k < i + 3; k++) {
        p.fromBufferAttribute(part.attributes.position, list[k]!);
        if (!part.boundingBox!.containsPoint(p) || !part.boundingSphere!.containsPoint(p)) return false;
      }
    }
    return true;
  };
  const there = [...m.states.movers, m.look.movers.at(-1)!], here = [...states.movers, bars.mover], a = new THREE.Matrix4(), b = new THREE.Matrix4(); expect(here.length).toBe(there.length); expect(here.length).toBeGreaterThan(25);
  const numbers = (g: THREE.BufferGeometry): Buffer[] => [g.index!, ...Object.values(g.attributes)].map((q) => Buffer.from(q.array.buffer, q.array.byteOffset, q.array.byteLength));
  const alike = (when: string): void => {
    expect(views.every(covered), when).toBe(true);
    for (const [i, q] of there.entries()) { q.at(0, a); here[i]!.at(0, b); expect(b.elements, `${when}: mover ${i} stands elsewhere`).toEqual(a.elements); }
    for (const [was, is] of [[held.goods, goods.build()], [held.awnings, awnings.build()]] as const) for (const [i, q] of numbers(was).entries()) expect(q.equals(numbers(is)[i]!), `${when}: goods or cloth ${i} differ`).toBe(true);
  }, held = { goods: m.look.goods.build(), awnings: m.look.awnings.build() };
  for (const [i, q] of there.entries()) { const was = numbers(q.shape.build()), is = numbers(here[i]!.shape.build()); expect(is.length).toBe(was.length); for (const [k, w] of was.entries()) expect(w.equals(is[k]!), `mover ${i} is drawn otherwise`).toBe(true); }
  alike('at the start'); const both = (f: (s: States) => void): void => { f(m.states); f(states); }, ticks = (n: number): void => { for (let i = 0; i < n; i++) { m.tick(1 / 60); states.tick(1 / 60); bars.tick(1 / 60); } };
  both((s) => { s.show('stall 5', 'broken'); s.show('peace', 'gone'); s.show('tank', 'broken'); s.show('roof west', 'down'); }); m.grille(true); bars.grille(true); ticks(10); alike('while a roof falls'); ticks(120); alike('when all is down');
  both((s) => { s.show('stall 5', 'whole'); s.show('peace', 'there'); s.show('tank', 'whole'); s.show('roof west', 'up', true); }); m.grille(false, true); bars.grille(false, true); alike('when he tries again');
}, 120000);

it('which form the hall comes in: loose before mission 1 and before mission 19, whole in between and afterwards', () => {
  const after = (...done: string[]): boolean => { settle((m) => done.includes(m)); return foughtIn('night-market'); };
  expect(after()).toBe(true); expect(after('m1')).toBe(false); expect(after('m1', 'm18')).toBe(true); expect(after('m1', 'm18', 'm19')).toBe(false); expect(foughtIn('dragon-gate')).toBe(false);
});
