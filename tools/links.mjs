// Opens every link in the plan, its chapters, and the pages the plan itself links to.
//
// Run it from the top of the repository.
//
//   node tools/links.mjs            files and headings in this repository
//   node tools/links.mjs --web      also fetch every web address
//   node tools/links.mjs a.md b.md  only these pages
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix, relative, resolve } from 'node:path';
import { brokenLinks, targets } from './ship/links.mjs';

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), 'utf8');
const PLAN = 'docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md';
const CHAPTERS = 'docs/research/v2-for-real/plan';

const args = process.argv.slice(2), web = args.includes('--web');
let pages = args.filter((arg) => arg !== '--web').map((arg) => relative(root, resolve(arg)));
if (!pages.length) {
  const linked = targets(read(PLAN)).filter((link) => /^[^:#]+\.md(#|$)/.test(link))
    .map((link) => posix.normalize(posix.join(posix.dirname(PLAN), link.split('#')[0])));
  const chapters = readdirSync(join(root, CHAPTERS)).filter((name) => name.endsWith('.md')).map((name) => `${CHAPTERS}/${name}`);
  pages = [...new Set([PLAN, ...chapters, 'project/HELPERS.md', 'project/OWNER.md', ...linked])];
}

const wrong = [], addresses = new Map();
let count = 0;
for (const page of pages) {
  if (!existsSync(join(root, page))) { wrong.push(`${page}: no such page`); continue; }
  const text = read(page), links = targets(text);
  count += links.length;
  for (const link of brokenLinks(page, text, { has: (path) => existsSync(join(root, path)), read })) wrong.push(`${page}: ${link}`);
  for (const link of links) if (/^https?:/.test(link) && !addresses.has(link)) addresses.set(link, page);
}
if (web) {
  await Promise.all([...addresses].map(async ([address, page]) => {
    const answer = await fetch(address, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0 link check' } }).catch((error) => ({ status: error.message }));
    // Some sites turn scripts away. That is not a dead link.
    if (answer.status !== 200 && ![401, 403, 429].includes(answer.status)) wrong.push(`${page}: ${address} answered ${answer.status}`);
  }));
}
console.log(`${count} links on ${pages.length} pages${web ? `, ${addresses.size} of them on the web` : ''}. ${wrong.length} lead nowhere.`);
for (const line of wrong) console.log(`  ${line}`);
process.exitCode = wrong.length ? 1 : 0;
