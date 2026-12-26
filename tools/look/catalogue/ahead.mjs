// Which files of the catalogue each district asks for: writes src/zone/city/ahead.json, by which a phone fetches the next district's files while he is still well away (src/zone/city/files-ahead.ts).
//   node tools/look/catalogue/ahead.mjs <address of a built page> [district ...]     named ones only: the others stay as they are
// Each district is let in once on a fresh phone page, for a list that is there already is not asked for again. What the page asks for before that stands with dragon-gate, where everybody begins.
// Run it anew when a district gets things out of another list. What is missing only comes later. Needs playwright-core (PLAYWRIGHT_PATH) and Chrome (CHROME).
import { createHash } from 'node:crypto';
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
const [address, ...only] = process.argv.slice(2); if (!address) { console.error('usage: node tools/look/catalogue/ahead.mjs <address> [district ...]'); process.exit(2); }
const root = new URL('../../../', import.meta.url).pathname, from = join(root, 'src/look/catalogue'), to = join(root, 'src/zone/city/ahead.json'), sum = (b) => createHash('sha1').update(b).digest('hex');
const names = new Map(globSync('**/*.bin', { cwd: from }).map((f) => [sum(readFileSync(join(from, f))), f])), list = existsSync(to) ? JSON.parse(readFileSync(to, 'utf8')) : {};
const pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? join(homedir(), '.cache/nine-dragon-tools/browsers/npm/node_modules/playwright-core'));
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME, args: ['--use-mock-keychain', '--password-store=basic', '--mute-audio', '--enable-gpu', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
/** (a picture is cut in two when the page is built, so it is known by its name; the lists' names are there twice, in few/ as well) */ const known = new Map(), nameOf = async (url) => { const cut = /\/([^/]+)-[\w-]{8}\.ktx2/.exec(url); if (cut) { const f = `${cut[1]}.ktx2`; return existsSync(join(from, f)) ? f : undefined; } if (!known.has(url)) known.set(url, fetch(url).then(async (r) => names.get(sum(Buffer.from(await r.arrayBuffer()))))); return known.get(url); };
/** what one fresh page asks for while `id` comes in; without an id what it asks for by itself, and which districts there are */
async function asked(id) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), page = await context.newPage(), urls = new Set(); page.on('request', (r) => { if (/\.(bin|ktx2)([?#]|$)/.test(r.url())) urls.add(r.url()); });
  await page.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
  try {
    await page.goto(address, { waitUntil: 'commit' }); await page.locator('#phone button').tap({ timeout: 90_000 }); await page.locator('button', { hasText: /^Play/ }).first().tap({ timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.dataset.shown === 'yes' && window.__city, null, { timeout: 150_000 }); if (!id) await page.waitForTimeout(12_000);
    const start = new Set(urls), all = await page.evaluate(async (id) => { const { dress } = window.__city; if (id) { const card = dress.cards.find((c) => c.id === id); if (!dress.all.has(id)) await dress.comes(card, false); } return dress.cards.map((c) => c.id); }, id ?? null);
    const files = (await Promise.all([...urls].filter((u) => !id || !start.has(u)).map(nameOf))).filter(Boolean).sort(); return { files, all };
  } finally { await context.close(); }
}
const { files, all } = await asked(), begins = new Set(files); if (!only.length || only.includes('dragon-gate')) list['dragon-gate'] = files; console.log(`dragon-gate: ${files.join(' ')}`);
for (const id of only.length ? only : all) { if (id === 'dragon-gate') continue; try { const own = (await asked(id)).files.filter((f) => !begins.has(f)); if (own.length) list[id] = own; else delete list[id]; console.log(`${id}: ${own.join(' ') || '-'}`); } catch (e) { console.log(`${id}: FAILED, stays as it was: ${String(e).slice(0, 200)}`); } }
await browser.close(); writeFileSync(to, `${JSON.stringify(Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
