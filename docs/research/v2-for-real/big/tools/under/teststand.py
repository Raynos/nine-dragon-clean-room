"""Send the city, or part of it, to the collapse tester.   python teststand.py part[,part] [-v] [--blast x,y,z,r]"""
import json, sys, os, math, time, collections
sys.dont_write_bytecode=True
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/proof/tester2'); sys.path.insert(0,HERE)
import numpy as np
from ground import ground,B,FLOOR
from districts import TOWER
FX=json.load(open(os.environ.get('PIECES',HERE)+'/fixed.json')) if os.path.exists(os.environ.get('PIECES',HERE)+'/fixed.json') else dict(land={})
PC=json.load(open(os.environ.get('PIECES',HERE)+'/pieces.json')); TOW=('lantern','gauge','well','drum')
def corners(q,f=.96):
    a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a); L,H,D=q['size']; return [(q['c'][0]+u*L/2*f*c+v*D/2*f*s,q['c'][2]-u*L/2*f*s+v*D/2*f*c) for u in (-1,0,1) for v in (-1,0,1)]
# cliff stacks: street ids are name.bay.level.street
LV={}
PID={q['id']:q for q in PC}
def opts():                                             # load=2 wind=1.5 raw=1 on the command line (or LOAD, WIND, RAW in the environment)
    for a in sys.argv[1:]:
        if '=' in a and not a.startswith('-'): k,v=a.split('=',1); os.environ[k.upper()]=v
opts()
def SP(i): return (i.replace('.','_',1) if i[:2] in ('u.','d.') else i).split('.')
for q in PC:
    i=SP(q['id'])
    if len(i)==4 and i[-1]=='street' and i[0] not in TOW: LV.setdefault(i[0],set()).add((int(i[2]),round(q['c'][1]+.4,2)))
    if len(i)==3 and i[-1]=='top' and i[0] not in TOW: LV.setdefault(i[0],set()).add((999,round(q['c'][1]+.4,2)))
