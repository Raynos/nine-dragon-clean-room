// His eyes and teeth are drawn whenever a lens could see his face, and left out while every lens stands behind him.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { Turned } from '../../src/faces/worn';

const EYE = new THREE.Vector3(0.03, 0.02, 0.09), skull = (facing: number): THREE.Matrix4 => new THREE.Matrix4().makeRotationY(facing).setPosition(4, 1.6, -2);
/** a lens `far` m from him, `round` degrees round from where his face looks */
const lens = (facing: number, round: number, far: number, up = 0.4): THREE.Matrix4 => { const a = facing + round * Math.PI / 180; return new THREE.Matrix4().makeTranslation(4 + Math.sin(a) * far, 1.6 + up, -2 + Math.cos(a) * far); };
const plays = (t: Turned, n: number, facing: number, ...lenses: THREE.Matrix4[]): void => { for (let i = 0; i < n; i++) { t.next(); for (const l of lenses) t.sees(l, skull(facing), EYE); } };

test('from in front and from the side they are always there', () => {
  for (const facing of [0, 1.3, -2.8]) for (const round of [0, 45, -80, 95, -110]) for (const far of [0.6, 4, 30]) { const t = new Turned(); plays(t, 60, facing, lens(facing, round, far)); expect(t.away, `${round} degrees round, ${far} m`).toBe(false); }
});
test('from behind they are left out, but not at once', () => {
  const t = new Turned(), at = lens(0.7, 175, 4); plays(t, 5, 0.7, at); expect(t.away).toBe(false); plays(t, 30, 0.7, at); expect(t.away).toBe(true);
});
test('they are back in the very picture in which a lens comes round, and after a cut', () => {
  const t = new Turned(); plays(t, 40, 0, lens(0, 180, 4)); expect(t.away).toBe(true); plays(t, 1, 0, lens(0, 30, 2)); expect(t.away).toBe(false);
  plays(t, 40, 0, lens(0, 180, 4)); t.cut(); expect(t.away).toBe(false);
});
test('one lens that sees his face is enough: a screen that films him, or a mirror', () => {
  const t = new Turned(); plays(t, 60, 0, lens(0, 180, 4), lens(0, 10, 8)); expect(t.away).toBe(false);
});
