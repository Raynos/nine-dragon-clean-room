// The air check for the full tests on GitHub: only the grounds whose code has changed since they last
// passed. A ground that fails is checked again on every run until it passes, so its red mark stays.
//
//   node tools/air-changed.mjs --passed .vite/air-passed.json
//
// The file remembers, for each ground, the code it passed with and the commit. Without it every ground
// is checked. A red mark names the ground, the place, and the commits that touched it since it passed.
// tools/ship.mjs shows these marks to whoever ships next.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';
import { tell, worlds } from './air.mjs';
import { filesOf } from './ship/imports.mjs';

const ROOT = resolve(import.meta.dirname, '..'), { values } = parseArgs({ options: { passed: { type: 'string', default: '.vite/air-passed.json' } } });
const file = resolve(ROOT, values.passed), passed = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
const now = git('rev-parse', '--short=8', 'HEAD');

/** Every ground that is a place, with the code it is made of. */
async function grounds() {
  const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(ROOT, '.vite/air-cache'), optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, watch: null, ws: false } });
  try {
    const found = [];
    for (const name of readdirSync(join(ROOT, 'src/page/grounds')).filter((name) => name.endsWith('.ts')).sort()) {
      const from = `src/page/grounds/${name}`, code = filesOf([from, 'src/page/cells.ts', 'src/page/land.ts', 'tools/air.mjs'], ROOT);
      const print = createHash('sha256');
      for (const path of code) print.update(path).update(readFileSync(join(ROOT, path)));
      const hash = print.digest('hex');
      for (const ground of (await vite.ssrLoadModule(`/${from}`)).grounds ?? []) if (!ground.load) found.push({ id: ground.id, code, hash });
    }
    return found;
  } finally { await vite.close(); }
}

const all = await grounds(), due = all.filter(({ id, hash }) => passed[id]?.hash !== hash);
console.log(`${all.length} grounds, ${due.length} to check${due.length ? `: ${due.map(({ id }) => id).join(', ')}` : '. Nothing they are made of has changed since they passed'}.`);
const clean = (text) => text.replaceAll('%', '%25').replaceAll('\r', '').replaceAll('\n', '%0A');
if (due.length) for await (const world of worlds(due.map(({ id }) => id))) {
  const { code, hash } = due.find(({ id }) => id === world.id), faults = [];
  for (const kind of ['drawn', 'solid']) {
    const { ok, findings } = tell(`${world.id} ${kind}`, world[kind], { open: world.open, out: join(ROOT, '.vite/air') });
    if (ok) continue;
    const [first] = findings;
    faults.push(first ? `${kind}: ${findings.length} found, the first at x ${first.at.map((v) => v.toFixed(1)).join(', y ').replace(/, y ([^,]*)$/, ', z $1')}: ${first.say}` : `${kind}: no land is drawn under it`);
  }
  if (!faults.length) { passed[world.id] = { hash, commit: now }; continue; }
  process.exitCode = 1;
  const since = passed[world.id]?.commit, about = git('log', '-6', '--format=%h %s', ...(since ? [`${since}..HEAD`] : []), '--', ...code);
  const text = `${faults.join('\n')}\n${since ? `It passed at ${since}. Changed since by` : 'Last changed by'}:\n${about}`;
  console.log(process.env.GITHUB_ACTIONS ? `::error title=Hangs in the air%3A ${world.id}::${clean(text)}` : `RED: ${world.id}\n${text}`);
}
for (const id of Object.keys(passed)) if (!all.some((ground) => ground.id === id)) delete passed[id];
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, JSON.stringify(passed, null, 1));
