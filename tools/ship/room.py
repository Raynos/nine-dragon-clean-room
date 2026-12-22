#!/usr/bin/env python3
"""One line for all heavy runs on this Mac, so that together they fit into its memory.

    room.py take --pid N --gb 4 --kind strength --what "arch, all parts"    waits, and ends when N may start
    room.py drop --pid N          gives N's place back. It also goes when N ends
    room.py run --gb 4 --kind strength [--what W] -- COMMAND    waits, then runs it
    room.py list                  who is in, who waits, and what fits

Order, whoever came first within each: whole (the whole city), strength, pages (films too), types (type checks and tests).
Whoever has waited ten minutes goes before all but the whole city.
Only the first in line may go in, so a large run is not overtaken by small ones for ever.
It fits when the Mac's memory, less the system, less every program outside the line, less what those in it hold or asked
for (the larger), leaves the GB it asks for. Of what lies in the swap file half
counts as free, except while the whole city runs. Under 15 GB of free disk nobody new gets in: memory that does not fit goes there.
The small door: while the whole city runs, a run that says --small and asks for 1.5 GB at most (strength or tests, never a
page, a film or a full type check) may go past the line, two at a time, if the Mac physically has 8 GB free and nothing has
been moved to the swap file for five seconds. mini-run.sh ends such a run above 2 GB.
Nothing is ever ended or paused here. A run inside a place (ROOM_PLACE) does not queue again.
mini-run.sh and tools/ship/quiet.mjs use this. Commits do not: they are over in seconds.
"""
import argparse, fcntl, json, os, re, shutil, subprocess, sys, tempfile, time

KINDS = ['whole', 'strength', 'pages', 'types']
DISK, SPARE = 15, 4                     # GB of free disk below which nobody gets in; GB of memory always left over
PATIENT = 10 * 60                       # s after which a waiter goes before all but the whole city, or tests would never get on
ALONE = float(os.environ.get('ROOM_ALONE', 15 * 60))     # s after which the first in line goes in though it does not fit, if nobody
                                        # holds a place; but not beside the whole city's run with under 4 GB of memory free


def folder():
    try: temp = os.confstr(65537)       # the user's own temporary folder, whatever TMPDIR says
    except (ValueError, OSError): temp = tempfile.gettempdir()
    path = os.environ.get('ROOM_DIR') or os.path.join(temp or tempfile.gettempdir(), 'nine-dragon-room')
    os.makedirs(path, exist_ok=True)
    return path


def programs():
    out = {}
    for line in subprocess.run(['/bin/ps', '-axo', 'pid=,ppid=,lstart='], capture_output=True, text=True).stdout.splitlines():
        pid, up, since = line.split(None, 2); out[int(pid)] = (int(up), since.strip())
    return out


def footprints():
    """GB of every program, squeezed and moved to disk included. From top: it alone may read the virtual machine and the system."""
    out = {}
    for line in subprocess.run(['/usr/bin/top', '-l', '1', '-stats', 'pid,mem'], capture_output=True, text=True).stdout.splitlines():
        m = re.match(r'^\s*(\d+)\*?\s+([\d.]+)([BKMGT])[+-]?\s*$', line)
        if m: out[int(m[1])] = float(m[2]) * 1024.0 ** ('BKMGT'.index(m[3]) - 3)
    if sum(out.values()) < 1: raise RuntimeError('top gave no memory')
    return out


def city_runs():
    """is a run on the whole city going, in the line or past it?"""
    if 'ROOM_CITY' in os.environ: return os.environ['ROOM_CITY'] == '1'                    # (for the test)
    return any(re.match(r'^\S*python\S* (?:-\S+ )*\S*causes\.py', line, re.I) for line in subprocess.run(['/bin/ps', '-axo', 'command='], capture_output=True, text=True, errors='replace').stdout.splitlines())


def physical():
    """(GB of memory that nobody uses at this moment, pages moved to the swap file since the Mac started)"""
    text = subprocess.run(['/usr/bin/vm_stat'], capture_output=True, text=True).stdout
    page, get = int(text.split('page size of ')[1].split()[0]), lambda name: next(int(l.split()[-1].rstrip('.')) for l in text.splitlines() if l.startswith(name))
    return float(os.environ.get('ROOM_FREE') or (get('Pages free') + get('Pages speculative')) * page / 2**30), get('Swapouts')


