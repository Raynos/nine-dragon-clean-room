// Keeps the files of the last builds online. Whoever is playing while a new version goes out still asks for the
// scripts and pictures of his own, and without them the game stops in the middle of a fight.
//
//   node tools/keep-old.mjs --fetch last                 on GitHub: the site as it was last published, out of the store of that run, into the folder `last`
//   node tools/keep-old.mjs dist-site last https://raynos.github.io/nine-dragon-clean-room/      lays them beside the new ones
//   node tools/keep-old.mjs --check https://raynos.github.io/nine-dragon-clean-room/             are they really online? Asks for 300 of them
//
// The site carries a list, next/kept.json: which file of next/assets, and which city of next/films, was last part of a build, and when. The files on
// it that this build no longer has are laid beside the new ones, the youngest first, for HOURS and up to MOST bytes.
// Their names say what is in them, so none ever stands in another's place; only html is replaced.
// They come from the stored site, in one piece: 20 s beside the build, so nobody waits. (Until 23 December 2026 each was fetched from the site online,
// which answers about 3,000 times and then no more: with ten publishes an hour whatever was older than 80 minutes got lost.) Only if the store can't be had, they
// are fetched like that. This never holds back publishing.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** GitHub Pages takes a site of 1 GB. The newest build and the old game are about 500 MB */
export const HOURS = 24, MOST = 300e6;
const LIST = 'next/kept.json', FOLDER = 'next/assets', AT_ONCE = 16, /** so many files the site online gives before it answers no more */ ONLINE = 2800, DONE = '.all-there', NAME = /^[\w.-]+-[\w-]{8}\.\w+$/;
/** the city's own file lies with the films (tools/films.mjs). A page that was opened just before a publish still asks for the city it was built with */
const FILMS = 'next/films', CITY = /^[\da-f]{8}-[\da-f]{8}\.city(\.\w+)?\.gz$/, at = (name) => `${CITY.test(name) ? FILMS : FOLDER}/${name}`;

/** `from`: the folder with the last site, or its address online */
export async function keepOld(out, from, { now = Date.now(), hours = HOURS, most = MOST } = {}) {
  const online = /^https?:/.test(from), home = from.replace(/\/?$/, '/'), files = (folder) => existsSync(join(out, folder)) ? readdirSync(join(out, folder), { withFileTypes: true }).filter((f) => f.isFile()).map((f) => f.name) : [], here = [...files(FOLDER), ...files(FILMS).filter((name) => CITY.test(name))], list = {};
  for (const name of here) list[name] = { at: now, size: statSync(join(out, at(name))).size };
  const get = async (path) => { const r = await fetch(home + path, { cache: 'no-store', signal: AbortSignal.timeout(30_000) }); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r; };
  let before = {}, why = '';
  try { before = online ? await (await get(`${LIST}?${now}`)).json() : JSON.parse(readFileSync(join(from, LIST), 'utf8')); } catch (e) { why = String(e); }
  let bytes = 0; const wanted = Object.entries(before).filter(([name, f]) => (NAME.test(name) || CITY.test(name)) && !list[name] && now - f.at < hours * 3600e3)
    .sort((a, b) => b[1].at - a[1].at).filter(([, f], i) => (bytes += f.size) <= most && (!online || i < ONLINE));
  let kept = 0, lost = 0; bytes = 0; if (wanted.some(([name]) => CITY.test(name))) mkdirSync(join(out, FILMS), { recursive: true });
  const work = async () => { for (let next = wanted.shift(); next; next = wanted.shift()) {
    const [name, f] = next;
    if (!online) { const file = join(from, at(name)); if (existsSync(file) && statSync(file).size === f.size) { renameSync(file, join(out, at(name))); list[name] = f; kept++; bytes += f.size; } else lost++; continue; }
    try { const data = Buffer.from(await (await get(at(name))).arrayBuffer()); if (data.length !== f.size) throw new Error('cut short'); writeFileSync(join(out, at(name)), data); list[name] = f; kept++; bytes += data.length; } catch { lost++; }
  } };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  mkdirSync(dirname(join(out, LIST)), { recursive: true }); writeFileSync(join(out, LIST), JSON.stringify(list));
  const oldest = Math.min(now, ...Object.values(list).map((f) => f.at)); return { kept, lost, bytes, why, hours: (now - oldest) / 3600e3 };
}

