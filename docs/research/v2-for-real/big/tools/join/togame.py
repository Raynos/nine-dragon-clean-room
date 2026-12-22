"""The joined city as one file for the game, piece for piece.   OUTF=out.json python togame.py x [group,group ...]
Nothing is redrawn or rounded into rules: a piece here is the piece the collapse tester gets. What is not known is left out, never guessed.
All heights are 0 to 500 (the start square is at 250). x is east, z is south.
yaw, degrees: 'along' points to (cos yaw, -sin yaw) in x, z, so east at 0 and north at 90; 'across' points to (sin yaw, cos yaw), so south at 0.
piece:  id, kind, g (building or street), own, dist, c (middle), size (along, up, across), yaw, mat (as the tester has it), look (surface number, colour, glow 0 to 1, seed)
  shape 'box' solid, or 'homes' a whole house block, solid here: the tester takes it as mostly air. 'arch' a box with an opening right through it in the across direction: arch = half width, straight height, rise, from the
        bottom of the box; the top of the opening is half an ellipse. 'bar' a leaning piece: ends = its two ends on its centre line, thick = up, across.
  steps on a flight of stairs: n treads, each deep x wide, rise = height from one to the next; first and last = middle of the top of the lowest and the highest tread. They are drawn on the flight and weigh on it in the test, but are no pieces of their own. Measured off the drawing
  on    what it rests on: ids, or 'rock'.   ties = what it is joined to in the test, and how: fixed, pin, anchor (bolted to rock), rest, none (a gap on purpose)
  peg   metres of it that are let into the rock.   weight kN/m3 and live kPa, only where the test uses another figure than its material's
  homes storey (height of one), first (where the first full storey starts above its bottom), storeys, windows (along, across: in a row on each long and each short side), open (the street front cut out of it: how deep, how high)
  look.was   the surface its owner painted, where the test takes steel or timber and the paint showed something else: `surface` is the right one then, the colour stays
  plan  the owner's own notes, in his heights (0 is the start), names with a star written out as the pieces they touch
  untested  why the collapse test never sees this piece
Beside the pieces: `places`, the places of the twenty missions: id, name, missions, point (x, height 0 to 500, z: the middle of a floor), floor (the piece it lies on), own. `missing` instead of a point where the model has none."""
import collections, contextlib, io, json, math, os, sys
from shapes import *
from floors import spots
P,F,W_=load(); L=json.load(open(A+'/look.json')); only=sys.argv[2].split(',') if len(sys.argv)>2 else None; ID={q['id'] for q in P}; out=[]; UP=250.
os.chdir(A); sys.argv=['teststand.py']; import teststand as T
sys.path.insert(0,D+'/collapse'); import core
with contextlib.redirect_stdout(io.StringIO()): d,_=T.export([dict(q) for q in T.PC],'all')
mats=collections.defaultdict(set); extra={}
for p in d['pieces']:
    if p['kind']=='ground': continue
    i=p['id']
    while i and i not in ID: i=i.rpartition('.')[0] if not i.startswith(('grout.','stub.')) else i.split('.',1)[1]
    if i and p['id'].split('.',1)[0] not in('grout','stub'): mats[i].add(p.get('mat') or core.KIND[p['kind']]['mat']); extra.setdefault(i,{k:p[k] for k in('weight','live') if k in p})
from scipy.spatial import cKDTree
def drawn_steps():
    """every drawn box that can be a tread: short along, wide across, at least 0.1 m high"""
    R=np.load(A+'/prims.npy',mmap_mode='r'); r=np.array(R[:,:9]); r=r[(r[:,0]==0)&(np.minimum(r[:,4],r[:,6])<=.36)]; s=r[:,[0,1,2,3,6,5,4,8,7]]; s[:,8]*=-1; r=np.concatenate([r,s]); r=r[(r[:,0]==0)&(r[:,4]<=.36)&(r[:,4]>=.09)&(r[:,6]>=.45)&(r[:,6]<=2.6)&(r[:,5]>=.05)]; return r,cKDTree(r[:,[1,3]])
