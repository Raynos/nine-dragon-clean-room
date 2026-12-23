#!/usr/bin/env python3
"""One line for all heavy runs on this Mac, so that together they fit into its memory.

    room.py take --pid N --gb 4 --kind strength --what "arch, all parts"    waits, and ends when N may start
    room.py less --pid N --gb 2    N, which waits or is in, needs only so much: it keeps its place
    room.py end --pid N --what W   ends your own program N and all below it, if W stands in its command. Never use pkill.
    room.py drop --pid N          gives N's place back. It also goes when N ends
    room.py run --gb 4 --kind strength [--what W] -- COMMAND    waits, then runs it
    room.py list                  who is in, who waits, and what fits
    room.py peaks [--what W]      the most that finished runs held (looked at every 8 s), what they asked for, and what to ask for
    room.py first --pid N --what "reason"    N goes before everybody else. Only the lead rows' helper uses this, and only on
                                  the coordinator's word. Each use is written down, with the reason, and list shows it

Order, whoever came first within each: whole (the whole city), strength, pages (films too), types (type checks and tests).
Whoever has waited 20 minutes (a strength run 25) is next, whatever its name says: only those put first by hand and the lead's names stand before it.
Whoever has waited ten minutes goes before all but the whole city and those with a mark (below), by arrival. After every two others one of the types gets a turn,
the smallest first (three at once
while 30 wait and 6 GB are really free), unless somebody has waited 25 minutes or the whole city waits. The checker's oldest run (its
name begins "the checker" or "tests: checker", 3 GB at most) stands before all but those put first by hand, one at a time. A test of under two
minutes that has waited 20 stands next. Before the checker the join
of the next city (its name is "join"). Before it whatever has "L16 M1" in its name (mission 1), behind it "L16 M2" to
"L16 M6" (the other missions) and "L16 city page" (the grey city for the owner), then other runs with "L16" (levels 1 to 6); L16='L16 M1' or L16=1 in front of a command writes that there.
Among the missions 2 to 6 pages and tests go first, with the New Tower's core and the Red Door, then heads, then all other strength runs.
Pages go turn and turn about: after each one of mission 1 the oldest of the missions 2 to 6 (one per mission at a time), and never more than
two of mission 1 at once, but for those put first by hand. Beside a whole city that asked for 15 GB or more none of them goes in,
except by the small door.
Small checks (types and tests of 2 GB and 3 minutes at most) also have a lane of their own: two at a time go in as soon as they fit, without waiting for
the runs ahead, mission 1 first, then missions 2 to 6, then the rest. Not beside a whole city, nor while one waits. When a type check of the whole project
(tsc --noEmit) goes in, all others that wait to do the same in the same folder take its answer.
Otherwise only the first in line may go in. When it has not fitted for 3 minutes, those behind it that fit may pass, until it has stood
first for 15; then nobody passes any more and it goes in, at the latest when all others are out. Nobody ever passes the whole city.
Who ends while waiting and starts again within ten minutes under the same name keeps the time already waited.
It fits when the Mac's memory, less the system, less every program outside the line, less what those in it hold or asked
for (the larger), leaves the GB it asks for. Of what lies in the swap file half
counts as free, except above 8 GB of it and while the whole city runs. While memory is being moved there, and half a minute after,
nobody new gets in. Under 60 GB of free disk nobody gets in: memory that does not fit goes there.
The small door: while the whole city runs, or waits for others than small runs to end, a run that says --small and asks for 1.5 GB at most (strength or tests, never a
page, a film or a full type check) may go past the line, two at a time, if the Mac physically has 8 GB free and nothing has
been moved to the swap file for five seconds. mini-run.sh ends such a run above 2 GB.
While a run is in, it is watched: when it holds more than twice what it asked for, it is told so in its own output. Above
three times (never under 4 GB), or above 20 GB if it did not ask for more, it is stopped, also with a line in its own output.
A page run is ended after three minutes, with a line in its own output, and three are in at most: a fourth waits while
others go past it. The stills for everybody (tools/stills.mjs, one browser that stays open) stand beside them and before all others.
Nothing else is ever ended or paused here. A run inside a place (ROOM_PLACE) does not queue again.
mini-run.sh and tools/ship/quiet.mjs use this. Commits do not: they are over in seconds.
"""
import argparse, fcntl, json, os, re, select, shutil, signal, subprocess, sys, tempfile, time

KINDS = ['whole', 'strength', 'pages', 'types']
LARGE = 15                              # GB from which on a run of the whole city keeps tests out beside it
FULL = 8                                # GB in the swap file above which none of it counts as free
LEAST, SPARE = 60, 4                    # GB of free disk below which nobody gets in; GB of memory always left over
PATIENT = 10 * 60                       # s after which a waiter goes before all but the whole city, or tests would never get on
LONG = float(os.environ.get('ROOM_LONG', 25 * 60))       # s after which a waiter also goes before the tests' turn
LATE = float(os.environ.get('ROOM_LATE', 20 * 60))       # s after which a run is next whatever its name says, behind only those put first by hand (the lead, 22 December 18:43); a heavy one after a quarter more
TURN = 1e5                              # 'came' of the one whose turn it is: after those put first by hand, before all others
PASS = float(os.environ.get('ROOM_PASS', 3 * 60))        # s the first in line has not fitted, after which others may pass it
ALONE = float(os.environ.get('ROOM_ALONE', 15 * 60))     # s after which the first in line goes in though it does not fit, if nobody
                                        # holds a place; but not beside the whole city's run with under 4 GB of memory free


def folder():
    try: temp = os.confstr(65537)       # the user's own temporary folder, whatever TMPDIR says
    except (ValueError, OSError): temp = tempfile.gettempdir()
    path = os.environ.get('ROOM_DIR') or os.path.join(temp or tempfile.gettempdir(), 'nine-dragon-room')
    os.makedirs(path, exist_ok=True)
    return path


FRESH, OLD = 4, 15                      # s: a waiter looks anew before it takes the lock when the last look is older than FRESH; with the lock held one up to OLD will do


def looked(name, make, old=OLD):
    """What make() says of the system, asked once for all who wait and kept in the line's folder. On 22 December each of 41 waiters asked for itself with the
    lock held, 1 to 3 s each at load 60: a round took 60 to 100 s, and a free place stood empty for as long."""
    path = os.path.join(folder(), f'look-{name}.txt')
    try:
        if 0 <= time.time() - os.path.getmtime(path) < old:
            with open(path) as f: return json.load(f)
    except (OSError, ValueError): pass
    is_ = make()
    with open(f'{path}.{os.getpid()}', 'w') as f: json.dump(is_, f)
    os.replace(f'{path}.{os.getpid()}', path); return is_


def words(*command): return subprocess.run(command, capture_output=True, text=True, errors='replace').stdout


LOOKS = {'commands': lambda: [l for l in words('/bin/ps', '-axo', 'command=').splitlines() if 'causes.py' in l], 'vm': lambda: words('/usr/bin/vm_stat'), 'swap': lambda: words('/usr/sbin/sysctl', '-n', 'vm.swapusage'),
         'level': lambda: words('/usr/sbin/sysctl', '-n', 'kern.memorystatus_level'), 'browsers': lambda: {str(k): v for k, v in started().items()}}


def look(name): return looked(name, LOOKS[name])


def look_round(at):
    """Before the lock: one of those who wait looks at everything, if the last look is getting old; the others go on with that."""
    with open(os.path.join(at, 'look.lock'), 'a') as f:
        try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError: return
        lately(at, FRESH)
        for name in LOOKS: looked(name, LOOKS[name], FRESH)


def programs():
    out = {}
    for _ in range(5):                                                                     # (on a very busy Mac ps may fail or miss some: it must at least know this one)
        for line in subprocess.run(['/bin/ps', '-axo', 'pid=,ppid=,lstart='], capture_output=True, text=True).stdout.splitlines():
            pid, up, since = line.split(None, 2); out[int(pid)] = (int(up), since.strip())
        if os.getpid() in out: break
        time.sleep(.3)
    return out


