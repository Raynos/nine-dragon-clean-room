// The hair of the people in the street: it is sound, it costs little, it leaves the face free, and no street wears one cut.
import { expect, test } from 'vitest';
import { nightRoster, sunRoster } from '../../src/crowd/wardrobe';
import { makeBody } from '../../src/hero/body';
import { CUTS, hairOf, hairUnder, isCut, type CutName } from '../../src/hero/cuts';
import { MAT } from '../../src/hero/geo';
import { buildHead } from '../../src/hero/head';
import { resolveParams } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';

const p = resolveParams({ sex: 1, age: 40, height: 1.62 }, 5), rig = buildRig(p, 0.02, false);
const head = (hair: Parameters<typeof buildHead>[1] extends infer O ? O extends { hair?: infer H } ? H : never : never, q = 0.5) => buildHead(makeBody(rig, p, q), { normals: false, hair });
const bald = (q: number): number => head({ ...hairOf('bob'), style: 'bald' }, q).geo.idx.length / 3;

test.each(Object.keys(CUTS) as CutName[])('%s: sound, at most 1,450 triangles, and the eyes are free', (cut) => {
  for (const under of [false, true]) for (const q of [0.5, 0.34]) {
    const { geo: g, marks: m } = head({ ...hairOf(cut, 0.4), under }, q); for (const a of [g.pos, g.nrm, g.col, g.uv, g.uv1, g.sw]) expect(a.every(Number.isFinite)).toBe(true);
    expect(g.idx.length / 3 - bald(q)).toBeLessThan(q === 0.5 ? 1450 : 1000);
    // (lashes and brows are numbered below 64)
    for (let v = 0; v < g.verts; v++) if (g.mat[v] === MAT.hair && (g.uv1[v * 2] < 0 || g.uv1[v * 2] >= 64)) { const x = (g.pos[v * 3] - m.origin.x) / m.hk, y = (g.pos[v * 3 + 1] - m.origin.y) / m.hk, z = (g.pos[v * 3 + 2] - m.origin.z) / m.hk; expect(z > 0.05 && Math.abs(Math.abs(x) - m.ex) < 0.012 && Math.abs(y - m.ey) < 0.008, `${cut} over an eye`).toBe(false); }
  }
});
test('nobody in the street has hair over an eye', () => {
  for (const o of [...nightRoster(24), ...sunRoster(24)]) {
    const h = o.outfit.hair; if (!isCut(h.cut)) continue;
    const q = resolveParams(o.params, o.seed), { geo: g, marks: m } = buildHead(makeBody(buildRig(q, o.outfit.boots.sole, false), q, 0.5), { normals: false, hair: hairUnder(o.outfit) }), at = (v: number) => [(g.pos[v * 3] - m.origin.x) / m.hk, (g.pos[v * 3 + 1] - m.origin.y) / m.hk, (g.pos[v * 3 + 2] - m.origin.z) / m.hk];
    // (the middles of the triangles and their corners: a long lock has its corners far apart)
    for (let i = 0; i < g.idx.length; i += 3) { const c = [0, 1, 2].map((k) => g.idx[i + k]); if (g.mat[c[0]] !== MAT.hair || (g.uv1[c[0] * 2] >= 0 && g.uv1[c[0] * 2] < 64)) continue; const p = c.map(at); for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) { const [x, y, z] = [0, 1, 2].map((a) => w[0] * p[0][a] + w[1] * p[1][a] + w[2] * p[2][a]); expect(z > 0.05 && Math.abs(Math.abs(x) - m.ex) < 0.016 && Math.abs(y - m.ey) < 0.01, `${o.key} ${h.cut} ${o.seed}`).toBe(false); } }
  }
});
test('a street has eight cuts at least, and nobody has a neighbour with the same one in the same grey', () => {
  for (const all of [nightRoster(24), sunRoster(24)]) { const cuts = all.map((o) => o.outfit.hair.cut); expect(new Set(cuts).size).toBeGreaterThan(8); all.forEach((o, i) => { const n = all[i + 1]?.outfit.hair; if (n) expect(`${o.outfit.hair.cut} ${o.outfit.hair.grey}`).not.toBe(`${n.cut} ${n.grey}`); }); }
});
