// Makes a mission's hands (tests/one/m<N>-keys.ts) into scripts of their own, for a page they are not in: the public game. tools/walks/the-chain.mjs fetches them into it.
//   node tools/chain/hands.mjs m3 <folder of the game, with its node_modules> <folder to write to>
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { HANDS_OF } from './missions.mjs';

const [id, game, out] = process.argv.slice(2); if (!HANDS_OF[id] || !game || !out) { console.error('usage: node tools/chain/hands.mjs m3 <folder of the game> <folder to write to>'); process.exit(2); }
const config = join(resolve(game), 'vite.hands.config.ts');
writeFileSync(config, `import config from './vite.pages.config';
const its = config.build!.rolldownOptions! as { input: unknown; output: object; preserveEntrySignatures?: string };
its.input = { 'walk-0': ${JSON.stringify(join(resolve(game), HANDS_OF[id][0]))} }; its.preserveEntrySignatures = 'strict';
its.output = { entryFileNames: '[name].js', chunkFileNames: '[name]-[hash].js', assetFileNames: '[name]-[hash][extname]' };
export default config;
`);
const { status } = spawnSync('npx', ['vite', 'build', '--config', config, '--outDir', resolve(out), '--emptyOutDir', '--logLevel', 'warn'], { cwd: resolve(game), stdio: 'inherit' }); rmSync(config, { force: true }); process.exit(status ?? 1);
