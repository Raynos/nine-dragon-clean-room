// The windows and doors in the city's bare rock (rock-homes.ts), for the city that is out: writes src/zone/city/fronts/<city>.rock, which the page reads. Half a minute.
//
//   node tools/zone/rock-homes.mjs [<the city's file, .city.gz>]      without a name the one in .vite/films (node tools/films.mjs .vite/films --city)
//   node tools/zone/rock-homes.mjs --check                            writes nothing; ends with 1 if the file is another one than it would be today
//
// Run it when the city, its ways (ways.mjs) or a rule in src/fronts/rock.ts has changed.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const root = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), named = args.find((a) => !a.startsWith('--')), path = named && resolve(named); process.chdir(root);
const now = JSON.parse(readFileSync('pages/city/now.json', 'utf8')), load = async (file) => (await runnerImport(join(root, file), { configFile: false, root, logLevel: 'error' })).module;
const { rockHomes } = await load('tools/zone/rock-homes.ts'), { packRock } = await load('src/fronts/rock.ts');
const { homes, said } = rockHomes(JSON.parse(gunzipSync(readFileSync(path ?? `.vite/films/${now.file.split('/').pop()}`)).toString()), new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer);
const file = `src/zone/city/fronts/${now.city}.rock`, raw = packRock(homes); console.log(JSON.stringify(said));
if (args.includes('--check')) { const same = Buffer.from(raw).equals(gunzipSync(readFileSync(file))); console.log(same ? `${file} is up to date` : `${file} is OLD: node tools/zone/rock-homes.mjs`); process.exit(same ? 0 : 1); }
writeFileSync(file, gzipSync(raw, { level: 9 })); console.log(`wrote ${file}`);
