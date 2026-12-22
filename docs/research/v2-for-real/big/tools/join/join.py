"""Make one city out of the skeleton, the under city and the upper city, as they stand at this moment.

    ./join.sh            join what is committed (HEAD), build, and write down which version of every file went in
    ./join.sh COMMIT     the same for another commit
    DRY=1 ./join.sh      only put the scripts together, with every mend, in half a minute; no city
    MISSING='...'        what is known not to be in it: the first line says so
    ./join.sh live       join the working folders as they are, half-made edits and all: only for a look

The sources are never changed. Everything is made in $JOIN_DIR (default: ../mini/join):
    city/ under/ upper/   a frozen copy of the sources, so a result always belongs to one version
    all/                  the joined city: pieces.json, fixed.json, prims.npy, walk.json, and the scripts that made them
    versions.json         a hash and the last commit of every file that went in
Shared files (kit, skeleton, band, ground, districts, scene, teststand ...) come from city/. The halves bring under.py, places.py, life.py
and upper_*.py, and their own additions to the drawing, which are put on by their own scripts (patch_ts.py, sync.py). Nobody adds to the export: teststand.py goes in as the skeleton has it."""
import ast, hashlib, importlib.util, json, os, re, shutil, subprocess, sys, time
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('CITY_TOOLS') or os.path.dirname(HERE); GOOD=(os.environ.get('JOIN_DIR') or R+'/mini/join').rstrip('/'); D=GOOD+'.next'      # built beside the last good city, and put in its place only when it builds
SHARED='ground districts kit skeleton band scene shot sheet check measure sight teststand sun support cams city'.split()
REPO=subprocess.run(['git','rev-parse','--show-toplevel'],cwd=HERE,capture_output=True,text=True).stdout.strip(); LIVE=R
def committed(rev):
    """the tools folder as it stands in one commit, unpacked beside the city, so that nobody's half-made edit gets in"""
    full=subprocess.run(['git','rev-parse','--verify',rev+'^{commit}'],cwd=REPO,capture_output=True,text=True).stdout.strip(); assert full,f'no such commit: {rev}'
    at=D+'/source'; os.makedirs(at); a=subprocess.run(['git','archive',full,'--',os.path.relpath(LIVE,REPO)],cwd=REPO,capture_output=True); assert not a.returncode,a.stderr.decode()
    subprocess.run(['tar','-x','-C',at],input=a.stdout,check=True); return full,at+'/'+os.path.relpath(LIVE,REPO)
def sha(p): return hashlib.sha1(open(p,'rb').read()).hexdigest()[:10]
def imports(path):
    """the modules a script asks for, wherever in it they stand"""
    if not os.path.exists(path): return set()
    out=set()
    for q in ast.walk(ast.parse(open(path).read())): out|={v.name.split('.')[0] for v in q.names} if isinstance(q,ast.Import) else {q.module.split('.')[0]} if isinstance(q,ast.ImportFrom) and q.module else set()
    return out
def missing(A):
    """modules that a script of the joined city asks for and nobody has. The build would only find out after minutes"""
    here={f[:-3] for f in os.listdir(A) if f.endswith('.py')}; seen=set(); out=[]; more=['scene','teststand','city','under','upper','places','life']
    while more:
        f=more.pop(); seen.add(f)
        for m in imports(f'{A}/{f}.py'):
            if m in here: more+=[m] if m not in seen and m not in more else []
            elif m not in('core','fastcore','wells','homebays','quick') and m not in sys.stdlib_module_names and importlib.util.find_spec(m) is None: out.append(f'{f}.py asks for {m}')
    return sorted(set(out))
