"""Run the new tool on test cities and set it beside what the present tool said.   python compare.py [names] [--args ...]"""
import sys, os, json, subprocess, re, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
import numpy as np
SAVED = '--saved' in sys.argv and not sys.argv.remove('--saved')
def state(path):
    b = open(path, 'rb').read(); n = b.index(b'\n'); h = json.loads(b[:n]); o = n+1; d = dict(rounds=h['rounds'], words=h['words'])
    for name, ty, r, c in h['arrays']: k = r*c; d[name] = np.frombuffer(b, ty, k, o).reshape((r, c) if c > 1 else r); o += k*np.dtype(ty).itemsize
    return d
def order(ja, jb, jp, earth): return np.lexsort((np.round(jp[:, 2], 4), np.round(jp[:, 1], 4), np.round(jp[:, 0], 4), np.maximum(ja, jb), np.minimum(ja, jb)))
def one(n, spec, extra=()):
    ref = f'{HERE}/{os.environ.get("REF", "ref")}/{n}'
    cmd = [HERE+'/stand', 'blast' if spec['blast'] else 'check', f'{HERE}/in/{n}.json', '--quiet', '--times', '--again', '--state', f'{HERE}/out/{n}.bin', '--report', f'{HERE}/out/{n}.json', '--rounds', str(spec['rounds']), *extra]
    if spec['blast']: cmd += ['--at', ','.join(map(str, spec['blast'][0])), '--radius', str(spec['blast'][1])]
    if SAVED: p = subprocess.CompletedProcess(cmd, 0, open(f'{HERE}/out/{n}.txt').read(), '')      # it ran earlier: ./stand ... --state out/<name>.bin > out/<name>.txt
    else: p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode > 1: print(n, 'FAILED', p.stdout[-300:], p.stderr[-300:]); return
    m = re.search(r'cpu ([\d.]+) s, wall ([\d.]+) s, peak memory (\d+) MB', p.stdout); cost = f"cpu {m[1]} wall {m[2]} {m[3]} MB; "+p.stdout.strip().splitlines()[-1].strip()[:150]
    if not os.path.exists(ref+'.npz'): print(f'{n:24s} (nothing to compare with) {cost}'); return
    z = np.load(ref+'.npz'); s = state(f'{HERE}/out/{n}.bin'); r = json.load(open(ref+'.json')); bad = []
    if len(z['pc']) != len(s['pc']) or np.abs(z['pos']-s['pos']).max() > 1e-6 or np.abs(z['half']-s['half']).max() > 1e-6: bad.append('BLOCKS DIFFER')
    if len(z['ja']) != len(s['ja']): bad.append(f"JOINTS {len(z['ja'])} {len(s['ja'])}"); print(n, bad); return
    a, b = order(z['ja'], z['jb'], z['jp'], z['earth']), order(s['ja'], s['jb'], s['jp'], s['earth'])
    for k in ('ja', 'jb', 'jt', 'earth', 'basal'):
        if (z[k][a] != s[k][b]).any(): bad.append(f'{k} differs at {(z[k][a] != s[k][b]).sum()}')
    kd = np.abs(z['k'][a]-s['k'][b])/(np.abs(z['k'][a])+1); ld = np.abs(z['lim'][a][:, :4]-s['lim'][b])/(np.abs(s['lim'][b])+1e-9)
    if kd.max() > 1e-5: bad.append(f'stiffness {kd.max():.2g}')
    if ld.max() > 1e-5: bad.append(f'limits {ld.max():.2g}')
    if np.abs(z['wx']-s['wx']).max() > 1e-6*(1+np.abs(z['wx']).max()): bad.append('wind')
    f0, f1 = z['fell'] >= 0, s['fell'] >= 0; when = (z['fell'] != s['fell']).sum(); np_ = z['pc'].max()+1; p0, p1 = (np.bincount(z['pc'], w, np_) > 0 for w in (f0, f1)); note = f"fell {f0.sum()} / {f1.sum()} blocks, {(f0 != f1).sum()} differ, {when} in another round; pieces {p0.sum()} / {p1.sum()}, {(p0 != p1).sum()} differ; rounds {r['summary']['rounds']} / {s['rounds']}"
    load = ''
    if 'use' in s and len(z['use']) == len(s['use']):
        u0, u1 = z['use'][a], s['use'][b]; c0, c1 = z['cut'], s['cut']; q0, q1 = np.concatenate([u0, c0]), np.concatenate([u1, c1]); big = np.maximum(q0, q1) > .05; e = np.abs(q1-q0)/np.maximum(np.maximum(q0, q1), .05)
        load = f"; load: worst {100*(e[big].max() if big.any() else 0):.2f}% off, {(e[big] > .03).sum()} of {big.sum()} over 3%; hardest {q0.max():.3f} / {q1.max():.3f}; tip {z['tip'].max():.3f} / {s['tip'].max():.3f}; sway {z['rho'].max():.3f} / {s['rho'].max():.3f}"
    ok = not bad and (f0 == f1).all(); print(f"{'same' if ok else 'DIFF'} {n:24s} {note}{load} {' '.join(bad)} | was cpu {r['cpu']:.1f}, {cost}", flush=True)
if __name__ == '__main__':
    L = json.load(open(HERE+'/in/list.json')); os.makedirs(HERE+'/out', exist_ok=True); i = sys.argv.index('--args') if '--args' in sys.argv else len(sys.argv); names = sys.argv[1:i] or [n for n in L if not n.startswith('game')]
    for n in names: one(n, L[n], sys.argv[i+1:])
