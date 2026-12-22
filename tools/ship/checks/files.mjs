// What may go into the repository at all: size, protected files, and files that do not parse.
import { spawnSync } from 'node:child_process';

const LIMIT = 2_000_000;
const HUMANS_ONLY = ['AGENTS.md', 'README.md'];

const parse = {
  json: (text) => { try { JSON.parse(text); } catch (error) { return error.message; } },
  mjs: (text) => spawned(process.execPath, ['--check', '--input-type=module', '-'], text),
  py: (text) => spawned('python3', ['-I', '-c', 'import ast,sys; ast.parse(sys.stdin.buffer.read())'], text),
  sh: (text) => spawned('bash', ['-n'], text),
};
function spawned(command, args, input) {
  const done = spawnSync(command, args, { input, encoding: 'utf8' });
  if (done.error || done.status === 0) return null;
  return done.stderr.trim().split('\n').slice(-3).join(' ');
}

export default function files(changed) {
  const wrong = [];
  for (const { path, to, size, text } of changed) {
    if (HUMANS_ONLY.includes(path)) wrong.push(`${path}: only people edit this file. Put your proposal in AGENTS_SUGGEST.md.`);
    if (!to) continue;
    if (size > LIMIT) wrong.push(`${path}: ${(size / 1e6).toFixed(1)} MB. The limit is 2 MB. Films go up with tools/film.mjs.`);
    if (text === null) continue;
    if (/^(<{7} |>{7} )/m.test(text)) wrong.push(`${path}: has unresolved conflict marks.`);
    const bad = /(^|\/)tsconfig[^/]*\.json$/.test(path) ? null : parse[path.split('.').pop()]?.(text);
    if (bad) wrong.push(`${path}: does not parse. ${bad}`);
  }
  return wrong;
}