LV={k:[y for _,y in sorted(v)] for k,v in LV.items()}
def export(sel,name,wind=1.):
    out=[]; J=[]; rk=0; notes=[]; have={q['id'] for q in sel}; cl=set()
    def box(r,k,c,s,yaw,**k2): out.append(dict(r,kind=k,mid=[float(v) for v in c],size=[float(v) for v in s],yaw=yaw,**k2))
    for q in sel:
        L,H,D=q['size']; x,y,z=q['c']; k=q['kind']; bot=y-H/2; g=q['g']; r=dict(id=q['id'],group=g); a=math.radians(q['yaw']); tx,tz=math.cos(a),-math.sin(a); ar=q.get('arch'); rock='rock' in q['on']; i=SP(q['id'])
        if q.get('tm'): r['mat']=q['tm']
        if q.get('raw') is not None: out+=[dict(r,**w) for w in q['raw']]; continue
        if q.get('peg'):                                                        # a beam let into the rock: only what sticks out, held at the rock face
            L2=L-q['peg']+.3; e=(x-tx*(L/2-q['peg']+.3),z-tz*(L/2-q['peg']+.3)); box(r,k,(e[0]+tx*L2/2,y,e[1]+tz*L2/2),(L2,H,D),q['yaw']); nr=f"peg.{q['id']}"; out.append(dict(id=nr,kind='ground',mat='rock',firm=True,mid=[e[0]-tx*1.5,y,e[1]-tz*1.5],size=[3.,3.,2.],yaw=q['yaw'])); J.append(dict(a=q['id'],b=nr,type='anchor')); continue
        if k in('x-haunch','stair','retaining') or '.deep' in q['id']: continue
        if q.get('ends3'): a_,b_=q['ends3']; out.append(dict(r,kind='beam',mat='steel',**{'from':list(a_),'to':list(b_)},size=[min(2.4,q['size'][1]),min(2.4,q['size'][2])])); continue
        if q.get('seg'):                                                        # the great arch: each length of rib is a steel box beam, each seat a concrete block cast into the rock
            (xa,ya,za),(xb,yb,zb),dp,wd=q['seg']; l=math.dist((xa,ya),(xb,yb)); ux,uy=(xb-xa)/l,(yb-ya)/l; nx,ny=(-uy,ux) if ux>0 else (uy,-ux); e=.12; foot=k=='archfoot'
            out.append(dict(r,kind='beam',mat='rc' if foot else 'steel',**{'from':[xa-ux*e+nx*dp/2,ya-uy*e+ny*dp/2,za],'to':[xb+ux*e*(not foot)+nx*dp/2,yb+uy*e*(not foot)+ny*dp/2,zb]},size=[wd,dp],**(dict(cell=[30,30,30]) if foot else {})))
            if foot: sg=1 if ux>0 else -1; rk+=1; out.append(dict(id=f'rock{rk}',kind='ground',mat='rock_strong',mid=[xb+sg*9,(yb+4-262)/2,zb],size=[24,262+yb+4,13])); J.append(dict(a=q['id'],b=f'rock{rk}',type='fixed'))
            continue
        if k=='slab' and L<.4: continue
        if k=='arch' and q.get('ends'):
            (ax,az),(bx,bz)=q['ends']; R=q['rise']; top=q['ay']+R+1.; out.append(dict(r,kind='arch',mat='rc',**{'from':[ax,q['ay'],az],'to':[bx,q['ay'],bz]},rise=top-.45-q['ay'],size=[D,.9],parts=12))
            n=10                                                               # the solid panel between the arch and the deck
            for m in range(n):
                t=(m+.5)/n; ya=q['ay']+4*(top-.45-q['ay'])*t*(1-t)+.25; 
                if top-ya>.5: box(dict(id=f"{q['id']}.fill{m}",group=g),'wall',(ax+(bx-ax)*t,(ya+top)/2,az+(bz-az)*t),(L/n,top-ya,D*.96),q['yaw'],cell=[9,99,99])
        elif k=='arch': continue
        elif k=='truss': out.append(dict(r,kind='truss',**{'from':[x-tx*L/2,y+H/2,z-tz*L/2],'to':[x+tx*L/2,y+H/2,z+tz*L/2]},size=[D,H]))
        elif k=='bridge': out.append(dict(r,kind='bridge',**{'from':[x-tx*L/2,y+H/2,z-tz*L/2],'to':[x+tx*L/2,y+H/2,z+tz*L/2]},size=[D,H]))
        elif k=='beam' and ar: h=max(.8,H-ar[2]-ar[1]); box(r,'beam',(x,y+H/2-h/2,z),(L,h,D),q['yaw'])
        elif k=='wall' and ar and g in TOW:                                     # a doorway: two jambs and what is left above
            hw,sp,ri=ar[:3]; op=sp+ri*.8; j=L/2-hw
            for e in (-1,1): u=e*(hw+j/2); box(dict(r,id=f"{q['id']}.jamb{e}"),'wall',(x+tx*u,bot+op/2,z+tz*u),(j,op,D),q['yaw'],cell=[20,20,20])
            if H-op>.3: box(r,'wall',(x,bot+op+(H-op)/2,z),(L,H-op,D),q['yaw'],cell=[20,20,20])
            else: box(r,'beam',(x,y+H/2-.6,z),(L,1.2,D),q['yaw'])
        elif k=='slab' and g in TOW and q.get('gap'):                           # a street inside a tower lies on its two beams. It is not cast to the walls, so it cannot help them or drag on them
            S=q['split']; o=(math.sin(a),math.cos(a)); b0=q['id'][:-6]           # a joint over the middle beam: the street lies on the edge beam and the tie, the room floor on the tie and the wall. Each is cast to its outer beam and pinned on the tie
            for nm,d0,d1,two in (('',.05,S-.05,('lip','tie')),('.room',S+.05,D-.12,('tie','ledge'))):
                m=(d0+d1)/2-D/2; T0=TOWER[g]; ri=math.hypot(x-T0[0],z-T0[1])-D/2; w0=L*(ri+d0)/(ri+D)-q['gap']-.12; f=((ri+(d0+d1)/2)/(ri+D)*L)/w0; out.append(dict(id=q['id']+nm,group=q['id']+nm,kind='slab',mid=[float(x+o[0]*m),float(y),float(z+o[1]*m)],size=[w0,H,d1-d0],yaw=q['yaw'],cell=[20,20,30],weight=24.5*f,live=5.*f)); J+=[dict(a=q['id']+nm,b=b0+e,type='pin' if e=='tie' else 'fixed') for e in two if b0+e in have]
        else:
            p={}
            if q.get('strong') and (k=='shell' or q['strong']=='steel'): p['mat']=q['strong']
            if q.get('rho'): p['weight']=q['rho']
            if k=='shell' and g in TOW and H>15: p['cell']=[25,25,25]            # a slice of the New Tower is one block
            if k=='wall': p['cell']=[20,20,20] if g in TOW+('dam',) else [12,9,99]
            box(r,k,q['c'],q['size'],q['yaw'],**p)
        if rock and k=='slab' and 'brace' not in q['id']:
            for u in (-1,0,1):
                for v in (-1,0,1):
                    cx,cz=x+u*L/3*math.cos(a)+v*D/3*math.sin(a),z-u*L/3*math.sin(a)+v*D/3*math.cos(a)
                    if float(ground(cx,cz))>=bot-1.6: rk+=1; out.append(dict(id=f'rock{rk}',kind='ground',mat='rock',mid=[cx,(bot-262)/2,cz],size=[L/3*.96,bot+262,D/3*.96],yaw=q['yaw']))
        elif rock and k!='slab':
            gs=[float(ground(*c)) for c in corners(q)]; ok=sum(v>=bot-1.6 for v in gs)
            if ok<5 and k!='slab': notes.append((q['id'],round(bot,1),round(min(gs),1),round(max(gs),1)))
            if ok: rk+=1; out.append(dict(id=f'rock{rk}',kind='ground',mat='rock',mid=[x,(bot-262)/2,z],size=[L*.98,bot+262,D*.98],yaw=q['yaw']))
        if i[0] in LV and not i[0].startswith('d_') and k=='slab' and i[-1] in('floor','top') and not i[0].startswith('wall'):  # the rock face behind this street, solid down to the base
            lv=LV[i[0]]; j=int(i[2]) if i[-1]=='floor' else len(lv)-1; nx,nz=math.sin(a),math.cos(a); f=D/2-.8; ytop=lv[j+1]-.9 if j+1<len(lv) else y-.4; Y=y+.4
            id=f'cliff.{i[0]}.{i[1]}.{j}'; out.append(dict(id=id,kind='ground',mat='rock',mid=[x+nx*(f+5),(ytop-262)/2,z+nz*(f+5)],size=[L*1.0,ytop+262,10],yaw=q['yaw'])); cl.add(id)
    ties={}
    for q in sel:                                                               # fins bolted to the cliff behind them
        if q.get('tie'): ties.setdefault(q['id'].rsplit('.',1)[0],[]).append(q)
    for nm,qs in ties.items():
        q=max(qs,key=lambda q:q['c'][1]); a=math.radians(q['yaw']); tx,tz=math.cos(a),-math.sin(a); L,H,D=q['size']; hi=q['c'][1]+H/2-.6; out.append(dict(id=f'cliff.{nm}',kind='ground',mat='rock',mid=[q['c'][0]-tx*(L/2+3.),(hi-262)/2,q['c'][2]-tz*(L/2+3.)],size=[8.,hi+262,5.],yaw=q['yaw'])); J+=[dict(a=p['id'],b=f'cliff.{nm}',type='pin') for p in qs]
    for q in sel:
        i=SP(q['id'])
        if i[0] in LV and i[-1] in('wall','wall1') and len(i)==4 and not i[0].startswith('wall'):
            for b in ((int(i[1]),int(i[1])-1) if i[-1]=='wall' else (int(i[1]),)):
                if f'cliff.{i[0]}.{b}.{i[2]}' in cl: J.append(dict(a=q['id'],b=f'cliff.{i[0]}.{b}.{i[2]}',type='pin'))
        if q.get('hinge'): b=q['id'].rsplit('.',1)[0]; J+=[dict(a=q['id'],b=f'{b}.{k}',type='pin') for k in('floor','wall','wall1','homes','shops') if f'{b}.{k}' in have]; m,l=b.rsplit('.',1); J+=[dict(a=q['id'],b=f'{m}.{int(l)-1}.wall',type='pin')] if f'{m}.{int(l)-1}.wall' in have and 0 else []
    for q in sel:                                                               # a gallery bracket is cast to the wall behind it, not to the edge of the next bay's wall that it happens to graze
        w=q['id'].split('.')
        if q['g'] in TOW and len(w)==5 and w[1].startswith('out') and w[-1][0]=='b':
            for b in (f'{w[0]}.{w[1][3:]}.{w[3]}',f'{w[0]}.{w[1][3:]}.{int(w[3])-1}',f'{w[0]}.{w[1][3:]}.{int(w[3])+1}'):
                for p in (PID.get(b),PID.get(b+'.low0')):
                    if p and p['id'] in have and -.09<(q['c'][1]+q['size'][1]/2)-(p['c'][1]-p['size'][1]/2)<.7 and math.dist(q['c'],p['c'])<14: J.append(dict(a=q['id'],b=p['id'],type='none'))
    for q in sel:                                                               # homes inside a tower: every floor spans from one inside wall to the next, so they do not load the street
        if q['g'] in TOW and q['id'].endswith('.homes') and q['id'][:-5]+'street' in have: J+=[dict(a=q['id'],b=q['id'][:-5]+'street'+e,type='none') for e in ('','.room')]
    for nm,l in FX['land'].items():                                             # the rock a landing is bolted to
        fins=[p for p in out if p['id'].startswith(f'land.{nm}.') and p['kind']=='wall']
        if not fins: continue
        cx,cz=B[l['k']].at(l['s'],l['d'][1]+4.); hi=max(f['mid'][1]+f['size'][1]/2 for f in fins)-.6; out.append(dict(id=f'cliff.{nm}',kind='ground',mat='rock',mid=[cx,(hi-262)/2,cz],size=[7,hi+262,8],yaw=B[l['k']].yaw(l['s']))); J+=[dict(a=f['id'],b=f'cliff.{nm}',type='pin') for f in fins if f['mid'][1]-f['size'][1]/2<hi]
    return dict(name=name,units='m, kN',base=-262,wind=wind,edge=250,pieces=out,joints=J),notes