def sources():
    s={}
    for f in SHARED: s[f'city/{f}.py']=f'{R}/city/{f}.py'
    more=True                                             # and whatever helper they import in their turn, such as wind.py
    while more:
        need={m for f in list(s) if f.startswith('city/') for l in open(s[f]) for w in re.findall(r'(?:^|[;:])\s*(?:import|from) ([\w, .]+)',l.split('#')[0]) for m in re.findall(r'[a-z_]+',w) if os.path.exists(f'{R}/city/{m}.py') and f'city/{m}.py' not in s and m not in ('under','upper','newtower','quick')}; more=bool(need)
        for m in need: s[f'city/{m}.py']=f'{R}/city/{m}.py'
    s['city/look.c']=f'{R}/city/look.c'
    for f in ('under','places','life','patch_ts','mycams','wells'): s[f'under/{f}.py']=f'{R}/under/{f}.py'
    more=['under','places','life','wells']                # and what these import from the under city's own folder, such as terraces.py. A file the skeleton has too stays the skeleton's
    while more:
        f=more.pop()
        for m in imports(f'{R}/under/{f}.py'):
            if os.path.exists(f'{R}/under/{m}.py') and not os.path.exists(f'{R}/city/{m}.py') and f'under/{m}.py' not in s: s[f'under/{m}.py']=f'{R}/under/{m}.py'; more.append(m)
    for f in sorted(os.listdir(R+'/upper')):
        if f.endswith('.py') and (f.startswith('upper_') and len(f)==10 or f in ('join.py','sync.py','mytest.py','careful.py','mycams.py','morecams.py')): s['upper/'+f]=f'{R}/upper/{f}'
    more=[k[6:-3] for k in s if k.startswith('upper/') and k[6:12]=='upper_']      # and what the upper city's own files import in their turn, such as boltsum.py
    while more:
        f=more.pop()
        for m in imports(f'{R}/upper/{f}.py'):
            if os.path.exists(f'{R}/upper/{m}.py') and not os.path.exists(f'{R}/city/{m}.py') and f'upper/{m}.py' not in s: s[f'upper/{m}.py']=f'{R}/upper/{m}.py'; more.append(m)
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
def keys_lost(written,scene,stand):
    """keys that an owner wrote on a piece and the export mentions, but that pieces.json does not hold"""
    has=set(re.findall(r"'(\w+)'",re.search(r"if k in ?\(('id'.*?)\)",scene).group(1))); asked=set(re.findall(r"(?:\.get\(|\[)'(\w+)'",stand)); return sorted((set(written)-has-{'mat','col','em','p','seed','draw'})&asked)      # those six only say how it looks
def put(path,pairs):
    """change a joined copy, and stop if the line is not there exactly once"""
    t=open(path).read()
    for a,b in pairs:
        if t.count(a)!=1: sys.exit(f'{path}: expected once, found {t.count(a)} times: {a[:80]}')
        t=t.replace(a,b)
    open(path,'w').write(t)
# Mends to the joined copy only, each waiting for the owner of the file. Once the owner has mended it the line is no longer found, and the mend drops out by itself
MENDS=[('kit.py',"dist=P[-1]['dist'],em=0,arch=(L/2-1.6,0,rise-.3),p=())","dist=P[-1]['dist'],em=0,arch=(L/2-1.6,0,rise-.3),p=(),own=OWNER[0])",'viaduct() adds its haunches with no owner, and the upper city stops on them'),
       ('teststand.py','up=up/np.linalg.norm(up)*','up=up/(np.linalg.norm(up) or 1.)*','a leg that stands exactly upright (four chains in the beach hall) was divided by zero, and every test with it stopped'),
       ('wind.py',"names.setdefault((p.get('group') or p['id']).split('.')[0],len(names))","names.setdefault('.'.join((p.get('group') or p['id']).split('.')[:2 if (p.get('group') or p['id'])[:2] in('u.','d.') or (p.get('group') or p['id'])[:5]=='rise.' else 1]),len(names))",'all of the under city (d.) and of the upper city (u.) counted as one building each, so inner walls got more wind the larger the test')]
