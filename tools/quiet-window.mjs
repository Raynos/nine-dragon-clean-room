// A few quiet minutes, to time the graphics chip honestly while others are at work.
//
//   node tools/quiet-window.mjs --label "the look at 1920 x 1200 (L2)" --keep nine-dragon-look -- node tools/bench/x.mjs
//   node tools/quiet-window.mjs --list        only shows what it would hold
//
//   --keep <name>     leave this browser session alone, and anything with this in its command
//   --minutes 5       five at most, counted from when it holds the others
//   --notice 60       once the lock is held it says "OPEN IN 60 s", and only then waits that long and holds them
//   --give-up 5       if it has not opened after so many minutes, it lets everybody in and ends with code 75
//
// 1. It is first in line for the timing lock until it opens: running tests end, new ones wait behind it.
// 2. It holds this project's browsers, those its scripts start, test runs, builds, busy Python and city
//    testers where they are (ship/held.mjs). Nothing is ended: they stand still, and go on
//    afterwards. Never held: commits, other projects, the owner's own programs, whatever starts this window,
//    and what a helper's shell started itself: only what hangs below that can stand still.
// 3. It runs the command, and says what was still busy beside it.
//
// They always go on again. A guard of its own lets them go when this ends, is killed, or time is up.
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { held } from './ship/held.mjs';

const args = process.argv.slice(2), split = args.indexOf('--'), flags = split < 0 ? args : args.slice(0, split), command = split < 0 ? [] : args.slice(split + 1);
const flag = (name) => flags.flatMap((word, i) => (word === name ? [flags[i + 1]] : []));
const minutes = Math.min(5, Number(flag('--minutes')[0] ?? 5)), label = flag('--label')[0] ?? 'a quiet window', keep = flag('--keep').filter(Boolean);
const notice = Number(flag('--notice')[0] ?? 0), giveUp = Number(flag('--give-up')[0] ?? 5);
const HOME = resolve(import.meta.dirname, '..'), list = join(tmpdir(), `nine-dragon-held-${process.pid}.json`);
if (!flags.includes('--list') && (!command.length || !(minutes > 0) || !(notice >= 0) || !(giveUp > 0))) {
  console.error('usage: node tools/quiet-window.mjs --label "what (row)" [--keep <browser session>] [--minutes 5] [--notice 60] [--give-up 5] -- <command>');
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

/** For the test: WINDOW_ONLY holds only what has this in its command. */
const look = () => held(processes(), { me: process.pid, uid: process.getuid(), own: sessions(), home: HOME, temp: tmpdir(), keep, only: process.env.WINDOW_ONLY });
const short = (one) => (one.session ? `browser ${one.session}` : one.what.split(/\s+/).slice(0, 4).map((word) => word.split('/').pop()).join(' ').slice(0, 60));
const sum = (some) => (some.reduce((all, one) => all + one.cpu, 0) / 100).toFixed(1);
const names = (some) => [...some.reduce((all, one) => all.set(short(one), (all.get(short(one)) ?? 0) + one.cpu), new Map())].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, cpu]) => `  ${(cpu / 100).toFixed(1)} cores  ${name}`).join('\n');

/** Browsers that a script of nobody's here started: named, and left alone. */
const named = (head, some) => (some.length ? `\n${head}:\n${some.map((one) => `  ${(one.cpu / 100).toFixed(1)} cores  ${short(one)}, process ${one.pid}`).join('\n')}` : '');
const drawing = ({ loose, direct }) => named('Drawing, not held', loose) + named('Busy, not held: a helper\'s shell started it itself, and would take it for finished', direct.filter(({ cpu }) => cpu > 10));

if (flags.includes('--list')) {
  const { hold: some, ...rest } = look();
  console.log(`${some.length} processes, ${sum(some)} cores, would be held:\n${names(some)}${drawing(rest)}`);
  process.exit(0);
}

const GUARD = `const fs=require('fs'),[,file,up,until]=process.argv;
  const alive=()=>{try{process.kill(+up,0);return true}catch{return false}};
  const timer=setInterval(()=>{ if(alive()&&Date.now()<+until) return; clearInterval(timer);
    let pids=[]; try{pids=JSON.parse(fs.readFileSync(file,'utf8'))}catch{}
    for(const pid of pids) try{process.kill(pid,'SIGCONT')}catch{}
    fs.rmSync(file,{force:true}); },200);`;

async function hold() {
  if (notice) { console.log(`OPEN IN ${notice} s`); await new Promise((done) => setTimeout(done, notice * 1000)); }
  const still = new Set(), until = Date.now() + minutes * 60_000;
  writeFileSync(list, '[]');
  spawn(process.execPath, ['-e', GUARD, list, String(process.pid), String(until)], { detached: true, stdio: 'ignore' }).unref();
  const stop = () => {
    const fresh = look().hold.filter(({ pid }) => !still.has(pid));
    for (const { pid } of fresh) still.add(pid);
    // Written down first, so that the guard knows of each before it stands still.
    writeFileSync(list, JSON.stringify([...still]));
    for (const { pid } of fresh) try { process.kill(pid, 'SIGSTOP'); } catch { /* gone already */ }
    return fresh;
  };
  const go = () => { for (const pid of still) try { process.kill(pid, 'SIGCONT'); } catch { /* gone already */ } rmSync(list, { force: true }); };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { go(); process.exit(130); });
  try {
    const first = stop();
    console.log(`Quiet window, ${minutes} minutes at most. Holding ${first.length} processes that used ${sum(first)} cores.`);
    // What starts meanwhile is held too.
    const again = setInterval(stop, 1000);
    await new Promise((done) => setTimeout(done, 3000));
    const beside = () => names(processes().filter(({ pid, cpu }) => cpu > 10 && !still.has(pid) && pid !== process.pid));
    console.log(`Still busy beside it:\n${beside()}${drawing(look())}`);
    const child = spawn(command[0], command.slice(1), { stdio: 'inherit' });
    const late = setTimeout(() => { console.error('Time is up. The others go on.'); child.kill(); }, Math.max(0, until - Date.now()));
    const code = await new Promise((done) => child.on('error', (error) => { console.error(error.message); done(127); }).on('close', (value) => done(value ?? 1)));
    clearTimeout(late); clearInterval(again);
    console.log(`Still busy at the end:\n${beside()}${drawing(look())}`);
    return code;
  } finally { go(); }
}

process.chdir(HOME);
const { first } = await import('./ship/quiet.mjs'), { Busy } = await import('./ship/repo.mjs');
// (its own test holds stand-ins only. It runs inside a test run, which has a share of the lock: it would wait for itself)
try {
  process.exitCode = process.env.WINDOW_ONLY ? await hold() : await first(hold, console.log, `quiet window: ${label}`, giveUp);
} catch (error) {
  if (!(error instanceof Busy)) throw error;
  console.error(`GAVE UP: long jobs were still running after ${giveUp} minutes. Nobody was held, and all go on.`);
  process.exitCode = 75;
}
