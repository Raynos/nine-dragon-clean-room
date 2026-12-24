// For .github/workflows/chain-piece.yml: is this mission open in that commit, and does its player need a build with his hands in it?   node tools/chain/how.mjs m7 <folder of the game>
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUILT } from './missions.mjs';

const [id, game] = process.argv.slice(2), open = /INSIDE[^=]*=\s*\[([^\]]*)\]/.exec(readFileSync(join(game, 'pages/one/missions.ts'), 'utf8'))?.[1].match(/m\d+/g) ?? [], all = !!process.env.COMMIT;
if (!open.length) throw new Error('pages/one/missions.ts names no open mission any more: INSIDE is gone');
console.log(`open=${all || open.includes(id) ? 'yes' : 'no'}\nbuilt=${all || BUILT.includes(id) ? 'yes' : ''}`);
console.error(`${id} is ${open.includes(id) ? 'open' : all ? 'shut, and played all the same' : 'not open: the chain ends here'}. ${all || BUILT.includes(id) ? 'Played in a build of the same commit' : 'Played at the public address'}`);
