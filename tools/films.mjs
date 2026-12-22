// Copy the films that the looks page shows, and the city that pages/city walks through, from the release into the site.
//
//   node tools/films.mjs dist-site/next/films          the publish job runs this
//
// Safari will not play a film straight from a GitHub release, because GitHub sends it as a plain
// download. Films still never enter the repository: they are fetched each time the site is published.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const out = process.argv[2];
if (!out) throw new Error('usage: node tools/films.mjs <folder>');
const folder = resolve(import.meta.dirname, '../project/looks');
const looks = readdirSync(folder).filter((name) => name.endsWith('.json')).map((name) => JSON.parse(readFileSync(join(folder, name), 'utf8')));
const city = JSON.parse(readFileSync(resolve(import.meta.dirname, '../pages/city/now.json'), 'utf8')).file;
mkdirSync(out, { recursive: true });
for (const film of new Set([...looks.flatMap((look) => look.film ?? []), city])) {
  const answer = await fetch(film);
  if (!answer.ok) throw new Error(`${film} answered ${answer.status}`);
  const bytes = Buffer.from(await answer.arrayBuffer());
  writeFileSync(join(out, basename(film)), bytes);
  console.log(`${basename(film)}: ${(bytes.length / 1e6).toFixed(1)} MB`);
}
