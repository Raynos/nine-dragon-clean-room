// Builds the real city headless for tests: the sign atlas draws into a do-nothing canvas (tile aspects come
// from the atlas cell sizes, not from fonts, so the geometry and colliders are exactly the browser's).
import type { LevelBuild } from '../src/world/ctx';
import type { ShaftBuild } from '../src/world/shaft';

const ctx2d: unknown = new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 50 }) : () => undefined), set: () => true });
const g = globalThis as { document?: unknown };
g.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx2d }) };

export interface CityData { shafts: ShaftBuild; levels: Map<number, LevelBuild> }

let cached: Promise<CityData> | null = null;
/** The shafts and all nine levels, built once per test file. */
export function buildCity(): Promise<CityData> {
  cached ??= (async () => {
    const { buildSignAtlas } = await import('../src/world/signs');
    const { buildLevel } = await import('../src/world/level');
    const { buildShafts } = await import('../src/world/shaft');
    const atlas = buildSignAtlas();
    const out: CityData = { shafts: buildShafts(atlas), levels: new Map() };
    for (let L = 1; L <= 9; L++) out.levels.set(L, await buildLevel(L, atlas, async () => {}));
    return out;
  })();
  return cached;
}
