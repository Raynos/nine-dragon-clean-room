// "Seen and passed": somebody who didn't build it has looked at a picture of a cube. Only these cubes are done; what the survey reckons is never more than "real by data".
//
//   node tools/survey/pass.mjs <folder of the survey> <cube id>[,<cube id>] --by <who looked> --built <who built it>[,<who>] --picture <file> [--no "what is wrong"]
//
// `room-behind` in place of a cube: the rooms behind glass that the shader reckons. They count for windows out of reach as soon as they are passed.
//
// It is kept in seen.json there. A pass is worth what the cube was then: as soon as something else draws it, the survey asks for a new look (each cube's `mark`).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [folder, ids, ...rest] = process.argv.slice(2), said = (name) => { const i = rest.indexOf(name), v = i < 0 ? undefined : rest[i + 1]; return v?.startsWith('--') ? undefined : v; }, ends = (s) => { console.error(s); process.exit(2); };
const by = said('--by')?.trim().toLowerCase(), built = said('--built')?.toLowerCase().split(',').map((s) => s.trim()).filter(Boolean), picture = said('--picture'), no = said('--no');
if (!folder || !ids || !by || !built?.length || !picture) ends('node tools/survey/pass.mjs <folder> <id>[,<id>] --by <who looked> --built <who built it> --picture <file> [--no "what is wrong"]');
if (rest.includes('--no') && !no) ends('Say what is wrong: --no "..."');
if (built.includes(by)) ends(`${by} built it: somebody else has to look`);
if (!existsSync(resolve(picture))) ends(`There is no picture ${picture}`);
const cubes = new Map([...JSON.parse(readFileSync(join(folder, 'cubes.json'), 'utf8')).cubes.map((c) => [c.id, c]), ...Object.entries(JSON.parse(readFileSync(join(folder, 'totals.json'), 'utf8')).marks ?? {}).map(([id, mark]) => [id, { mark }])]), file = join(folder, 'seen.json'), seen = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
const wrong = ids.split(',').filter((id) => !cubes.has(id)); if (wrong.length) ends(`No such cube: ${wrong.join(', ')}`);
for (const id of ids.split(',')) seen.push({ id, passed: !no, by, built, picture: resolve(picture), ...(no ? { why: no } : {}), mark: cubes.get(id).mark, when: new Date().toLocaleString('sv').slice(0, 16) });
writeFileSync(file, JSON.stringify(seen, null, 1)); console.log(`${ids.split(',').length} cubes: ${no ? 'not passed' : 'seen and passed'}. The survey counts them on its next run`);
