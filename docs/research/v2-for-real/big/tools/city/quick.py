"""quick.py part[,part] [part ...] [load=2] [wind=1.5] [raw=1] [real=1] [fine=1] [-v] [-vv]
Builds the city from this folder in a throwaway copy and tests parts of it with the fast tester (collapse-fast), a few seconds a part.
city=none (the default) builds the skeleton alone; city=band,under,upper or city=all builds more. city=newtower builds only the bones of the New Tower. real=1 uses the repaired tester in ../collapse: slower, and it alone decides.
fine=1 cuts every big block small, so that none can hide its own bending. -v shows what goes first, -vv the hardest worked pieces too."""
import os; os.environ['VECLIB_MAXIMUM_THREADS']='1'      # before numpy is loaded, or core.py gives another last digit each time. Set outright: mini-run.sh exports a higher number
import sys, time, shutil, subprocess, tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
def words():
    """every word teststand.py asks a piece for must be on the list that the drawing passes on, in both files that write it. 'frame' once was not: the temple's timber posts were tested as concrete"""
    import re
    t=open(HERE+'/teststand.py').read(); ask=set(re.findall(r"\bq\.get\('(\w+)'",t))|set(re.findall(r"\bq\['(\w+)'\]",t)); bad=[]
    for f in ('scene.py','sight.py'): l=set(re.findall(r"'(\w+)'",re.search(r"if k in\(([^)]*)\)",open(HERE+'/'+f).read()).group(1))); bad+=[f'{w} ({f})' for w in sorted(ask-l-NOT_DRAWN)]
    if bad: sys.exit('teststand.py asks pieces for words that the drawing does not pass on: '+', '.join(bad)+'. Put them on the list, or they are never seen')
NOT_DRAWN={'all','fell','limit','load','reason','round'}      # words of the result, not of a piece
def build(tmp,city):
    words()
    shutil.copytree(HERE,tmp+'/city',ignore=shutil.ignore_patterns('*.jpg','*.npy','*.bin','*.ppm','__pycache__','look','pieces.json','fixed.json')); open(tmp+'/.city-root','w').close(); 'newtower' in city and shutil.copy(ROOT+'/upper/upper_g.py',tmp+'/city/upper_g.txt')
    e=dict(os.environ,PYTHONDONTWRITEBYTECODE='1'); e.pop('CITY',None)
    if city!='all': e['CITY']=city
    p=subprocess.run([sys.executable,'sight.py'],cwd=tmp+'/city',env=e,capture_output=True,text=True)
    if p.returncode or not os.path.exists(tmp+'/city/pieces.json'): print(p.stdout[-1500:],p.stderr[-3000:]); sys.exit('CITY BUILD FAILED')
if __name__=='__main__':
    A=sys.argv[1:]; opt=dict(a.split('=',1) for a in A if '=' in a); v=sum(a.count('v') for a in A if a.startswith('-')); parts=[a for a in A if '=' not in a and not a.startswith('-')]
    with tempfile.TemporaryDirectory() as tmp:
        t=time.time(); build(tmp,opt.pop('city','none')); print(f'built in {time.time()-t:.0f} s',flush=True)
        os.chdir(tmp+'/city'); sys.path[:0]=[tmp+'/city',ROOT+'/collapse-fast']; os.environ.setdefault('COLLAPSE',ROOT+'/collapse'); sys.argv=['teststand.py']
        for k,x in opt.items(): os.environ[k.upper()]=x
        import teststand as T, stand
        for p in parts: T.run(p,v=v,tester=None if opt.get('real') or opt.get('old') else stand)
        os.chdir(HERE)