def lately(at, old=OLD):
    """programs(), at most `old` s old and asked once for all who look: each asked for itself with the lock held, and 15 waiters made that 6 to 17 s for
    the last. Good for looking only, never for ending anything."""
    path = os.path.join(at, 'programs.txt')
    try:
        if 0 <= time.time() - os.path.getmtime(path) < old:
            with open(path) as f: ps = {int(k): (v[0], v[1]) for k, v in json.load(f).items()}
            if os.getpid() in ps: return ps
    except (OSError, ValueError): pass
    ps = programs()
    with open(f'{path}.{os.getpid()}', 'w') as f: json.dump(ps, f)
    os.replace(f'{path}.{os.getpid()}', path); return ps


def there(ps, pid, born=None):
    """is it still running? Only if the system itself knows no such number is one gone that ps did not name"""
    if pid in ps: return born is None or ps[pid][1] == born
    try: os.kill(pid, 0); return True
    except PermissionError: return True
    except OSError: return False


def footprints():
    """GB of every program, squeezed and moved to disk included. From top: it alone may read the virtual machine and the system.
    At most 3 s old and asked once for all who look: a look costs a third of a core for two seconds."""
    out, path = {}, os.path.join(folder(), 'memory.txt')
    try:
        if 0 <= time.time() - os.path.getmtime(path) < 3:
            with open(path) as f: return {int(k): v for k, v in json.load(f).items()}
    except (OSError, ValueError): pass
    for line in subprocess.run(['/usr/bin/top', '-l', '1', '-stats', 'pid,mem'], capture_output=True, text=True).stdout.splitlines():
        m = re.match(r'^\s*(\d+)\*?\s+([\d.]+)([BKMGT])[+-]?\s*$', line)
        if m: out[int(m[1])] = float(m[2]) * 1024.0 ** ('BKMGT'.index(m[3]) - 3)
    if sum(out.values()) < 1: raise RuntimeError('top gave no memory')
    with open(f'{path}.{os.getpid()}', 'w') as f: json.dump(out, f)
    os.replace(f'{path}.{os.getpid()}', path); return out


def city_runs():
    """is a run on the whole city going, in the line or past it? (with parts= it is a piece of the city)"""
    if 'ROOM_CITY' in os.environ: return os.environ['ROOM_CITY'] == '1'                    # (for the test)
    return any(re.match(r'^\S*python\S* (?:-\S+ )*\S*causes\.py(?!.*\sparts=(?!all\b))', line, re.I) for line in look('commands'))


PAGES = int(os.environ.get('ROOM_PAGES', 4))            # page runs in at once, beside the stills for everybody: more only crawl (22 December: load 46 on 18 cores with five)
LIMIT = float(os.environ.get('ROOM_LIMIT', 180))        # s after which a page run is ended; the stills for everybody stay


STEADY = 120                            # s without a page moved to the swap file, after which the Mac's own count of free memory holds
CROWD, AT_ONCE, ROOMY = int(os.environ.get('ROOM_CROWD', 30)), 3, 6        # from so many waiting on, this many tests get their turn together, if so many GB are really free


def physical():
    """(GB of memory that can be had at once: unused, and two thirds of the pages that only mirror files; pages moved to the swap file since the Mac started)"""
    text = look('vm')
    page, get = int(text.split('page size of ')[1].split()[0]), lambda name: next(int(l.split()[-1].rstrip('.')) for l in text.splitlines() if l.startswith(name))
    return float(os.environ.get('ROOM_FREE') or (get('Pages free') + get('Pages speculative') + get('File-backed pages') * 2 / 3) * page / 2**30), get('Swapouts')


def swapped():
    if 'ROOM_SWAP' in os.environ: return float(os.environ['ROOM_SWAP'])                    # (for the test)
    return float(re.search(r'used = ([\d.]+)M', look('swap'))[1]) / 1024


def browsers(): return {int(k): tuple(v) for k, v in look('browsers').items()}


def started():
    """{agent-browser's program: (the place it was started in, or 0; its session)}. It leaves its starter, but keeps what ROOM_PLACE said."""
    home, out = os.path.expanduser('~/.agent-browser'), {}
    try: pids = {open(os.path.join(home, f)).read().strip(): f[:-4] for f in os.listdir(home) if f.endswith('.pid')}
    except OSError: return out
    pids = {p: session for p, session in pids.items() if p.isdigit()}
    if not pids: return out
    for line in subprocess.run(['/bin/ps', '-E', '-ww', '-o', 'pid=,command=', '-p', ','.join(pids)], capture_output=True, text=True, errors='replace').stdout.splitlines():
        place = re.search(r' ROOM_PLACE=(\d+)(?: |$)', line)
        if 'agent-browser' in line: out[int(line.split()[0])] = (int(place[1]) if place else 0, pids[line.split()[0]])   # (an old number may be somebody else's by now)
    return out


def leavers(at, some, take=None):
    """Who waited at the last look and is gone now without having got in? Kept for ten minutes, by name, with the time it had come.
    `take`: a name that starts again; gives back that time, once. In files of its own: waiters of an older room.py clear entries too."""
    path = os.path.join(at, 'left.txt'); now = time.time()
    try:
        with open(path) as f: waited, gone = json.load(f)
    except (OSError, ValueError): waited, gone = {}, []
    here = {str(o['pid']) for o in some}
    gone = [g for g in gone if now - g[2] < 600] + [[what, came, now] for pid, (what, came) in waited.items() if pid not in here]
    found = min((g for g in gone if g[0] == take), key=lambda g: g[1], default=None)
    if found: gone.remove(found)
    with open(path + '.new', 'w') as f: json.dump([{str(o['pid']): [o['what'], o.get('began', o['came'])] for o in some if o['state'] == 'waits'}, gone], f)
    os.replace(path + '.new', path)
    return found[1] if found else None


def entries(at, ps):
    """all places and waiters; those of programs that are gone are cleared"""
    found = []
    for name in sorted(os.listdir(at)):
        if not re.fullmatch(r'\d+\.json', name): continue
        path = os.path.join(at, name)
        try:
            with open(path) as f: one = json.load(f)
        except (OSError, ValueError): continue
        if not there(ps, one['pid'], one['born']) or (one['state'] == 'waits' and not there(ps, one['by'])):
            try: os.remove(path)
            except OSError: pass
        else: found.append(one)
    return found


def moving(at):
    """is memory being moved to the swap file, or was it in the last half minute? Call it with the lock held."""
    path, now = os.path.join(at, 'swapouts.txt'), int(os.environ.get('ROOM_MOVED') or physical()[1])
    try:
        with open(path) as f: count, since = json.load(f)
    except (OSError, ValueError): count, since = now, 0
    if now > count: since = time.time()
    with open(path + '.new', 'w') as f: json.dump([now, since], f)
    os.replace(path + '.new', path)
    return time.time() - since < 30


def steady():
    """has nothing been moved to the swap file for two minutes?"""
    try:
        with open(os.path.join(folder(), 'swapouts.txt')) as f: count, since = json.load(f)
    except (OSError, ValueError): return False
    return time.time() - since > STEADY and physical()[1] <= count


def named(one): return bool(one.get('first')) and not one.get('turn')                       # put first by hand


def of(one): return one.get('was', one['kind'])


def city_now(at):
    """city_runs(), asked once in five seconds for all who wait. Call it with the lock held."""
    if 'ROOM_CITY' in os.environ: return city_runs()
    path = os.path.join(at, 'city.txt')
    try:
        if 0 <= time.time() - os.path.getmtime(path) < 5: return open(path).read() == '1'
    except OSError: pass
    now = city_runs()
    with open(path, 'w') as f: f.write('1' if now else '0')
    return now


def marked(one):
    """what the lead's day needs, by its name: 'L16 M1' (mission 1) goes before all, behind the join 'L16 M2' to 'L16 M6' and 'L16 city page', then 'L16' (levels 1 to 6).
    L16='L16 M1' or L16=1 in front of a command writes it there. The rows L16a, L16b ... are the faces' and mean nothing here."""
    if of(one) == 'pages' and re.search(r'\bZONE\b|\b[Oo]pen zone\b|\b[Dd]istrict\b|\([OD]\d+\)', one['what']): return 'zone'     # the open zone in the main game, before the missions (the owner, 22 December 15:38)
    if zonework(one): return 'zonework'
    if of(one) == 'strength' and not joins(one) and joining() and re.search(r'\bjoin\b', one['what']): return 'join' if '16:30' in one['what'] or 'ROOM_LATER' in os.environ else 'joinlater'     # what the join of 22 December needs, right after the zone's pages (the lead, 16:02)
    return ('m1' if re.search(r'\bL16 M1\b', one['what']) else 'm2-6' if re.search(r'\bL16 (M[2-6]|city page)\b', one['what']) else 'l16' if re.search(r'\bL16\b', one['what']) else None) if of(one) != 'whole' else None


