// Nothing is drawn outside the 500 m cube (src/draw/in-cube.ts): no district's shapes reach past a side or through the top. If yours does, look first whether it lies in two
// frames at once: a washing line 24 m outside was one, and awning poles 390 m long were another. (Under y 0 only the wheels of First Station dip into black water: not asked.)
import type * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { past } from '../../src/draw/in-cube';
import { AT as market } from '../../src/districts/drowned-market/where';
import { AT as temple } from '../../src/districts/temple-street/where';
import { AT as well } from '../../src/districts/the-well/where';
import { AT as wards } from '../../src/districts/white-wards/where';
import { LIES } from '../../src/kit/wreck-hall';
import type { Shapes } from '../../src/zone/city/shapes';

/** those drawn about a zero of their own: the `at` of their look.ts */
const ZEROS: Readonly<Record<string, { x: number; y: number; z: number }>> = { 'drowned-market': market, 'temple-street': temple, 'the-well': well, 'the-well-west': well, 'white-wards': wards, 'night-market': LIES };
const all = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes', eager: true });
for (const [path, shapes] of Object.entries(all)) test(`${path.split('/').at(-2)} lies in the cube`, () => {
  const id = path.split('/').at(-2)!, { x, y, z } = ZEROS[id] ?? { x: 0, y: 0, z: 0 }, { look } = shapes({ phone: false }), out: string[] = [];
  for (const [name, s] of [...Object.entries(look.shapes), ...(['green', 'cloth', 'awnings', 'sails', 'goods', 'rock', 'wet'] as const).flatMap((k) => (look[k] ? [[k, look[k]] as const] : []))]) {
    if (!s.triangles) continue; const p = (s as { build(): THREE.BufferGeometry }).build().attributes.position!.array; let most = 0, where = '', n = 0;
    for (let i = 0; i < p.length; i += 3) { const at = [p[i]! + x, p[i + 1]! + y, p[i + 2]! + z] as const, far = past(at[0], Math.max(0, at[1]), at[2]); if (far > .02) { n++; if (far > most) { most = far; where = at.map((v) => v.toFixed(1)).join(', '); } } }
    if (n) out.push(`${name}: ${n} corners, the worst ${most.toFixed(2)} m outside at ${where}`);
  }
  expect(out).toEqual([]);
}, 30_000);