STEP=None
def steps(q):
    global STEP
    m=middle(q)
    if not m or q['kind'] not in('flight','raker') or q['kind']=='raker' and 'flight' not in q['id'] and '.st_' not in q['id'] or q['id'].endswith('rail'): return None
    if STEP is None: STEP=drawn_steps()
    r,tree=STEP; a,b=np.array(m[0]),np.array(m[1]); 
    if a[1]>b[1]: a,b=b,a
    d=b-a; l=math.hypot(d[0],d[2]); u=np.array([d[0]/l,d[2]/l]); w=q['size'][2]; s=r[tree.query_ball_point([(a[0]+b[0])/2,(a[2]+b[2])/2],l/2+1.)]; v=s[:,[1,3]]-a[[0,2]]; along=v.dot(u); side=v.dot(np.array([-u[1],u[0]])); top=s[:,2]+s[:,5]; line=a[1]+along*d[1]/l
    s_=np.abs(s[:,7]*u[0]-s[:,8]*u[1]); ok=(s_>.999)&(np.abs(side)<.15)&(np.abs(2*s[:,6]-w)<.4)&(np.abs(top-line)<1.2)&(along>-.4)&(along<l+.4); s,along,top=s[ok],along[ok],top[ok]
    if len(s)<2: return None
    o=np.argsort(along); s,along,top=s[o],along[o],top[o]; k=np.r_[True,np.diff(along)>.05]; s,along,top=s[k],along[k],top[k]; g,h=np.diff(along),np.diff(top)
    if g.max()-g.min()>.03 or h.max()-h.min()>.03: return dict(uneven=[[round(float(x),3) for x in (c[1],t_+UP,c[3])] for c,t_ in zip(s,top)],wide=round(float(2*s[0,6]),2))
    e=lambda i:[round(float(s[i,1]),3),round(float(top[i])+UP,3),round(float(s[i,3]),3)]; return dict(n=len(s),deep=round(float(g.mean()),3),rise=round(float(h.mean()),3),wide=round(float(2*s[0,6]),2),first=e(0),last=e(-1))
FITS={'steel':{3,9,22},'timber':{11},'lattice':{3,9,22}}      # surfaces that show a material as what it is; else 3 is steel and 11 wood
bx={q['id']:boxes(q) for q in P}; IDS=sorted(ID); import bisect
def round_(B): x=sum(b[0] for b in B)/len(B); z=sum(b[1] for b in B)/len(B); return x,z,max(math.hypot(b[0]-x,b[1]-z)+math.hypot(b[2],b[3]) for b in B),min(b[5] for b in B),max(b[6] for b in B)
RD={i:round_(B) for i,B in bx.items() if B}      # a circle and two heights round each piece: most pairs are far apart, and this says so at once
def touches(a,b):
    if a not in RD or b not in RD: return False
    p,q=RD[a],RD[b]
    if min(p[4],q[4])-max(p[3],q[3])<=-.12 or math.hypot(p[0]-q[0],p[1]-q[1])>p[2]+q[2]+.2: return False
    return any(depth(u,v)>-.12 for u in bx[a] for v in bx[b])
def names(a,n):
    """a name with a star, written out as the pieces it really touches"""
    if n[-1:]!='*': return [n]
    n=n[:-1]; i=bisect.bisect_left(IDS,n); o=[]
    while i<len(IDS) and IDS[i].startswith(n):
        if IDS[i]!=a and touches(a,IDS[i]): o.append(IDS[i])
        i+=1
    return o
ties=collections.defaultdict(list)
for j in d['joints']:
    a=j['a']; [ties[a].append([b,j['type']]) for b in (names(a,j['b']) if a in bx else [j['b']])]
KEEP_=('fix','pin','lean','clear','hinge','pend','tie','cliff','strong','tm','rho','raw','seg','truss','gap','split')      # as the owner wrote them, for whoever works out the falling
def hs(a,b,c):
    m=0xffffffff; h=(a*374761393+b*668265263+c*2147483647+77)&m; h^=h>>16; h=h*0x7feb352d&m; h^=h>>15; h=h*0x846ca68b&m; h^=h>>16; return (h&0xffffff)/16777216      # the picture's own dice, so the windows are the same ones