/** The site of the last run that published, as that run stored it: only what we need of it */
async function fetchLast(folder) {
  const { GITHUB_REPOSITORY: repo, GH_TOKEN: token } = process.env, headers = { authorization: `Bearer ${token}` }, ask = async (path) => { const r = await fetch(`https://api.github.com/repos/${repo}/${path}`, { headers }); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); };
  rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true }); const from = Date.now(), { workflow_runs: [run] } = await ask('actions/workflows/pages.yml/runs?branch=main&status=success&per_page=1'), { artifacts: [stored] } = await ask(`actions/runs/${run.id}/artifacts?name=github-pages`); if (!stored) throw new Error(`run ${run.id} has stored no site`);
  const zip = join(folder, 'site.zip'), sh = (line) => { const { status } = spawnSync('bash', ['-o', 'pipefail', '-c', line, 'bash', zip, folder, stored.archive_download_url], { stdio: ['ignore', 'inherit', 'inherit'], env: process.env }); if (status !== 0) throw new Error(`${line.split(' ')[0]}: ${status}`); };
  sh('curl -sSfL --retry 3 -H "Authorization: Bearer $GH_TOKEN" -o "$1" "$3"'); sh('unzip -p "$1" artifact.tar | tar -x -C "$2" ./next/assets ./next/kept.json --wildcards "./next/films/*.city*.gz"'); rmSync(zip);
  return `the site of ${run.head_sha.slice(0, 8)} is here after ${((Date.now() - from) / 1000).toFixed(0)} s`;
}

/** 300 files of earlier builds, from the youngest to the oldest: does the site online still have them? */
async function check(online) {
  const home = online.replace(/\/?$/, '/'), all = Object.entries(await (await fetch(`${home}${LIST}?${Date.now()}`, { cache: 'no-store' })).json()), now = Math.max(...all.map(([, f]) => f.at)), old = all.filter(([, f]) => f.at < now).sort((a, b) => b[1].at - a[1].at), some = old.filter((_, i) => i % Math.ceil(old.length / 300) === 0), gone = [];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let next = some.shift(); next; next = some.shift()) { const r = await fetch(`${home}${at(next[0])}`, { method: 'HEAD' }).catch(() => null); if (r?.status !== 200) gone.push(`${next[0]} (${r?.status ?? 'no answer'})`); } }));
  console.log(`${old.length} files of earlier builds are on the list (${Math.round(old.reduce((n, [, f]) => n + f.size, 0) / 1e6)} MB), the oldest from ${((now - (old.at(-1)?.[1].at ?? now)) / 3600e3).toFixed(1)} hours ago. ${gone.length ? `NOT THERE: ${gone.length}, such as ${gone.slice(0, 5).join(', ')}` : 'All that were asked for are there.'}`); process.exitCode = gone.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [out, last, online] = process.argv.slice(2), nap = (ms) => new Promise((done) => { setTimeout(done, ms); });
  if (out === '--check') await check(last);
  else if (out === '--fetch') {
    // (it goes on by itself while the next steps run; the log of it lies in the folder)
    if (process.env.BESIDE) { let says; try { says = await fetchLast(last); } catch (e) { says = `NO: ${e.message}`; } writeFileSync(join(last, DONE), says); } else { spawn(process.execPath, [process.argv[1], '--fetch', last], { detached: true, stdio: 'ignore', env: { ...process.env, BESIDE: '1' } }).unref(); }
  } else {
    if (!out || !last || !online) throw new Error('usage: node tools/keep-old.mjs <site folder> <folder of the last site> <address online>');
    const from = Date.now(), done = join(last, DONE); while (!existsSync(done) && Date.now() - from < 60_000) await nap(200); const says = existsSync(done) ? readFileSync(done, 'utf8') : 'NO: it is not here after a minute more', here = !says.startsWith('NO');
    console.log(`${says}. Waited ${((Date.now() - from) / 1000).toFixed(0)} s for it.${here ? '' : ' So the files are fetched from the site online, as many as it gives.'}`); if (!here) console.log('::warning title=Old files::The stored site could not be had, so files of older builds get lost');
    const { kept, lost, bytes, why, hours } = await keepOld(out, here ? last : online);
    console.log(`${kept} files of earlier builds stay online (${Math.round(bytes / 1e6)} MB), of the last ${hours.toFixed(1)} hours${lost ? `, ${lost} could not be had` : ''}${why ? `. No list yet: ${why}` : ''}.`);
  }
}
