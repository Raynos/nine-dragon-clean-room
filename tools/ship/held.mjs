// What a quiet window holds (tools/quiet-window.mjs), worked out from a list of processes. It touches none of them.
const HEAVY = [/vitest/, /\/typescript\/|typescript-darwin/, /\bvite(?:\.js)? build/, /tools\/(?:seen|air|green|try|site|open-pages)\.mjs/, /v2-for-real\/big\/tools\//];
/** The helpers themselves, their shells, a commit on its way, and the line itself (one of its programs standing still with its lock stops everybody's; the run it started stands still all the same). A scratch folder may have such a name in its path: that is no reason. */
const NEVER = /tools\/ship\.mjs|\broom\.py\b|quiet-window\.mjs|\/shell-snapshots\/|^(?!\/private\/tmp|\/tmp)\S*(?:claude|codex)|^\S*node \S*\/(?:claude|codex)(?:\/|\.js| |$)/;
const BROWSER = /chrom|firefox|webkit|playwright|msedge/i, PYTHON = /^\S*python[\d.]*(?: |$)/i, SCRIPT = /^\S*(?:node|python[\d.]*)(?: |$)/i;

const CLAUDE = /^(?:\S*\/)?claude(?: |$)/;

/** A browser that a script started for itself: nobody looks at it, or its profile lies in a temp folder. An ordinary browser is neither. */
export function thrownAway(what, temp) {
  // (the program itself, not what it is told: a script may have a browser's name among its words)
  if (SCRIPT.test(what) || !BROWSER.test(what.split(/ --?\w/)[0])) return false;
  const profile = what.match(/--user-data-dir=(\S+)/)?.[1] ?? '';
  return /\s--headless\b/.test(what) || [temp, `/private${temp}`, '/tmp/', '/private/tmp/'].some((at) => profile.startsWith(at));
}

/**
 * `all`: every process, { pid, up, uid, cpu, what }. `me`: the window itself. `own`: browser sessions of this project, by process.
 * Gives `hold`; and two lists that are only named: `loose`, browsers of scripts that are nobody's here, and `direct`, what would
 * be held if a helper's shell had not started it itself. Such a shell has job control: it takes a program that stands still for
 * one that has finished (code 145) and goes away, and the program is ended with it. Whatever hangs deeper can stand still.
 */
export function held(all, { me, uid, own = new Map(), home, temp, keep = [], only }) {
  const under = new Map(), byPid = new Map(all.map((one) => [one.pid, one]));
  for (const one of all) under.set(one.up, [...(under.get(one.up) ?? []), one]);
  const tree = (top, found = new Map()) => { found.set(top.pid, top); for (const one of under.get(top.pid) ?? []) if (!found.has(one.pid)) tree(one, found); return found; };
  const leave = new Set(tree({ pid: me }).keys());
  for (let up = byPid.get(me); up; up = byPid.get(up.up)) leave.add(up.pid);
  // A commit is over in seconds and others wait for it, so its type check is not held either.
  for (const one of all) if (/tools\/ship\.mjs/.test(one.what)) for (const pid of tree(one).keys()) leave.add(pid);
  // Helpers are all children of one session. Whatever another project runs is not among them.
  let head = byPid.get(me);
  while (head && !CLAUDE.test(head.what)) head = byPid.get(head.up);
  const family = new Set(head ? tree(head).keys() : []), found = new Map(), loose = new Map();
  const direct = new Map(), goes = new Map(), byShell = (one) => { const up = byPid.get(one.up); return !!up && (/\/shell-snapshots\//.test(up.what) || CLAUDE.test(up.what)); };
  const kept = (one) => keep.includes(own.get(one.pid)) || keep.some((word) => one.what.includes(word));
  const sessions = new Set([...own.keys()].flatMap((pid) => (byPid.has(pid) ? [...tree(byPid.get(pid)).keys()] : [])));
  // Whatever cannot stand still would give up on its browser if that did: both go on, and all that the browser starts.
  for (const one of all) if (byShell(byPid.get(one.up) ?? {}) && !own.has(one.pid) && thrownAway(one.what, temp)) for (const pid of tree(one).keys()) goes.set(pid, byPid.get(one.up));
  for (const one of all) {
    if (one.uid !== uid || leave.has(one.pid)) continue;
    const session = own.get(one.pid), near = family.has(one.pid), away = !session && !sessions.has(one.pid) && thrownAway(one.what, temp);
    if (away && !near && !only) {
      if (!/ --type=/.test(one.what)) loose.set(one.pid, { ...one, cpu: [...tree(one).values()].reduce((sum, part) => sum + part.cpu, 0) });
      continue;
    }
    const heavy = (HEAVY.some((sign) => sign.test(one.what)) && (near || one.what.includes(home)))
      // (a small server of a helper's may be Python too; that one is idle)
      || (near && (away || (PYTHON.test(one.what) && one.cpu > 20)));
    if (only ? !one.what.includes(only) : !session && !heavy) continue;
    // A script that started its own browser stands still with it, or it would give up waiting for it.
    const up = byPid.get(one.up), driver = away && up && SCRIPT.test(up.what) && !leave.has(up.pid) ? [up] : [];
    if ([one, ...driver].some(kept)) continue;
    if (goes.has(one.pid)) { const by = goes.get(one.pid); if (!kept(by)) direct.set(by.pid, { ...by, cpu: [...tree(by).values()].reduce((sum, part) => sum + part.cpu, 0) }); continue; }
    // The browser of a session stands still, and the small program that talks to it goes on.
    for (const part of [...driver, ...(session ? (under.get(one.pid) ?? []).flatMap((top) => [...tree(top).values()]) : tree(one).values())]) {
      if (leave.has(part.pid) || NEVER.test(part.what)) continue;
      if (byShell(part)) { if (!direct.has(part.pid)) direct.set(part.pid, part); } else found.set(part.pid, { ...part, session });
    }
  }
  // (such a browser's parts are found on their own as well, and half a browser standing still is worse than either)
  for (const pid of goes.keys()) found.delete(pid);
  return { hold: [...found.values()], loose: [...loose.values()], direct: [...direct.values()] };
}
