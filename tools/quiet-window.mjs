// A few quiet minutes, to time the graphics chip honestly while others are at work.
//
//   node tools/quiet-window.mjs --label "the look at 1920 x 1200 (L2)" --keep nine-dragon-look -- node tools/bench/x.mjs
//   node tools/quiet-window.mjs --list        only shows what it would hold
//
//   --keep <name>     leave this browser session alone, and anything with this in its command
//   --minutes 5       five at most
//
// 1. It takes the timing lock, so no new test starts and the running ones end first.
// 2. It holds this project's browsers, test runs, builds and city testers where they are. Nothing is
//    ended: they stand still, and go on afterwards. Never held: commits, other projects, the owner's
//    own programs, and whatever starts this window.
// 3. It runs the command, and says what was still busy beside it.
//
// They always go on again. A guard of its own lets them go when this ends, is killed, or time is up.
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2), split = args.indexOf('--'), flags = split < 0 ? args : args.slice(0, split), command = split < 0 ? [] : args.slice(split + 1);
const flag = (name) => flags.flatMap((word, i) => (word === name ? [flags[i + 1]] : []));
const minutes = Math.min(5, Number(flag('--minutes')[0] ?? 5)), label = flag('--label')[0] ?? 'a quiet window', keep = flag('--keep').filter(Boolean);
const HOME = resolve(import.meta.dirname, '..'), list = join(tmpdir(), `nine-dragon-held-${process.pid}.json`);
if (!flags.includes('--list') && (!command.length || !(minutes > 0))) {
  console.error('usage: node tools/quiet-window.mjs --label "what (row)" [--keep <browser session>] [--minutes 5] -- <command>');
  process.exit(2);
}

/** Every process of this user: { pid, up, cpu, what }. */
function processes() {
  const out = spawnSync('ps', ['-Aww', '-o', 'pid=,ppid=,uid=,pcpu=,command='], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout;
  return out.split('\n').flatMap((line) => {
    const match = line.match(/^\s*(\d+)\s+(\d+)\s+(\d+)\s+([\d.]+)\s+(.*)$/);
    return match ? [{ pid: Number(match[1]), up: Number(match[2]), uid: Number(match[3]), cpu: Number(match[4]), what: match[5] }] : [];
  });
}

/** The browser sessions of this project, by the process that runs each. */
function sessions() {
  const folder = join(homedir(), '.agent-browser');
  try {
    return new Map(readdirSync(folder).filter((name) => /^nine-dragon-.*\.pid$/.test(name)).map((name) => [Number(readFileSync(join(folder, name), 'utf8')), name.slice(0, -4)]));
  } catch { return new Map(); }
}

const HEAVY = [/vitest/, /\/typescript\/|typescript-darwin/, /\bvite(?:\.js)? build/, /tools\/(?:seen|air|green|try|site|open-pages)\.mjs/, /v2-for-real\/big\/tools\//];
/** For the test: hold only what has this in its command. */
const ONLY = process.env.WINDOW_ONLY;
const NEVER = /tools\/ship\.mjs|claude|quiet-window\.mjs|\bcodex\b/;

/** What to hold: the tops found by name, and everything under them. */
function ours() {
  const all = processes(), under = new Map(), byPid = new Map(all.map((one) => [one.pid, one]));
  for (const one of all) under.set(one.up, [...(under.get(one.up) ?? []), one]);
  const tree = (top, found = new Map()) => { found.set(top.pid, top); for (const one of under.get(top.pid) ?? []) if (!found.has(one.pid)) tree(one, found); return found; };
  const leave = new Set(tree({ pid: process.pid }).keys());
  for (let up = byPid.get(process.pid); up; up = byPid.get(up.up)) leave.add(up.pid);
  // A commit is over in seconds and others wait for it, so its type check is not held either.
  for (const one of all) if (/tools\/ship\.mjs/.test(one.what)) for (const pid of tree(one).keys()) leave.add(pid);
  // Helpers are all children of one session. Whatever another project runs is not among them.
  let head = byPid.get(process.pid);
  while (head && !/^(?:\S*\/)?claude(?: |$)/.test(head.what)) head = byPid.get(head.up);
  const family = new Set(head ? tree(head).keys() : []);
  const own = sessions(), found = new Map();
  for (const one of all) {
    if (one.uid !== process.getuid() || leave.has(one.pid)) continue;
    const session = own.get(one.pid);
    if (ONLY ? !one.what.includes(ONLY) : !session && !(HEAVY.some((sign) => sign.test(one.what)) && (family.has(one.pid) || one.what.includes(HOME)))) continue;
    if (keep.includes(session) || keep.some((word) => one.what.includes(word))) continue;
    // The browser of a session stands still, and the small program that talks to it goes on.
    for (const part of session ? (under.get(one.pid) ?? []).flatMap((top) => [...tree(top).values()]) : tree(one).values()) {
      if (!leave.has(part.pid) && !NEVER.test(part.what)) found.set(part.pid, { ...part, session });
    }
  }
  return [...found.values()];
}
const short = (one) => (one.session ? `browser ${one.session}` : one.what.split(/\s+/).slice(0, 4).map((word) => word.split('/').pop()).join(' ').slice(0, 60));
const sum = (some) => (some.reduce((all, one) => all + one.cpu, 0) / 100).toFixed(1);
const names = (some) => [...some.reduce((all, one) => all.set(short(one), (all.get(short(one)) ?? 0) + one.cpu), new Map())].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, cpu]) => `  ${(cpu / 100).toFixed(1)} cores  ${name}`).join('\n');

