import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MeshBasicMaterial, Scene, Vector3 } from 'three/webgpu';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import type { Packed } from '../../src/page/city-file';
import { drawnOf } from '../../src/page/drawn';
import { stallLamps, stallSellers } from '../../src/things/lamps';
import { shadeAt } from '../../src/things/potters-shade';
import { RINGS, ringThings } from '../../src/things/ring';
import { tableTops } from '../../src/things/tabletop';
import { Painted, type Part, type Site } from '../../src/zone/city/painted';
import drawing, { Things } from '../../src/zone/city/painters/things';
import { undress } from '../../src/zone/city/undress';
import { film } from '../../tools/v3/edges-city';

describe.runIf(existsSync(film))('the original tents, after all city masks', () => {
  const parts: Part[] = [];
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
    undress(file);
    const picture = new Painted(file, drawnOf(file.drawn).solids,
      { there: () => () => true, again() {} },
      [{ kinds: drawing.kinds, opens: () => ({
        stands(_, here) { parts.push(...here); }, near() {},
      }) }]);
    await picture.opens({} as Site);
    picture.end();
  }, 30000);
  test('the two ties change no other addresses or sellers', () => {
    const tied = parts.filter(shadeAt);
    expect(tied.map(q => q.no).sort()).toEqual([163489, 163499]);
    expect(stallSellers(tied)).toEqual([]);
    expect(stallLamps(tied)).toEqual([]);
    for (const p of tied) {
      expect(shadeAt({ ...p, x: p.x + 1 })).toBeUndefined();
      expect(p.boxes).toHaveLength(2);
      expect(p.boxes[1]!.y + p.boxes[1]!.hy).toBeCloseTo(66.97);
    }
  });
  for (const level of [0, 1, 2] as const) test('below head height nothing goes through the shoulder, level=' + level, () => {
    for (const p of parts.filter(shadeAt)) {
      const f = shadeAt(p)!.form(p.l, p.w, 0, level);
      let v = 0, t = 0, foot = Infinity, peak = -Infinity;
      for (const shape of [f.frame, f.cloth]) {
        if (!shape) continue;
        const g = shape.build(), pos = g.getAttribute('position');
        v += pos.count; t += g.index!.count / 3;
        if (shape === f.cloth) {
          const cap = p.boxes[1]!, q = cap.rot!;
          const yaw = p.yaw - 2 * Math.atan2(q.y, q.w);
          const n = [14, 5, 2][level]!, m = [10, 4, 2][level]!;
          // On the real two-piece tent the cap has a different heading
          // from the post square. Its four corners have to meet the solid.
          for (const i of [0, n, m * (n + 1), m * (n + 1) + n]) {
            const x = pos.getX(i), z = pos.getZ(i);
            expect(Math.abs(x * Math.cos(yaw) + z * Math.sin(yaw))).toBeCloseTo(cap.hx, 3);
            expect(Math.abs(z * Math.cos(yaw) - x * Math.sin(yaw))).toBeCloseTo(cap.hz, 3);
          }
        }
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i) + p.y, z = pos.getZ(i);
          peak = Math.max(peak, y);
          foot = Math.min(foot, y);
          if (y < 66.3 && (Math.abs(x) > p.l / 2 || Math.abs(z) > p.w / 2))
            throw Error([p.no, x, y, z].join(','));
        }
        g.dispose();
      }
      expect(foot).toBeCloseTo(64.20, 3);
      expect(Math.abs(peak - 66.97)).toBeLessThan(.08);
      expect(v).toBeLessThan([8000, 1350, 240][level]!);
      expect(t).toBeLessThan([6500, 1200, 250][level]!);
      console.log('shade', p.no, level, v, t);
    }
  });

  for (const phone of [true, false]) test('the full cloth and frame batches keep room for the floor and its return, phone=' + phone, async () => {
    const scene = new Scene(), skin = () => new MeshBasicMaterial();
    const t = new Things({ scene, phone }, {
      cloth: skin(), solid: skin(), nearCloth: skin(), nearSolid: skin(), papers: skin(),
    });
    const eye = new Vector3(-1.5, 65.75, -141);
    try {
      const ring = [...ringThings().filter(p => p.kind !== 'sign'), ...tableTops()];
      t.stands(RINGS, ring);
      const cells = new Map<Part['cell'], Part[]>();
      for (const p of parts) {
        if (!cells.has(p.cell)) cells.set(p.cell, []);
        cells.get(p.cell)!.push(p);
      }
      for (const [id, here] of cells) t.stands(id, here);
      // The spiral itself has other things next to the camera. Isolate
      // the two tents even when those other things arrive or leave.
      const atTier = (i: number) => {
        expect(t['lays'] || t['chooses'] || t['draws']).toBeNull();
        for (const no of [163489, 163499]) {
          const booth = t['by'].get(no)!;
          expect(booth?.is).toBe(i);
          expect(t['written'].has(booth)).toBe(i === 0);
        }
      };
      await vi.waitFor(() => {
        t.draw(eye);
        expect(t.stats.things).toBe(parts.length + ring.length);
        atTier(0);
      }, { timeout: 12000 });
      console.log('paint', phone, t.stats, t.full);
      expect(t.full).toBe(0);
      for (const no of [163489, 163499]) {
        const own = (name: string) => name.startsWith('potter ' + no + ' ');
        expect([...t['close'].keys()].filter(own)).toHaveLength(1);
        const made = [...t['forms']].filter(([key]) => own(key)).map(([, value]) => value);
        expect(made).toHaveLength(2);
        expect(made.every(m => m.cloth >= 0)).toBe(true);
        expect(new Set(made)).toEqual(new Set(t['by'].get(no)!.forms));
      }
      const spiral = new Vector3(14.5, 100.7, -155), far = new Vector3(0, phone ? 150 : 191, -140);
      for (const [at, i] of [[spiral, 1], [far, 2], [spiral, 1], [eye, 0]] as const) {
        await vi.waitFor(() => { t.draw(at); atTier(i); }, { timeout: 3000 });
      }
      expect(t.full).toBe(0);
    } finally { t.end(); }
    expect(scene.children).toHaveLength(0);
  }, 25000);
});
