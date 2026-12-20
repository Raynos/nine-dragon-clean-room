import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { Prop, unpackProp } from '../../src/cityscape/foundry';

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


it('draws the close model only at nearby sites, then restores every silhouette on exit', async () => {
  const file = readFileSync(join(models, 'market-ice.ndp'));
  const get = vi.fn(async () => new Response(file));
  const close = vi.fn();
  vi.stubGlobal('fetch', get);
  vi.stubGlobal('createImageBitmap', async () => ({ close }));
  const room = new T.Group();
  const props = new Prop(room, 'test', 'test.ndp', [[1,0,0,0],[41,0,0,0],[51,0,0,0]], 7,
    [new T.BoxGeometry(), new T.MeshBasicMaterial()]);
  const visit = (x: number, t: number) => props.update({ x, y:0, z:0 }, t);
  const positions = (i: number) => {
    const group = room.children[i] as T.InstancedMesh;
    return Array.from({ length: group.count }, (_,j) => group.instanceMatrix.array[16*j+12]);
  };
  try {
    visit(-25, 0);
    expect(get).not.toHaveBeenCalled();
    expect(positions(0)).toEqual([1,41,51]);
    visit(1, 1);
    await vi.waitFor(() => expect(room.children).toHaveLength(2));
    visit(2, 1.1);
    expect(positions(0)).toEqual([41,51]);
    expect(positions(1)).toEqual([1]);
    visit(46, 1.9);
    expect(positions(0)).toEqual([1]);
    expect(positions(1)).toEqual([41,51]);
    expect(get).toHaveBeenCalledTimes(1);
    visit(80, 3);
    expect(room.children[1].visible).toBe(false);
    expect(positions(0)).toEqual([1,41,51]);
    visit(80, 9);
    expect(room.children).toHaveLength(1);
    expect(close).toHaveBeenCalledTimes(1);
  } finally {
    props.release();
    vi.unstubAllGlobals();
  }
});
