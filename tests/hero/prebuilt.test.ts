// create() may be handed a head that is already built, and a face already painted: a street builds them off the main
// thread. The person is the same one, and a head whose marks have lost their functions (as one from a worker has) is
// refused without a face, since only the face's paint calls them.
import { describe, expect, it } from 'vitest';
import { makeBody } from '../../src/hero/body';
import { buildHead } from '../../src/hero/head';
import { create } from '../../src/hero/hero';
import { resolveParams, TIERS } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';
import { CAST } from '../../src/hero/cast';

describe('a head built elsewhere', () => {
  const r = CAST.grandpa, tier = 'npc' as const, T = TIERS[tier];
  const built = () => { const p = resolveParams(r.params, r.seed); return buildHead(makeBody(buildRig(p, r.outfit.boots.sole, T.fingers), p, T.q), { normals: false, hair: r.outfit.hair }); };

  it('makes the same person', () => {
    const whole = create(r.params, r.seed, tier, { outfit: r.outfit }), given = create(r.params, r.seed, tier, { outfit: r.outfit, head: built() });
    expect(given.triangles).toBe(whole.triangles);
    expect(given.meshes.length).toBe(whole.meshes.length);
    const a = whole.head!.geometry.getAttribute('position').array as Float32Array, b = given.head!.geometry.getAttribute('position').array as Float32Array;
    expect(b.length).toBe(a.length);
    let worst = 0;
    for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]));
    expect(worst).toBe(0);
  });
  it('needs a face when its marks have lost their functions', () => {
    const head = built(), bare = { ...head, marks: { ...head.marks, sdf: undefined, uvOf: undefined, uvAt: undefined, hairline: undefined } as unknown as typeof head.marks };
    expect(() => create(r.params, r.seed, tier, { outfit: r.outfit, head: bare })).toThrow(/face/);
  });
});
