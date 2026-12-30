// node tools/voice/coach.mjs after changing the seven takes in the car.
// Uses the same local aligner as the films (tools/voice/train.mjs).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { mouthTrack } from './mouth.mjs';

const root = join(import.meta.dirname, '../..');
const dir = join(root, 'story/voices/m1');
const said = JSON.parse(readFileSync(join(dir, 'said.json'), 'utf8'));
const lines = [];
for (const file of readdirSync(dir).sort()) {
  const match = /^(bucket\.\w+)\.(\d+)\.m4a$/.exec(file);
  if (!match) continue;
  const name = 'm1/' + match[1], absent = new Set();
  const { track } = mouthTrack(join(dir, file), said[name], 'en', absent);
  if (absent.size) throw new Error('Check the pronunciation of ' + [...absent].join(', '));
  lines.push('  ' + JSON.stringify(name + '.' + match[2]) + ': ' + JSON.stringify(track));
}
writeFileSync(join(root, 'src/talk/coach.json'), '{\n' + lines.join(',\n') + '\n}\n');