def swapped():
    if 'ROOM_SWAP' in os.environ: return float(os.environ['ROOM_SWAP'])                    # (for the test)
    return float(re.search(r'used = ([\d.]+)M', subprocess.run(['/usr/sbin/sysctl', '-n', 'vm.swapusage'], capture_output=True, text=True).stdout)[1]) / 1024


def entries(at, ps):
    """all places and waiters; those of programs that are gone are cleared"""
    found = []
    for name in sorted(os.listdir(at)):
        if not name.endswith('.json'): continue
        path = os.path.join(at, name)
        try:
            with open(path) as f: one = json.load(f)
        except (OSError, ValueError): continue
        if ps.get(one['pid'], (0, ''))[1] != one['born'] or (one['state'] == 'waits' and one['by'] not in ps):
            try: os.remove(path)
            except OSError: pass
        else: found.append(one)
    return found


def order(one):
    rank = KINDS.index(one['kind'])
    return (.5 if rank and time.time() - one['came'] > PATIENT else rank), one['came']


def fits(some, ps, mem):
    """(GB free for a new run, and what it is made of)"""
    kids, taken, claimed = {}, set(), 0
    for pid, (up, _) in ps.items(): kids.setdefault(up, []).append(pid)
    for one in some:
        if one['state'] != 'in': continue
        tree, todo = {one['pid']}, [one['pid']]
        while todo:
            for kid in kids.get(todo.pop(), []):
                if kid not in tree: tree.add(kid); todo.append(kid)
        one['holds'] = sum(mem.get(pid, 0) for pid in tree - taken); taken |= tree
        claimed += max(one['holds'], one['gb'])
    total = float(os.environ.get('ROOM_TOTAL') or int(subprocess.run(['/usr/sbin/sysctl', '-n', 'hw.memsize'], capture_output=True, text=True).stdout) / 2**30)
    others = float(os.environ.get('ROOM_OTHERS') or sum(gb for pid, gb in mem.items() if pid not in taken))
    idle = 0 if city_runs() else swapped() / 2
    return total - SPARE - others - claimed + idle, f'{total:.0f} GB in all, {others:.0f} outside the line, {claimed:.0f} for those in it, {SPARE} left over' + (f', {idle:.0f} idle in the swap file' if idle >= .5 else '')


def disk(at): return float(os.environ.get('ROOM_DISK') or shutil.disk_usage(at).free / 1e9)


def write(at, one):
    path = os.path.join(at, f"{one['pid']}.json")
    with open(path + '.new', 'w') as f: json.dump({k: v for k, v in one.items() if k != 'holds'}, f)
    os.replace(path + '.new', path)


def locked(at):
    f = open(os.path.join(at, 'lock'), 'w'); fcntl.flock(f, fcntl.LOCK_EX); return f      # (let go when it is closed)


def inside(ps, some):
    """is this already part of a run that has a place?"""
    try: place = int(os.environ.get('ROOM_PLACE', '0'))
    except ValueError: return False
    return any(one['pid'] == place and one['state'] == 'in' for one in some) or place < 0


