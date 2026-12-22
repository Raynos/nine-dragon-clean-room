// Open every link of the owner's page on the public site, for real, on a laptop's screen and on a phone's (row B22).
//
//   node tools/owner-links.mjs                 all of them. Ends with 1 when one is dead, throws or stays blank
//   node tools/owner-links.mjs <address>       of another copy of next/
//
// Before a new link goes public, tests/tools/owner-links.test.ts asks whether its page is there. In the line for memory:
//   python3 tools/ship/room.py run --gb 3 --kind pages -- node tools/owner-links.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), SITE = 'https://raynos.github.io/nine-dragon-clean-room/next/';

/** Every address of ours on the page, as next/ knows it: `walk/`, `foes/?bot=1`, `looks/#l15-face-sheets`. */
export function ownerLinks(folder = root) {
  const json = (path) => JSON.parse(readFileSync(join(folder, path), 'utf8')), { ask, try: tries } = json('project/owner-links.json');
  const looks = readdirSync(join(folder, 'project/looks')).filter((name) => name.endsWith('.json')).map((name) => json(`project/looks/${name}`));
  const shown = (readFileSync(join(folder, 'project/OWNER.md'), 'utf8').split(/^# .*$/m)[1] ?? '').split(/^## Notes from you/m)[0];
  const all = [...[...shown.matchAll(/\]\(([^)\s]+)\)/g)].map(([, link]) => link), ...[...tries, ...ask].map(({ link }) => link), '../looks/', ...looks.filter(({ state, link }) => state === 'try' && link).map(({ link }) => link)];
  return [...new Set(all.map((link) => link.replace(SITE, '../')))].filter((link) => link.startsWith('../')).map((link) => link.slice(3));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const links = ownerLinks(), at = process.argv[2] ?? SITE; let bad = 0;
  for (const size of ['1280x720', '390x844']) {
    console.log(`${links.length} links at ${size}`);
    if (spawnSync(process.execPath, [join(root, 'tools/open-pages.mjs'), at, '--size', size, ...links], { stdio: 'inherit', env: { ...process.env, ANGLE: process.env.ANGLE ?? (process.platform === 'darwin' ? 'metal' : 'swiftshader') } }).status) bad = 1;
  }
  process.exitCode = bad;
}
