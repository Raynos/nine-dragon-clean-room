"""Memory limit of one mini-run.sh job, which starts this beside itself.
    mini-watch.py PID GB FOLDER
Adds up the memory of all that PID has started, squeezed and moved to disk included (what top shows as MEM; rss leaves
that out). Above GB it ends them, never PID itself nor anything else, and writes FOLDER/.stopped.
FOLDER/.peak holds the most seen so far. Without a limit two runaway runs took 95 GB and nearly filled the disk."""
import ctypes, os, signal, subprocess, sys, time

lib = ctypes.CDLL('/usr/lib/libproc.dylib')


def memory(pid):
    a = (ctypes.c_uint64 * 64)()                                # rusage_info_v4: 16 bytes of uuid, then ri_phys_footprint is the 8th number
    return a[9] if lib.proc_pid_rusage(pid, 4, ctypes.byref(a)) == 0 else 0


def started_by(root):
    kids, names = {}, {}
    for line in subprocess.run(['ps', '-axo', 'pid=,ppid=,comm='], capture_output=True, text=True).stdout.splitlines():
        pid, up, name = line.split(None, 2)
        kids.setdefault(int(up), []).append(int(pid)); names[int(pid)] = os.path.basename(name)
    found, todo = [], [root]
    while todo:
        for pid in kids.get(todo.pop(), []):
            if pid != os.getpid(): found.append(pid); todo.append(pid)
    return root in names, [p for p in found if names[p] != 'tee']


def parent(pid):
    return int(subprocess.run(['ps', '-o', 'ppid=', '-p', str(pid)], capture_output=True, text=True).stdout.strip() or 0)


def main():
    root, limit, folder = int(sys.argv[1]), float(sys.argv[2]), sys.argv[3]
    peak, starter = 0, parent(root)
    while True:
        alive, pids = started_by(root)
        if not alive: return
        if starter > 1 and parent(root) != starter:             # whoever waits for this run was ended: it ends too, instead of going on for nothing
            for pid in [root] + pids:
                try: os.kill(pid, signal.SIGTERM)
                except ProcessLookupError: pass
            return
        gb = sum(map(memory, pids)) / 2**30
        try:
            if gb > peak:
                peak = gb
                with open(folder + '/.peak', 'w') as f: f.write(f'{peak:.1f}')
            if gb > limit:
                with open(folder + '/.stopped', 'w') as f: f.write(f'{gb:.1f}')
        except FileNotFoundError: return                        # the job is over and its folder gone
        if gb > limit:
            for pid in pids:
                try: os.kill(pid, signal.SIGKILL)
                except ProcessLookupError: pass
        time.sleep(.5)


if __name__ == '__main__': main()
