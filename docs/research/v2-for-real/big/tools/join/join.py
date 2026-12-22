"""Make one city out of the skeleton, the under city and the upper city, as they stand at this moment.

    ./join.sh            join, build, and write down which version of every file went in

The three working folders are only read. Everything is made in $JOIN_DIR (default: ../mini/join):
    city/ under/ upper/   a frozen copy of the sources, so a result always belongs to one version
    all/                  the joined city: pieces.json, fixed.json, prims.npy, walk.json, and the scripts that made them
    versions.json         a hash and the last commit of every file that went in
Shared files (kit, skeleton, band, ground, districts, scene, teststand ...) come from city/. The halves bring under.py, places.py, life.py
and upper_*.py, and their own additions to the drawing and to the export, which are put on by their own scripts (patch_ts.py, sync.py)."""
import os, re, sys, shutil, subprocess, hashlib, json, time
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('CITY_TOOLS') or os.path.dirname(HERE); GOOD=(os.environ.get('JOIN_DIR') or R+'/mini/join').rstrip('/'); D=GOOD+'.next'      # built beside the last good city, and put in its place only when it builds
SHARED='ground districts kit skeleton band scene shot sheet check measure sight teststand sun support cams city'.split()
def sha(p): return hashlib.sha1(open(p,'rb').read()).hexdigest()[:10]
def sources():
    s={}
    for f in SHARED: s[f'city/{f}.py']=f'{R}/city/{f}.py'
    more=True                                             # and whatever helper they import in their turn, such as wind.py
    while more:
        need={m for f in list(s) if f.startswith('city/') for l in open(s[f]) if re.match(r'\s*(import|from) ',l) for m in re.findall(r'[a-z_]+',l.split('#')[0]) if os.path.exists(f'{R}/city/{m}.py') and f'city/{m}.py' not in s and m not in ('under','upper','newtower','quick')}; more=bool(need)
        for m in need: s[f'city/{m}.py']=f'{R}/city/{m}.py'
    s['city/look.c']=f'{R}/city/look.c'
    for f in ('under','places','life','patch_ts','mycams'): s[f'under/{f}.py']=f'{R}/under/{f}.py'
    for f in sorted(os.listdir(R+'/upper')):
        if f.endswith('.py') and (f.startswith('upper_') and len(f)==10 or f in ('join.py','sync.py','mytest.py','careful.py','mycams.py','morecams.py')): s['upper/'+f]=f'{R}/upper/{f}'
    return {k:v for k,v in s.items() if os.path.exists(v)}
def freeze():
    """copy, then look again: a file saved while it was being copied is copied once more"""
    for _ in range(5):
        S=sources(); h={k:sha(v) for k,v in S.items()}
        for k in ('city','under','upper','all'): shutil.rmtree(f'{D}/{k}',ignore_errors=True); os.makedirs(f'{D}/{k}')
        for k,v in S.items(): shutil.copy2(v,f'{D}/{k}')
        S2=sources()
        if S2.keys()==S.keys() and all(sha(S2[k])==h[k]==sha(f'{D}/{k}') for k in S2): return S,h
        time.sleep(2)
    sys.exit('the sources kept changing while they were copied: try again')
