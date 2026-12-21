import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { Build } from '../../src/places/build';
import { SQUARE_Y } from '../../src/ground/atlas';
import { BURNER, court, JARS } from '../../src/places/stack/court';
import { CARP, TIDE } from '../../src/cityscape/court-furniture';
import { DISPENSARY, PHARMACY } from '../../src/cityscape/pharmacy';
import { REPAIRS } from '../../src/cityscape/ward-dentist';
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

it('keeps the waiting area clear of the live dentist, worktops and the deepest curtain fold', () => {
  expect(PHARMACY).not.toBe(REPAIRS);
  const boxes: T.Box3[] = [];
  for (const [id, sites] of Object.entries(DISPENSARY)) {
    for (const [x,y,z,yaw,s=1] of sites) {
      const { geometry } = unpackProp(payload('ward-'+(id==='shelves' ? 'shelf' : id)));
      geometry.scale(s,s,s).rotateY(yaw).translate(x,y,z);
      geometry.computeBoundingBox();
      const b = geometry.boundingBox!;
      expect(b.min.z).toBeGreaterThan(-.487);
      expect(b.max.z).toBeLessThan(.448);
      expect(b.max.y).toBeLessThan(2.591);
      if (id === 'shelves') {
        expect(b.min.y).toBeGreaterThan(.993);
      } else {
        expect(b.min.y).toBeCloseTo(.33,4);
        expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(1.307);
      }
      for (const other of boxes) expect(b.intersectsBox(other)).toBe(false);
      boxes.push(b);
      geometry.dispose();
    }
  }
});

it('pairs every replacement in the court with a real seat, jar or offering surface', () => {
  const b = new Build();
  court(b);
  expect(b.marks.filter(m => m.id === 'court-carp')).toHaveLength(CARP.length);
  expect(b.marks.filter(m => m.kind === 'court-jar')).toHaveLength(JARS.length);
  for (const [x,y,z,,k=1] of CARP) {
    const seat = b.parts.find(p => p.shade === 'wood' && Math.abs(p.x-x)<.01 && Math.abs(p.z-z)<.01)!;
    expect(y + .456*k).toBeCloseTo(seat.y + seat.hy - SQUARE_Y, 2);
    expect(.959*k).toBeLessThan(Math.max(seat.hx,seat.hz));
  }
  const [x,y,z] = BURNER;
  const surface = b.parts.find(p => p.ghost && p.shade === 'wood' && Math.abs(p.x-x)<.06 && Math.abs(p.z-z)<.01)!;
  expect(y - (surface.y + surface.hy - SQUARE_Y)).toBeCloseTo(.02);
  expect(TIDE[1]).toBeGreaterThan(.90);
  expect(Math.abs(TIDE[2]-CARP[0][2])).toBeLessThan(.05);
});
