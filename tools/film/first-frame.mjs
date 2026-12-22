// Opens pages/film/first-frame/ and fails if a body is not there on the first frame after a cut.
//   node tools/film/first-frame.mjs [--port 47487] [--session nine-dragon-film] [--gl]
import { execFile } from 'node:child_process';
import { parseArgs, promisify } from 'node:util';
import { createServer } from 'vite';

const { values: v } = parseArgs({ options: { port: { type: 'string', default: '47487' }, session: { type: 'string', default: 'nine-dragon-film' }, gl: { type: 'boolean' } } });
const server = await createServer({ configFile: 'vite.pages.config.ts', logLevel: 'error', server: { port: Number(v.port), strictPort: true, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = async (...args) => (await promisify(execFile)('agent-browser', ['--session', v.session, ...args], { timeout: 90_000 })).stdout.trim();
let said = '';
try {
  await browser('open', `http://127.0.0.1:${v.port}/film/first-frame/${v.gl ? '?gl=1' : ''}`);
  for (let i = 0; i < 80 && !said; i++) { await new Promise((next) => setTimeout(next, 500)); said = JSON.parse(await browser('eval', 'document.body.dataset.ready ?? ""')); }
} finally { await server.close(); }
console.log(said || 'the page never finished');
const right = said.startsWith('{') && Object.values(JSON.parse(said)).every((b) => b.live.startsWith('there') && b.stepped.startsWith('there') && b.careless.startsWith('missing'));
console.log(right ? 'Everybody is there on the first frame.' : 'WRONG: "live" and "stepped" must be there, and "careless" missing.');
process.exit(right ? 0 : 1);
