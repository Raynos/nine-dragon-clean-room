// Lays an unseen edge over every railing at a drop in the open districts, so that no leap takes him over it (src/zone/city/edges.ts), then leaps at every one.
//
//   node tools/zone/rails.mjs [<the city's file, .city.gz>] [<id>,<id>]      about a minute; ship src/zone/city/edges/<city>.json
//
// Run it when a district opens or its railings change, and for a new city (new-city.mjs does). A box where a leap is meant stands in the card (`leaps`).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

// (it starts the test, and the test must never start it: each would start the other for ever)
if (process.env.BAKE || process.env.VITEST) throw new Error('tools/zone/rails.mjs was started or imported by its own test');
const ROOT = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), path = args.find((a) => a.endsWith('.gz')), ids = args.find((a) => !a.endsWith('.gz'));
mkdirSync(join(ROOT, 'src/zone/city/edges'), { recursive: true });
execFileSync(join(ROOT, 'node_modules/.bin/vitest'), ['run', '--reporter=verbose', 'tests/zone/rails-hold.test.ts'], { cwd: ROOT, stdio: 'inherit', timeout: 300_000, env: { ...process.env, BAKE: '1', ALL: '1', SAYS: '1', ...(path && { CITY: resolve(path) }), ...(ids && { ONLY: ids }) } });