def pick(names):
    T={k:lambda k=k:[q for q in PC if q['g']==k] for k in TOW}
    if names=='all': return PC
    N=names.split(','); f=lambda g:any(g==n or g.startswith(n+'.') or (n.endswith('*') and g.startswith(n[:-1])) for n in N); return [q for q in PC if f(q['g'])]
def double(d,f):
    import core
    if f!=1:
        for p in d['pieces']:
            if p['kind']!='ground': K=core.KIND[p['kind']]; p['weight']=p.get('weight',(core.SHELL if p['kind']=='shell' else core.MAT)[p.get('mat',K['mat'])]['rho'])*f; p['live']=p.get('live',K['live'])*f
    return d
def fair_wind(d):
    """The tester blows on every face nothing touches, also inside rooms and behind walls. This returns the factor that makes the whole push equal to full pressure on the outline seen from that side: 3.7 kPa at 500 m, a little less lower down, times the tester's own 1.3 or so for shape."""
    import core
    c=core.City(d,log=lambda *a:None); got=[float(np.abs(c.wx).sum()),float(np.abs(c.wz).sum())]; want=[0.,0.]; bands={}
    for p in d['pieces']:
        if p['kind']=='ground': continue
        if 'mid' in p: a=math.radians(p.get('yaw',0)); L,H,D=p['size']; x,y,z=p['mid']; ex,ez=abs(L*math.cos(a))/2+abs(D*math.sin(a))/2,abs(L*math.sin(a))/2+abs(D*math.cos(a))/2; parts=[(x-ex,x+ex,y-H/2,y+H/2,z-ez,z+ez)]
        else:
            u,v=np.array(p['from']),np.array(p['to']); w,h=p['size'][0],p['size'][-1]; n=max(1,int(abs(v[1]-u[1])/4)); rise=p.get('rise',0); parts=[]
            for m in range(max(n,8 if rise else 1)):
                N=max(n,8 if rise else 1); f0,f1=m/N,(m+1)/N; e,f=u+(v-u)*f0,u+(v-u)*f1; g0,g1=4*rise*f0*(1-f0),4*rise*f1*(1-f1); parts.append((min(e[0],f[0])-w/2,max(e[0],f[0])+w/2,min(e[1]+g0,f[1]+g1)-h,max(e[1]+g0,f[1]+g1),min(e[2],f[2])-w/2,max(e[2],f[2])+w/2))
        for x0,x1,y0,y1,z0,z1 in parts:
            for b in range(int(y0//2),int(math.ceil(y1/2))): bands.setdefault(b,[[],[]]); s=max(0,min(y1,2*b+2)-max(y0,2*b))/2; bands[b][0].append((z0,z1,s)); bands[b][1].append((x0,x1,s))
    for b,two in bands.items():
        qz=3.7*(min(max(2*b+1+262,2.5),500)/500)**.16*core.WIND_CF
        for k,iv in enumerate(two):
            iv.sort(); end=-1e9; tot=0.
            for u,v,s in iv:
                if v>end: tot+=(v-max(u,end))*s; end=v
            want[k]+=qz*tot*2
    f=[min(1.,w/g) if g else 1. for w,g in zip(want,got)]; return max(f),want,got
def run(names,blast=None,v=False,sel=None,name=None):
    import core
    sel=[json.loads(json.dumps(q)) for q in (sel or pick(names))]; d,notes=export(sel,name or names); fw,want,got=fair_wind(d); d['wind']=float(os.environ.get('WIND','1'))*(fw if os.environ.get('RAW')!='1' else 1.); d=double(d,float(os.environ.get('LOAD','1'))); t=time.time(); c=core.City(d,log=lambda *a:None); print(f'== {name or names}: {len(d["pieces"])} pieces, {c.nb} blocks, {c.nj} joints; feet not fully on ground: {len(notes)} {notes[:4]}; input errors {len(c.err)} {c.err[:3]}',flush=True)
    print(f'   wind {max(want)/1000:.0f} MN on the outline (the tester alone would push {max(got)/1000:.0f}), factor {d["wind"]:.2f}, load x{os.environ.get("LOAD","1")}'); t=time.time(); r=core.Run(c,blast=blast,log=lambda *a:None).go(); s=r.summary(); rep=r.report(); print(f"   fell {s['fell']} of {s['of']} blocks ({s['share']*100:.1f}% by volume), blown {s['blown']}, rounds {s['rounds']}, {time.time()-t:.0f} s",flush=True)
    down=[q for q in rep if q['fell']>0]; print('   fallen by group:',collections.Counter(q['id'].rsplit('.',1)[-1].rstrip('0123456789') if len(names.split(','))==1 else SP(q['id'])[0] for q in down).most_common(8))
    if v:
        for q in sorted([q for q in down if q['round'] in (0,1)],key=lambda q:(q['round'],-q['load']))[:14]: print('     r',q['round'],q['id'],round(q['load']),q['limit'],'|',q['reason'])
        if hasattr(core,'near_miss'): nm=core.near_miss(c,r); print('   near misses:',len(nm),list(nm.items())[:5])
    hot=sorted([q for q in rep if q['load']>=60],key=lambda q:-q['load']); print('   over the working limit (60%):',len(hot),[(q['id'],round(q['load']),q['limit']) for q in hot[:5]],flush=True)
    return dict(name=name or names,**{k:s[k] for k in('pieces','blocks','fell','of','blown','share','rounds')},fallen=[q['id'] for q in down],hot=[(q['id'],round(q['load']),q['limit']) for q in hot[:30]],nhot=len(hot))
if __name__=='__main__':
    b=None
    if '--blast' in sys.argv: v=[float(x) for x in sys.argv[sys.argv.index('--blast')+1].split(',')]; b=(v[:3],v[3])
    res=[run(p,b,'-v' in sys.argv) for p in sys.argv[1].split('+')]; json.dump(res,open(HERE+'/res.json','w'),default=str)
