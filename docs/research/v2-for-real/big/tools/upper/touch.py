"""Pieces that should be cast to a bolt or to the rock and touch none of it: in the test nothing holds them there.
  touch.py BUILD ['u.*']      BUILD holds pieces.json and the runner of the same draft. Says 0, or names them and ends with 1"""
import os,sys,json,io,contextlib,re
if __name__=='__main__':
    os.environ['VECLIB_MAXIMUM_THREADS']='1'; b=os.path.abspath(sys.argv[1]); pat=(sys.argv[2:]+['u.*'])[0]; here=os.path.dirname(os.path.abspath(__file__)); os.environ.setdefault('COLLAPSE',here+'/../collapse'); os.environ.setdefault('FASTDIR',here+'/../collapse-fast')
    os.chdir(b); sys.path.insert(0,b); sys.argv=['x']; out=io.StringIO()
    with contextlib.redirect_stdout(out):
        import careful as C; T=C.T; d,_=T.export([json.loads(json.dumps(q)) for q in T.pick(pat)],'x'); T.touching(d,T.City(json.loads(json.dumps(d)),log=lambda *a:None))
    n=sorted(set(re.findall(r'NOT TOUCHING: (\S+)',out.getvalue()))); w=sum(1 for j in d['joints'] if str(j.get('b','')).startswith('bolt.') or str(j.get('a','')).startswith('bolt.')); print('joints with bolts',w,'| cast to something they do not touch:',len(n),n[:60]); sys.exit(bool(n))