def take(pid, gb, kind, what, small=False):
    at, ps = folder(), programs()
    if pid not in ps: sys.exit(f'no program {pid}')
    one = dict(pid=pid, born=ps[pid][1], by=os.getpid(), gb=gb, kind=kind, what=' '.join(what.split())[:90], came=time.time(), state='waits', small=small and gb <= 1.5 and kind in ('strength', 'types'))
    with locked(at):
        some = entries(at, ps)
        if inside(ps, some) or any(o['pid'] == pid and o['state'] == 'in' for o in some): return
        write(at, one)
    said, reason, first, mem, looks = 0, '', None, None, []
    while True:
        with locked(at):
            ps = programs()
            if pid not in ps or ps[pid][1] != one['born']: sys.exit(1)                     # whoever asked is gone
            some = entries(at, ps); line = sorted((o for o in some if o['state'] == 'waits'), key=order); running = [o for o in some if o['state'] == 'in']
            ahead = next((n for n, o in enumerate(line) if o['pid'] == pid), 0); left = disk(at)
            if left < DISK: why = f'nobody new gets in: {left:.1f} GB of disk free, under {DISK}'
            elif ahead: why, first, mem = f"{ahead} ahead of you, first {line[0]['what']}", None, None
            else:
                first = first or time.time(); why = ''
                if mem is not None:
                    free, parts = fits(some, ps, mem)
                    if free >= gb or (not running and time.time() - first > ALONE and not (free + SPARE < 4 and city_runs())):
                        one.update(state='in', since=time.time()); write(at, one)
                        if said: print(f'In, after {time.time() - one["came"]:.0f} s.', flush=True)
                        return
                    why = f'you are first; {gb:g} GB do not fit yet, {max(free, 0):.0f} free ({parts})'
            if why and one['small'] and left >= DISK and city_runs():
                free, out = physical(); looks = [l for l in looks if l[1] == out] + [(time.time(), out)]
                inside_now = sum(1 for o in running if o.get('door')); before = sum(1 for o in line if o.get('small') and o['came'] < one['came'])
                if inside_now + before >= 2: why += '; the small door is taken by two'
                elif free < 8: why += f'; the small door is shut: {free:.1f} GB physically free, under 8'
                elif time.time() - looks[0][0] < 5: why += '; the small door opens when nothing has gone to the swap file for five seconds'
                else:
                    one.update(state='in', door=True, since=time.time()); write(at, one)
                    print(f'In by the small door, after {time.time() - one["came"]:.0f} s.', flush=True)
                    return
        if why and (time.time() - said > 60 or (why[:12] != reason and time.time() - said > 5)):
            print(f'Waiting for memory: {why}.' + (' In: ' + '; '.join(f"{o['what']} ({o['gb']:g} GB)" for o in running) if running else ''), flush=True)
            said, reason = time.time(), why[:12]
        if why: time.sleep(2)
        mem = None if ahead or left < DISK else {} if 'ROOM_OTHERS' in os.environ else footprints()                               # (a second's work, so outside the lock)


def drop(pid):
    at = folder()
    with locked(at):
        try: os.remove(os.path.join(at, f'{pid}.json'))
        except FileNotFoundError: pass


def show():
    at = folder()
    with locked(at): ps = programs(); some = entries(at, ps)
    free, parts = fits(some, ps, footprints()); left = disk(at)
    print(f'{free:.0f} GB free for new runs ({parts}); {left:.1f} GB of disk free' + (f', under {DISK}: nobody new gets in' if left < DISK else ''))
    for one in sorted(some, key=lambda o: (o['state'] != 'in', *order(o))):
        print(f"  {'in   ' if one['state'] == 'in' else 'waits'} {(time.time() - one.get('since', one['came'])) / 60:4.0f} min  {one['kind']:8s} asked {one['gb']:g} GB"
              + (f", holds {one['holds']:.1f}" if 'holds' in one else '') + (', by the small door' if one.get('door') else '') + f"  {one['what']}, process {one['pid']}")


def main():
    rest = sys.argv[1:]; command = []
    if '--' in rest: command = rest[rest.index('--') + 1:]; rest = rest[:rest.index('--')]
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('do', choices=['take', 'drop', 'run', 'list']); p.add_argument('--pid', type=int); p.add_argument('--gb', type=float, default=4)
    p.add_argument('--kind', choices=KINDS, default='strength'); p.add_argument('--what', default=''); p.add_argument('--small', action='store_true')
    a = p.parse_args(rest)
    if a.do == 'list': return show()
    if a.do == 'run':
        if not command: p.error('run needs -- COMMAND')
        take(os.getpid(), a.gb, a.kind, a.what or ' '.join(os.path.basename(w) for w in command), a.small)
        os.environ.setdefault('ROOM_PLACE', str(os.getpid()))
        os.execvp(command[0], command)                                                    # keeps the number, and so the place
    if not a.pid: p.error('which --pid?')
    if a.do == 'drop': return drop(a.pid)
    take(a.pid, a.gb, a.kind, a.what, a.small)


if __name__ == '__main__':
    try: main()
    except KeyboardInterrupt: sys.exit(130)