def zonework(one):
    """heavy work for the open zone (heads of its people): goes in at any hour, one at a time, by arrival among the zone's pages: behind them it never came in (the lead, 16:15)"""
    return of(one) == 'strength' and re.search(r'\bZONE\b|\b[Oo]pen zone\b', one['what']) is not None


def joining():
    """is the join of 22 December still to come? Until then strength runs go in only for it or for the zone. Afterwards the word join means nothing more"""
    return (os.environ.get('ROOM_LATER') or ('1' if '2026-12-22 15:00' <= time.strftime('%F %H:%M') < '2026-12-22 17:00' else '0')) == '1'


def joins(one): return one['what'] == 'join' and of(one) == 'strength'                    # the join of the next city (tools/join)


def checks(one): return of(one) == 'types' and one['gb'] <= 3 and re.match(r'(the |tests: )checker\b', one['what']) is not None


SHORT = float(os.environ.get('ROOM_SHORT', 20 * 60))    # s after which a test of under two minutes goes before every longer run


def brief(at, one):
    """A test of under two minutes: its name says no more, and when one of that name ran before it took no longer."""
    said = re.search(r'(\d+) min', one['what'])
    if of(one) != 'types' or (said and int(said[1]) >= 2): return False
    try:
        with open(os.path.join(at, 'peaks.log')) as f: took = [o['s'] for o in map(json.loads, f) if o['what'] == one['what']]
    except (OSError, ValueError, KeyError): took = []
    return not took or took[-1] < 120


MARKS = {'zone': (-4.5, 'the open zone'), 'join': (-4.3, 'needed for the join of 16:30'), 'zonework': (-4.5, 'the open zone, one heavy run at a time'), 'joinlater': (-3.9, 'for the join'), 'm1': (-3, 'mission 1'), 'm2-6': (-.9, 'missions 2 to 6, city page'), 'l16': (-.5, 'levels 1 to 6')}      # where they stand beside the join (-1) and the checker (0), and what list says


def ones(one): return of(one) == 'pages' and marked(one) == 'm1'


def two(some):
    """are two pages of mission 1 in? Then the next of them waits, and all others go past it"""
    return sum(1 for o in some if o['state'] == 'in' and ones(o)) >= 2


def warm(one):
    """the one browser that stays open and takes everybody's stills (tools/stills.mjs)"""
    return of(one) == 'pages' and one['what'] == 'stills for everybody, kept open'


def later(one, some):
    """does a strength run have to stand by? A second heavy run for the zone, and before the join whatever is not for it"""
    if zonework(one): return any(zonework(o) and o['state'] == 'in' for o in some)
    return of(one) == 'strength' and joining() and not re.search(r'\bjoin\b', one['what'])


def still(at=None):
    """The lead's word that nobody new goes in: `still.txt` in the line's folder says until when, and which new file ends it sooner. Tests of a minute and type checks
    go on, the stills with one browser. {"why": ..., "since": s, "until": s, "file": path}"""
    try:
        with open(os.path.join(at or folder(), 'still.txt')) as f: is_ = json.load(f)
        if not is_['since'] <= time.time() < is_['until']: return ''
        try: return '' if is_.get('file') and os.path.getmtime(is_['file']) > is_['since'] else is_['why']
        except OSError: return is_['why']
    except (OSError, ValueError, KeyError, TypeError): return ''


def drawing(some):
    """is the join's draw of the city in, for which six districts wait? Until it is done two page runs at a time (three from 16:55, if it takes that long) and no heavy run but the join's own go in,
    so that its one thread gets more of the cores (the lead, 16:28). Whatever runs already goes on"""
    return any(o['state'] == 'in' and of(o) == 'strength' and o['what'].startswith('join of 16:30: the city') for o in some)


def front(at=None):
    """The lead's names, in their order, whose runs go before all others as soon as they ask, every part of them: `front.txt` in the line's folder,
    {"until": s, "names": [...], "measured": [those of them beside which no fifth page run begins]}"""
    try:
        with open(os.path.join(at or folder(), 'front.txt')) as f: is_ = json.load(f)
        return (is_['names'], is_.get('measured', [])) if time.time() < is_['until'] else ([], [])
    except (OSError, ValueError, KeyError): return [], []


WHOSE = ''                              # the helper this run belongs to: the folder it works in


def whose(command):
    """the helper's folder, as the command or the place it is started in names it; '' when neither does"""
    found = re.search(r'/scratchpad/([\w.-]+)/', ' '.join(command) + ' ' + os.getcwd() + '/'); return found[1] if found else ''


def too_many(some, one):
    """The lead, 22 December 17:52: nobody has more than two page runs waiting, the checker three. Whoever wants another puts it into one of those."""
    if of(one) != 'pages' or warm(one) or not one.get('whose') or any(name in one['what'] for name in front()[0]): return ''
    most_, his = 3 if one['whose'] == 'checker' else 2, [o['what'] for o in some if o['state'] == 'waits' and of(o) == 'pages' and o.get('whose') == one['whose']]
    return '' if len(his) < most_ else f"Not taken into the line: {len(his)} page runs of yours ({one['whose']}) wait already, and nobody has more than {most_} waiting. Put this into one of them, or end one: {'; '.join(his)}"


def fewer(at=None):
    """The lead's word for a while: no more than so many page runs at once, so that the stills have the memory for a third browser. `pages.txt` in the line's folder,
    {"most": 3, "until": s, "why": ...}; it ends by itself"""
    try:
        with open(os.path.join(at or folder(), 'pages.txt')) as f: is_ = json.load(f)
        return max(1, int(is_['most'])) if time.time() < is_['until'] else None
    except (OSError, ValueError, KeyError, TypeError): return None


def rush(some, at=None):
    """Do the walks come before the pictures? While three or more runs with "the opening walk" or "ZONE checker:" in their names, or a name of front.txt, wait, and always until the hour in `rush.txt`
    ({"until": s}): then up to four page runs, and two browsers for the stills instead of four (the lead, 23 December 00:20). It turns back by itself"""
    names = ['the opening walk', 'ZONE checker:', *front(at)[0]]
    if sum(1 for o in some if o['state'] == 'waits' and of(o) == 'pages' and not warm(o) and any(name in o['what'] for name in names)) >= 3: return True
    try:
        with open(os.path.join(at or folder(), 'rush.txt')) as f: return time.time() < json.load(f)['until']
    except (OSError, ValueError, KeyError, TypeError): return False


STARVED = float(os.environ.get('ROOM_STARVED', 180))      # s after which the first page run gets a stills browser's memory, if none is in


def for_stills(at, some):
    """how many browsers the stills may have, for tools/stills.mjs, which reads it while it is fresh; and 1 if one is to end at once: no page run is in, and the first has
    waited over three minutes (the lead, 23 December 00:38: thirty walks waited and none was in)"""
    walks = [o for o in some if of(o) == 'pages' and not warm(o)]
    starve = not any(o['state'] == 'in' for o in walks) and any(o['state'] == 'waits' and time.time() - o.get('began', o['came']) > STARVED for o in walks)
    path, now = os.path.join(at, 'browsers.txt'), [1 if starve else 2 if rush(some, at) else 4, int(starve)]
    try:
        with open(path) as f: when, *was = json.load(f)
        if was == now and time.time() - when < 4: return
    except (OSError, ValueError, TypeError): pass
    with open(f'{path}.{os.getpid()}', 'w') as f: json.dump([time.time(), *now], f)
    os.replace(f'{path}.{os.getpid()}', path)


def tight():
    """is less than 45 % of the memory free, by the Mac itself? Then one page run less (the lead, 23 December 00:20)"""
    level = os.environ.get('ROOM_LEVEL') or ('ROOM_OTHERS' not in os.environ and re.sub(r'\D', '', look('level'))); return bool(level) and float(level) < 45


def places(some=()): return max(1, usual(some) - tight())


def usual(some):
    """page runs in at once: PAGES (or what the lead's word allows for a while), and one more while the Mac has little to do (load under ROOM_CALM, 45; the lead, 22 December 17:08), but not beside one whose frame times count"""
    if rush(some): return min(PAGES, 4)
    few = fewer()
    if few: return min(PAGES, few)
    if any(name in o['what'] for name in front()[1] for o in some): return PAGES
    calm = float(os.environ.get('ROOM_CALM', 0 if 'ROOM_PAGES' in os.environ else 45)); return PAGES + (os.getloadavg()[0] < calm)


