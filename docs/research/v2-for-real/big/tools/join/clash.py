"""What the three parts do to each other once they stand in one place.   python clash.py [all]
Runs on the joined city in $JOIN_DIR. It prints one line for each pair of buildings, worst first, and writes clash.json.
 1 inside   pieces of two owners that stand inside each other by more than 0.3 m ('all': also two buildings of one owner)
 2 street   floors people walk on where something solid stands in the way between knee and head
 3 air      pieces in the air kept for the train, the fall and the main tower's open middle
 4 hangs    pieces whose supports do not touch them
 5 buried   floors to walk on that lie under the rock"""
import sys, collections, json, math
import numpy as np
from shapes import *
P,F,W=load(); ID={q['id']:q for q in P}; every='all' in sys.argv; out={}
B=[]; own=[]
for k,q in enumerate(P):
    if q['kind']=='stair': continue
    for b in boxes(q): B.append(b); own.append(k)
N=Near(B); top2=lambda i:'.'.join(i.split('~')[0].split('.')[:2]) if i[:2] in ('u.','d.') else i.split('.')[0]
say=lambda *a:print(*a,flush=True); say('==',NAME,len(P),'pieces')
# ---- 1. inside each other
pair=collections.defaultdict(list)
for i,b in enumerate(B):
    p=P[own[i]]
    for j in N.of(b):
        if j<=i: continue
        q=P[own[j]]
        if q is p or q['g']==p['g'] or (not every and q['own']==p['own']): continue
        e=B[j]
        if min(b[6],e[6])-max(b[5],e[5])<.3 or math.hypot(b[0]-e[0],b[1]-e[1])>math.hypot(b[2],b[3])+math.hypot(e[2],e[3]): continue
        d=depth(b,e)
        if d>.3:
            ar,m=clip(corners(b),corners(e)); lo,hi=max(b[5],e[5]),min(b[6],e[6])
            if ar*(hi-lo)>.5: pair[tuple(sorted((p['g'],q['g']),key=lambda g:(ID.get(g,p) and g)))].append((ar*(hi-lo),d,(m[0],(lo+hi)/2,m[1]),p['id'],q['id']))
g_own={q['g']:q['own'] for q in P}; rows=[]
for (a,b),L in pair.items(): v=sum(l[0] for l in L); w=max(L); rows.append(dict(a=a,b=b,owners=sorted((g_own[a],g_own[b])),volume=round(v,1),deep=round(max(l[1] for l in L),2),at=[round(c,1) for c in w[2]],worst=[w[3],w[4]],pairs=len(L)))
rows.sort(key=lambda r:-r['volume']); out['inside']=rows; c=collections.Counter(tuple(r['owners']) for r in rows); say(f'\n1. INSIDE EACH OTHER: {len(rows)} pairs of buildings',dict(c))
for r in rows[:70]: say(f"   {'+'.join(o[:5] for o in r['owners']):12s} {r['volume']:8.0f} m3, {r['deep']:5.1f} m deep at {r['at']}  {r['worst'][0]} x {r['worst'][1]} ({r['pairs']})")
# ---- 2. streets with something solid on them. A strip 1.2 m wide must stay open along the length somewhere in the width
bl=[]
for x,y,z,hw,hd,yaw,dd,i in W:
    if abs(hw)<.3 or i not in ID or i.endswith('.rim'): continue
    a=math.radians(yaw); c,s=math.cos(a),math.sin(a); st=(x,z,hw,hd,a,y+.5,y+1.9); me=ID[i]; hits=[]
    for j in N.of(st):
        q=P[own[j]]
        if q is me or q['own']==me['own'] and not every: continue
        b=B[j]
        if b[6]<y+.5 or b[5]>y+1.9: continue
        if depth(st,b)>.15: hits.append(j)
    if not hits: continue
    nu,nv=max(3,int(hw*2/.6)),max(3,int(hd*2/.6)); U,Vv=np.meshgrid(((np.arange(nu)+.5)/nu*2-1)*hw,((np.arange(nv)+.5)/nv*2-1)*hd); X_,Z_=x+U*c+Vv*s,z-U*s+Vv*c; no=np.zeros(U.shape,bool); who=collections.Counter()
    for j in hits: b=B[j]; cb,sb=math.cos(b[4]),math.sin(b[4]); u=(X_-b[0])*cb-(Z_-b[1])*sb; v=(X_-b[0])*sb+(Z_-b[1])*cb; m=(abs(u)<b[2])&(abs(v)<b[3]); no|=m; who[P[own[j]]['id']]+=int(m.sum())
    free=(~no).sum(0).min()*2*hd/nv
    if no.any(): bl.append(dict(floor=i,owner=me['own'],at=[round(x,1),round(y,1),round(z,1)],share=round(float(no.mean()),2),narrowest=round(float(free),1),width=round(2*hd,1),by=[k for k,_ in who.most_common(3)],by_owner=ID[who.most_common(1)[0][0]]['own']))