def run(cmd,cwd,**env):
    p=subprocess.run(cmd,cwd=cwd,env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1',**env),capture_output=True,text=True)
    with open(D+'/log.txt','a') as f: f.write(f'$ {cmd}\n{p.stdout}{p.stderr}\n')
    if p.returncode: print(p.stdout[-1500:],p.stderr[-4000:]); sys.exit(f'FAILED: {cmd}. The last good city in {GOOD} is unchanged. If somebody was in the middle of an edit, run it again.')
    return p.stdout
def put(path,pairs):
    """change a joined copy, and stop if the line is not there exactly once"""
    t=open(path).read()
    for a,b in pairs:
        if t.count(a)!=1: sys.exit(f'{path}: expected once, found {t.count(a)} times: {a[:80]}')
        t=t.replace(a,b)
    open(path,'w').write(t)
# Mends to the joined copy only, each waiting for the owner of the file. Once the owner has mended it the line is no longer found, and the mend drops out by itself
MENDS=[('kit.py',"dist=P[-1]['dist'],em=0,arch=(L/2-1.6,0,rise-.3),p=())","dist=P[-1]['dist'],em=0,arch=(L/2-1.6,0,rise-.3),p=(),own=OWNER[0])",'viaduct() adds its haunches with no owner, and the upper city stops on them')]
if __name__=='__main__':
    shutil.rmtree(D,ignore_errors=True); os.makedirs(D); open(D+'/log.txt','w').close(); open(D+'/.city-root','w').close(); t0=time.time(); S,h=freeze(); A=D+'/all'; py=sys.executable
    # 1. the shared files, always the skeleton's own
    for f in os.listdir(D+'/city'): shutil.copy2(f'{D}/city/{f}',A)
    # 2. the halves
    for f in ('under','places','life'): shutil.copy2(f'{D}/under/{f}.py',A)
    run([py,'join.py'],D+'/upper'); shutil.copy2(D+'/upper/upper.py',A)
    for f in ('mytest','careful'): shutil.copy2(f'{D}/upper/{f}.py',A)
    # 3. what the halves add to the shared scripts. The export list first: without it the tests would measure the wrong thing and say nothing
    put(A+'/scene.py',[("'truss','gap'","'truss','tm','peg','raw','tie','pend','cut','mess','gap'"),("pickle.dump(WALK,open('walk.pkl','wb'))","json.dump(WALK,open('walk.json','w'),default=float); json.dump(PLACED,open('placed.json','w'),default=float); json.dump({q['id']:dict(mat=q['mat'],col=q['col'],em=q['em'],p=q['p'],seed=q.get('seed',(i*7919)%9973),**(dict(open=[q['size'][2]-q['draw'][0][1][2],q['draw'][1][2]]) if len(q.get('draw') or ())==2 else {})) for i,q in enumerate(P)},open('look.json','w'),default=float)")])
    shutil.copy2(D+'/under/patch_ts.py',A); run([py,'patch_ts.py'],A); os.remove(A+'/patch_ts.py')
    u=open(D+'/upper/sync.py').read(); a,b=u.index("t=open(B+'look.c').read(); a=\"b=mul"),u.index('# my own copy of the export'); exec(u[a:b],dict(B=A+'/',A=A+'/'))      # the upper city's dry paving and its low sun
    s=open(A+'/scene.py').read(); assert "q.get('draw')" in s and "'pend','cut'" in s and 'holes.npy' in s
    s=open(A+'/teststand.py').read(); assert 'peg.' in s and "q.get('pend')" in s and 'grout.' in s and "w.get('bolt')" in s
    mended=[]
    for f,a,b,why in MENDS:
        s=open(f'{A}/{f}').read()
        if s.count(a)==1: open(f'{A}/{f}','w').write(s.replace(a,b)); mended.append(f'{f}: {why}')
    # 4. the drawing program, then the city itself
    put(A+'/look.c',[('static void APPLY4(','static void APPLY4_as_written(')]); run(['clang','-O3','-mcpu=native','-include',R+'/cap.h','-Wno-unused-function','look.c','-o','look'],A)
    for f in ('collapse','collapse-fast'):
        if not os.path.lexists(f'{D}/{f}'): os.symlink(f'{R}/{f}',f'{D}/{f}')
    # the old tester (city/proof/tester2) is left out on purpose: it was fooled 35 times in 47. A teststand.py that still asks for it stops here, and does not answer wrongly
    t1=time.time(); out=run([py,'scene.py'],A,CITY='band,under,upper')
    P=json.load(open(A+'/pieces.json')); n={}
    for q in P: n[q['own']]=n.get(q['own'],0)+1
    git=lambda *a:subprocess.run(['git',*a],cwd=R,capture_output=True,text=True).stdout; dirty=[l[3:] for l in git('status','--porcelain','--','.').splitlines()]
    V=dict(joined=time.strftime('%Y-%m-%d %H:%M:%S'),pieces=n,files={k:dict(sha=h[k],saved=time.strftime('%H:%M:%S',time.localtime(os.path.getmtime(v))),commit=git('log','-1','--format=%h','--',v).strip(),not_committed=any(x.endswith('/'+k) for x in dirty)) for k,v in S.items()})
    V['id']=hashlib.sha1(json.dumps(h,sort_keys=True).encode()).hexdigest()[:8]; part=lambda w:hashlib.sha1(json.dumps({k:v for k,v in h.items() if k.startswith(w)},sort_keys=True).encode()).hexdigest()[:6]
    V['tester']={f:hashlib.sha1(open(f'{R}/collapse/{f}','rb').read()).hexdigest()[:8] for f in ('core.py','fast.c')}
    V['mended_here']=mended; V['parts']={w:part(w+'/') for w in ('city','under','upper')}
    with open(D+'/versions.json','w') as f: json.dump(V,f,indent=1)
    for m in mended: print('MENDED IN THE JOINED COPY ONLY:',m)
    print(out[-900:]); print(f"joined city {V['id']} at {V['joined'][11:]}: skeleton {V['parts']['city']}, under {V['parts']['under']}, upper {V['parts']['upper']}; {len(P)} pieces {n}; {t1-t0:.0f} s to join, {time.time()-t1:.0f} s to build")
    shutil.rmtree(GOOD,ignore_errors=True); os.rename(D,GOOD)
