// Solid but not drawn: what a district hides of the city (`covers`) without drawing anything in its place, so that he runs into nothing.
//
//   CITY=<the city's file, .city.gz> ONLY=<id>,<id> node_modules/.bin/vitest run tests/zone/ghosts.test.ts      some seconds a district
//
// Without CITY it is left out. What it names goes from the card's own city by a box in `unpainted` (src/zone/city/district.ts). It sees the shapes, not what
// comes out of the art catalogue in a browser: a wall that only a catalogue draws is named here though it is seen, so look before you take it away.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Packed } from '../../src/page/city-file';
import { drawnOf } from '../../src/page/drawn';
import { EVERY, inside, spread } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';

const { CITY, ONLY } = process.env, file = CITY ? JSON.parse(gunzipSync(readFileSync(CITY)).toString()) as Packed : null; if (file) undress(file, EVERY);
const looks = import.meta.glob<{ load(o: unknown): Promise<{ at?: { x: number; y: number; z: number }; look?: Record<string, unknown> & { shapes: Record<string, Drawn> }; things?: THREE.Object3D[] }> }>('../../src/districts/*/look.ts');
interface Drawn { triangles: number; build(): THREE.BufferGeometry }
/** m: how finely it looks */
const S = 0.4, key = (x: number, y: number, z: number): number => ((Math.floor(x / S) + 2048) * 4096 + Math.floor(z / S) + 2048) * 2048 + Math.floor(y / S);
it.skipIf(!file).each(EVERY.filter((c) => c.covers?.length && (!ONLY || ONLY.split(',').includes(c.id))).map((c) => c.id))('leaves nothing solid that nobody sees: %s', async (id) => {
  const card = EVERY.find((c) => c.id === id)!, covers = card.covers ?? [], out: string[] = [];
  const made = await looks[`../../src/districts/${id}/look.ts`]!().then((m) => m.load({ phone: false })), { x: ox, y: oy, z: oz } = made.at ?? { x: 0, y: 0, z: 0 }, full = new Set<number>();
  const lay = (g: THREE.BufferGeometry, m?: THREE.Matrix4): void => {
    const p = g.getAttribute('position'), ix = g.index, e = m?.elements; if (!p) return; const at = (i: number): [number, number, number] => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return e ? [e[0]! * x + e[4]! * y + e[8]! * z + e[12]! + ox, e[1]! * x + e[5]! * y + e[9]! * z + e[13]! + oy, e[2]! * x + e[6]! * y + e[10]! * z + e[14]! + oz] : [x + ox, y + oy, z + oz]; };
    for (let t = 0, all = ix ? ix.count : p.count; t + 2 < all; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => at(ix ? ix.getX(t + k) : t + k)) as [number, number, number][]; const long = Math.max(Math.hypot(b![0] - a![0], b![1] - a![1], b![2] - a![2]), Math.hypot(c![0] - a![0], c![1] - a![1], c![2] - a![2]), Math.hypot(c![0] - b![0], c![1] - b![1], c![2] - b![2])), k = Math.min(200, Math.max(1, Math.ceil(long / S)));
      for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const p1 = u / k, p2 = v / k, p0 = 1 - p1 - p2; full.add(key(a![0] * p0 + b![0] * p1 + c![0] * p2, a![1] * p0 + b![1] * p1 + c![1] * p2, a![2] * p0 + b![2] * p1 + c![2] * p2)); } }
  };
  const shapes = [...Object.values(made.look?.shapes ?? {}), ...Object.entries(made.look ?? {}).flatMap(([k, v]) => (k !== 'shapes' && v && typeof (v as Drawn).build === 'function' ? [v as Drawn] : []))]; for (const s of shapes) if (s.triangles) lay(s.build());
  for (const t of made.things ?? []) { t.updateMatrixWorld(true); t.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && q.geometry && !(q as unknown as THREE.InstancedMesh).isInstancedMesh) lay(q.geometry, q.matrixWorld); }); }
  const drawn = (x: number, y: number, z: number): boolean => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (full.has(key(x + i * S, y + j * S, z + k * S))) return true; return false; };
  for (const r of file!.drawn.rows) {
    if (r[9] !== 1 || r[4]! < 1) continue; const a = (r[6]! * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), solid = drawnOf({ city: '', counts: { rows: 1, bars: 0 }, rows: [r as number[]], bars: [] } as never).solids[0]; if (!solid || !covers.some((b) => inside(spread(solid), b))) continue;
    let all = 0, seen = 0; for (const [u, w, long] of [[0, 1, r[3]!], [0, -1, r[3]!], [1, 0, r[5]!], [-1, 0, r[5]!]] as const) for (let q = 0.25; q < long; q += 0.5) for (let y = 0.3; y < Math.min(2, r[4]!); y += 0.4) { const t = q - long / 2, lx = u ? (u * r[3]!) / 2 : t, lz = w ? (w * r[5]!) / 2 : t; all++; if (drawn(r[0]! + lx * c + lz * s, r[1]! - r[4]! / 2 + y, r[2]! - lx * s + lz * c)) seen++; }
    /* (a bay half sunk in a wall that is drawn has 39 % and more; what stood in his way on Kitchen Line had 32 at most) */ if (all && seen / all < 0.35) out.push(`${[r[0], r[1], r[2]].map((v) => v!.toFixed(1)).join(', ')}  ${r[3]!.toFixed(1)} x ${r[4]!.toFixed(1)} x ${r[5]!.toFixed(1)} m, ${Math.round((seen / all) * 100)} % drawn`);
  }
  expect(out).toEqual([]);
}, 100_000);
