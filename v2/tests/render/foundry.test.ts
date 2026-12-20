import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { unpackProp } from '../../src/cityscape/foundry';

const models = join(import.meta.dirname, '../../src/cityscape/foundry');
const selected = JSON.parse(readFileSync(join(import.meta.dirname, '../../tools/foundry/selection.json'), 'utf8'));
const payload = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(models, name + '.ndp')))).buffer;

it('publishes only the reviewed models, with stable source and variant identities', () => {
  expect(readdirSync(models).filter(f => f.endsWith('.ndp')).sort()).toEqual(Object.keys(selected).map(k => k + '.ndp').sort());
  for (const s of Object.values(selected) as Record<string,string>[]) {
    expect(s.ref).toMatch(/^[a-f\d]{40}$/);
    expect(s.sha256).toMatch(/^[a-f\d]{64}$/);
    expect(s.member).toMatch(/^packs\/.+\.glb$/i);
    expect(s.target).toBeTruthy();
  }
});

it.each(Object.keys(selected))('%s has one indexed surface, bounded UVs and an embedded image', async name => {
  const { geometry: g, image } = unpackProp(payload(name));
  g.computeBoundingBox();
  expect(g.boundingBox!.min.y).toBeCloseTo(0, 5);
  expect(g.boundingSphere!.radius).toBeGreaterThan(0);
  expect(g.groups).toEqual([]);
  expect(g.index!.count % 3).toBe(0);
  const n = g.getAttribute('position').count;
  const uv = g.getAttribute('uv');
  for (const key of ['normal', 'paint', 'finish', 'uv']) expect(g.getAttribute(key).count).toBe(n);
  let valid = true;
  for (let i=0; i<n; i++) valid &&= uv.getX(i)>=0 && uv.getX(i)<=1 && uv.getY(i)>=0 && uv.getY(i)<=1;
  expect(valid).toBe(true);
  expect(await image.slice(8,12).text()).toBe('WEBP');
});

it('rejects a truncated transfer or a corrupt triangle before submitting it to the renderer', () => {
  const bytes = payload('market-scale');
  expect(() => unpackProp(bytes.slice(0,-1))).toThrow(/Incomplete/);
  const head = new DataView(bytes), n = head.getUint32(4, true);
  head.setUint16(40 + 19*n, n, true);
  expect(() => unpackProp(bytes)).toThrow(/index/);
});