if (flags.includes('--list')) {
  const some = ours();
  console.log(`${some.length} processes, ${sum(some)} cores, would be held:\n${names(some)}`);
  process.exit(0);
}

const GUARD = `const fs=require('fs'),[,file,up,until]=process.argv;
  const alive=()=>{try{process.kill(+up,0);return true}catch{return false}};
  const timer=setInterval(()=>{ if(alive()&&Date.now()<+until) return; clearInterval(timer);
    let pids=[]; try{pids=JSON.parse(fs.readFileSync(file,'utf8'))}catch{}
    for(const pid of pids) try{process.kill(pid,'SIGCONT')}catch{}
    fs.rmSync(file,{force:true}); },200);`;

async function hold() {
  const held = new Set(), until = Date.now() + minutes * 60_000;
  writeFileSync(list, '[]');
  spawn(process.execPath, ['-e', GUARD, list, String(process.pid), String(until)], { detached: true, stdio: 'ignore' }).unref();
  const stop = () => {
    const fresh = ours().filter(({ pid }) => !held.has(pid));
    for (const { pid } of fresh) held.add(pid);
    // Written down first, so that the guard knows of each before it stands still.
    writeFileSync(list, JSON.stringify([...held]));
    for (const { pid } of fresh) try { process.kill(pid, 'SIGSTOP'); } catch { /* gone already */ }
    return fresh;
  };
  const go = () => { for (const pid of held) try { process.kill(pid, 'SIGCONT'); } catch { /* gone already */ } rmSync(list, { force: true }); };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { go(); process.exit(130); });
  try {
    const first = stop();
    console.log(`Quiet window, ${minutes} minutes at most. Holding ${first.length} processes that used ${sum(first)} cores.`);
    // What starts meanwhile is held too.
    const again = setInterval(stop, 1000);
    await new Promise((done) => setTimeout(done, 3000));
    const beside = () => names(processes().filter(({ pid, cpu }) => cpu > 10 && !held.has(pid) && pid !== process.pid));
    console.log(`Still busy beside it:\n${beside()}`);
    const child = spawn(command[0], command.slice(1), { stdio: 'inherit' });
    const late = setTimeout(() => { console.error('Time is up. The others go on.'); child.kill(); }, Math.max(0, until - Date.now()));
    const code = await new Promise((done) => child.on('error', (error) => { console.error(error.message); done(127); }).on('close', (value) => done(value ?? 1)));
    clearTimeout(late); clearInterval(again);
    console.log(`Still busy at the end:\n${beside()}`);
    return code;
  } finally { go(); }
}

process.chdir(HOME);
const { alone } = await import('./ship/quiet.mjs');
process.exitCode = await alone(hold, console.log, `quiet window: ${label}`, 240);
