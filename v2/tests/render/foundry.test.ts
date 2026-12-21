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
import { propMotion, readMotion } from '../../src/cityscape/prop-motion';
import { FITTINGS } from '../../src/cityscape/kiln';
import { ROW } from '../../src/places/stack/heat-network';
import { NOTICES } from '../../src/look/street-notices';
import { SWALLOW, BOOK, BOARD } from '../../src/cityscape/repair-shelf';
import { COVERED_ROAD, repairLedge } from '../../src/look/street-plan';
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

it('keeps the Jade Swallow blade axle on its head and the pedestal still through one source loop', () => {
  const {geometry,tracks} = unpackProp(payload('radio-fan'));
  expect(tracks?.map(p=>p.parent)).toEqual([0,1]);
  const motor = new T.Mesh(geometry,new T.MeshStandardMaterial());
  const motion = propMotion(motor,tracks!);
  const head = motor.children[0] as T.Mesh, rotor = head.children[0] as T.Mesh;
  expect(head.geometry.index).toBe(geometry.index);
  expect(rotor.geometry.getAttribute('position')).toBe(geometry.getAttribute('position'));
  const ranges = [motor,head,rotor].map(m=>m.geometry.drawRange);
  let end = 0;
  for (const r of ranges) { expect(r.start).toBe(end); end+=r.count; }
  expect(end).toBe(geometry.index!.count);
  const [first,blade] = tracks!;
  const origin = new T.Vector3().fromArray(first.pivot), axle = new T.Vector3().fromArray(blade.pivot);
  for (const time of [0,.1,1.3,2.4,4.8,7.2,8.79,first.period]) {
    motion.update(time);
    motor.updateMatrixWorld();
    expect(motor.matrix.equals(new T.Matrix4())).toBe(true);
    expect(head.localToWorld(origin.clone()).distanceTo(origin)).toBeLessThan(1e-6);
    expect(rotor.localToWorld(axle.clone()).distanceTo(head.localToWorld(axle.clone()))).toBeLessThan(1e-6);
    if (time===.1) expect(rotor.rotation.z).toBeCloseTo(Math.PI/8,5);
    if (time===2.4) expect(head.rotation.y).toBeCloseTo(21*Math.PI/180,4);
    if (time===7.2) expect(head.rotation.y).toBeCloseTo(-21*Math.PI/180,4);
  }
  expect(Math.abs(head.rotation.y)+Math.abs(rotor.rotation.z)).toBeLessThan(.00001);
  motion.dispose();
  const draft = { ...first, parent:1 };
  expect(()=>readMotion(new TextEncoder().encode(JSON.stringify([draft])),geometry.index!.count)).toThrow(/joint/);
});

it('supports the fan and the book on a physical shelf and leaves the repair aisle open', () => {
  const shop = COVERED_ROAD.shops.find(s=>s.id==='radio')!;
  const {x,y,z,half,depth} = repairLedge(shop);
  expect(COVERED_ROAD.boxes.some(b=>b.kind==='stock' && Math.abs(b.y+b.hy-y)<1e-6 && b.z===z)).toBe(true);
  expect(shop.counter.x-(shop.width/2-2)-(x+depth)).toBeGreaterThan(1.8);
  for (const [px,py,pz] of [SWALLOW,BOOK]) {
    expect(py).toBe(y);
    expect(Math.abs(pz-z)).toBeLessThan(half-.18);
    expect(px-x).toBeGreaterThan(.18);
    expect(px-x).toBeLessThan(depth-.18);
  }
  expect(SWALLOW[1]+SWALLOW[4]!*.511).toBeLessThan(BOARD[1]);
});

it('keeps both inspection heads on their hinges and the impeller inside its cage', () => {
  for (const [file,site,count] of [
    ['kiln-draft',FITTINGS.fan,1], ['kiln-light',FITTINGS.lamp,2], ['kiln-return',FITTINGS.pipe,0],
  ] as const) {
    const {geometry,tracks} = unpackProp(payload(file));
    const base = new T.Mesh(geometry,new T.MeshStandardMaterial());
    base.position.set(site[0],site[1],site[2]);
    base.rotation.y=site[3];
    base.scale.setScalar(site[4]??1);
    const motion = tracks && propMotion(base,tracks);
    expect(base.children).toHaveLength(count);
    const point=new T.Vector3(), shaft=new T.Vector3();
    for (const q of [0,.125,.25,.5,.75,.98,1]) {
      motion?.update(tracks![0].period*q);
      base.updateMatrixWorld();
      const bounds = new T.Box3().setFromObject(base,true);
      expect(bounds.min.x > -65.5 || bounds.min.y>ROW+2.792).toBe(true);
      for(const [i,head] of base.children.entries()) {
        shaft.fromArray(tracks![i].pivot);
        expect(head.localToWorld(shaft.clone()).distanceTo(base.localToWorld(shaft))).toBeLessThan(1e-5);
      }
      if(file==='kiln-draft') {
        const blade=base.children[0], centre=new T.Vector3().fromArray(tracks![0].pivot);
        if(q===.25) expect(blade.rotation.z).toBeCloseTo(Math.PI/2,5);
        let maxRadius=0;
        for(let i=tracks![0].start;i<geometry.index!.count;i++) {
          point.fromBufferAttribute(geometry.getAttribute('position'),geometry.index!.getX(i));
          point.applyMatrix4(blade.matrix).sub(centre);
          maxRadius=Math.max(maxRadius,Math.hypot(point.x,point.y));
        }
        expect(maxRadius).toBeLessThan(.249);
        expect(maxRadius).toBeGreaterThan(.23);
      }
    }
    motion?.dispose();
    geometry.dispose();
    base.material.dispose();
  }
});

it('pins every print outside its paper backing and clear of the two existing street signs', () => {
  const prints = NOTICES.map(([key,x,y,d,k]) => {
    const {geometry} = unpackProp(payload('print-'+key));
    geometry.computeBoundingBox();
    const box=geometry.boundingBox!;
    const u=box.max.x*k;
    const paper=key==='paper' || key==='board';
    expect(d+k*box.min.z).toBeGreaterThan(paper ? .114 : .079);
    expect(d+k*box.max.z).toBeLessThan(.17);
    expect(x+u < -94.63 || x-u > -94.33).toBe(true);
    if(paper) expect(x-u).toBeGreaterThan(-83.125);
    const hull=new T.Box3(new T.Vector3(x-u,y,0),new T.Vector3(x+u,y+box.max.y*k,1));
    geometry.dispose();
    return hull;
  });
  for(let i=0;i<prints.length;i++) for(let j=0;j<i;j++) expect(prints[i].intersectsBox(prints[j])).toBe(false);
});
