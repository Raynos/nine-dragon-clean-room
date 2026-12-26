#!/usr/bin/env node
// The nine fixed cameras (shots/v3.js), all of them, into a folder of your
// choice, with what each view costs beside the pictures.
//
//   node tools/media/v3.mjs <folder> --site <built site>      serves it itself
//   node tools/media/v3.mjs <folder> --url <address>          a page that is served already
//     [--view p,l,d] [--only well,street] [--port 47821] [--workers 1] [--beside <folder>]
//
// <folder>/<name>-p.jpg (portrait phone), -l.jpg (landscape phone), -d.jpg
// (desktop), measures.json, and COSTS.md: draws, triangles and ms per view.
// --beside: an earlier folder of the same command. COSTS.md then says how much
// draws and triangles changed. ms may only be compared within one run on a
// quiet machine; the load it ran at stands under the table.
// Browser session: MEDIA_SESSION (one browser unless --workers says more).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const HERE = import.meta.dirname, args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const site = opt('site'), view = opt('view', 'p,l,d'), only = opt('only', ''), port = Number(opt('port', 47821)), workers = opt('workers', '1'), beside = opt('beside');
let url = opt('url');
const [to] = args;
if (!to || args.length > 1 || !site === !url) { console.error('usage: node tools/media/v3.mjs <folder> (--site <built site> | --url <address>) [--view p,l,d] [--only well,street] [--port N] [--workers N] [--beside <folder>]'); process.exit(2); }
const out = resolve(to), work = mkdtempSync(join(tmpdir(), 'media-v3-'));

let server;
if (site) {
  const dir = resolve(site), page = ['', 'next/one', 'one'].find((p) => existsSync(join(dir, p, 'index.html')));
  if (page === undefined) { console.error(dir + ' is no built site'); process.exit(2); }
  server = spawn(process.execPath, [join(HERE, 'serve.mjs'), '--dir', dir, '--port', String(port), '--out', join(work, 'frames')], { stdio: ['ignore', 'pipe', 'inherit'] });
  // (a port somebody else holds ends it at once: then nothing is shot from a stranger's page)
  await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', (c) => no(new Error('the server ended (' + c + '): is port ' + port + ' taken?'))); });
  url = 'http://127.0.0.1:' + port + (page ? '/' + page : '');
}
let code = 1;
try {
  const picks = only ? only.split(',').map((n) => 'v3/' + n) : ['v3/'];
  code = await new Promise((ok) => spawn(process.execPath, [join(HERE, 'shoot.mjs'), '--url', url, '--out', work, '--workers', workers, '--view', view, ...picks], { stdio: 'inherit', env: { MEDIA_SESSION: 'nine-dragon-v3', ...process.env } }).on('exit', (c) => ok(c ?? 1)));
  const from = join(work, 'v3');
  if (!existsSync(from)) throw new Error('nothing was shot');
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(from)) if (f.endsWith('.jpg')) copyFileSync(join(from, f), join(out, f));
  const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []), key = (m) => m.id + ' ' + m.view;
  const now = read(join(from, 'measures.json')), kept = read(join(out, 'measures.json')).filter((m) => !now.some((n) => key(n) === key(m)));
  const all = [...kept, ...now], was = new Map((beside ? read(join(resolve(beside), 'measures.json')) : []).map((m) => [key(m), m]));
  writeFileSync(join(out, 'measures.json'), JSON.stringify(all, null, 1) + '\n');
  const views = { p: 'portrait', l: 'landscape', d: 'desktop' }, sign = (x, f) => (x < 0 ? '-' : '+') + f(Math.abs(x)), M = (x) => (x / 1e6).toFixed(2) + ' M';
  const rows = all.map((m) => { const b = was.get(key(m)); return [m.id.slice(3), views[m.view], m.draws + (b ? ` (${sign(m.draws - b.draws, String)})` : ''), M(m.triangles) + (b ? ` (${sign(m.triangles - b.triangles, M)})` : ''), m.page, m.whole]; });
  const head = ['View', 'Screen', 'Draws', 'Triangles', 'Page ms', 'Whole ms'], wide = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const line = (r) => '| ' + r.map((c, i) => String(c).padEnd(wide[i])).join(' | ') + ' |';
  const table = [line(head), '|' + wide.map((w) => '-'.repeat(w + 2)).join('|') + '|', ...rows.map(line)].join('\n');
  const loads = all.map((m) => m.load);
  writeFileSync(join(out, 'COSTS.md'), `# What the nine fixed cameras cost\n\n${table}\n\n"Page" is the processor's work for one picture, "whole" until the graphics\nchip is done with it too. Portrait and landscape are the phone's page, but run\non this computer: their ms are no phone's. Load of the machine meanwhile:\n${Math.min(...loads)} to ${Math.max(...loads)}${Math.max(...loads) > 10 ? '. That is not quiet: the ms are rough, draws and triangles are right' : ''}.\n`);
  console.log('\n' + table + '\n' + out);
} catch (e) { console.error(String(e.message ?? e)); code = code || 1; } finally { server?.kill(); rmSync(work, { recursive: true, force: true }); }
process.exit(code);
