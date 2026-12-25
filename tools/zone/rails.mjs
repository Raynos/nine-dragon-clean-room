// Lays an unseen edge over every railing at a drop in the open districts, so that no leap takes him over it (src/zone/city/edges.ts), then leaps at every one.
//
//   node tools/zone/rails.mjs [<the city's file, .city.gz>] [<id>,<id>]      1 to 5 minutes; ship src/zone/city/edges/<city>/<id>.json
//   node tools/zone/rails.mjs --bare [<id>,<id>]                             lists where a floor ends over such a drop with no railing at all; writes nothing
//
//   node tools/zone/rails.mjs --floors [<id>,<id>]                           lists where a floor is drawn and nothing holds him, and what is too thick for a railing and lets him over
//   node tools/zone/rails.mjs --drops [<id>,<id>]                            leaps at every edge of a floor with more than 2 m below, whatever stands there, and says what becomes of him:
//                                                                            DIES, FALLS ON, SHUT IN are faults; SET BACK (unharmed) and WALKS ON are none. Up to 4 minutes a district
//   node tools/zone/rails.mjs --runs [<id>,<id>]                            runs at every railing without a leap, straight and aslant, at a walk and with a dash: RUNOVER is a fault
//   node tools/zone/rails.mjs --gaps [<id>,<id>]                             where one railing ends and the next one, or a wall, begins .7 to 4 m further on over a drop of more than 6 m:
//                                                                            he walks and dodges out there; GAP says where, how wide, and how far from a gang's ground
//   node tools/zone/rails.mjs --drawn [<id>,<id>]                            railings one only sees: drawn at an edge with 3 m or more below, and nothing solid there. SEENONLY says where
//   node tools/zone/rails.mjs --steps [<id>,<id>]                            where the arrow's ways (src/zone/city/ways) go through something solid: STOPPED says where, and what stands there.
//                                                                            Feel its column of the ways anew (ways.mjs --at); what only a look.ts sets in belongs into that district's floors.ts first
//   node tools/zone/rails.mjs --fronts <id>,<id>                             walks into every shop and house front of a street made by src/districts/quarter.ts: FELL is a fault
//
// It writes only the districts it was asked for, each into its own file; without a name, all that are open.
// Run it when a district opens or its railings change, and for a new city (new-city.mjs does). A box where a leap is meant stands in the card (`leaps`).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

// (it starts the test, and the test must never start it: each would start the other for ever)
if (process.env.BAKE || process.env.LIST || process.env.VITEST) throw new Error('tools/zone/rails.mjs was started or imported by its own test');
const ROOT = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), path = args.find((a) => a.endsWith('.gz')), bare = args.includes('--bare'), floors = args.includes('--floors'), drops = args.includes('--drops'), runs = args.includes('--runs'), fronts = args.includes('--fronts'), gaps = args.includes('--gaps'), drawn = args.includes('--drawn'), steps = args.includes('--steps'), ids = args.find((a) => !a.endsWith('.gz') && !a.startsWith('--'));
mkdirSync(join(ROOT, 'src/zone/city/edges'), { recursive: true });
execFileSync(join(ROOT, 'node_modules/.bin/vitest'), ['run', '--reporter=verbose', 'tests/zone/rails-hold.test.ts'], { cwd: ROOT, stdio: 'inherit', timeout: drops || runs || fronts || gaps || drawn || steps ? 3_600_000 : 900_000, env: { ...process.env, ...(drops ? { DROPS: '1' } : runs ? { RUNS: '1' } : gaps ? { GAPS: '1' } : drawn ? { DRAWN: '1' } : steps ? { STEPS: '1' } : fronts ? { WALKIN: '1' } : floors ? { FLOORS: '1' } : bare ? { LIST: '1' } : { BAKE: '1', ALL: '1', SAYS: '1' }), ...(path && { CITY: resolve(path) }), ...(ids && { ONLY: ids }) } });