# A house with an open shop front is one hollow box in the test, as strong along its open side as across it. By hand, with walls 0.2 m thick in concrete and 40 mm in timber, the real one has 1/1.8 and 1/1.6 of that along the front (JOIN.md).
# Until every front has its frame, each such box counts at that share in everything, which is on the safe side. Steel houses stand in frames, and mega is a tower with cores. FRONT=0 leaves it out
FRONT="""    for p in out:                                                               # open shop fronts, until their frames are drawn
        if p['kind']=='shell' and os.environ.get('FRONT')!='0': p['strength']=p.get('strength',1)*{'rc':1/1.8,'rc_old':1/1.8,'brick':1/1.8,'timber':1/1.6}.get(p.get('mat','rc'),1.)
"""
MENDS.append(('teststand.py',"    lost=[i for i in LEFT if '.haunch' not in i]\n",FRONT+"    lost=[i for i in LEFT if '.haunch' not in i]\n",'houses count with 1/1.8 of their strength in concrete and brick and 1/1.6 in timber, because a hollow box is too strong along an open shop front'))
MENDS.append(('under.py',"for q_ in (0,1,2):\n    h_=P[IX['d.arc1.hall']]","for q_ in (0,1,2) if 'd.arc1.hall' in IX else ():\n    h_=P[IX['d.arc1.hall']]",'the skeleton draws the halls of covered bridges open and in lengths of 4 m since c243f8f3, so the under city no longer cuts d.arc1.hall in three'))
MENDS.append(('kit.py',"def dress(c,size,","""class Drawn(list):      # what is only painted, and who paints it: the owner is looked up by the thing itself, because lists are filtered and rebuilt later
    own={}; keep=[]
    def append(s,q): Drawn.own[id(q)]=OWNER[0]; Drawn.keep.append(q); list.append(s,q)
DR=Drawn(DR)
def dress(c,size,""",'every painted part remembers who drew it, for the list "drawn" in the game file'))
MENDS.append(('scene.py',"    for i,(t,c,s,yaw,mat,col,em,p,dist,seed) in enumerate(DR):\n","    json.dump(dict(first=len(out),own=[type(DR).own.get(id(q)) for q in DR]),open('drawn.json','w'))\n    for i,(t,c,s,yaw,mat,col,em,p,dist,seed) in enumerate(DR):\n",'and where the painted parts begin in the drawing'))
MENDS.append(('teststand.py',"'to':[x+tx*L/2,y+H/2,z+tz*L/2]},size=[D,H]))\n        elif k=='beam' and ar:","'to':[x+tx*L/2,y+H/2,z+tz*L/2]},size=[D,H],**(dict(weight=q['rho']) if q.get('rho') else {})))\n        elif k=='beam' and ar:",'a bridge takes the weight it is drawn with. The road on legs is drawn with 24.7 kN/m3 and was tested as a hollow box with 11'))
MENDS.append(('teststand.py','            if not q.get(w): continue\n            want=',"            if not q.get(w) or w=='strong' and not ps and q.get('raw') is not None: continue      # tested wall by wall, and each wall brings its own strength\n            want=",'a house that is tested wall by wall has no piece of its own name, so its word for the strength cannot be missing'))
def loads(A,py):
    """does the tester take this city? Its own export over all pieces, half a minute. Without it a city was called finished that stopped every run at its first line"""
    code="import json,os,sys,io,contextlib; sys.path.insert(0,'.'); sys.argv=['teststand.py']; import teststand as T\nwith contextlib.redirect_stdout(io.StringIO()): d,_=T.export([dict(q) for q in T.PC],'all')\nprint(len(d['pieces']))"
    p=subprocess.run([py,'-B','-c',code],cwd=A,env={**os.environ,'COLLAPSE':os.path.dirname(HERE)+'/collapse'},capture_output=True,text=True); return (int(p.stdout.split()[-1]),'') if p.returncode==0 and p.stdout.split() else (0,(p.stderr or p.stdout)[-1500:])
