// What today's city weighs in the same terms: colliders, cells, nav floors. Real repo code, nothing written there.
import { StackCity } from './repo/src/ground/stack';
import { Physics } from './repo/src/core/physics';
import { Place } from './repo/src/core/place';
import { bakeGround } from './repo/src/ground/bake';
import { FlatNav, pack } from './repo/src/ground/flat-nav';
import { pieces } from './repo/src/ui/map-shape';

const ms = async <T>(f: () => T | Promise<T>): Promise<[T, number]> => { const t = performance.now(), r = await f(); return [r, +(performance.now() - t).toFixed(1)]; };
export async function run() {
  const [city, make] = await ms(() => new StackCity());
  const phys = await Physics.create();
  const wasm0 = process.memoryUsage();
  const [, load] = await ms(() => new Place(phys, city.geo));
  const wasm1 = process.memoryUsage();
  const [data, bake] = await ms(() => bakeGround(city));
  const cols = data.nx * data.nz; let used = 0, many = 0, most = 0, sum = 0; const hist: Record<number, number> = {};
  for (let c = 0; c < cols; c++) { const k = data.first[c + 1] - data.first[c]; if (k) { used++; sum += k; hist[k] = (hist[k] ?? 0) + 1; } if (k > 1) many++; most = Math.max(most, k); }
  const file = pack(data), [nav, build] = await ms(() => new FlatNav(data)), [map, trace] = await ms(() => pieces(data));
  const t = performance.now(); for (let i = 0; i < 300; i++) phys.step(); const step = (performance.now() - t) / 300;
  let bytes = 0; for (const v of Object.values(nav as any)) if (ArrayBuffer.isView(v)) bytes += v.byteLength;
  for (const v of Object.values(data)) if (ArrayBuffer.isView(v)) bytes += v.byteLength;
  return {
    make, load, bake, build, trace, solids: city.geo.solids.length, streetSolids: city.streets.solids.length, veils: city.geo.veils!.length, anchors: city.geo.anchors.length,
    cells: city.cells.size, colliders: phys.world.colliders.len(), stepMs: +step.toFixed(3), arrayBuffersMB: +((wasm1.arrayBuffers - wasm0.arrayBuffers) / 1e6).toFixed(1), rssMB: +((wasm1.rss - wasm0.rss) / 1e6).toFixed(1),
    nx: data.nx, nz: data.nz, floors: nav.size, usedColumns: used, stackedShare: +(many / used).toFixed(3), mostInColumn: most, meanLevels: +(sum / used).toFixed(2), hist, drops: data.drops.length / 2, navFileKB: Math.round(file.byteLength / 1024), navHeapMB: +(bytes / 1e6).toFixed(1), mapPieces: map.length,
  };
}