def shut(some):
    """says of a waiter whether it has to stand by, and others go past it: a third page of mission 1, or a page while PAGES of them are in"""
    draws = drawing(some); none = still(); full, packed = two(some), sum(1 for o in some if o['state'] == 'in' and of(o) == 'pages' and not warm(o)) >= (min(2 if time.strftime('%F %H:%M') < '2026-12-22 16:55' or 'ROOM_LATER' in os.environ else 3, PAGES) if draws else places(some))
    return lambda o: not warm(o) and ((none and of(o) != 'types') or (draws and of(o) == 'strength' and not re.search(r'\bjoin\b', o['what'])) or (packed and of(o) == 'pages') or (not named(o) and (later(o, some) or (full and ones(o)))))      # (more than PAGES never, put first or not)


def mission(one): return m[1] if of(one) == 'pages' and one['gb'] <= 5 and (m := re.search(r'\bL16 (M[2-6])\b', one['what'])) else None


def light(one):
    """a small check: types or tests of 2 GB and 3 minutes at most, by its name"""
    said = re.search(r'(\d+) min', one['what']); return of(one) == 'types' and one['gb'] <= 2 and (not said or int(said[1]) <= 3)


def lane(some, me):
    """may it go in by the lane for small checks, if it fits? Two at a time, and those next in it look every 2 s"""
    if me['state'] != 'waits' or not light(me) or any(of(o) == 'whole' for o in some): return False
    rank = lambda o: ({'m1': 0, 'm2-6': 1}.get(marked(o), 2), o.get('began', o['came']))
    return sum(1 for o in some if o['state'] == 'in' and o.get('lane')) + sum(1 for o in some if o['state'] == 'waits' and light(o) and rank(o) < rank(me)) < 2


def share(command):
    """a type check of the whole project: its folder, for it says the same to all who wait for it there"""
    words = [w for w in command if w not in ('npx', 'pnpm', 'exec', '-p', '.')]
    return os.getcwd() if len(words) == 2 and os.path.basename(words[0]) == 'tsc' and words[1] == '--noEmit' else None


def told(at, pid):
    """what the type check of process pid said, or None if it ended without a word"""
    path = os.path.join(at, f'types-{pid}')
    while True:
        try: os.kill(pid, 0); gone = False
        except OSError: gone = True
        try:
            with open(path + '.code') as f: code = int(f.read())
            with open(path + '.out', errors='replace') as f: return f.read(), code
        except (OSError, ValueError):
            if gone: return None
        time.sleep(1)


def stand(one, mark):
    """'came' of a run with a mark: by arrival, and among missions 2 to 6 first what shows most faults"""
    what = one['what']; late = 0 if mark != 'm2-6' or re.search(r'New Tower|Red Door', what) else .1 if re.search(r'\bhead\b', what) else .2 if of(one) == 'strength' else 0
    return TURN + MARKS[mark][0] + late + one.get('began', one['came']) % 1e6 * 1e-7


def back(at, one):
    one.update(kind=of(one), came=one['began']); [one.pop(k, None) for k in ('turn', 'first', 'was', 'began', 'stuck')]; write(at, one)


def turns(at, some, city):
    """After every two others one of the types gets a turn. It is written into its entry, so it holds for all who wait."""
    path = os.path.join(at, 'turns.txt')
    try:
        with open(path) as f: known, others, *more = json.load(f)
    except (OSError, ValueError): known, others, more = None, 0, []
    last = more[0] if more else 'm1'                                                       # whose page went in last: of mission 1 or of 2 to 6
    now = sorted(o['pid'] for o in some if o['state'] == 'in')
    if known is None: known = now
    for o in some:
        if o['state'] == 'in' and o['pid'] not in known and not o.get('door') and not o.get('lane') and not checks(o): others = 0 if of(o) == 'types' else others + 1
    for o in sorted((o for o in some if o['state'] == 'in' and o['pid'] not in known), key=lambda o: o.get('since', 0)): last = 'm1' if ones(o) else 'm2-6' if mission(o) else last
    with open(path + '.new', 'w') as f: json.dump([now, others, last], f)
    os.replace(path + '.new', path)
    line = [o for o in some if o['state'] == 'waits']; all_turns = [o for o in line if o.get('turn')]
    whole = city or any(of(o) == 'whole' and (o['state'] == 'waits' or o['gb'] >= LARGE) for o in some)
    for o in all_turns:
        if not joins(o) and o['turn'] not in (*MARKS, 'seat') and (city or (whole and not checks(o))): back(at, o)
    names = front(at)[0]                                                                   # (as the list stands now: whoever was put first by an older one, or by hand, moves with it)
    for o in line:
        i = next((i for i, name in enumerate(names) if name in o['what']), None); began = o.get('began', o['came'])
        if i is not None and abs(o['came'] - (came := i - 100 + began % 1e6 * 1e-7)) > 1e-9: o.update(was=of(o), began=began, kind='whole', came=came, first='by its name, on the lead\'s word'); o.pop('turn', None); write(at, o)
    give = lambda o, came, why: (o.update(was=of(o), began=o['came'], kind='whole', came=came, turn=True, first=why), write(at, o))
    for o in line:
        if warm(o) and not o.get('first'): give(o, TURN - 5, 'it takes the stills for everybody'); o['turn'] = 'seat'; write(at, o)
    # whoever has waited so long is next, also before the open zone: its names had kept others out for 78 minutes
    if not city and not whole:
        for o in line:
            if not named(o) and not warm(o) and o.get('turn') != 'late' and of(o) != 'whole' and time.time() - o.get('began', o['came']) > LATE * (1.25 if of(o) == 'strength' else 1):
                if o.get('turn'): back(at, o)
                give(o, TURN - 4.9 + o['came'] % 1e6 * 1e-7, 'has waited longest'); o['turn'] = 'late'; write(at, o)
    # the lead's words of 22 December: the join of the next city goes first, one at a time
    if not any(joins(o) for o in some if o['state'] == 'in' or o.get('first')):
        oldest = min((o for o in line if joins(o)), key=lambda o: o['came'], default=None)
        if oldest: give(oldest, TURN - 4.35, 'the join of the next city')
    # pages of mission 1 and of missions 2 to 6 by turns
    seat = [o for o in line if o.get('turn') == 'seat' and not warm(o)]; theirs = {mission(o) for o in some if mission(o) and o['state'] == 'in'}
    if last == 'm1' and not seat:
        free = [o for o in line if mission(o) and not named(o) and o.get('turn') != 'late' and mission(o) not in theirs]; o = min(free, key=lambda o: o.get('turn') and o['came'] or stand(o, 'm2-6'), default=None)
        if o:
            if o.get('turn'): back(at, o)
            give(o, TURN - 4, 'its turn after a page of mission 1'); o['turn'] = 'seat'; write(at, o)
    for o in line:                                                                         # by arrival, as many as fit
        if o.get('turn') not in ('seat', 'late') and (mark := marked(o)) and not named(o) and (o.get('turn') != mark or o['came'] != stand(o, mark)):
            if o.get('turn'): back(at, o)
            give(o, stand(o, mark), MARKS[mark][1]); o['turn'] = mark; write(at, o)
    if city: return
    # the checker closes the rows, so its oldest run stands before all others, one at a time
    if not any(checks(o) for o in some if o['state'] == 'in' or o.get('turn')):
        oldest = min((o for o in line if checks(o)), key=lambda o: o['came'], default=None)
        if oldest: give(oldest, TURN, 'the checker, one at a time')
    if whole: return
    # a short test that has waited long goes before every longer run but cities, joins and the checker (the lead's word)
    for o in line:
        if not o.get('first') and time.time() - o['came'] > SHORT and brief(at, o): give(o, TURN + .5 + o['came'] % 1e6 * 1e-7, 'a short test that has waited long'); o['turn'] = 'short'; write(at, o)
    many = AT_ONCE if len(line) >= CROWD and physical()[0] >= ROOMY else 1; given = sum(1 for o in line if o.get('turn') is True and not checks(o) and not joins(o))
    if given >= many or others < 2 or any(time.time() - o['came'] > LONG for o in line if not o.get('turn') and not o.get('first')): return
    for small in sorted((o for o in line if o['kind'] == 'types' and not checks(o)), key=lambda o: (o['gb'], o['came']))[:many - given]: give(small, TURN + 1, 'its turn, after two others')


