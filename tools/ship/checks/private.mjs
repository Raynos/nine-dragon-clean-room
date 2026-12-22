// The repository is public. Refuses machine paths, private addresses, keys and this machine's own
// names in lines that are new. The names are read from the machine, so they are not written here.
import { spawnSync } from 'node:child_process';
import { hostname, userInfo } from 'node:os';

const RULES = [
  // (pages/home/ is a page of ours, not somebody's folder)
  ['a machine path', /(?:\/Users\/|(?<!(?<![\w.-])pages)\/home\/|[A-Z]:\\+Users\\+)(?!(?:you|me|name|user|runner|shared|node)\b)[A-Za-z0-9][\w.-]*/i],
  ['a machine path', /\/private\/(?:tmp|var)\/[\w./-]+|\/var\/folders\/\w+/],
  ['an e-mail address', /\b(?!git@|noreply@|no-reply@)[\w.+-]+@(?!example\.|\w+\.example\b)[\w-]+(?:\.[\w-]+)*\.(?!(?:png|jpe?g|webp|gif|svg|glb|mp[34]|js|mjs|ts|json|css)\b)[a-z]{2,}\b/i, /licen[cs]e|notice|credits|\bofl\b/i],
  ['a private network address', /(?<![\d.])(?:10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])(?:\.\d{1,3}){2})(?![\d.])/, /\.svg$/],
  ['a private network name', /\b[\w-]+\.ts\.net\b|(?:\/\/|@)[\w-]+\.local\b/i],
  ['a secret key', /\bgh[pousr]_\w{30,}|\bgithub_pat_\w{30,}|\bsk-[\w-]{30,}|\bAKIA[0-9A-Z]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

function ownNames() {
  const full = spawnSync('git', ['config', 'user.name'], { encoding: 'utf8' }).stdout?.trim() ?? '';
  const mail = spawnSync('git', ['config', 'user.email'], { encoding: 'utf8' }).stdout?.trim() ?? '';
  const names = [full, ...full.split(/\s+/), userInfo().username, hostname(), hostname().split('.')[0], mail];
  const dull = /^(?:root|runner|admin|user|node|localhost|macbook.*|mac-?mini|test|helper|tester)$/i;
  return [...new Set(names)].filter((name) => name.length >= 4 && !dull.test(name));
}

export default function privacy(changed) {
  const wrong = [], names = ownNames();
  const own = names.length ? new RegExp(`(?<![A-Za-z0-9])(?:${names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9])`, 'i') : /$^/;
  for (const { path, to, text, before, bytes } of changed) {
    if (!to) continue;
    if (own.test(path)) wrong.push(`${path}: the file's name holds a private name.`);
    if (text === null) {
      const found = bytes().toString('latin1').match(RULES[0][1]);
      if (found) wrong.push(`${path}: holds a machine path. Save it again without its notes, for example with exiftool -all= or ffmpeg -map_metadata -1.`);
      continue;
    }
    const old = new Set((before() ?? '').split('\n'));
    text.split('\n').forEach((line, i) => {
      if (old.has(line)) return;
      for (const [what, rule, except] of RULES) {
        if (!except?.test(path) && rule.test(line)) wrong.push(`${path}:${i + 1}: holds ${what}.`);
      }
      if (own.test(line)) wrong.push(`${path}:${i + 1}: holds a private name from this machine.`);
    });
  }
  return wrong;
}