bl.sort(key=lambda r:(r['narrowest'],-r['share'])); out['street']=bl; bad=[r for r in bl if r['narrowest']<1.2 and r['width']>1.2]; say(f'\n2. STREETS WITH SOMETHING ON THEM: {len(bl)} lengths, {len(bad)} with less than 1.2 m left',dict(collections.Counter((r['owner'],r['by_owner']) for r in bad)))
for r in bad[:70]: say(f"   {r['floor']} ({r['owner'][:5]}) at {r['at']}: {r['narrowest']} of {r['width']} m left, {r['share']*100:.0f}% covered by {r['by'][:2]} ({r['by_owner'][:5]})")
# ---- 3. air that must stay clear
LZ=-.7; AIR=[('train',(0,LZ,250,2.6,0,28.1,33.5),('rail','line')),('the fall and its mouth',(-80,29,14,17,0,-186,250),()),('main tower, open middle',(2,4,13.6,13.6,0,-246,250),('rail','line','lantern'))]
out['air']=[]
for nm,b,ok in AIR:
    H=collections.defaultdict(list)
    for j in N.of(b):
        q=P[own[j]]
        if q['id'].startswith(ok) if ok else False: continue
        if nm.startswith('main') and math.hypot(B[j][0]-2,B[j][1]-4)-math.hypot(B[j][2],B[j][3])>14: continue
        d=depth(b,B[j])
        if d>.3: H[q['g']].append((d,q['id'],[round(v,1) for v in (B[j][0],(B[j][5]+B[j][6])/2,B[j][1])],q['own']))
    say(f'\n3. AIR, {nm}: {len(H)} buildings in it')
    for g,L in sorted(H.items(),key=lambda t:-max(t[1])[0])[:25]: w=max(L); say(f'   {w[3][:5]} {w[1]} at {w[2]}, {w[0]:.1f} m in ({len(L)})'); out['air'].append(dict(air=nm,piece=w[1],at=w[2],deep=round(w[0],1),owner=w[3],pieces=len(L)))
# ---- 4. pieces that hang: go from the rock outwards, from piece to touching piece. What is never reached stands on air. And where each piece names a support, does it touch any of them?
gone={o for q in P for o in q['on'] if o!='rock' and o not in ID}; reach=set(); by={}
for i,k in enumerate(own): by.setdefault(k,[]).append(i)
SELF=lambda q:bool(q.get('peg') or q.get('pend') or q.get('cliff') or q.get('tie') or q.get('raw') or q.get('seg') or q['kind']=='x-haunch')
def rocky(b): cs=corners(b)+[(b[0],b[1])]; return max(float(ground(min(249.9,max(-249.9,x)),min(249.9,max(-249.9,z)))) for x,z in cs)>=b[5]-.35
todo=[k for k in by if SELF(P[k]) or any(rocky(B[i]) for i in by[k])]; reach=set(todo)
while todo:
    k=todo.pop()
    for i in by[k]:
        for j in N.of(B[i],.15):
            if own[j] not in reach and depth(B[i],B[j])>-.12: reach.add(own[j]); todo.append(own[j])