up=lambda c:[round(c[0],3),round(c[1]+UP,3),round(c[2],3)]
for q in P:
    if only and not any(q['g']==n or q['g'].startswith(n+'.') for n in only): continue
    k=L[q['id']]; l,h,w=q['size']; r=dict(id=q['id'],kind=q['kind'],g=q['g'],own=q['own'],dist=q['dist'],shape='box',c=up(q['c']),size=[round(v,3) for v in q['size']],yaw=round(q['yaw'],3),on=q['on'],look=dict(surface=k['mat'],colour=[round(v,3) for v in k['col']],glow=k['em'],seed=k['seed']))
    if q.get('live') is not None: r['live']=q['live']      # its own crowd, kPa
    if q.get('street'): r['street']=q['street']      # the name of a street that hangs or spans
    if middle(q): r.update(shape='bar',ends=[up(e) for e in middle(q)],thick=[h,w])      # struts, props and stair flights of the under city: drawn as thick as their box, tested by plan.raw, which may be thicker
    elif q.get('seg'): r.update(shape='bar',ends=[up(e) for e in q['seg'][:2]],thick=q['seg'][2:4])
    elif q.get('arch'): r.update(shape='arch',arch=q['arch'][:3])      # also the great arches under the bridges: the picture cuts half an ellipse out of the box. The test takes a ring 0.9 m thick with a wall on it
    elif q['kind']=='shell':
        r['shape']='homes'
        if k['mat']==1:
            p=(list(k['p'])+[0,0])[:2]; sh=p[1] or 3.; pt=2.3+1.3*hs(int(k['seed']),1,1); r['homes']=dict(storey=sh,first=round((sh-p[0]%sh)%sh,3),storeys=max(1,int((h+p[0]%sh)//sh)),windows=[max(1,int(l//pt)),max(1,int(w//pt))])
    if k.get('open'): r.setdefault('homes',{})['open']=k['open']
    if q.get('peg'): r['peg']=q['peg']
    m=mats.get(q['id'])
    if m: r['mat']=sorted(m)[0]; r.update(extra[q['id']])
    if m and len(m)>1: r['mats']=sorted(m)
    if m and len(m)==1 and r['mat'] in FITS and k['mat'] in (0,3,5,9,11,22) and k['mat'] not in FITS[r['mat']]: r['look'].update(surface=11 if r['mat']=='timber' else 3,was=k['mat'])
    st=steps(q)
    if st: r['steps']=st
    if q.get('raw') is not None: r['tested_as']='the prototype building of '+q['g']
    elif not m: r['untested']='left out by export()'
    pl={f:([x for n in q[f] for x in names(q['id'],n)] if f in('fix','pin','clear','lean') else q[f]) for f in KEEP_ if q.get(f) not in (None,False)}
    if pl: r['plan']=pl
    if q['id'] in ties: r['ties']=ties[q['id']]
    out.append(r)
import ground as gr
def bank(k):
    b=gr.B[k]; near=np.max(np.abs(b.P),axis=1)<420; i,j=np.flatnonzero(near)[[0,-1]]          # far outside the cube nothing is nearest to it
    return dict(name=k,tops=[t+UP for t in gr.TOPS[k]],foot=np.round(b.P[i:j+1],3).tolist(),lips=np.round(b.par[i:j+1],3).tolist())
def rock():
    """the ground as ground.py defines it: three walls (foot line, street heights, how far behind the foot each lip lies), the river, the gorge with its stair, the shaft"""
    return dict(floor=gr.FLOOR+UP,lean=gr.LEAN,banks=[bank(k) for k in 'WSE'],river=dict(line=gr.RIVER,half=gr.RIVW,bed=gr.BED+UP,north=12.5),
        gorge=dict(line=gr.GORGE,half=gr.GW,bed=gr.SLOT+UP,south=11.5,stair={'wide':gr.STAIRW,'long':66.,'from':4.,'to':62.}),shaft=dict(x=gr.LANTERN[0],z=gr.LANTERN[1],r=gr.SHAFT,bed=gr.PIT+UP))
holes=np.load(A+'/holes.npy').reshape(-1,8).tolist()
land=dict(step=2,n=251,order='row by row: first number is the corner x -250, z -250 (north-west); x runs fastest, then z',heights=[[round(float(v)+UP,2) for v in row] for row in gr.G],lean='every cliff leans back 0.06 m for each metre up',rock=rock(),
  rooms=[dict(c=up(h[:3]),half=h[3:6],yaw=round(math.degrees(math.atan2(h[7],h[6])),3)) for h in holes],rooms_note='boxes cut out of the rock: floor = c.y - half.y, ceiling = c.y + half.y. Only rooms the drawing really cuts out are here, those of the skeleton (tunnels, terminus, shaft) and of the under city; a room that is only planned is not a way')
HF=json.load(open(D+'/floors.json')); assert HF['version']==V['id'],'floors.py is of another join'
wf=D+'/water.json'; wd=json.load(open(wf)) if os.path.exists(wf) else None; assert wd and wd['version']==V['id'],'walk.py has not measured the water of this join yet'
land.update(water=[dict(q,c=up(q['c']),top=round(q['top']+UP,2)) for q in wd['water']],water_note='water is never ground: a body sinks to what lies under it. top = height of the surface, depth = mean depth in m down to the next solid thing, area = open water in m2, deep = share of it that is more than 0.5 m deep. area 0: something solid covers it, or it lies outside the cube')
res=dict(city=V['id'],up=UP,counts=dict(pieces=len(out),by_owner=dict(collections.Counter(r['own'] for r in out)),by_shape=dict(collections.Counter(r['shape'] for r in out)),untested=sum('untested' in r for r in out),with_steps=sum('steps' in r for r in out),uneven_steps=sum('uneven' in r.get('steps',()) for r in out),flights_without_steps=[r['id'] for r in out if r['shape']=='bar' and (r['kind']=='flight' or 'flight' in r['id'] or '.st_f' in r['id']) and not r['id'].endswith('rail') and 'steps' not in r],repainted=sum('was' in r['look'] for r in out)),districts='see dist',places=spots(W_,{q['id']:q['own'] for q in P},halls=HF['places']),pieces=out,land=land)
with open(OUTF:=os.environ['OUTF'],'w') as f: json.dump(res,f,separators=(',',':'))
print(OUTF,res['counts'],round(os.path.getsize(OUTF)/1e6,1),'MB; rooms',len(holes)); print(json.dumps(next(r for r in out if r['shape']=='homes'))); print('no colour or material:',sum('mat' not in r for r in out))
