// bytes: a collider in Rapier, a structural piece as an object
import { Physics } from './repo/src/core/physics';
import RAPIER from '@dimforge/rapier3d-compat';
import { compile, type Building } from './graph';
export async function run() {
  const phys = await Physics.create(); const wasm = () => process.memoryUsage().arrayBuffers + 0, rss = () => process.memoryUsage().rss; const raw = (RAPIER as any); void raw;
  const out: any = {}; const gc = (globalThis as any).gc ?? (() => {}); gc();
  const r0 = rss(); let t = performance.now(); const N = 100000, L = 120; for (let b = 0; b < N / L; b++) { const l = []; for (let i = 0; i < L; i++) l.push({ x: b % 100 * 5, y: Math.floor(b / 100) * 4 + i * .01, z: i, hx: .5, hy: .5, hz: .1 }); phys.addStatic(l); } phys.refreshQueries(); out.add100kMs = Math.round(performance.now() - t); gc(); out.bytesPerFixedCollider = Math.round((rss() - r0) / N); t = performance.now(); for (let i = 0; i < 20; i++) phys.step(); out.stepWith100kMs = +((performance.now() - t) / 20).toFixed(2);
  const bs: Building[] = []; for (let i = 0; i < 40; i++) for (let k = 0; k < 40; k++) bs.push({ id: `h${i},${k}`, foot: [i * 30, k * 30, i * 30 + 20, k * 30 + 20], on: 'ground', storeys: 12 + (i * 7 + k * 5) % 14, mat: 'concrete' });
  gc(); const h0 = process.memoryUsage().heapUsed; const c = compile({ ground: () => 0, buildings: bs, streets: [], spans: [], lifts: [] }); gc(); out.pieces = c.graph.pieces.length; out.bytesPerPieceObject = Math.round((process.memoryUsage().heapUsed - h0) / c.graph.pieces.length); void wasm;
  return out;
}