air=[k for k in by if k not in reach and P[k]['kind']!='x-haunch']; out['hangs']=[dict(piece=P[k]['id'],owner=P[k]['own'],at=[round(v,1) for v in P[k]['c']],on=P[k]['on'][:2]) for k in air]
say(f'\n4. STANDS ON AIR (no touching way to the rock within 0.12 m): {len(air)}',dict(collections.Counter(P[k]['own'] for k in air)),'; names that do not exist:',sorted(gone)[:8])
for g,n in collections.Counter((P[k]['own'],P[k]['g']) for k in air).most_common(40): q=next(P[k] for k in air if P[k]['g']==g[1]); say(f"   {g[0][:5]} {g[1]}: {n} pieces, one is {q['id']} at {[round(v,1) for v in q['c']]} on {q['on'][:2]}")
# ---- 5. floors under the rock
bur=[]; GU,GV=np.meshgrid(np.arange(-40,41,1.),np.arange(-40,41,1.)); GR_=np.hypot(GU,GV)
hol=np.load(A+'/holes.npy') if os.path.exists(A+'/holes.npy') else np.zeros((0,8)); vo=np.load(A+'/voids.npy')
def inhole(x,y,z):
    if len(hol):
        dx,dz=x-hol[:,0],z-hol[:,2]
        if ((abs(y+1-hol[:,1])<hol[:,4]+1)&(abs(dx*hol[:,6]-dz*hol[:,7])<hol[:,3]+.5)&(abs(dx*hol[:,7]+dz*hol[:,6])<hol[:,5]+.5)).any(): return True
    return bool(len(vo) and ((vo[:,0]-1<=x)&(x<=vo[:,1]+1)&(vo[:,2]-1<=y)&(y<=vo[:,3]+1)&(vo[:,4]-1<=z)&(z<=vo[:,5]+1)).any())
for x,y,z,hw,hd,yaw,dd,i in W:
    a=math.radians(yaw); c,s=math.cos(a),math.sin(a); pts=[(x+u*hw*c+v*hd*s,z-u*hw*s+v*hd*c) for u in (-.8,0,.8) for v in (-.8,-.3,.3,.8)]; g=np.array([float(ground(*p)) for p in pts]); n=float((g>y+1.).mean())
    if n>.4 and not inhole(x,y,z):
        h=ground(np.clip(x+GU,-250,250),np.clip(z+GV,-250,250)); far=GR_[h<y+1.]; far=round(float(far.min()),1) if len(far) else 40.      # how far sideways to open air
        if far>=2.5: bur.append((far,round(float(np.median(g))-y,1),i,ID[i]['own'] if i in ID else '?',[round(v,1) for v in (x,y,z)]))
bur.sort(reverse=True); out['buried']=[dict(inside=b[0],over=b[1],floor=b[2],owner=b[3],at=b[4]) for b in bur]; say(f'\n5. FLOORS UNDER THE ROCK (no room cut for them), 2.5 m or more sideways from open air: {len(bur)}',dict(collections.Counter(b[3] for b in bur)))
pre=collections.defaultdict(list); [pre[b[3],''.join(ch for ch in b[2] if not ch.isdigit())].append(b) for b in bur]
for (o,k),L in sorted(pre.items(),key=lambda t:-t[1][0][0]): say(f'   {o[:5]} {k}: {len(L)}, deepest {L[0][2]} at {L[0][4]}, {L[0][0]} m in; also',[b[2] for b in L[1:5]])
for b in []: say(f'   {b[3][:5]} {b[2]} at {b[4]}: {b[0]} m inside the rock, {b[1]} m of it overhead')
# ---- 6. space the skeleton keeps: in front of tower doors, landings, bridges, gates, legs, the line. True depth, and only pieces that are not the skeleton's
kept=collections.defaultdict(list); KB=[(nm,((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,0.,y0+.3,y1-.3)) for nm,x0,x1,y0,y1,z0,z1 in F['keep'] if not nm.startswith('0 m street')]+[(nm,(cx,cz,hw,hd,math.radians(yw),b0+.3,b1-.3)) for nm,cx,cz,hw,hd,yw,b0,b1 in F['keepo']]
for nm,b in KB:
    for j in N.of(b):
        q=P[own[j]]
        if q['own']=='skeleton': continue
        d=depth(b,B[j])
        if d>.4: kept[nm,q['own'],q['g']].append((d,q['id'],[round(v,1) for v in (B[j][0],(B[j][5]+B[j][6])/2,B[j][1])]))
R6=sorted(((max(L)[0],k,max(L),len(L)) for k,L in kept.items()),key=lambda r:-r[0]); out['kept']=[dict(space=k[0],owner=k[1],building=k[2],deep=round(d,1),piece=w[1],at=w[2],pieces=n) for d,k,w,n in R6]; say(f'\n6. IN SPACE THE SKELETON KEEPS, by more than 0.4 m: {len(R6)}',dict(collections.Counter(k[1] for _,k,_,_ in R6)))
for d,k,w,n in R6[:90]: say(f'   {k[1][:5]} {w[1]} at {w[2]}: {d:.1f} m into "{k[0]}" ({n} pieces of {k[2]})')
with open(D+'/clash.json','w') as f: json.dump(out,f)
