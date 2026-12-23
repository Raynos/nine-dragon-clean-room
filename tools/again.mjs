// Does a script that failed once come when it is asked for again, in the same page and at the same address? The city counts on that when the look of a
// district does not come (src/zone/city/dress.ts). Asked of each engine: a script that fails itself, one whose own part fails, and both with the
// links a build puts before them. Safari's engine keeps the failure of a part, whatever the address (KEEPS): only its links get it a second try. What they share with the rest of the game must run only once, or there are two of it.
//
//   node tools/again.mjs [webkit firefox chromium]     .github/workflows/engines.yml does it on GitHub. PLAYWRIGHT_PATH names the folder of playwright-core
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const kinds = createRequire(import.meta.url)(resolve(process.env.PLAYWRIGHT_PATH ?? join(homedir(), '.cache/nine-dragon-tools/browsers/npm/node_modules/playwright-core')));
const FILES = { 'shared.js': "globalThis.ran.push('shared'); export const s = {};", 'own.js': "import { s } from './shared.js'; globalThis.ran.push('own'); export const o = s;", 'look.js': "import { s } from './shared.js'; import { o } from './own.js'; globalThis.ran.push('look'); export const one = () => s === o;" };
/** what fails, how often, are there links before it, and what is put behind its name at the later tries */
const CASES = [['look.js', 1, false, ''], ['own.js', 1, false, ''], ['look.js', 1, true, ''], ['own.js', 1, true, ''], ['look.js', 3, true, ''], ['own.js', 3, true, ''], ['look.js', 1, false, '?again'], ['own.js', 1, false, '?again']];

/** known, and no fault of ours. If it gets better one day, this says so */
const KEEPS = (kind, name, times, links) => kind === 'webkit' && name === 'own.js' && times > (links ? 1 : 0);

const left = new Map(), server = createServer((ask, answer) => {
  const path = ask.url.split('?')[0], js = FILES[path.split('/')[2]], n = left.get(path) ?? 0; if (n) left.set(path, n - 1);
  answer.writeHead(path === '/' ? 200 : n ? 503 : js ? 200 : 404, { 'content-type': path === '/' ? 'text/html' : 'text/javascript', 'cache-control': path === '/' || n ? 'no-store' : 'max-age=600' }).end(path === '/' ? '<!doctype html><title>again</title>' : n ? '' : js);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
/** in the page: what each try said, and which scripts ran */
const tries = async ({ i, links, more, times }) => {
  globalThis.ran = []; const said = []; await import(`/${i}/shared.js`);
  if (links) for (const name of ['look.js', 'own.js', 'shared.js']) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: `/${i}/${name}` }));
  for (let n = 0; n <= times; n++) { try { said.push((await import(`/${i}/look.js${n ? more : ''}`)).one() ? 'came' : 'TWO SHARED'); } catch { said.push('failed'); } await new Promise((r) => setTimeout(r, 200)); }
  return { said, ran: globalThis.ran.join(' ') };
};
let bad = 0;
for (const kind of process.argv.length > 2 ? process.argv.slice(2) : ['webkit', 'firefox', 'chromium']) {
  const browser = await kinds[kind].launch(), tab = await browser.newPage(); console.log(`${kind} ${browser.version()}`); await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  for (const [i, [name, times, links, more]] of CASES.entries()) {
    left.set(`/${i}/${name}`, times); const { said, ran } = await tab.evaluate(tries, { i, links, more, times }), good = said.at(-1) === 'came' && ran === 'shared own look'; const known = KEEPS(kind, name, times, links); if (good === known) bad++;
    console.log(`  ${good && known ? 'NEW ' : good ? 'good' : known ? 'no  ' : 'BAD '} ${name} fails ${times} times${links ? ', links before it' : ''}${more ? `, then asked for with ${more}` : ''}: ${said.join(', ')}. Ran: ${ran}`);
  }
  await browser.close();
}
server.close(); console.log(bad ? 'Not as we know it: see BAD and NEW.' : 'A script that failed comes when it is asked for again, but for what Safari is known to keep.'); process.exitCode = bad ? 1 : 0;