def order(one):
    rank = KINDS.index(one['kind'])
    return (.5 if rank and time.time() - one['came'] > PATIENT else rank), one['came']


KEEP = float(os.environ.get('ROOM_KEEP', 20))           # s between two questions to a run's browsers, so that they stay open
SETTLED = float(os.environ.get('ROOM_SETTLED', 120))    # s after which a run is promised no more than a third above the most it has held


def promised(one):
    """GB kept for a run that is in: what it asked for, and after two minutes what it held at most plus a third. The whole city grows late, and keeps all."""
    if of(one) == 'whole' or time.time() - one.get('since', time.time()) < SETTLED: return one['gb']
    try:
        with open(os.path.join(folder(), f"peak-{one['pid']}")) as f: return min(one['gb'], max(.3, float(f.read()) * 4 / 3))
    except (OSError, ValueError): return one['gb']


def grew(at):
    """has the swap file grown by more than 1 GB within five minutes, now or in the last quarter of an hour? Call it with the lock held."""
    path, now, has = os.path.join(at, 'swap.txt'), time.time(), swapped()
    try:
        with open(path) as f: seen, since = json.load(f)
    except (OSError, ValueError): seen, since = [], 0
    seen = [x for x in seen if now - x[0] < 300]
    if not seen or now - seen[-1][0] > 5: seen.append([now, has])
    if has - min(x[1] for x in seen) > 1: since = now
    with open(f'{path}.{os.getpid()}', 'w') as f: json.dump([seen, since], f)
    os.replace(f'{path}.{os.getpid()}', path)
    return now - since < 900


def floor():
    """(per cent of the memory that stay free by the Mac's own word, GB left over): 50 and 4, or what the lead's word allows for a while: `floor.txt` in the line's folder,
    {"least": 40, "left": 2, "until": s}. While the swap file grows it is 45 at the least (the lead, 23 December 00:38: nobody got in at 57 % free, and thirty waited)"""
    try:
        with open(os.path.join(folder(), 'floor.txt')) as f: is_ = json.load(f)
        if time.time() < is_['until']: return max(is_['least'], 45 if grew(folder()) else 0), is_['left']
    except (OSError, ValueError, KeyError, TypeError): pass
    return 50, SPARE


