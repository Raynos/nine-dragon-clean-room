import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

test('a page that throws, misses a file, logs an error or draws nothing is broken, and a good one is not', async () => {
  const site = mkdtempSync(join(tmpdir(), 'pages-'));
  const page = (name: string, body: string) => { mkdirSync(join(site, name), { recursive: true }); writeFileSync(join(site, name, 'index.html'), `<!doctype html><title>${name}</title><body>${body}`); };
  page('good', '<h1>Hello</h1><p>There is something to read here.</p>');
  page('throws', '<h1>Hello</h1><script>null.solids</script>');
  page('misses', '<h1>Hello</h1><script src="./gone.js"></script>');
  page('logs', '<h1>Hello</h1><script>console.error("shader did not compile")</script>');
  const done = spawnSync(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), site], { encoding: 'utf8' });
  const list = (...more: string[]) => spawnSync(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), site, '--list', ...more], { encoding: 'utf8' }).stdout.trim();
  expect(JSON.parse(list('16'))).toEqual(['good', 'logs', 'misses', 'throws']);
  expect(JSON.parse(list('3'))).toEqual(['good throws', 'logs', 'misses']);
  // The whole site: its front page is the game, as slow as next/one, so each gets a machine of its own. What lies beside next/ is not opened.
  for (const name of ['', 'next', 'next/one', 'next/small', 'old']) page(`whole/${name}`, '<h1>Hello</h1><p>There is something to read here.</p>');
  const whole = (...args: string[]) => { const run = spawnSync(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), join(site, 'whole'), ...args], { encoding: 'utf8' }); return { ok: run.status === 0, said: run.stdout }; };
  expect(JSON.parse(whole('.', 'next/*', '--list', '3').said)).toEqual(['.', 'next/one', 'next next/small']);
  expect(whole('.', 'next/*')).toMatchObject({ ok: true, said: expect.stringContaining('All 4 pages open.') });
  writeFileSync(join(site, 'whole/index.html'), '<h1>Hello</h1><script src="./next/gone.js"></script>');
  expect(whole('.')).toMatchObject({ ok: false, said: expect.stringMatching(/BROKEN \(front page\)[^]*404 for \S+next\/gone\.js/) });
  rmSync(join(site, 'whole'), { recursive: true });
  page('blank', '<canvas></canvas>');
  // Killed half way, it takes its Chrome with it.
  const killed = spawn(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), site, 'blank']);
  const under = () => spawnSync('pgrep', ['-P', String(killed.pid)], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean).map(Number);
  await expect.poll(() => under().length, { timeout: 60_000 }).toBeGreaterThan(1);
  const chrome = under()[0];
  await new Promise((next) => setTimeout(next, 1000));
  killed.kill('SIGKILL');
  await expect.poll(() => spawnSync('ps', ['-p', String(chrome)]).status, { timeout: 60_000 }).toBe(1);
  const blank = spawnSync(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), site, 'blank'], { encoding: 'utf8', env: { ...process.env, PATIENCE: '4000' } });
  rmSync(site, { recursive: true });
  expect(done.stdout).toMatch(/opens {2}good/);
  expect(done.stdout).toMatch(/BROKEN throws[^\n]*\n +TypeError/);
  expect(done.stdout).toMatch(/BROKEN misses[^\n]*\n +404/);
  expect(done.stdout).toMatch(/BROKEN logs[^\n]*\n +shader/);
  expect(done.status).toBe(1);
  expect(blank.stdout).toContain('nothing to see');
}, 300_000);

test('as a phone, a button that a finger does not reach is a fault, and so is a thumb button under something', () => {
  const site = mkdtempSync(join(tmpdir(), 'fingers-'));
  const layer = '<style>body{margin:0;height:100vh;overflow:hidden} #touch{position:fixed;inset:0} .knob{position:absolute;left:60px;bottom:60px;width:48px;height:48px} button,p{position:fixed;left:20px;margin:0} button{top:20px}</style>';
  const page = (name: string, body: string) => { mkdirSync(join(site, name), { recursive: true }); writeFileSync(join(site, name, 'index.html'), `<!doctype html><meta name="viewport" content="width=device-width"><title>${name}</title>${layer}<body>${body}`); };
  const thumbs = '<div id="touch"><div class="knob">o</div></div>';
  page('over', `${thumbs}<button>Again</button><button disabled style="top:80px">Take the purse</button>`);
  page('under', `<button disabled>Take the purse</button>${thumbs}`);
  page('off', `${thumbs}<button style="left:340px;width:120px">Watch the bot</button>`);
  page('thumb', `${thumbs}<p style="bottom:0;width:300px;height:200px">Some words that lie on the stick.</p>`);
  page('later', `<button onclick="document.getElementById('skip').hidden = false">Play</button><button id="skip" hidden style="top:200px">Skip</button><div style="position:fixed;left:0;top:190px;width:300px;height:90px">Words over it.</div>`);
  const done = spawnSync(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), site, '--fingers'], { encoding: 'utf8' });
  rmSync(site, { recursive: true });
  expect(done.stdout).toMatch(/opens {2}over/);
  expect(done.stdout).toMatch(/BROKEN under[^\n]*\n +on its side: "Take the purse" is under div#touch\n +upright: "Take the purse" is under div#touch/);
  expect(done.stdout).toMatch(/BROKEN off[^\n]*\n +upright: "Watch the bot" runs off the screen/);
  expect(done.stdout).toMatch(/BROKEN thumb[^\n]*\n +on its side: the thumb's stick is under p/);
  expect(done.stdout).toMatch(/BROKEN later[^\n]*\n +on its side: "Skip" is under div/);
}, 300_000);
