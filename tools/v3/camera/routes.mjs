// Turn a saved survey into small, reproducible batches for walk.mjs.
// node tools/v3/camera/routes.mjs survey/views.json new-folder [save-key,...]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [file, dir, only] = process.argv.slice(2);
const rows = JSON.parse(readFileSync(file, 'utf8'));
const keys = only ? only.split(',') : rows.map(v => v.save);
const routes = [], missing = [];
for (const save of keys) {
  const view = rows.find(v => v.save === save);
  if (!view) throw new Error('Unknown lookout ' + save);
  const { access: { start }, p, name, from, to, down } = view;
  if (!start) { missing.push(save); continue; }
  const id = String(rows.indexOf(view) + 1).padStart(3, '0') + '-' + save.replace(/[^A-Za-z0-9-]+/g, '-');
  routes.push({ trial: { id, start, expected: { save, p, name, from, to, down } } });
}
mkdirSync(dir);
const size = 14;
for (let i = 0; i < routes.length; i += size) {
  const steps = routes.slice(i, i + size);
  const route = { save: 'all-over', steps };
  const path = join(dir, String(i / size + 1).padStart(2, '0') + '.json');
  writeFileSync(path, JSON.stringify(route, null, 2) + '\n');
  console.log(path, steps.length, 'walks');
}
if (missing.length) {
  console.error('Need a different approach', missing);
  process.exitCode = 1;
}