# Seams where only the joint is wrong, not the form: piece, what it says now, what it should say, why. Checked against the drawing each time; a seam that has changed is left alone and named
SEAMS=[('spur bridge 72.seat1',dict(on=['prow.5.floor2.0']),dict(clear=['prow.5.3.0']),'it grazes the edge of a column beside it, and the whole bridge end hung on that edge'),
       ('line.E2.foot-1',dict(on=['rock']),dict(on=['d.nextlow.raft','d.nextlow.raft2']),'one common foot: the raft under d.nextlow, two pieces cast as one, carries the railway leg too')]
WHOLE={'line.E2.foot-1'}      # these must lie on the new support with their whole underside, level with its top. Until that is drawn the seam waits, and is named
def seams(P,shapes):
    """mend the joints of SEAMS in the list of pieces. The new support must touch over a square metre, or the seam stays as it is and is named"""
    ID={q['id']:q for q in P}; done=[]
    for i,was,now,why in SEAMS:
        q=ID.get(i)
        if not q or any(q.get(k)!=v for k,v in was.items()): print(f'SEAM NOT MENDED, it has changed since: {i}'); continue
        if i in WHOLE:
            x=shapes.boxes(q)[0]; full=4*x[2]*x[3]; Y=[shapes.boxes(ID[b])[0] for b in now['on'] if b in ID]; got=sum(shapes.clip(shapes.corners(x),shapes.corners(y))[0] for y in Y if abs(x[5]-y[6])<=.02)
            if got<full*.999: print(f"SEAM WAITS: {i} should lie on {' and '.join(now['on'])} with all its {full:.0f} m2, bottom at {x[5]:.2f}; now "+('there is no such piece' if not Y else f"their tops are at {', '.join('%.2f'%y[6] for y in Y)} and {got:.0f} m2 lie on them")); continue
        for b in now.get('on',()):
            m=max((shapes.clip(shapes.corners(x),shapes.corners(y))[0] for x in shapes.boxes(q) for y in shapes.boxes(ID[b]) if shapes.depth(x,y)>-.03),default=0) if b in ID else 0
            if m<1:
                if i in WHOLE: now=dict(now,on=[v for v in now['on'] if v!=b]); continue      # its foot lies on the others, and this one it only grazes
                print(f'SEAM NOT MENDED: {i} should stand on {b}, but they touch over {m:.2f} m2'); now=None; break
        if not now or 'on' in now and not now['on']: continue
        for k,v in now.items(): q[k]=v if k=='on' else sorted({*(q.get(k) or ()),*v})
        done.append(f'{i}: {why}')
    return done
def shared_words(A):
    """city/look.c writes whole words on its signs, and the under city's patch puts its own words into those very lines. When the skeleton has changed them since, the patch would stop: then its lines about words are left out of the copy, and its puddles and rooms stay"""
    s=open(A+'/patch_ts.py').read(); look=open(A+'/look.c').read(); l=s.split('\n'); w=[i for i,v in enumerate(l) if v.startswith('    for a,b in (("') and 'wglyph(' in v]
    if not w or '# real words' not in s: return False      # the newer patch puts its words behind the shared ones, and needs no help
    if len(w)==1 and all(look.count(p)==1 for p,_ in ast.literal_eval(l[w[0]].split(' in ',1)[1].split(': assert')[0])): return False      # it fits
    cut=[i for i,v in enumerate(l) if v.startswith('    a=" static V SUN,SC,SKT,SKH;"')]+w
    if len(cut)!=2 or s.count("if '# real words' not in t:")!=1: sys.exit('patch_ts.py has changed: look at shared_words() again')
    open(A+'/patch_ts.py','w').write('\n'.join(v for i,v in enumerate(l) if i not in cut).replace("if '# real words' not in t:","if False:")); return True
