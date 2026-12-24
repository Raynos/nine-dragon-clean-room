// A body made in steps is the same body, and no step of it is a large part of the whole
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { create, creating, type Hero } from '../../src/hero/hero';
import { buildHead } from '../../src/hero/head';
import { makeBody } from '../../src/hero/body';
import { hairUnder } from '../../src/hero/cuts';
import { resolveParams, TIERS } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';
import { roleOf } from '../../src/yard/bodies';

const parts = ({ params, seed, outfit }: ReturnType<typeof roleOf>) => {
  const p = resolveParams(params, seed), T = TIERS.npc; return { head: buildHead(makeBody(buildRig(p, outfit.boots.sole, T.fingers), p, T.q, 1), { normals: false, hair: hairUnder(outfit), courier: false }), face: new THREE.Texture() };
};
const shapes = (h: Hero): unknown => (h.meshes as THREE.Mesh[]).map((m) => [m.name, Object.entries(m.geometry.attributes).map(([k, a]) => [k, a.count, Array.from((a as THREE.BufferAttribute).array).reduce((s, v, i) => (s * 31 + v * ((i % 7) + 1)) % 1e9, 0)]), m.geometry.index?.count]);

for (const kind of ['shield', 'baton', 'docker', 'cleaver'])
  it(`makes a ${kind} in steps who is the same as one made in one go`, () => {
    const role = roleOf(kind, 1), opts = () => ({ outfit: role.outfit, fittings: role.fittings, ...parts(role) }), whole = create(role.params, role.seed, 'npc', opts());
    const work = creating(role.params, role.seed, 'npc', opts()); let steps = 0, is = work.next(); while (!is.done) { steps++; is = work.next(); }
    expect(steps).toBeGreaterThan(12); expect(shapes(is.value)).toEqual(shapes(whole)); expect(is.value.triangles).toBe(whole.triangles); expect(is.value.anim.carry).toBe(whole.anim.carry);
  });
