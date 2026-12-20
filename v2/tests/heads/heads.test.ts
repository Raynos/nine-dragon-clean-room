// The heads that are shipped as a file are the heads hero/ makes, and the face painted on one is the same face.
import { describe, expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { COURIER, TIERS } from '../../src/hero/params';
import { asksOf, bakeHeads, headOf } from '../../src/heads/bake';
import { HeadFile, keyOf } from '../../src/heads/file';
import { PARTS, whose } from '../../src/heads/who';

const worst = (a: ArrayLike<number>, b: ArrayLike<number>): number => { expect(a.length).toBe(b.length); let w = 0; for (let i = 0; i < a.length; i++) w = Math.max(w, Math.abs(a[i] - b[i])); return w; };
describe.each(['phone', 'desktop'] as const)('the heads made for a %s', (screen) => {
  it.each(PARTS)('are those hero/ makes: %s', (part) => {
    const file = new HeadFile(bakeHeads(screen, part)), who = whose(screen, part), report: string[] = [];
    expect(file.keys.sort()).toEqual([...new Set(who.map(keyOf))].sort());
    for (const w of who) {
      const want = headOf(w), got = file.head(w)!, name = keyOf(w).slice(0, 60);
      expect(got.geo.idx, name).toEqual(want.geo.idx);
      expect(got.geo.si, name).toEqual(want.geo.si);
      expect(worst(got.geo.pos, want.geo.pos), name).toBeLessThan(2e-5);
      for (const k of ['nrm', 'uv', 'uv1', 'col', 'sw'] as const) expect(worst(got.geo[k], want.geo[k]), `${name} ${k}`).toBeLessThan(1.1e-3);
      got.morphs.forEach((m, i) => expect(worst(m, want.morphs[i]), name).toBeLessThan(1e-5));
      expect(got.morphNormals?.length).toBe(want.morphNormals?.length);
      expect(got.shade?.verts).toBe(want.shade?.verts);
      expect(got.marks.lidClose).toBe(want.marks.lidClose);
      // where the paint goes: in points of the map
      const size = TIERS[w.tier].faceTex, asks = asksOf(w, want), off = Array.from({ length: asks.length / 2 }, (_, i) => { const [x, y] = [asks[i * 2], asks[i * 2 + 1]]; const a = got.marks.uvOf(x, y), b = want.marks.uvOf(x, y); return Math.hypot(a[0] - b[0], a[1] - b[1]) * size; }).sort((a, b) => a - b);
      report.push(`${name.slice(0, 22)} asked ${off.length}, off by ${off[off.length >> 1].toFixed(3)}, ${off[Math.floor(off.length * 0.99)].toFixed(3)} at 99 in 100, ${off.at(-1)!.toFixed(2)} at worst`);
      // (a face seen close has every answer it had; one of the street's small maps may miss beside the nose)
      if (size >= 1024) expect(off.at(-1), name).toBeLessThan(0.1); else { expect(off[off.length >> 1], name).toBeLessThan(0.05); expect(off[Math.floor(off.length * 0.95)], name).toBeLessThan(size / 128); }
      let hair = 0;
      for (let t = -3.1; t < 3.1; t += 0.003) hair = Math.max(hair, Math.abs(got.marks.hairline(t) - want.marks.hairline(t)));
      expect(hair, name).toBeLessThan(2e-4);
    }
    if (process.env.SAY) process.stderr.write(`${report.join('\n')}\n`);
  }, 180_000); // (every head of the gang: half a minute on a busy machine)
});

it('a new face is another head: nothing old is given for it', () => {
  const file = new HeadFile(bakeHeads('phone', 'first')), [courier] = whose('phone', 'first');
  expect(courier.params).toEqual(COURIER);
  expect(file.head({ ...courier, params: {} })).toBeUndefined();
  expect(file.head(courier)).toBeDefined();
  for (const w of [{ ...courier, seed: 2 }, { ...courier, params: { age: 30 } }, { ...courier, tier: 'hero' as const }, { ...courier, outfit: { ...courier.outfit, hair: { ...courier.outfit.hair, style: 'short' as const } } }]) expect(file.head(w)).toBeUndefined();
  // and create() takes it for its own
  const a = create(COURIER, 1, 'heroPhone', { head: file.head(courier) }), b = create(COURIER, 1, 'heroPhone');
  expect(a.rig.m.H).toBe(COURIER.height);
  expect(a.triangles).toBe(b.triangles);
});