def fits(some, ps, mem):
    """(GB free for a new run, and what it is made of)"""
    least, SPARE = floor()
    kids, taken, claimed = {}, set(), 0
    for pid, (up, _) in ps.items(): kids.setdefault(up, []).append(pid)
    for pid, (place, _) in browsers().items(): kids.setdefault(place, []).append(pid)
    for one in some:
        if one['state'] != 'in': continue
        tree, todo = {one['pid']}, [one['pid']]
        while todo:
            for kid in kids.get(todo.pop(), []):
                if kid not in tree: tree.add(kid); todo.append(kid)
        one['holds'] = sum(mem.get(pid, 0) for pid in tree - taken); one['tree'] = sorted(tree - taken); taken |= tree
        claimed += max(one['holds'], promised(one))
    total = float(os.environ.get('ROOM_TOTAL') or os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_PHYS_PAGES') / 2**30)
    others = float(os.environ.get('ROOM_OTHERS') or sum(gb for pid, gb in mem.items() if pid not in taken))
    idle = 0 if swapped() > FULL or city_runs() else swapped() / 2
    # What programs were given and what lies in the swap file since long ago both stand in that sum. While nothing is being moved
    # there, the Mac's own count is the truer one: what can be had now, without what those in the line were promised and do not hold yet.
    really = float(os.environ.get('ROOM_REAL') or ('ROOM_OTHERS' not in os.environ and steady() and physical()[0]) or 0)
    # The sum counts what programs share and what is squeezed several times over: on 22 December it said -2 GB while the Mac called 79 % free. So the
    # Mac's own level counts too, down to a floor (50 %, `floor`), less what those in the line were promised and do not hold yet. While anything goes to the swap file nobody gets in (moving).
    level = float(os.environ.get('ROOM_LEVEL') or ('ROOM_OTHERS' not in os.environ and re.sub(r'\D', '', look('level'))) or 0)
    if level > least:
        owed = sum(max(0, promised(o) - o['holds']) for o in some if o['state'] == 'in'); free = (level - least) / 100 * total - owed
        if free > max(total - SPARE - others - claimed + idle, really - owed - SPARE if really else -99): return free, f'{total:.0f} GB in all, {level:.0f} % free by the Mac itself and {least:.0f} % always kept, {owed:.0f} promised to those in it'
    if really:
        owed = sum(max(0, promised(o) - o['holds']) for o in some if o['state'] == 'in')
        if really - owed - SPARE > total - SPARE - others - claimed + idle: return really - owed - SPARE, f'{total:.0f} GB in all, {really:.0f} to be had now, {owed:.0f} of it promised to those in it, {SPARE} left over'
    return total - SPARE - others - claimed + idle, f'{total:.0f} GB in all, {others:.0f} outside the line, {claimed:.0f} for those in it, {SPARE} left over' + (f', {idle:.0f} idle in the swap file' if idle >= .5 else '')


def disk(at): return float(os.environ.get('ROOM_DISK') or shutil.disk_usage(at).free / 1e9)


def write(at, one):
    path = os.path.join(at, f"{one['pid']}.json")
    with open(path + '.new', 'w') as f: json.dump({k: v for k, v in one.items() if k not in ('holds', 'tree')}, f)
    os.replace(path + '.new', path)


def locked(at, patience=float(os.environ.get('ROOM_LOCK', '20'))):
    """The line's lock, let go when it is closed. Normally a fraction of a second. After 20 s it says who holds it, and every 20 s again; whoever
    only wants to look (list) then ends. On 22 December a quiet window made its holder stand still, and everybody hung without a word."""
    f = open(os.path.join(at, 'lock'), 'a+'); since = time.time()
    while True:
        def late(*_): raise TimeoutError
        was = signal.signal(signal.SIGALRM, late); signal.setitimer(signal.ITIMER_REAL, patience)      # (it stands in the system's own queue: whoever only asked now and then never got it)
        try: fcntl.flock(f, fcntl.LOCK_EX); break
        except TimeoutError: pass
        finally: signal.setitimer(signal.ITIMER_REAL, 0); signal.signal(signal.SIGALRM, was)
        f.seek(0); pid = f.read().strip()
        who = subprocess.run(['/bin/ps', '-o', 'state=,etime=,command=', '-p', pid], capture_output=True, text=True).stdout.strip() if pid.isdigit() else ''
        print(f"The line's lock has not come free for {time.time() - since:.0f} s. " + (f"Process {pid} holds it{', AND STANDS STILL (paused; kill -CONT ' + pid + ' lets it go on)' if who.startswith('T') else ''}: {who[:160]}" if who else 'Its holder is not known.'), file=sys.stderr, flush=True)
        if sys.argv[1:2] == ['list']: raise SystemExit(75)
    f.seek(0); f.truncate(); f.write(str(os.getpid())); f.flush(); return f


def far(at, me):
    """Are four or more ahead, with no way past them? Read from the entries alone, without the lock: 62 waiters that all took it made it 6 to 11 s
    long for the first in line. Whoever is far back takes it only every 45 s."""
    some = []
    for name in os.listdir(at):
        if not re.fullmatch(r'\d+\.json', name): continue
        try:
            with open(os.path.join(at, name)) as f: one = json.load(f)
            os.kill(one['pid'], 0)
        except PermissionError: pass
        except (OSError, ValueError): continue                                             # (gone; the next look that has the lock clears it)
        some.append(one)
    me = next((o for o in some if o['pid'] == me['pid']), None)
    try: city = open(os.path.join(at, 'city.txt')).read() == '1'
    except OSError: city = os.environ.get('ROOM_CITY') == '1'
    if not me or me['state'] != 'waits' or city or any(of(o) == 'whole' for o in some) or disk(at) < LEAST or lane(some, me): return False
    held = shut(some); ahead = [o for o in some if o['state'] == 'waits' and order(o) < order(me) and not held(o) and heeds(o)]
    if len(ahead) < 4: return False
    lead = min(ahead, key=order); return time.time() - (lead.get('stuck') or time.time()) < PASS


def inside(ps, some):
    """is this already part of a run that has a place?"""
    try: place = int(os.environ.get('ROOM_PLACE', '0'))
    except ValueError: return False
    return any(one['pid'] == place and one['state'] == 'in' for one in some) or place < 0


def most(gb):
    """GB above which a run that asked for so much is stopped"""
    return min(max(3 * gb, 4), max(20, gb))


def measured(at):
    """{place: [GB it holds, its programs]} and when that was looked up: once in eight seconds for all who watch"""
    path = os.path.join(at, 'holds.txt')
    try:
        with open(path) as f: when, holds = json.load(f)
        if 0 <= time.time() - when < 8: return when, holds
    except (OSError, ValueError): pass
    with open(os.path.join(at, 'holds.lock'), 'w') as only:
        try: fcntl.flock(only, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError: return 0, {}                                                       # somebody else is looking
        with locked(at): ps = lately(at, FRESH); some = entries(at, ps)
        roots = ','.join(str(o['pid']) for o in some if o['state'] == 'in')
        if not roots or 'T' in subprocess.run(['/bin/ps', '-o', 'state=', '-p', roots], capture_output=True, text=True).stdout: return 0, {}   # (held by a quiet window: do not disturb it)
        fits(some, ps, footprints())
        when, holds = time.time(), {str(o['pid']): [o['holds'], o['tree']] for o in some if o['state'] == 'in'}
        with open(path + '.new', 'w') as f: json.dump([when, holds], f)
        os.replace(path + '.new', path)
        return when, holds


def stop(pid, tree, born):
    """ends a run and all it started, itself first, so that it can clear up"""
    ps = programs(); still = lambda p, now: p in now and now[p][1] == ps[p][1]
    if pid not in ps or ps[pid][1] != born: return
    group = [pid] + [p for p in tree if p != pid and p > 1 and p in ps]
    for how, rest in ((signal.SIGTERM, 5), (signal.SIGKILL, 0)):
        now = programs()
        for p in group:
            if still(p, now):
                try: os.kill(p, how)
                except OSError: pass
        time.sleep(rest)


def keep(pid):
    """Asks the browsers this run started for their address, over their own sockets. agent-browser closes a browser that got no
    command for 1 or 2 minutes, also while its page plays or is filmed. A longer limit would not do: whoever then looks into the
    page from a shell with the usual one starts it anew."""
    import socket
    for place, session in browsers().values():
        if place != pid: continue
        try:
            with socket.socket(socket.AF_UNIX) as s:
                s.settimeout(1); s.connect(os.path.expanduser(f'~/.agent-browser/{session}.sock')); s.sendall(b'{"id":"line","action":"url"}\n'); s.recv(4000)
        except OSError: pass                                                               # (busy with a long command: that keeps it too)


def watch(pid):
    """Beside a run that is in, with its output: says when it holds far more than it asked for, and stops it when it is too much."""
    at, last, over, told, peak, one, kept, went, tree = folder(), 0, 0, 0, 0, None, time.time(), 0, []; looked = time.time()
    try: queue = select.kqueue(); queue.control([select.kevent(pid, select.KQ_FILTER_PROC, select.KQ_EV_ADD, select.KQ_NOTE_EXIT)], 0)
    except OSError: return
    while not queue.control(None, 1, 3):                                                   # (ends at once with the run, or its output would stay open)
        try:
            with open(os.path.join(at, f'{pid}.json')) as f: one = json.load(f)
        except (OSError, ValueError): return
        if one['state'] != 'in': return
        if of(one) == 'pages' and time.time() - kept > KEEP: kept = time.time(); keep(pid)
        # (not counted: the minutes in which a quiet window lets it stand still)
        still = 'T' in subprocess.run(['/bin/ps', '-o', 'state=', '-p', ','.join(map(str, [pid, *tree]))], capture_output=True, text=True).stdout; went += 0 if still else time.time() - looked; looked = time.time()
        if of(one) == 'pages' and not warm(one) and went > LIMIT:
            print(f"ENDED BY THE LINE: a page run has {LIMIT / 60:g} minutes, and others wait. Show one place or one beat; for stills: node tools/stills.mjs", file=sys.stderr, flush=True)
            with open(os.path.join(at, 'stopped.log'), 'a') as f: f.write(f"{time.strftime('%F %T')}  process {pid}, {one['what']}: over {LIMIT:g} s\n")
            with locked(at): fits(some := entries(at, programs()), ps := programs(), {}); tree = next((o['tree'] for o in some if o['pid'] == pid), [])
            return stop(pid, tree, one['born'])
        when, holds = (time.time(), {str(pid): [float(os.environ['ROOM_HOLDS']), []]}) if 'ROOM_HOLDS' in os.environ else measured(at)
        if when <= last or str(pid) not in holds: continue
        last = when; (gb, tree), limit = holds[str(pid)], 20 if warm(one) else most(one['gb']); peak = max(peak, gb); over = over + 1 if gb > limit else 0
        with open(os.path.join(at, f'peak-{pid}'), 'w') as f: f.write(f'{peak:.2f}')
        if over >= 2:                                                                      # (twice in a row: one look can be wrong)
            line = f"STOPPED BY THE LINE FOR MEMORY: this run held {gb:.1f} GB and had asked for {one['gb']:g}; above {limit:g} it is ended. First find out why it grew, then ask for what it needs."
            print(line, file=sys.stderr, flush=True)
            with open(os.path.join(at, 'stopped.log'), 'a') as f: f.write(f"{time.strftime('%F %T')}  process {pid}, {one['what']}: held {gb:.1f} GB, asked {one['gb']:g}\n")
            return stop(pid, tree, one['born'])
        if gb > 2 * one['gb'] and gb > 2 and gb > told * 1.25:
            told = gb; print(f"MEMORY: this run holds {gb:.1f} GB and had asked for {one['gb']:g}. Above {limit:g} it is stopped. Next time ask for what it needs.", file=sys.stderr, flush=True)
    try: os.remove(os.path.join(at, f'peak-{pid}'))
    except OSError: pass
    if peak:
        with open(os.path.join(at, 'peaks.log'), 'a') as f: f.write(json.dumps(dict(at=time.strftime('%F %T'), s=round(time.time() - one['since']), waited=round(one['since'] - one.get('began', one['came'])), peak=round(peak, 2), gb=one['gb'], kind=of(one), what=one['what'])) + '\n')


def take(pid, *how, **more):
    if (got := wait_in(pid, *how, **more)) is not True: return got
    sys.stdout.flush(); sys.stderr.flush()
    first = os.fork()                                                                      # (twice, so that it is nobody's child)
    if first: os.waitpid(first, 0); return True
    try:
        os.setsid()
        if os.fork(): os._exit(0)
        null = os.open(os.devnull, os.O_RDWR); os.dup2(null, 0); os.dup2(null, 1); watch(pid)
    except BaseException: pass
    os._exit(0)


OWN = os.path.abspath(__file__); BORN = os.stat(OWN).st_mtime_ns
RULES = 14                              # one more with every change to who goes in: copies of the repository then hand over to the newest


def newest():
    """Many wait with the room.py of a copy of their own. On 22 December one with older rules stood first, held itself back, and 15 GB lay idle behind it.
    So the newest of all says in the line's folder where it lies, and every older one hands over to it."""
    path = os.path.join(folder(), 'newest.txt')
    try:
        with open(path) as f: rules, file = json.load(f)
        with open(file) as f: compile(f.read(), file, 'exec')
    except (OSError, SyntaxError, ValueError): rules, file = 0, ''
    if rules > RULES: sys.stdout.flush(); sys.stderr.flush(); os.execv(sys.executable, [sys.executable, '-I', file, *sys.argv[1:]])
    if rules < RULES:
        with open(f'{path}.{os.getpid()}', 'w') as f: json.dump([RULES, OWN], f)
        os.replace(f'{path}.{os.getpid()}', path)


def heeds(one): return one.get('rules', 0) >= RULES                                       # does it wait by these rules? An older one gets in when it thinks fit, and holds nobody up


def renew():
    """Has this file changed, or is there a newer one? Then the waiter begins again with that, keeps its place, and follows the same rules as all others."""
    newest()
    try:
        if os.stat(OWN).st_mtime_ns == BORN: return
        with open(OWN) as f: compile(f.read(), OWN, 'exec')
    except (OSError, SyntaxError, ValueError): return
    sys.stdout.flush(); sys.stderr.flush(); os.execv(sys.executable, [sys.executable, '-I', OWN, *sys.argv[1:]])


def wait_in(pid, gb, kind, what, small=False, with_starter=False, shares=None):
    """waits, and says whether it took a place (False: it is part of a run that has one). A number: that process does the same type check for it"""
    at, ps = folder(), programs()
    if pid not in ps: sys.exit(f'no program {pid}')
    starter = ps[pid][0]
    if (more := os.environ.get('L16')) and not re.search(r'\bL16\b', what): what = (f'L16 {m[0]}: ' if (m := re.search(r'M[1-6]\b', more)) else 'L16: ') + what
    one = dict(pid=pid, born=ps[pid][1], rules=RULES, by=os.getpid(), gb=gb, kind=kind, what=' '.join(what.split())[:90], came=time.time(), state='waits', low=True, renews=True, small=small and gb <= 1.5 and kind in ('strength', 'types'))
    if shares: one['shares'] = shares
    if WHOSE: one['whose'] = WHOSE
    with locked(at):
        some = entries(at, ps)
        if inside(ps, some) or any(o['pid'] == pid and o['state'] == 'in' for o in some): return False
        waited = next((o for o in some if o['pid'] == pid and o['state'] == 'waits'), None)
        if waited: one = {**waited, 'rules': RULES, 'by': os.getpid(), 'low': True, 'renews': True, **({'whose': WHOSE} if WHOSE else {})}                        # (it has only begun again with a newer room.py)
        elif no := too_many(some, one): print(no, file=sys.stderr, flush=True); sys.exit(4)
        else: one['came'] = leavers(at, some, one['what']) or one['came']                     # (ended while it waited, and started again under the same name)
        write(at, one)
    said, reason, mem, looks, count = 0, '', None, [], os.path.join(at, 'free.txt')
    def enter(how, **more):
        nonlocal one
        one = {**one, 'state': 'in', 'since': time.time(), **more}; write(at, one)
        if shares:
            for end in ('.code', '.out'):
                try: os.remove(os.path.join(at, f'types-{pid}{end}'))
                except OSError: pass
            for o in some:
                if o['state'] == 'waits' and o.get('shares') == shares and o['pid'] != pid: o.update(state='follows', whom=pid); write(at, o)
        if said or how != 'In': print(f'{how}, after {time.time() - came:.0f} s.', flush=True)
        return True
    came, ahead, seen, mine = one.get('began', one['came']), 0, 0, False
    while True:
        renew()
        while ahead >= 4 and time.time() - seen < 45 and far(at, one): time.sleep(min(10, max(3, ahead / 5))); renew()
        seen = time.time(); look_round(at)
        with locked(at):
            ps = lately(at)
            if not there(ps, pid, one['born']): sys.exit(1)                     # whoever asked is gone
            if with_starter and starter > 1 and ps.get(pid, (starter,))[0] != starter:
                print('Whoever started this run is gone. It leaves the line.', flush=True); sys.exit(3)
            # (a waiter from before `renew` still keeps tests out beside any whole city, and never says that it is stuck: the others go before it)
            some = entries(at, ps); leavers(at, some); beside = city_now(at); city = beside and not any(of(o) == 'whole' and o['state'] == 'in' and o['gb'] < LARGE for o in some); turns(at, some, city)
            left, held = disk(at), shut(some); line = sorted((o for o in some if o['state'] == 'waits' and (o['pid'] == pid or (left >= LEAST and not held(o) and heeds(o)))), key=lambda o: (of(o) == 'types' and (city or (beside and not o.get('renews'))), order(o))); running = [o for o in some if o['state'] == 'in']
            one = next((o for o in some if o['pid'] == pid), one)                          # (go_first may have changed it)
            if one['state'] == 'follows': return one['whom']
            known, mine = mem, not city and lane(some, one)
            gb = min(gb, one['gb'])                                                        # (less() may have changed it)
            ahead = next((n for n, o in enumerate(line) if o['pid'] == pid), 0); lead = line[0] if line else one; for_stills(at, some)
            if left < LEAST: why = f'nobody new gets in: {left:.1f} GB of disk free, under {LEAST}'
            elif held(one) and (word := still(at)): why, mem, mine = f'nobody new goes in for now: {word}', None, False
            elif held(one) and drawing(some): why, mem, mine = "the join draws the city the zone stands on, and until that is done only two page runs at a time and no other strength run go in", None, False
            elif held(one) and later(one, some): why, mem = 'one heavy run for the open zone is in, and the next follows it' if zonework(one) else 'before the join (until 17:00 at the latest) only strength runs for it (join in the name) or for the open zone (ZONE) go in', None
            elif held(one): why, mem = 'two pages of mission 1 are in, and never more at once' if two(some) and ones(one) else f'{places(some)} page runs are in, and more would only crawl. For a still: node tools/stills.mjs, which does not wait', None
            elif ahead:
                why, mem = f"{ahead} ahead of you, first {lead['what']}", None
                stands = time.time() - lead['stuck'] if lead.get('stuck') else 0
                # (nobody but a check passes a heavy run that the lead put first: page runs kept taking the 7 GB tonight's bake needed, 22 December 23:05)
                if PASS < stands < ALONE and not (named(lead) and of(lead) == 'strength' and of(one) != 'types') and not moving(at) and not (city and kind == 'types') and of(lead) != 'whole':
                    try: free = float(open(count).read()) if time.time() - os.path.getmtime(count) < 20 else 0
                    except (OSError, ValueError): free = 0
                    if gb <= free and not any(o['gb'] <= free for o in line[1:ahead]):
                        with open(count, 'w') as f: f.write(str(free - gb))
                        return enter(f"In, past {lead['what']}, which does not fit yet")
            elif city and kind == 'types': why, mem = 'the whole city runs, and no test or type check goes in beside it', None
            else:
                why = ''
                if moving(at): why, mem = 'memory is being moved to the swap file, and until half a minute after that nobody new gets in', None
                if mem is not None:
                    free, parts = fits(some, ps, mem)
                    if free >= gb or (not running and time.time() - one.get('stuck', time.time()) > ALONE and not (free + SPARE < 4 and city_runs())): return enter('In')
                    with open(count, 'w') as f: f.write(str(free))
                    if named(one) and of(one) == 'strength':                               # (the stills make room for it: tools/stills.mjs reads this)
                        with open(os.path.join(at, 'wants.txt'), 'w') as f: json.dump([time.time(), gb], f)
                    if not one.get('stuck'): one['stuck'] = time.time(); write(at, one)
                    why = f'you are first; {gb:g} GB do not fit yet, {max(free, 0):.0f} free ({parts})'
            if why and mine and known is not None and left >= LEAST and not moving(at) and fits(some, ps, known)[0] >= gb: return enter('In by the lane for small checks', lane=True)
            opens = city_runs() or (bool(ahead) and of(lead) == 'whole' and any(not o.get('door') for o in running))
            if why and one['small'] and left >= LEAST and opens and not held(one):
                free, out = physical(); looks = [l for l in looks if l[1] == out] + [(time.time(), out)]
                inside_now = sum(1 for o in running if o.get('door')); before = sum(1 for o in line if o.get('small') and o['came'] < one['came'])
                if inside_now + before >= 2: why += '; the small door is taken by two'
                elif free < 8: why += f'; the small door is shut: {free:.1f} GB physically free, under 8'
                elif time.time() - looks[0][0] < 5: why += '; the small door opens when nothing has gone to the swap file for five seconds'
                else: return enter('In by the small door', door=True)
        if why and (time.time() - said > 60 or (why[:12] != reason and time.time() - said > 5)):
            print(f'Waiting for memory: {why}.' + (' In: ' + '; '.join(f"{o['what']} ({o['gb']:g} GB)" for o in running) if running else ''), flush=True)
            said, reason = time.time(), why[:12]
        if why: time.sleep(2 if ahead < 4 or mine else min(5 if one['small'] else 12, 2 + ahead / 4))          # (each look holds the lock: 55 waiters looking every 2 s made it 5 s long for the first)
        mem = None if (ahead > 1 and not mine) or left < LEAST or (city and kind == 'types') else {} if 'ROOM_OTHERS' in os.environ else footprints()                               # (a second's work, so outside the lock)


def drop(pid):
    at = folder()
    with locked(at):
        try: os.remove(os.path.join(at, f'{pid}.json'))
        except FileNotFoundError: pass


def less(pid, gb):
    at = folder()
    with locked(at):
        one = next((o for o in entries(at, programs()) if o['pid'] == pid), None)
        if not one: sys.exit(f'process {pid} is not in the line')
        if not 0 < gb < one['gb']: sys.exit(f"it asks for {one['gb']:g} GB, and can only ask for less")
        was = one['gb']; one.update(gb=gb); one.pop('stuck', None); write(at, one)
    print(f"{one['what']}: {gb:g} GB instead of {was:g}, and it keeps its place.")


def go_first(pid, why):
    """only the entry changes: whoever waits reads the order from the entries"""
    if not why: sys.exit('--what "the reason, and on whose word"')
    at = folder()
    with locked(at):
        some = entries(at, programs()); one = next((o for o in some if o['pid'] == pid), None)
        if not one or one['state'] != 'waits': sys.exit(f'process {pid} does not wait in the line')
        one.update(was=of(one), began=one.get('began', one['came']), kind='whole', came=1 + max((o['came'] for o in some if named(o) and o['came'] < TURN), default=0), first=' '.join(why.split())); one.pop('turn', None); write(at, one)
        git = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.git/ship')
        with open(os.path.join(git if os.path.isdir(git) and 'ROOM_DIR' not in os.environ else at, 'room-first.txt'), 'a') as f:
            f.write(f"{time.strftime('%F %T')}  process {pid}, {one['what']}: {one['first']}\n")
    print(f"{one['what']} is first in line now.")


def under(pid, top, ps):
    while pid in ps and pid > 1:
        if pid == top: return True
        pid = ps[pid][0]
    return False


def end(pid, word):
    """ends one program and all below it, by its number, and only if `word` stands in its command: an old number may be another's by now"""
    ps = programs(); command = subprocess.run(['/bin/ps', '-ww', '-o', 'command=', '-p', str(pid)], capture_output=True, text=True, errors='replace').stdout.strip()
    if pid not in ps or not command: sys.exit(f'no program {pid}')
    if len(word) < 4 or word not in command: sys.exit(f'process {pid} is: {command[:200]}\nNothing ended. Is it yours? Then say --what with a word out of that command, four letters or more.')
    if under(os.getpid(), pid, ps): sys.exit(f'you yourself run below process {pid}. Nothing ended.')
    tree = [p for p in ps if under(p, pid, ps)]; born = {p: ps[p][1] for p in tree}
    for p in tree:
        try: os.kill(p, 15)
        except (ProcessLookupError, PermissionError): pass
    for _ in range(25):
        time.sleep(.2); now = programs(); dead = {int(l.split()[0]) for l in subprocess.run(['/bin/ps', '-axo', 'pid=,stat='], capture_output=True, text=True).stdout.splitlines() if l.split()[1].startswith('Z')}   # (ended, but its starter has not looked yet)
        left = [p for p in tree if now.get(p, (0, ''))[1] == born[p] and p not in dead]
        if not left: break
    print(f'{len(tree) - len(left)} of {len(tree)} programs ended: {command[:120]}' + (f". Still there: {', '.join(map(str, left))}" if left else ''))


def ask(peak):
    """what to ask for after such a peak: a third more, in halves of a GB"""
    return max(.5, -(-peak * 4 / 3 // .5) * .5)


def peaks(word):
    try:
        with open(os.path.join(folder(), 'peaks.log')) as f: some = [json.loads(line) for line in f]
    except OSError: some = []
    best = {}
    for one in some:
        if word in one['what']: best.setdefault(one['what'], []).append(one)
    for what, them in best.items():
        top = max(o['peak'] for o in them[-5:])
        print(f"  held {top:4.1f} GB at most, asked {them[-1]['gb']:g}: ask for {ask(top):g}   {them[-1]['kind']:8s} {them[-1]['s'] / 60:.1f} min, last {them[-1]['at'][5:16]}, {len(them)} times  {what}")


def show():
    at = folder()
    ps = lately(at)
    with locked(at): some = entries(at, ps)
    mem = footprints(); free, parts = fits(some, ps, mem); left = disk(at)
    print(f'{free:.0f} GB free for new runs ({parts}); {left:.1f} GB of disk free' + (f', under {LEAST}: nobody new gets in' if left < LEAST else ''))
    for one in sorted(some, key=lambda o: (o['state'] != 'in', *order(o))):
        print(f"  {'in   ' if one['state'] == 'in' else 'waits'} {(time.time() - one.get('since', one.get('began', one['came']))) / 60:4.0f} min  {of(one):8s} asked {one['gb']:g} GB"
              + (f", holds {one['holds']:.1f}" if 'holds' in one else '') + (', by the small door' if one.get('door') else ', by the lane for small checks' if one.get('lane') else ', takes the answer of another' if one['state'] == 'follows' else '') + (f", put first: {one['first']}" if one.get('first') else '') + f"  {one['what']}, process {one['pid']}")
    held = {one['pid'] for one in some if one['state'] == 'in'}
    for pid, (place, session) in sorted(browsers().items(), key=lambda b: b[1][1]):
        if place in held or pid not in ps: continue
        gb = sum(mem.get(p, 0) for p in ps if under(p, pid, ps))
        if gb >= .3: print(f'  a browser outside the line: session {session}, holds {gb:.1f} GB, process {pid}')


def newest_stills(command, gb):
    """The run that takes everybody's stills begins with the tool beside this file, whichever copy asked for it, and may grow to 20 GB (it asks for 4: more would keep it out for minutes).
    On 22 December three copies in turn began it with what they had: one waited for a page server that never came, one was stopped at 12 GB."""
    own = os.path.normpath(os.path.join(os.path.dirname(OWN), '..', 'stills.mjs'))
    if len(command) > 1 and command[-1] == '--take' and os.path.basename(command[-2]) == 'stills.mjs' and 'STILLS_DIR' not in os.environ and os.path.exists(own):
        os.chdir(os.path.dirname(os.path.dirname(own))); return [*command[:-2], own, '--take'], 4
    return command, gb


def main():
    global WHOSE; newest(); rest = sys.argv[1:]; command = []
    if '--' in rest: command = rest[rest.index('--') + 1:]; rest = rest[:rest.index('--')]
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('do', choices=['take', 'drop', 'run', 'list', 'first', 'peaks', 'less', 'end']); p.add_argument('--pid', type=int); p.add_argument('--gb', type=float, default=4)
    p.add_argument('--kind', choices=KINDS, default='strength'); p.add_argument('--what', default=''); p.add_argument('--small', action='store_true'); p.add_argument('--with-starter', action='store_true')
    a = p.parse_args(rest)
    if a.do == 'list': return show()
    if a.do == 'peaks': return peaks(a.what)
    if a.do == 'run':
        if not command: p.error('run needs -- COMMAND')
        WHOSE = whose(command); command, a.gb = newest_stills(command, a.gb)
        same = share(command) if a.kind == 'types' else None; name = a.what or ' '.join(os.path.basename(w) for w in command)
        while (got := take(os.getpid(), a.gb, a.kind, name, a.small, shares=same)) and got is not True:
            answer = told(at := folder(), got); drop(os.getpid())
            if answer: print(f'The same type check ran just now for process {got}, begun after this one came into the line. It said:\n{answer[0]}', end='', flush=True); sys.exit(answer[1])
        if same:                                                                          # (its answer is also for those who wait for the same)
            path = os.path.join(folder(), f'types-{os.getpid()}')
            command = ['/bin/sh', '-c', 'o=$1; shift; "$@" > "$o.out" 2>&1; c=$?; cat "$o.out"; echo $c > "$o.new"; mv "$o.new" "$o.code"; exit $c', 'sh', path, *command]
        os.environ.setdefault('ROOM_PLACE', str(os.getpid()))
        os.execvp(command[0], command)                                                    # keeps the number, and so the place
    if not a.pid: p.error('which --pid?')
    if a.do == 'drop': return drop(a.pid)
    if a.do == 'less': return less(a.pid, a.gb)
    if a.do == 'end': return end(a.pid, a.what)
    if a.do == 'first': return go_first(a.pid, a.what)
    take(a.pid, a.gb, a.kind, a.what, a.small, a.with_starter)


if __name__ == '__main__':
    try: main()
    except KeyboardInterrupt: sys.exit(130)
