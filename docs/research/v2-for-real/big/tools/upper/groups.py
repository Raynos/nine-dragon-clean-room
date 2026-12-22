"""One test group through the shared runner, teststand.run(), and nothing of my own in between:   G="u.v*" python groups.py NAME      (in a folder with a finished build)
WIND, LOAD, FINE, ROUNDS as teststand.py reads them. Pins that hold like clamps are listed and the run goes on, but then the line VERDICT says there is none.  @walks stands for every walk from roof to roof with all it hangs on"""
import os,sys,io,contextlib
name=(sys.argv[1:] or ['?'])[0]; sys.argv=['groups.py']; os.environ['PINS']='1'; sys.path.insert(0,os.getcwd())
import careful as C
T=C.T; out=io.StringIO()
class Both:
    def write(self,s): out.write(s); return sys.__stdout__.write(s)
    def flush(self): sys.__stdout__.flush()
with contextlib.redirect_stdout(Both()):
    try: r=T.run(C.widen(os.environ['G']),v=1,name=name)
    except SystemExit as e: print('VERDICT',name,'none:',e); sys.exit(1)
import re,subprocess
h=os.environ['COLLAPSE']; core=subprocess.run(['git','-C',h,'log','-1','--format=%h','--','core.py'],capture_output=True,text=True).stdout.strip()+('+' if subprocess.run(['git','-C',h,'diff','--quiet','HEAD','--','core.py']).returncode else '')      # which tester said it; + means its file differs from what is committed
m=re.search(r'NOT PINS: (\d+)',out.getvalue()); bad=int(m[1]) if m else 0
print('VERDICT',name,'fell',r['fell'],'of',r['of'],'| bad pins',bad,'| over 100%',sum(h[1]>=100 for h in r['hot']),'| lean',r['lean'],'| on air',len(r['onair']),'| no verdict, clamps' if bad else '| big blocks' if os.environ.get('FINE','0') in('','0') else '| small blocks','| core.py',core)
