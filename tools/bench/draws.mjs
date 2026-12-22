// What a draw costs the processor, for each way of giving three.js the same 395 draws (row B9b; the page is pages/draws).
//
//   pnpm next --port 47361
//   node tools/timing.mjs -- node tools/bench/draws.mjs http://localhost:47361/draws/ [--slow 2] [--rounds 3] [--gl] [--stream] [--five] [--cut 16]
//
// Each way is run in turn, round after round, so that a busy minute on the Mac falls on all of them. The numbers are the
// middle of the rounds. A run on a busy machine says so.
import { loadavg } from 'node:os';
import { shared, wait, withPage } from './chrome.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const url = process.argv[2], slow = Number(arg('slow', 2)), rounds = Number(arg('rounds', 3)), ways = arg('ways', 'own,material,shared').split(',');
if (!/^https?:/.test(url ?? '')) throw new Error('usage: node tools/bench/draws.mjs <address of pages/draws> [--slow 2] [--rounds 3] [--gl] [--stream]');
const run = (address) => withPage(address, 'window.__draws?.read().frames > 60', async (page) => {
  await page.slow(slow); await wait(1500); await page.ask('window.__draws.reset()'); await wait(6000);
  return page.ask('window.__draws.read()');
});

const load = loadavg()[0], seen = Object.fromEntries(ways.map((w) => [w, []]));
for (let n = 0; n < rounds; n++) for (const way of ways) {
  const to = new URL(url); to.searchParams.set('way', way);
  if (process.argv.includes('--gl')) to.searchParams.set('gl', '1'); if (process.argv.includes('--stream')) to.searchParams.set('stream', '1');
  if (process.argv.includes('--five')) { to.searchParams.set('on', 'five'); to.searchParams.set('cut', arg('cut', 16)); }
  seen[way].push(await run(to.href));
}
const mid = (list, k) => list.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(list.length / 2)];
console.log(`${seen[ways[0]][0].backend}, slowed ${slow} times, ${rounds} rounds. ${shared(load)}`);
console.log(`${'way'.padEnd(10)}${['draws', 'middle', '1 in 20', 'worst', 'stream'].map((h) => h.padStart(9)).join('')}   each round's middle`);
for (const way of ways) console.log(`${way.padEnd(10)}${['draws', 'middle', 'busy', 'worst', 'stream'].map((k) => mid(seen[way], k).toFixed(k === 'draws' ? 0 : 2).padStart(9)).join('')}   ${seen[way].map((r) => r.middle.toFixed(2)).join('  ')}`);
