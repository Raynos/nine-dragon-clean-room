// What a floor hides (src/zone/city/lid.ts), tried against single rays: nothing that any ray reaches may be left out.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { card } from '../../src/districts/dragon-gate/card';
import { CARDS } from '../../src/zone/city/district';
import { Lid, lidsFor } from '../../src/zone/city/lid';

const cover = card.lid!, lens = (at: [number, number, number], to: [number, number, number], aspect = .46): THREE.PerspectiveCamera => { const c = new THREE.PerspectiveCamera(60, aspect); c.position.set(...at); c.lookAt(...to); c.updateMatrixWorld(true); return c; };
const inside = (x: number, z: number, [x0, x1, z0, z1]: readonly [number, number, number, number]): boolean => x > x0 && x < x1 && z > z0 && z < z1;
/** does the straight line from the lens to this point miss the floor, and is the point in the picture? */
const shows = (c: THREE.PerspectiveCamera, p: THREE.Vector3): boolean => { const s = p.clone().project(c); if (Math.abs(s.x) > 1 || Math.abs(s.y) > 1 || s.z > 1) return false; const e = c.position, t = (cover.y - e.y) / (p.y - e.y); if (t <= 0 || t >= 1) return true; const x = e.x + (p.x - e.x) * t, z = e.z + (p.z - e.z) * t; return !inside(x, z, cover.floor) || cover.openings.some((o) => inside(x, z, o)); };
let seed = 11; const dice = (a: number, b: number): number => { seed = (seed * 48271) % 2147483647; return a + (b - a) * seed / 2147483647; };

it('never hides what a ray reaches, and hides a good part of the hall', () => {
  let hidden = 0, all = 0; const wrong: string[] = [];
  for (let n = 0; n < 600; n++) {
    const over = n % 3 > 0, at: [number, number, number] = [dice(-34, 36), over ? dice(250.4, 262) : dice(227, 249), dice(72, 156)], c = lens(at, [at[0] + dice(-9, 9), at[1] + dice(-7, 4), at[2] + dice(-9, 9)], n % 2 ? .46 : 1.78), lid = new Lid(cover); lid.look(c);
    for (let k = 0; k < 12; k++) {
      const low = [dice(-50, 45), over ? dice(211, 240) : dice(250, 262), dice(56, 140)], high = [low[0]! + dice(1, 24), Math.min(over ? 249.9 : 300, low[1]! + dice(1, 20)), low[2]! + dice(1, 24)]; all++; if (!lid.hides(low, high)) continue; hidden++;
      for (let r = 0; r < 60; r++) { const p = new THREE.Vector3(...[0, 1, 2].map((i) => dice(low[i]!, high[i]!)) as [number, number, number]); if (shows(c, p)) { wrong.push(`${at} ${low} ${high}`); break; } }
    }
  }
  expect(wrong).toEqual([]); expect(hidden / all).toBeGreaterThan(.4);
});
it('shows the hall down the opening, and not when he looks away from it', () => {
  const lid = new Lid(cover), low = [-6, 226, 106], high = [6, 229, 120]; lid.look(lens([1, 252, 103.4], [1, 240, 112])); expect(lid.hides(low, high)).toBe(false);
  lid.look(lens([1, 252, 103.4], [1, 252.5, 60])); expect(lid.hides(low, high)).toBe(true);
});
it('hides nothing that reaches up through the floor, nor from its own height', () => {
  const lid = new Lid(cover); lid.look(lens([-25, 252, 140], [-25, 252, 160])); expect(lid.hides([20, 226, 86], [22, 251, 90])).toBe(false);
  lid.look(lens([-25, 250.1, 140], [-25, 250, 160])); expect(lid.hides([20, 226, 86], [22, 230, 90])).toBe(false);
});
it('is there for a phone, and a computer has none', () => { expect(lidsFor(CARDS, true).map((l) => l.id)).toEqual(['dragon-gate']); expect(lidsFor(CARDS, false)).toEqual([]); });
