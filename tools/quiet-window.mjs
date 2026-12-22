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
//    While those together use more than one core it does not open: it waits for them before it asks for the lock, once more
//    for a minute after its notice, and then gives up with code 75 and names them.
// 3. It runs the command, and says what was still busy beside it.
//
// Afterwards it goes through its list and names, with the owner, whatever ended or still stands.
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

/** Every process: { pid, up, uid, cpu, state, since, what }. A number can be given out anew, so `since` belongs to it. */
function processes() {
  const out = spawnSync('ps', ['-Aww', '-o', 'pid=,ppid=,uid=,pcpu=,state=,lstart=,command='], { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, LC_ALL: 'C' } }).stdout;
  return out.split('\n').flatMap((line) => {
    const match = line.match(/^\s*(\d+)\s+(\d+)\s+(\d+)\s+([\d.]+)\s+(\S+)\s+(\w{3} +\w{3} +\d+ [\d:]{8} \d{4})\s+(.*)$/);
    return match ? [{ pid: Number(match[1]), up: Number(match[2]), uid: Number(match[3]), cpu: Number(match[4]), state: match[5], since: match[6], what: match[7] }] : [];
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
const look = (all = processes()) => held(all, { me: process.pid, uid: process.getuid(), own: sessions(), home: HOME, temp: tmpdir(), keep, only: process.env.WINDOW_ONLY });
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

/** Whose it is: what the helper's shell above it was told to do. */
function owner(one, all) {
  const byPid = new Map(all.map((some) => [some.pid, some]));
  for (let up = byPid.get(one.up), n = 0; up && n < 30; up = byPid.get(up.up), n++) if (/\/shell-snapshots\//.test(up.what)) return up.what.split(/ && eval '?/).pop().replace(/\s+/g, ' ').slice(0, 110);
  return 'nobody\'s shell';
}

/**
 * After the window: is each program it paused still there, and on its way again? One that stood still could not end by itself, so
 * one that is gone when the window closes was ended. `kept`: what was written down of each when it was paused.
 */
const same = (one, all) => all.find((some) => some.pid === one.pid && some.since === one.since && some.what === one.what);
const lost = (kept, all) => kept.filter((one) => !same(one, all));
const say = (head, some) => { if (some.length) console.log(`${head}\n${some.map((one) => `  process ${one.pid}, since ${one.since}: ${one.what.slice(0, 110)}\n    of: ${one.owner}`).join('\n')}`); };

const GUARD = `const fs=require('fs'),[,file,up,until]=process.argv;
  const alive=()=>{try{process.kill(+up,0);return true}catch{return false}};
  const timer=setInterval(()=>{ if(alive()&&Date.now()<+until) return; clearInterval(timer);
    let some=[]; try{some=JSON.parse(fs.readFileSync(file,'utf8'))}catch{}
    for(const one of some) try{process.kill(one.pid,'SIGCONT')}catch{}
    fs.rmSync(file,{force:true}); },200);`;

/** Waits until what cannot be held uses a core at most; false if it still does after so many seconds. */
async function calm(seconds) {
  for (let end = Date.now() + seconds * 1000, told = false; ; told = true) {
    const { direct } = look();
    if (direct.reduce((all, one) => all + one.cpu, 0) <= 100) return true;
    if (Date.now() >= end) { console.error(`GAVE UP: these cannot be held, and use ${sum(direct)} cores together. Nobody was held.${drawing({ loose: [], direct })}`); return false; }
    if (!told) console.log(`Waiting: these cannot be held, and use ${sum(direct)} cores together.${drawing({ loose: [], direct })}`);
    await new Promise((done) => setTimeout(done, 3000));
  }
}

async function hold() {
  if (notice) { console.log(`OPEN IN ${notice} s`); await new Promise((done) => setTimeout(done, notice * 1000)); }
  if (!await calm(60)) return 75;
  const still = new Map(), until = Date.now() + minutes * 60_000;
  writeFileSync(list, '[]');
  spawn(process.execPath, ['-e', GUARD, list, String(process.pid), String(until)], { detached: true, stdio: 'ignore' }).unref();
  const stop = () => {
    const all = processes(), fresh = look(all).hold.filter(({ pid, since }) => still.get(pid)?.since !== since);
    for (const one of fresh) still.set(one.pid, { pid: one.pid, since: one.since, what: one.what, owner: owner(one, all) });
    // Written down first, so that the guard knows of each before it stands still.
    writeFileSync(list, JSON.stringify([...still.values()]));
    for (const { pid } of fresh) try { process.kill(pid, 'SIGSTOP'); } catch { /* gone already */ }
    return fresh;
  };
  const go = () => { for (const pid of still.keys()) try { process.kill(pid, 'SIGCONT'); } catch { /* gone already */ } rmSync(list, { force: true }); };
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
  } finally {
    const kept = [...still.values()], gone = lost(kept, processes());
    go();
    // (a number that has been given out anew is not one of ours any more)
    await new Promise((done) => setTimeout(done, 1500));
    let all = processes(), stands = kept.filter((one) => same(one, all)?.state.startsWith('T'));
    for (const { pid } of stands) try { process.kill(pid, 'SIGCONT'); } catch { /* gone already */ }
    if (stands.length) { await new Promise((done) => setTimeout(done, 1500)); all = processes(); stands = stands.filter((one) => same(one, all)?.state.startsWith('T')); }
    const after = lost(kept, all).filter((one) => !gone.includes(one));
    say(`ENDED WHILE IT STOOD STILL, ${gone.length}. Their owners must start them again:`, gone);
    say(`STILL STANDS, ${stands.length}. It was told twice to go on:`, stands);
    say(`Ended within seconds of going on, ${after.length}. That may be their proper end; their owners should look:`, after);
    console.log(`Of ${kept.length} that were paused, ${kept.length - gone.length - stands.length - after.length} run again.`);
  }
}

process.chdir(HOME);
const asked = Date.now();
if (!await calm(giveUp * 60)) process.exit(75);
const { first } = await import('./ship/quiet.mjs'), { Busy } = await import('./ship/repo.mjs');
// (its own test holds stand-ins only. It runs inside a test run, which has a share of the lock: it would wait for itself)
try {
  process.exitCode = process.env.WINDOW_ONLY ? await hold() : await first(hold, console.log, `quiet window: ${label}`, Math.max(.5, giveUp - (Date.now() - asked) / 60_000));
} catch (error) {
  if (!(error instanceof Busy)) throw error;
  console.error(`GAVE UP: long jobs were still running after ${giveUp} minutes. Nobody was held, and all go on.`);
  process.exitCode = 75;
}
