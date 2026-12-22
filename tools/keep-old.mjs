// Keeps the files of the last builds online. Whoever is playing while a new version goes out still asks for the
// scripts and pictures of his own, and without them the game stops in the middle of a fight.
//
//   node tools/keep-old.mjs dist-site https://raynos.github.io/nine-dragon-clean-room/
//
// The site carries a list, next/kept.json: which file of next/assets was last part of a build, and when. The files on
// it that this build no longer has are fetched from the site as it is online and laid beside the new ones, the
// youngest first, for HOURS and up to MOST bytes. Their names say what is in them, so none ever stands in another's
// place; only html is replaced. Whatever cannot be fetched is left out: this never holds back publishing.
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** GitHub Pages takes a site of 1 GB. The newest build and the old game are about 230 MB */
export const HOURS = 6, MOST = 300e6;
const LIST = 'next/kept.json', FOLDER = 'next/assets', AT_ONCE = 16, NAME = /^[\w.-]+-[\w-]{8}\.\w+$/;

export async function keepOld(out, online, { now = Date.now(), hours = HOURS, most = MOST } = {}) {
  const home = online.replace(/\/?$/, '/'), here = readdirSync(join(out, FOLDER), { withFileTypes: true }).filter((f) => f.isFile()).map((f) => f.name), list = {};
  for (const name of here) list[name] = { at: now, size: statSync(join(out, FOLDER, name)).size };
  const get = async (path) => { const r = await fetch(home + path, { cache: 'no-store', signal: AbortSignal.timeout(30_000) }); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r; };
  let before = {}, why = '';
  try { before = await (await get(`${LIST}?${now}`)).json(); } catch (e) { why = String(e); }
  let bytes = 0; const wanted = Object.entries(before).filter(([name, f]) => NAME.test(name) && !list[name] && now - f.at < hours * 3600e3)
    .sort((a, b) => b[1].at - a[1].at).filter(([, f]) => (bytes += f.size) <= most);
  let kept = 0, lost = 0; bytes = 0;
  const work = async () => { for (let next = wanted.shift(); next; next = wanted.shift()) {
    const [name, f] = next;
    try { const data = Buffer.from(await (await get(`${FOLDER}/${name}`)).arrayBuffer()); if (data.length !== f.size) throw new Error('cut short'); writeFileSync(join(out, FOLDER, name), data); list[name] = f; kept++; bytes += data.length; } catch { lost++; }
  } };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  mkdirSync(dirname(join(out, LIST)), { recursive: true }); writeFileSync(join(out, LIST), JSON.stringify(list));
  return { kept, lost, bytes, why };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [out, online] = process.argv.slice(2);
  if (!out || !online) throw new Error('usage: node tools/keep-old.mjs <site folder> <address online>');
  const { kept, lost, bytes, why } = await keepOld(out, online);
  console.log(`${kept} files of earlier builds stay online (${Math.round(bytes / 1e6)} MB)${lost ? `, ${lost} could not be fetched` : ''}${why ? `. No list online yet: ${why}` : ''}.`);
}
