// Reads the present game's own structure from its source and writes plain JSON. Nothing in the game folder is written.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [, , root, cache, out] = process.argv;
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const s = await createServer({ root, configFile: false, cacheDir: cache, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom' });
const L = (p) => s.ssrLoadModule(p); const { Skin, citySkin } = await L('/src/cityscape/faces.ts'), A = await L('/src/ground/atlas.ts'), ch = await L('/src/ground/channel.ts'), rail = await L('/src/ground/stack-rail.ts'), { Track } = await L('/src/core/track.ts'), { vec } = await L('/src/ground/city.ts');
const sk = citySkin(), m = Skin.pitch, [x0, y0, z0] = Skin.origin, n = Skin.side / m, bits = Buffer.alloc(n * n * n); let c = 0;
for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (sk.inside(x0 + (i + .5) * m, y0 + (j + .5) * m, z0 + (k + .5) * m)) { bits[i + n * (j + n * k)] = 1; c++; }
const track = new Track(A.RAIL.line.map(vec), false, 10), { piers, hangers } = rail.bearings(track); const P = (q) => { const p = track.at(q.s); return { ...q, x: q.street?.x ?? q.x ?? p.x, z: q.street?.z ?? q.z ?? p.z, rx: p.x, ry: p.y, rz: p.z, dx: p.dx, dz: p.dz, street: q.street?.id, cap: q.street?.cap }; };
const line = []; for (let q = 0; q <= track.length; q += 4) { const p = track.at(q); line.push([p.x, p.y, p.z]); } { const p = track.at(track.length); line.push([p.x, p.y, p.z]); }
writeFileSync(out + '.bin', bits); writeFileSync(out + '.json', JSON.stringify({ pitch: m, origin: [x0, y0, z0], side: n, cells: c, floors: A.FLOORS.map((f) => ({ ...f, holes: A.pavingHoles(f) })), edges: A.EDGES.length, cores: ch.CHANNEL_CORES, banks: ch.BANKS, portals: ch.PORTALS, piers: piers.map(P), hangers: hangers.map(P), track: line, length: track.length, platforms: rail.PLATFORMS.map((p) => ({ district: p.district, at: p.at, edge: p.edge, sideX: p.sideX, sideZ: p.sideZ, canopy: p.canopy })) }));
console.log(`${c} blocks of ${m} m, ${A.FLOORS.length} floors, ${piers.length} rail piers, ${hangers.length} rail hangers, track ${track.length.toFixed(0)} m`); await s.close(); process.exit(0);
