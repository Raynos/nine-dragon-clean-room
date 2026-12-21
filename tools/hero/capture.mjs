// Shoots the hero viewer's fixed cameras, strips and clips through one headless browser session.
//   node tools/hero/capture.mjs <job> <tag> [extra query]
// Jobs are run by the page itself (main.ts, ?cap=<job>); frames are posted back to the dev server
// (vite.config.ts) and land in tools/hero/shots/<tag>/. Start the server first:
//   node_modules/.bin/vite --config tools/hero/vite.config.ts
import { execFileSync } from 'node:child_process';

const [job = 'stills', tag = 'r0', extra = ''] = process.argv.slice(2);
const env = { ...process.env, AGENT_BROWSER_SESSION: 'nine-dragon-hero' };
const ab = (...args) => execFileSync('agent-browser', args, { env, encoding: 'utf8' }).trim();
const url = `http://127.0.0.1:47342/?cap=${job}&tag=${tag}${extra ? '&' + extra : ''}`;
ab('open', url);
const t0 = Date.now();
for (;;) {
  await new Promise((r) => setTimeout(r, 700));
  let done = 'false';
  try { done = ab('eval', 'String(window.__hero ? window.__hero.done : "loading")'); } catch { /* page still loading */ }
  if (done.includes('true')) break;
  if (done.includes('error') || Date.now() - t0 > 600000) { console.error('capture failed:', done); console.error(ab('errors')); console.error(ab('console')); process.exit(1); }
}
console.log(ab('eval', 'JSON.stringify(window.__hero.info())'));
const errs = ab('errors');
if (errs) console.log('page errors:', errs);
