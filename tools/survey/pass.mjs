// Legacy census: pass.mjs <survey> <cube>[,<cube>] --by <viewer> --built <maker>[,<maker>]
//   --picture <file> [--no <fault>] [--why <reason>]. "room-behind" names the glass shader.
// V3: one camera per observation. The entire sequence has to survive the current build,
// weather, time, story, renderer, device, visible neighbours and two actual media files.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { independent, record, reference } from './v3/ledger.mjs';

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
export function parse(args) {
  const [folder, ids, ...rest] = args;
  if (!folder || !ids || rest.length % 2) throw new Error('Usage: pass.mjs <survey> <id> --by <viewer> --built <maker> --picture <file> [--no <fault>]');
  const names = ['by', 'built', 'picture', 'no', 'why', 'device', 'condition', 'build', 'film', 'hour', 'weather', 'phase', 'purpose', 'repair'];
  const fields = {};
  for (let j = 0; j < rest.length; j += 2) {
    const k = rest[j].slice(2), v = rest[j + 1]?.trim();
    if (!rest[j].startsWith('--') || !names.includes(k) || fields[k] !== undefined || !v || v.startsWith('--'))
      throw new Error('Invalid option or missing value for ' + rest[j]);
    fields[k] = v;
  }
  const people = independent(fields.by, fields.built?.split(','));
  if (!fields.picture || !existsSync(resolve(fields.picture)) || !statSync(resolve(fields.picture)).isFile())
    throw new Error('There is no picture ' + (fields.picture ?? ''));
  return { folder: resolve(folder), ids: [...new Set(ids.split(','))], ...fields, ...people };
}

export function inspect(args) {
  const { folder, ids, by, built, picture, no, why, ...fields } = parse(args);
  if (existsSync(join(folder, 'audit.json'))) {
    if (ids.length !== 1) throw new Error('Use one V3 camera per observation');
    const entry = record(reference(folder), { ...fields, id: ids[0], by, built, picture, no, reason: why, hour: Number(fields.hour) });
    return 'Recorded ' + entry.id + ' for ' + entry.device + ', ' + entry.condition + (entry.passed ? '.' : '. Reopen the affected views.');
  }
  if (Object.keys(fields).length) throw new Error('Use a complete volume folder for V3 inspection');
  const cubes = new Map([
    ...read(join(folder, 'cubes.json')).cubes.map((c) => [c.id, c]),
    ...Object.entries(read(join(folder, 'totals.json')).marks ?? {}).map(([id, mark]) => [id, { mark }]),
  ]);
  const file = join(folder, 'seen.json'), seen = existsSync(file) ? read(file) : [];
  const wrong = ids.filter((id) => !cubes.has(id));
  if (wrong.length) throw new Error('No such cube: ' + wrong.join(', '));
  for (const id of ids) seen.push({
    id, passed: !no, by, built, picture: resolve(picture), ...(no || why ? { why: no ?? why } : {}),
    mark: cubes.get(id).mark, when: new Date().toLocaleString('sv').slice(0, 16),
  });
  writeFileSync(file, JSON.stringify(seen, null, 1));
  return ids.length + ' cubes. ' + (no ? 'Fault recorded.' : 'Seen and passed.') + ' The survey counts them on its next run.';
}

if (import.meta.main) {
  try { console.log(inspect(process.argv.slice(2))); }
  catch (error) { console.error(error.message); process.exitCode = 2; }
}
