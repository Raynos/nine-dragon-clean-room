"""One test group through the shared runner, teststand.run(), and nothing of my own in between:   G="u.v*" python groups.py NAME      (in a folder with a finished build)
WIND, LOAD, FINE, ROUNDS as teststand.py reads them. Pins that hold like clamps are listed and the run goes on, but then the line VERDICT says there is none.  @walks stands for every walk from roof to roof with all it hangs on"""
import os,sys,io,contextlib
os.environ['VECLIB_MAXIMUM_THREADS']='1'      # before numpy loads, or the last digit differs from run to run
name=(sys.argv[1:] or ['?'])[0]; sys.argv=['groups.py']; os.environ['PINS']='1'; sys.path.insert(0,os.getcwd())
import careful as C
T=C.T; out=io.StringIO()
KEEP=[]; _feet=T.feet
def feet(r): KEEP.append(r); return _feet(r)
T.feet=feet                                                  # the finished run itself, for what core.py says of it: is it an answer at all?
def answer(r):
    c=r.c; name=lambda j:c.pieces[c.pc[c.jb[j]]]['id']; w=sorted(r.sunk.items(),key=lambda t:-t[1][0])
    up=sorted({name(j) for j in np.flatnonzero(np.asarray(r.raised)&c.basal)})
    return '| verdict %s | no rest %s | sunk %s | skids %d | feet that lift %s'%(bool(r.verdict),' '.join([str(len(r.norest))]+list(map(str,r.norest))[:3]),' '.join([str(len(w))]+['%s %.0f mm'%(name(j),1000*d) for j,(d,_) in w[:3]]),int(np.asarray(r.skids).any(0).sum()),' '.join([str(len(up))]+up[:3]))
import numpy as np
class Both:
    def write(self,s): out.write(s); return sys.__stdout__.write(s)
    def flush(self): sys.__stdout__.flush()
with contextlib.redirect_stdout(Both()):
    try: r=T.run(C.widen(os.environ['G']),v=int(os.environ.get('V') or 3),name=name)
    except SystemExit as e: print('VERDICT',name,'none:',e); sys.exit(1)
import re,subprocess
def pinned(h):
    """a copy of an older tester outside the tree says in COMMIT which one it is: only believed if its file is that commit's, bit for bit"""
    if not os.path.exists(h+'/COMMIT'): return None
    g=lambda *a:subprocess.run(['git',*a],capture_output=True,text=True).stdout.strip(); c=open(h+'/COMMIT').read().split()[0]; return c+('' if g('hash-object',os.path.realpath(h+'/core.py'))==g('rev-parse',c+':docs/research/v2-for-real/big/tools/collapse/core.py') else '+')
h=os.environ['COLLAPSE']; core=pinned(h) or subprocess.run(['git','-C',h,'log','-1','--format=%h','--','core.py'],capture_output=True,text=True).stdout.strip()+('+' if subprocess.run(['git','-C',h,'diff','--quiet','HEAD','--','core.py']).returncode else '')      # which tester said it; + means its file differs from what is committed
m=re.search(r'NOT PINS: (\d+)',out.getvalue()); bad=int(m[1]) if m else 0
print('VERDICT',name,'fell',r['fell'],'of',r['of'],'| bad pins',bad,'| over 100%',sum(h[1]>=100 for h in r['hot']),'| lean',r['lean'],'| on air',len(r['onair']),'| no verdict, clamps' if bad else '| big blocks' if os.environ.get('FINE','0') in('','0') else '| small blocks',answer(KEEP[-1]) if KEEP else '| verdict not told',*(('| deepest foot %.0f mm'%(1000*r['feet']['deep'][0]),r['feet']['deep'][1]) if r.get('feet') else ()),'| storm',os.environ.get('WIND','0'),'streets','EMPTY' if os.environ.get('EMPTY')=='1' else 'full','| core.py',core)
