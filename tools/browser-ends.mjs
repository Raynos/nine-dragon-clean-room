// A browser that a tool started goes when the tool goes, even if that was killed hard (kill -9: it can't clear up any more). On 24 December 2026 one stayed for 90 minutes and drew
// the city for nobody, on three cores, while others measured. Playwright's browsers end by themselves (tried the same day: 2 s); this is for those that are started with `spawn`.
import { spawn, spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// (a number may belong to somebody else by then: only what still has our folder in its command is ended)
const WATCH = `is() { ps -o command= -p "$2" 2>/dev/null | grep -qF -- "--user-data-dir=$3"; }
while kill -0 "$1" 2>/dev/null && kill -0 "$2" 2>/dev/null; do sleep 2; done
kill -0 "$1" 2>/dev/null && exit 0
is "$@" && kill "$2"; sleep 2; is "$@" && kill -9 "$2"
[ "$4" = away ] && rm -rf "$3"
exit 0`;
/** Looks every 2 s whether this tool still lives. `dir`: the browser's folder, `away`: it is a thrown-away one and goes too */
export function endsWithMe(browser, dir, { away = false, tool = process.pid } = {}) {
  spawn('/bin/sh', ['-c', WATCH, 'browser-ends', tool, browser.pid, dir, away ? 'away' : 'stays'], { detached: true, stdio: 'ignore' }).unref();
}

/** the thrown-away folders of our own tools, and only those */ const OURS = /--user-data-dir=(\S*\/nd-(?:bench|crowd)-\w+)(?=\s|$)/;
/** Out of a list of `ps -axo pid=,ppid=,command=`: browsers of ours whose tool is dead (whoever loses his parent belongs to process 1) */
export const leftOver = (list) => list.split('\n').flatMap((line) => { const [, pid, parent, command] = line.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/) ?? [], dir = command?.match(OURS)?.[1]; return dir && parent === '1' && !/\s--type=/.test(command) && !command.includes('browser-ends') ? [{ pid: Number(pid), dir }] : []; });
/** At the start of a measurement: whatever such a one still draws would be in every number */
export function clearsUp() {
  for (const { pid, dir } of leftOver(spawnSync('ps', ['-axo', 'pid=,ppid=,command='], { encoding: 'utf8', maxBuffer: 1e8 }).stdout ?? '')) {
    try { process.kill(pid, 'SIGKILL'); } catch { continue; } console.log(`ended a browser that was left over: ${pid}`); if (dir.startsWith(join(tmpdir(), 'nd-'))) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
