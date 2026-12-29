// Check the original rows after the actual masking and grouping. A colour
// alone is insufficient to infer a through post or to give a roof a floor.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MeshBasicMaterial, Scene, Vector3 } from 'three/webgpu';
import { overlap } from '../../src/zone/city/cut';
import { RINGS, ringThings } from '../../src/things/ring';
import { tableTops } from '../../src/things/tabletop';
import { raisedBed, survey } from '../../src/things/raised-beds';
import { beforeAll, describe, expect, test } from 'vitest';
import type { Packed } from '../../src/page/city-file';
import { drawnOf } from '../../src/page/drawn';
import { Painted, type Part, type Site } from '../../src/zone/city/painted';
import painter, { Things } from '../../src/zone/city/painters/things';
import { EVERY, inside, settle, spread } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';
import { film } from '../../tools/v3/edges-city';

test('garden trays have all three forms before the plain box is retired', () => {
  expect(painter.kinds).toContain('planter');
});

describe.runIf(existsSync(film))('the 878defec roof gardens', () => {
  const beds: Part[] = [], city: Part[] = [];
  const uprights: number[] = [];
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
    expect(file.drawn.rows.filter(r => r[8] === 6)).toHaveLength(171);
    settle(() => true);
    undress(file, EVERY);
    const picture = new Painted(file, drawnOf(file.drawn).solids,
      { there: () => () => true, again() {} },
      [{ kinds: painter.kinds, opens: () => ({ stands(_, parts) { city.push(...parts); beds.push(...parts.filter(p=>p.kind==='planter')); }, near() {} }) }]);
    await picture.opens({} as Site);
    picture.end();
    for (const bed of beds) {
      if (file.drawn.bars.some(([x,y,z,X,Y,Z,t]) => t === .36 && x === X && z === Z &&
          y < bed.y && Y > bed.y && Math.hypot(x - bed.x, z - bed.z) < .2)) uprights.push(bed.no);
    }
  }, 30000);

  test('keep the addresses of all surviving floors and the separate masked ones', () => {
    expect(beds).toHaveLength(144);
    const inUse = beds.filter(b => !EVERY.some(c => c.covers?.some(box => inside(spread(b.boxes[0]!), box))));
    expect(inUse).toHaveLength(127);
    expect(inUse.filter(b => b.l === 4.6)).toHaveLength(55);
    expect(inUse.filter(b => b.l < 2)).toHaveLength(65);
    expect(inUse.filter(b => b.l > 10)).toHaveLength(7);
    expect(inUse.find(p => p.no === 116068)).toMatchObject({ x: 240.13, y: 395.12, z: 37.86 });
    expect(inUse.find(p => p.no === 80625)).toMatchObject({ x: 229.53, y: 395.15, z: -192.73 });
    expect(uprights).toHaveLength(16);
  });

  test('a peg matches an upright and overlapping seams never share a plane', () => {
    const withPost = beds.filter(b => survey(b).kind === 'tree').map(b => b.no);
    expect(withPost.sort()).toEqual(uprights.sort());
    let overlaps = 0;
    for (const a of beds.filter(b => b.l===4.6)) {
      for (const b of beds.filter(b => b.l===4.6 && b.no > a.no)) {
        if (!overlap(a.boxes[0]!,b.boxes[0]!)) continue;
        overlaps++;
        expect(survey(a).step, a.no+' vs '+b.no).not.toBe(survey(b).step);
      }
    }
    expect(overlaps).toBeGreaterThan(15);
  });

  test('even the smallest planter has a rooted silhouette and a finished underside', () => {
    const max = [0,0,0], near = new Map<string,number[]>();
    for (const b of beds) {
      const cut = raisedBed(b);
      for (const level of [0,1,2] as const) {
        const form = cut.form(b.l,b.w,0,level);
        const leaf = form.cloth!.build(), a = leaf.getAttribute('aCloth');
        if (!level) {
          expect(a.array.some((n,i) => i%4===3 && n>0)).toBe(true);
          expect(a.array.some((n,i) => i%4===3 && n===0)).toBe(true);
        }
        const solid = form.frame?.build();
        const counts = [leaf, ...(solid ? [solid] : [])].map(g => {
          const p = g.getAttribute('position');
          expect(p.array.every(Number.isFinite)).toBe(true);
          expect(g.getAttribute('normal').array.every(Number.isFinite)).toBe(true);
          const count = g.index!.count;
          if (g === solid) {
            let low = Infinity;
            for (let i=0;i<p.count;i++) low = Math.min(low,p.getY(i));
            expect(low).toBeLessThanOrEqual(b.h*-.5+.012);
          }
          g.dispose();
          return [p.count,count];
        });
        if (!level) near.set(cut.address,counts.map(([n])=>n));
        const triangles = counts.reduce((n,[,i])=>n+i/3,0);
        max[level]=Math.max(max[level],triangles);
        expect(triangles).toBeGreaterThan(10);
      }
    }
    console.log('largest planted bed',max, Object.fromEntries(near));
    expect(max[0]).toBeLessThan(6000);
  },15000);

  for (const phone of [false,true]) test('the shared batches keep every form as the beds stream in and out, phone='+phone, async () => {
    const scene = new Scene(), skin = () => new MeshBasicMaterial();
    const things = new Things({ scene, phone }, {
      cloth:skin(), solid:skin(), nearCloth:skin(), nearSolid:skin(), papers:skin(),
    });
    const groups = new Map<Part['cell'],Part[]>();
    const eye = new Vector3(240.2,396.73,39.4);
    const quiet = async () => {
      for (let i=0; i<60; i++) {
        things.draw(eye);
        const running = things['lays'] ?? things['chooses'] ?? things['draws'];
        if (running) await running;
        else if (!things['stale']) break;
      }
      expect(things['lays'] || things['chooses'] || things['draws']).toBeNull();
    };
    try {
      things.stands(RINGS,[...ringThings().filter(p=>p.kind!=='sign'),...tableTops()]);
      for (const p of city) {
        if (!groups.has(p.cell)) groups.set(p.cell,[]);
        groups.get(p.cell)!.push(p);
      }
      for (const [id,here] of groups) things.stands(id,here.filter(b => b.kind!=='planter'));
      const c = things['cloth'];
      const space = () => [c.unusedVertexCount,c.unusedIndexCount,things.full];
      await quiet();
      const free = space();
      for (const [id,here] of groups) if (here.some(b=>b.kind==='planter')) things.stands(id,here);
      await quiet();
      console.log('before and after',phone,free,space(),[...things['forms']].filter(([,v])=>v.solid<0 && v.cloth<0).map(([k])=>k));
      expect(things.full).toBe(0);
      for (const p of beds) {
        const t = things['by'].get(p.no)!;
        expect(t.forms.every(m=>m.cloth>=0)).toBe(true);
      }
      const samples = [116068,80625,116224,116203,beds.find(p=>p.l===1.1)!.no];
      for (const no of samples) {
        const p = beds.find(b=>b.no===no)!, t = things['by'].get(no)!;
        eye.set(p.x,p.y+1.63,p.z+1.4); await quiet();
        expect(t.is,String(no)).toBe(0);
        expect(things['written'].has(t),String(no)).toBe(true);
        const here = groups.get(p.cell)!;
        things.stands(p.cell,here.filter(b=>b.no!==no));
        await quiet();
        expect(t.there).toBe(false);
        expect(things['written'].has(t)).toBe(false);
        things.stands(p.cell,here);
        await quiet();
        expect(things['written'].has(t)).toBe(true);
        for (const [distance,level] of [[38,1],[91,2]]) {
          eye.set(p.x,p.y+distance*(phone?.6:1),p.z);
          await quiet();
          expect(t.is).toBe(level);
        }
      }
      expect(things.full).toBe(0);
    } finally { things.end(); }
    expect(scene.children).toHaveLength(0);
  },40000);
});
