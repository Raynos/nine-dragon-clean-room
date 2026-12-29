// The survey runs outside the game. It reads the very same doors, ground lookup, finds, marks and
// walking files. Its outputs must never be imported by the shipped game.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';
import { xyz } from './space.mjs';

export const root = resolve(import.meta.dirname, '../../..');
export const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const cityFile = () => json(join(root, 'pages/city/now.json'));

export async function withCity(out, job) {
  mkdirSync(out, { recursive: true });
  const server = await createServer({
    configFile: false, root, logLevel: 'error', cacheDir: join(out, '.vite'), optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  const load = (file) => server.ssrLoadModule(join(root, file));
  try {
    const [{ CARDS }, { groundOf }, { TERRITORY }, { Ways }, { TileNav }, { FloorHeap }] = await Promise.all([
      'src/zone/city/district.ts', 'src/zone/city/territory.ts', 'src/districts/ground.ts',
      'src/ways/bundle.ts', 'src/ways/nav.ts', 'src/ground/flat-nav.ts',
    ].map(load));
    const cards = CARDS.filter((c) => c.box && c.id !== 'skyline');
    const { city } = cityFile();
    const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(join(root, 'src/zone/city/ways', city + '.ways')))).buffer);
    const nav = new TileNav();
    for (const id of ways.ids) {
      const tile = ways.tile(id);
      if (tile) nav.put(id, tile);
    }
    return await job({ root, load, city, nav, cards, banks: TERRITORY, groundOf, FloorHeap });
  } finally {
    await server.close();
  }
}

const finite = (p) => p && xyz(p).every(Number.isFinite);
export async function landmarks({ root, cards, load }) {
  const marks = [], targets = [], seen = new Set();
  const { nameOf } = await load('src/zone/finds.ts');
  for (const c of cards) {
    const district = c.partOf ?? c.id;
    for (const [name, spot] of Object.entries(c.spots)) {
      if (!finite(spot.at)) throw new Error('No mark for ' + c.id + '/' + name);
      marks.push({ district, key: c.id + '/' + name, p: spot.at });
    }
    const districtFile = async (name) => {
      const path = 'src/districts/' + c.id + '/' + name + '.ts';
      return existsSync(join(root, path)) ? load(path) : {};
    };
    const module = await districtFile('zone'), own = await districtFile('finds');
    const zone = module.zoneNow?.() ?? module.zone;
    const finds = zone?.finds ?? own.findsNow?.(false) ?? own.finds;
    for (const [kind, entries] of [['find', finds?.hidden], ['view', finds?.views]]) {
      for (const item of entries ?? []) {
        const id = kind + ' ' + item.id;
        const p = (item.on ?? zone?.spots?.[id] ?? c.spots[id])?.at;
        const key = c.id + '/' + id, save = nameOf(zone?.id ?? c.id, kind, item.id);
        if (!finite(p)) throw new Error('No position for ' + key);
        if (seen.has(save)) throw new Error('Duplicate save key ' + save);
        seen.add(save);
        targets.push({ district, key, save, p, kind, name: item.name ?? item.look,
          ...(kind === 'view' ? { from: item.from, to: item.to, down: item.down } : { reward: item.holds }) });
      }
    }
  }
  return { marks, targets };
}