if __name__=='__main__':
    shutil.rmtree(D,ignore_errors=True); os.makedirs(D); open(D+'/log.txt','w').close(); open(D+'/.city-root','w').close(); t0=time.time(); rev=(sys.argv[1:] or ['HEAD'])[0]
    COMMIT,R=(None,LIVE) if rev=='live' else committed(rev); S,h=freeze(); A=D+'/all'; py=sys.executable
    # 1. the shared files, always the skeleton's own
    for f in os.listdir(D+'/city'): shutil.copy2(f'{D}/city/{f}',A)
    # 2. the halves
    for f in ['under','places','life','wells']+sorted(f[:-3] for f in os.listdir(D+'/under') if f not in ('under.py','places.py','life.py','wells.py','patch_ts.py','mycams.py')):
        if os.path.exists(f'{D}/under/{f}.py'): shutil.copy2(f'{D}/under/{f}.py',A)
        elif f!='wells': sys.exit(f'under/{f}.py is not in this commit')
        elif 'import wells' in open(D+'/under/under.py').read(): print("NOT IN IT: under/wells.py is not in this commit, so the stairs inside the under city's houses are missing")
    run([py,'join.py'],D+'/upper'); shutil.copy2(D+'/upper/upper.py',A)
    for f in ('mytest','careful'): shutil.copy2(f'{D}/upper/{f}.py',A)
    for f in sorted(os.listdir(D+'/upper')):      # the helpers its files import; its patches and tests are not among them
        if f.endswith('.py') and not f.startswith('upper') and f not in ('join.py','sync.py','mytest.py','careful.py','mycams.py','morecams.py') and not os.path.exists(f'{A}/{f}'): shutil.copy2(f'{D}/upper/{f}',A); print('taken along from upper/:',f)
    # 3. what the halves add to the shared scripts. The export list first: without it the tests would measure the wrong thing and say nothing
    put(A+'/scene.py',[("pickle.dump(WALK,open('walk.pkl','wb'))","json.dump(WALK,open('walk.json','w'),default=float); json.dump(PLACED,open('placed.json','w'),default=float); json.dump({q['id']:dict(mat=q['mat'],col=q['col'],em=q['em'],p=q['p'],seed=q.get('seed',(i*7919)%9973),**(dict(open=[q['size'][2]-q['draw'][0][1][2],q['draw'][1][2]]) if len(q.get('draw') or ())==2 else {})) for i,q in enumerate(P)},open('look.json','w'),default=float); json.dump(sorted({k for q in P for k in q}),open('keys.json','w'))")])
    shutil.copy2(D+'/under/patch_ts.py',A); words=shared_words(A); run([py,'patch_ts.py'],A); os.remove(A+'/patch_ts.py')
    u=open(D+'/upper/sync.py').read(); a,b=u.index("t=open(B+'look.c').read(); a=\"b=mul"),u.index('# my own copy of the export'); exec(u[a:b],dict(B=A+'/',A=A+'/'))      # the upper city's dry paving and its low sun
    s=open(A+'/scene.py').read(); assert "q.get('draw')" in s and 'holes.npy' in s
    if open(A+'/teststand.py').read()!=open(D+'/city/teststand.py').read(): sys.exit('a lane has changed the shared teststand.py on its way in: one export, one runner')
    s=open(A+'/teststand.py').read(); assert all(f"q.get('{k}')" in s for k in ('peg','pend','raw','bolts','tie','cut')) and "'sail'" in s
    mended=['patch_ts.py: the shared signs have whole words of their own now, so the under city\'s words stay out. Its signs that ask for a certain word say another one; only pictures change'] if words else []
    for f,a,b,why in MENDS:
        s=open(f'{A}/{f}').read()
        if s.count(a)==1 and b not in s: open(f'{A}/{f}','w').write(s.replace(a,b)); mended.append(f'{f}: {why}')
    t=open(A+'/scene.py').read(); k=re.search(r"if k in\s?\(('id'[^)]*)\)",t); assert k,'scene.py: where is the list of keys that go into pieces.json?'
    asked=set(re.findall(r"\bq(?:\.get\(|\[)'(\w+)'",open(A+'/teststand.py').read()))-{'mat','col','em','p','seed','draw','own'}      # what the export reads from a drawn piece: before the long build, not after it
    more=[w for w in sorted({'street','live'}|asked) if f"'{w}'" not in k[1]]      # street: the name of one that hangs or spans. live: a crowd that isn't the usual one
    if more: open(A+'/scene.py','w').write(t[:k.end(1)]+''.join(f",'{w}'" for w in more)+t[k.end(1):]); mended.append(f"scene.py: {' and '.join(more)} of a piece go along into pieces.json")
    if "q.get('live')" not in open(A+'/teststand.py').read(): print("NOTE: teststand.py doesn't read 'live' from a piece yet, so a crowd of its own stands in pieces.json, but no test sees it")
    # 4. the drawing program, then the city itself
    put(A+'/look.c',[('static void APPLY4(','static void APPLY4_as_written(')]); run(['clang','-O3','-mcpu=native','-include',R+'/cap.h','-Wno-unused-function','look.c','-o','look'],A)
    for f in ('collapse','collapse-fast'):
        if not os.path.lexists(f'{D}/{f}'): os.symlink(f'{LIVE}/{f}',f'{D}/{f}')
    # the old tester (city/proof/tester2) is left out on purpose: it was fooled 35 times in 47. A teststand.py that still asks for it stops here, and does not answer wrongly
    if (lack:=missing(A)): sys.exit('MISSING FILES, nothing was built: '+'; '.join(lack))
    if os.environ.get('DRY'): print('DRY: every script is mended and put together, no city is drawn. '+' | '.join(mended)); sys.exit()
    t1=time.time(); out=run([py,'scene.py'],A,CITY='band,under,upper')
    if words:
        import numpy as np
        r=np.load(A+'/prims.npy',mmap_mode='r'); k=int(((np.array(r[:,9])==4)&(np.array(r[:,14])>=10000)).sum()); print(f"SIGNS: {k} of {int((np.array(r[:,9])==4).sum())} ask for a certain word of the under city's and show another one, because its words don't fit the shared signs any more"); mended.append(f'{k} signs show another word than they ask for')
    lost=keys_lost(json.load(open(A+'/keys.json')),open(A+'/scene.py').read(),open(A+'/teststand.py').read())
    if lost: sys.exit(f'scene.py does not pass on what teststand.py asks for: {lost}. The tests would leave it out and say nothing')
    P=json.load(open(A+'/pieces.json')); n={}
    os.environ['JOIN_DIR']=D; sys.path.insert(0,HERE); import shapes; sm=seams(P,shapes); mended+=sm
    if sm: json.dump(P,open(A+'/pieces.json','w'))
    for q in P: n[q['own']]=n.get(q['own'],0)+1
    git=lambda *a:subprocess.run(['git',*a],cwd=LIVE,capture_output=True,text=True).stdout; dirty=[] if COMMIT else [l[3:] for l in git('status','--porcelain','--','.').splitlines()]
    V=dict(joined=time.strftime('%Y-%m-%d %H:%M:%S'),commit=COMMIT[:8] if COMMIT else 'working folders',pieces=n,files={k:dict(sha=h[k],saved=time.strftime('%H:%M:%S',time.localtime(os.path.getmtime(v))),commit=git('log','-1','--format=%h',COMMIT or 'HEAD','--',f'{LIVE}/{os.path.relpath(v,R)}').strip(),not_committed=any(x.endswith('/'+k) for x in dirty)) for k,v in S.items()})
    V['id']=hashlib.sha1(json.dumps(h,sort_keys=True).encode()).hexdigest()[:8]; part=lambda w:hashlib.sha1(json.dumps({k:v for k,v in h.items() if k.startswith(w)},sort_keys=True).encode()).hexdigest()[:6]
    V['tester']={f:hashlib.sha1(open(f'{LIVE}/collapse/{f}','rb').read()).hexdigest()[:8] for f in ('core.py','fast.c')}
    lanes=dict(skeleton=['skeleton','band','kit','districts','ground'],stairs=['stairs'],bridges=['bridges'],shared=['teststand','wind','scene'],under=None,upper=None)      # whose last change is in this city: the newest commit of the lane's own files
    V['lanes']={w:git('log','-1','--format=%h of %cd, %s','--date=format:%H:%M',COMMIT or 'HEAD','--',*(sorted(f'{LIVE}/{k}' for k in S if k.startswith(w+'/')) if fs is None else [f'{LIVE}/city/{f}.py' for f in fs])).strip() for w,fs in lanes.items()}
    V['mended_here']=mended; V['parts']={w:part(w+'/') for w in ('city','under','upper')}
    if os.environ.get('MISSING'): V['missing']=os.environ['MISSING']      # what a lane still has to send, in words: it stands in the first line
    with open(D+'/versions.json','w') as f: json.dump(V,f,indent=1)
    k,why=loads(A,sys.executable)
    if not k: print('THE TESTER DOES NOT TAKE THIS CITY, so it is not finished and the older one stays:',why); print(f'It lies in {D}. Mend teststand.py there or in MENDS, and join again'); sys.exit(3)
    print(f'the tester takes this city: its export runs through with {k} pieces')
    for w,c in V['lanes'].items(): print(f'   {w:9s} last changed in {c}')
    for m in mended: print('MENDED IN THE JOINED COPY ONLY:',m)
    print(out[-900:]); shutil.rmtree(D+'/source',ignore_errors=True); print(f"joined city {V['id']} of commit {V['commit']} at {V['joined'][11:]}: skeleton {V['parts']['city']}, under {V['parts']['under']}, upper {V['parts']['upper']}; {len(P)} pieces {n}; {t1-t0:.0f} s to join, {time.time()-t1:.0f} s to build")
    shutil.rmtree(GOOD,ignore_errors=True); os.rename(D,GOOD)
    # 5. does every piece reach the rock by what is really drawn? An answer of 1 is a finding, the join itself is good
    if os.environ.get('AIR')!='0':
        p=subprocess.run(['node',REPO+'/tools/air.mjs','--plan',GOOD+'/all','--most','0','--out',GOOD],cwd=REPO,capture_output=True,text=True); print(p.stdout[-1500:])
        print('the air check:',{0:'nothing found',1:'it found something, see plan-all.json'}.get(p.returncode,f'IT DID NOT RUN THROUGH ({p.returncode}) '+p.stderr[-600:]))
    # 6. can he walk it, and does a new building stand in dense rows? CHECKS=0 leaves these out; the longer checks are listed in JOIN.md
    if os.environ.get('CHECKS')!='0':
        for f,why in (('walk','which floors he reaches, in walked.json'),('floors','streets, missions, homes and the whole way on foot'),('rows','buildings with dense open rows'),('pins','pins that hold like clamps'),('hang','pieces that hang from what they should carry'),('asdrawn','tested as drawn, or on the safe side'),('edges','feet on rock with air under them')):
            p=subprocess.run([sys.executable,f'{HERE}/{f}.py'],env={**os.environ,'JOIN_DIR':GOOD},capture_output=True,text=True); print(f'\n{f}.py: {why}'); print(p.stdout if f!='walk' else '\n'.join(l for l in p.stdout.split('\n') if l.startswith(('from the','all:','ring','   lantern','   gauge','   well','   drum'))),p.stderr[-600:] if 'Traceback' in p.stderr else '')
        p=subprocess.run([sys.executable,HERE+'/first.py'],env={**os.environ,'JOIN_DIR':GOOD},capture_output=True,text=True); print('\n'+p.stdout,p.stderr[-600:])      # the line that heads every report
