"""Does both.py notice when the fast tester goes wrong? Each fault below is put into a copy of keep.c or fastcore.py, and the copy must then differ from core.py.

    python planted.py               every fault; ends with 1 if one goes unnoticed, or if the unchanged copy differs
    python planted.py k_slide ...   these only

One fault is missing here, as core.py never asks for what would show it: joints that the sum of a gust
does not name stay in it. test_keep.py has that one.

Most of the list, and the seven cities of loose.json, are from the testers who attacked fastcore.py on 22 December."""
import os, shutil, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); C, Y = 'keep.c', 'fastcore.py'; SAME = 'if (!memcmp(q->k+6*j, v, 48)) return;'
FAULTS = {
    'none': ('unchanged', []),
    'parent': ('the front above a changed front is not redone', [(C, 'if (q->par[s] >= 0) q->dirty[q->par[s]] = 1; }\n', '}\n')]),
    'a_side': ('the block on the a side of a changed joint is not marked', [(C, 'if (a >= 0) q->bdirty[a] = 1;', '')]),
    'slot_off': ('what couples two blocks is not redone when their joint goes off', [(C, 'if (q->slot[j] >= 0) q->sdirty[q->slot[j]] = 1; };', 'if (q->slot[j] >= 0 && v != none) q->sdirty[q->slot[j]] = 1; };')]),
    'memo_rhs1': ('the memory compares the first load case only', [(C, 'for (int h = 0; h < m && !c; h++) c = memcmp', 'for (int h = 0; h < 1 && !c; h++) c = memcmp')]),
    'memo_nofver': ('the memory does not look whether the sum has changed', [(C, 'o->when[t] < 0 || o->when[t] < q->fver[s]', 'o->when[t] < 0')]),
    'when_late': ('the memory is dated one step too late', [(C, 'o->when[t] = q->now_; else', 'o->when[t] = q->now_+1; else')]),
    'whole_named': ('joints that a whole sum does not name stay in it', [(C, 'if (q->stamp[j] != st) set(j, none);', '{ }')]),
    'stale_W': ('the way down overwrites what was handed up, which the next solve builds on', [(C, 'double *V = W; if (o && o->W) {', 'double *V = W; if (0) {')]),
    'redo_parent': ('a front above a redone one keeps its old half answer', [(C, 'if (redo[s] && q->par[s] >= 0) redo[q->par[s]] = 1;', '{ }')]),
    'diag': ('a changed diagonal is not noticed', [(C, 'memcpy(q->dg+6*b, d+6*(long)i, 48); q->bdirty[q->pos[b]] = 1;', 'memcpy(q->dg+6*b, d+6*(long)i, 48);')]),
    'wait_all': ('a front at the top waits for children that are not redone, and so is left out', [(C, 'w += q->dirty[q->ch[e]]; atomic', 'w += 1; atomic')]),
    'k_hinge': ('a joint that begins to turn is not noticed', [(C, SAME, 'if (!memcmp(q->k+6*j, v, 32)) return;')]),
    'k_slide': ('a joint that begins to slide is not noticed', [(C, SAME, 'if (!memcmp(q->k+6*j, v, 8) && !memcmp(q->k+6*j+3, v+3, 24)) return;')]),
    'k_slip': ('a joint that gives lengthways is not noticed', [(C, SAME, 'if (!memcmp(q->k+6*j+1, v+1, 40)) return;')]),
    'grip': ('a sliding foot whose grip changes from try to try in a gust is not noticed', [(C, SAME, 'if (!memcmp(q->k+6*j, v, 48) || (!whole && v[0] == q->k[6*j] && !memcmp(q->k+6*j+4, v+4, 16) && v[1] > 0 && q->k[6*j+1] > 0)) return;')]),
    'grip_weight': ('the same in the sum under weight, where a foot slides too', [(C, SAME, 'if (!memcmp(q->k+6*j, v, 48) || (whole && v[0] == q->k[6*j] && !memcmp(q->k+6*j+4, v+4, 16) && v[1] > 0 && q->k[6*j+1] > 0)) return;')]),
    'may_lean_no4': ('joints leant on later are not in the order, and nobody makes a new one', [(Y, 'may = run.on | c.lean & ~run.tried & run.alive[c.jb] & run.alive[c.ja] | run._open(); z', 'may = run.on.copy(); z'), (C, 'if (lost) return -4;', '')]),
    'trembles': ('the solver gives another thirteenth digit each time', [(Y, "if K.keep_solve(q.p, len(idx), P(idx), x, m, place): raise RuntimeError('solve failed')", "if K.keep_solve(q.p, len(idx), P(idx), x, m, place): raise RuntimeError('solve failed')\n        np.ctypeslib.as_array(C.cast(x, C.POINTER(C.c_double)), (m*len(idx)*6,))[:] *= 1+1e-13*np.random.random()")]),
    'later_first': ('the load cases that were put off are filled in for the first step', [(Y, 'run.later = (s, u, u[1:].copy())', 'run.later = run.later or (s, u, u[1:].copy())')]),
}


def one(name, sets=('loose', 'legs', 'feet', 'fooled')):
    """What both.py says of a copy with this fault: '' if it finds nothing."""
    with tempfile.TemporaryDirectory(prefix='planted-') as box:
        new = box+'/collapse-fast'; shutil.copytree(HERE, new, ignore=shutil.ignore_patterns('__pycache__', '*.dylib', '*.so', '*.o', '.*')); [os.symlink(os.path.dirname(HERE)+'/'+f, box+'/'+f) for f in ('collapse', 'city')]
        for f, a, b in FAULTS[name][1]:
            s = open(f'{new}/{f}').read(); assert s.count(a) == 1, f'{name}: its place in {f} is found {s.count(a)} times, so mend planted.py: {a[:60]}'; open(f'{new}/{f}', 'w').write(s.replace(a, b))
        for s in sets:
            r = subprocess.run([sys.executable, new+'/both.py', s], capture_output=True, text=True, env=dict(os.environ, PYTHONDONTWRITEBYTECODE='1')); hit = [l.strip() for l in r.stdout.splitlines() if l.startswith(('KINDER', 'differ', 'NO ANSWER', 'UNSTEADY'))]
            if hit: return f'{s}: {len(hit)} cities, first {hit[0][:110]}'
            if r.returncode: return f'{s}: ended with an error, which proves nothing: '+(r.stderr.strip().splitlines() or [''])[-1][:110] if name == 'none' else f'ERROR {s}: '+(r.stderr.strip().splitlines() or [''])[-1][:110]
    return ''


if __name__ == '__main__':
    t = time.time(); L = sys.argv[1:] or list(FAULTS); bad = 0
    with ThreadPoolExecutor(2) as pool:
        for n, said in zip(L, pool.map(one, L)): good = (not said) == (n == 'none') and not said.startswith('ERROR'); bad += not good; print(f"{'ok ' if good else 'BAD'} {n:13} {FAULTS[n][0]}: {said or 'nothing found'}", flush=True)
    print(f'{bad} wrong of {len(L)}, {time.time()-t:.0f} s'); sys.exit(bad > 0)
