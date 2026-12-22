"""Test my own groups. The skeleton pieces they stand on become solid stand-ins when SOLID=1. Bolts, the rock round the beach and a fair wind are added here, because the shared export has none of them."""
import sys,os,copy,collections,json,math; import numpy as np; sys.dont_write_bytecode=True; os.environ.setdefault('VECLIB_MAXIMUM_THREADS','4')
import teststand as T, core
from ground import B,inv,height
SOLID=os.environ.get('SOLID')
def shelf(sel):
    ids={q['id'] for q in sel}; need={o for q in sel for o in q['on'] if o!='rock' and o not in ids}; return [copy.deepcopy(q) for q in T.PC if q['id'] in need]
def rock_v(x,z,yaw,y,v0=-14.,v1=14.):
    """how far along v (into the hill) from x,z the real rock first stands as high as y. None if it never does"""
    a=math.radians(yaw); v=np.arange(v0,v1,.05); h=height(x+math.sin(a)*v,z+math.cos(a)*v)[0]; i=np.nonzero(h>=y-.01)[0]; return float(v[i[0]]) if len(i) else None
def bolts(sel,d):
    """a piece marked cliff=(wall, s) is bolted to the rock behind it: give it that rock, from the real face inwards and no higher than the piece, and a pinned joint. A piece that does not reach the rock gets no bolt"""
    for q in sel:
        if not q.get('cliff') or q['own']!='upper': continue
        x,y,z=q['c']; L,H,D=q['size']; top=y+H/2; yw=q['yaw']; t=(yw-B[q['cliff'][0]].yaw(q['cliff'][1])+180)%360-180
        if 45<abs(t)<135: yw-=math.copysign(90,t); L,D=D,L      # a wall that runs into the hill end on
        id='bolt.'+q['id']; a=math.radians(yw); vs=[rock_v(x+u*L*.45*math.cos(a),z-u*L*.45*math.sin(a),yw,top) for u in (-1,0,1)]; v=None if None in vs else max(vs)      # from where the rock is there over the whole width of the piece
        if v is None or v>D/2+.05: print('   NO ROCK TO BOLT TO',q['id'],v,D/2); continue
        v=max(v,-D/2+.02); d['pieces'].append(dict(id=id,kind='ground',mat='rock',mid=[x+math.sin(a)*(v+2.),(top-262)/2,z+math.cos(a)*(v+2.)],size=[max(L,1.)*.98,top+262,4.],yaw=yw)); d['joints'].append(dict(a=q['id'],b=id,type='anchor'))
def beachrock(sel,d):
    """the hall is cut in solid rock: rock beside its walls up to where the ribs begin, and all the rock above lying on the ribs"""
    S=[q for q in sel if q['id'].startswith('u.beach.skew')]
    if not S: return
    out={p['id'] for p in d['pieces'] if p['id'].startswith(('u.beach.skew','rock:u.beach.skew'))}; d['pieces']=[p for p in d['pieces'] if p['id'] not in out]; d['joints']=[j for j in d['joints'] if not any(j[e] in out or j[e].startswith(('u.beach.skew','rock:u.beach.skew')) for e in 'ab')]
    for q in sel:                                         # the shared export draws every arch as a line 0.9 m thick with loose panels over it. These ribs are solid from the round ceiling to a flat top, and 2.3 m thick at the crown: the line of push that fits inside them is this one, 1.7 m thick, from seat to seat
        if '.rib' in q['id'] and q['id'].startswith('u.beach'):
            p=next(p for p in d['pieces'] if p['id']==q['id']); y0=q['ay']+6.63; top=q['ay']+q['rise']+2.3; R=11.87; p['from'][1]=p['to'][1]=y0; p['rise']=R; p['size']=[p['size'][0],1.7]
            for e,(A_,B_) in enumerate(((p['from'],p['to']),(p['to'],p['from']))):          # each end sits in a block cast into the rock and tilted into the push, inside the long seat that is drawn: 3 m long, 3 m deep
                l=math.hypot(B_[0]-A_[0],B_[2]-A_[2]); w=((A_[0]-B_[0])/l,(A_[2]-B_[2])/l); th=math.atan(4*R/l); co,si=math.cos(th),math.sin(th); g_=lambda t,n:[A_[0]+w[0]*(t*co-n*-si),A_[1]-t*si+n*co,A_[2]+w[1]*(t*co-n*-si)]
                d['pieces'].append(dict(id=f"{q['id']}.seat{e}",group=q['g'],kind='beam',mat='rc',**{'from':g_(-.12,1.5),'to':g_(3.,1.5)},size=[p['size'][0],3.],cell=[30,30,30])); t_=g_(3.,0.); d['pieces'].append(dict(id=f"siderock.{q['id']}.{e}",kind='ground',mat='rock',mid=[t_[0]+w[0]*9,(t_[1]+5.5-262)/2,t_[2]+w[1]*9],size=[24.,262+t_[1]+5.5,p['size'][0]],yaw=q['yaw'])); d['joints'].append(dict(a=f"{q['id']}.seat{e}",b=f"siderock.{q['id']}.{e}",type='fixed')); d['joints'].append(dict(a=q['id'],b=f"siderock.{q['id']}.{e}",type='none'))          # the push goes into the tilted seat and nowhere else: the rib gets no help from the upright rock beside it
            f_=[r for r in d['pieces'] if r['id'].startswith(q['id']+'.fill')]; gone={r['id'] for r in f_}; d['pieces']=[r for r in d['pieces'] if r['id'] not in gone]; d['joints']=[j for j in d['joints'] if j['a'] not in gone and j['b'] not in gone]
            for m in range(12):
                t=(m+.5)/12; ya=y0+4*R*t*(1-t)+.75
                d['pieces'].append(dict(id=f"{q['id']}.fill{m}",group=q['g'],kind='wall',mid=[p['from'][0]+(p['to'][0]-p['from'][0])*t,(ya+top)/2,p['from'][2]+(p['to'][2]-p['from'][2])*t],size=[math.hypot(p['to'][0]-p['from'][0],p['to'][2]-p['from'][2])/12*.99,top-ya,p['size'][0]],yaw=q['yaw'],cell=[9,99,99])) if top-ya>.3 else None
    for q in sel:                                         # the space beside the ribs is filled with concrete, cast against the cut rock from the seat to the top: so the two outer columns of fill are held by the rock and do not hang on the rib
        if '.rib' in q['id'] and q['id'].startswith('u.beach'):
            p=next(p for p in d['pieces'] if p['id']==q['id']); y0=q['ay']+6.63; top=q['ay']+q['rise']+2.3
            for e,(A_,B_) in enumerate(((p['from'],p['to']),(p['to'],p['from']))):
                l=math.hypot(B_[0]-A_[0],B_[2]-A_[2]); w=((A_[0]-B_[0])/l,(A_[2]-B_[2])/l); f_=next((r for r in d['pieces'] if r['id']==f"{q['id']}.fill{e*11}"),None)
                if f_: d['pieces'].append(dict(id=f"siderock.{q['id']}.up{e}",kind='ground',mat='rock',mid=[A_[0]+w[0]*6.02,(top-262)/2,A_[2]+w[1]*6.02],size=[12.,262+top,p['size'][0]],yaw=q['yaw'])); d['joints'].append(dict(a=f_['id'],b=f"siderock.{q['id']}.up{e}",type='fixed')); d['joints'].append(dict(a=q['id'],b=f"siderock.{q['id']}.up{e}",type='none'))
    for q in sel:
        if '.rib' in q['id'] and q['id'].startswith('u.beach'):
            y=q['ay']+q['rise']+2.3; t_=math.radians(q['yaw']); h=min(23.,float(max(height(np.array([q['c'][0]+u*math.cos(t_) for u in (-16,0,16)]),np.array([q['c'][2]-u*math.sin(t_) for u in (-16,0,16)]))[0]))-y);      # all the rock up to the ground, or 23 m of it where the hill is higher: deeper rock carries itself (Terzaghi, 0.35 of width and height)
            for m in range(12):                          # loosened rock presses evenly, it is no stiff beam: twelve lumps side by side, each on its own column of fill, 4 m tall and as heavy as the whole height
                f_=next((r for r in d['pieces'] if r['id']==f"{q['id']}.fill{m}"),None)
                if f_: d['pieces'].append(dict(id=f"{q['id']}.over{m}",group=f"{q['id']}.over{m}",kind='wall',mid=[f_['mid'][0],y+2.,f_['mid'][2]],size=[f_['size'][0]*.98,4.,q['size'][2]*.97],yaw=q['yaw'],weight=26.*h/4,cell=[9,99,99]))
def fair(d):
    """The tester blows on every face that nothing touches, inside open frames too. Scale the wind so that the whole push is full pressure on the outline"""
    c=core.City(d,log=lambda *a:None); m=~c.isground; got=float(np.abs(c.wx[m]).sum()+np.abs(c.wz[m]).sum())/2          # the rock stand-ins catch no wind that matters
    if got<=0: return 1.
    q=lambda y:3.7*(max(y+262,2.5)/500)**.16*core.WIND_CF; bx=[]
    for p in d['pieces']:
        if p['kind']=='ground': continue
        if 'from' in p: A,B_=p['from'],p['to']; bx.append((min(A[0],B_[0])-.4,max(A[0],B_[0])+.4,min(A[1],B_[1])-.5,max(A[1],B_[1])+.5+p.get('rise',0),min(A[2],B_[2])-.4,max(A[2],B_[2])+.4))
        else: (L,H,D),a=p['size'],math.radians(p['yaw']); ex,ez=(abs(L*math.cos(a))+abs(D*math.sin(a)))/2,(abs(L*math.sin(a))+abs(D*math.cos(a)))/2; x,y,z=p['mid']; bx.append((x-ex,x+ex,y-H/2,y+H/2,z-ez,z+ez))
    bx=np.array(bx); want=0
    for y in np.arange(bx[:,2].min()+.5,bx[:,3].max(),1.):
        m=bx[(bx[:,2]<=y)&(bx[:,3]>y)]
        for i in (0,4):
            e=-1e9; L=0
            for a,b in sorted(map(tuple,m[:,[i,i+1]])): L+=max(0,b-max(a,e)); e=max(e,b)
            want+=q(y)*L/2
    return min(1.,want/got)
def run(names,quiet=False):
    sel=[copy.deepcopy(q) for q in T.pick(names) if q.get('own')=='upper' or not SOLID]; stand=shelf(sel); d,notes=T.export(sel,names)
    if not sel: print('== nothing called',names); return [],[]
    for q in stand: x,y,z=q['c']; L,H,D=q['size']; d['pieces'].append(dict(id='stand.'+q['id'],kind='ground',mat='rock',mid=[x,(y+H/2-262)/2,z],size=[L*.999,y+H/2+262,D*.999],yaw=q['yaw']))
    bolts(sel,d); beachrock(sel,d); LOAD=float(os.environ.get('LOAD','1')); LOAD!=1 and T.double(d,LOAD); w=fair(d); d['wind']=w
    c=core.City(d,log=lambda *a:None); T.pincheck(d,c); r=core.Run(c,log=lambda *a:None).go(); s=r.summary(); rep=r.report(); dn=[q for q in rep if q['fell']>0]; hot=sorted([q for q in rep if q['load']>=60 and not q['fell']],key=lambda q:-q['load']); g=collections.Counter('.'.join(q['id'].split('.')[:2]) for q in dn); n=len({q['g'] for q in sel})
    print(f"== {names}: groups {n}, pieces {len(d['pieces'])}, blocks {s['of']}, stand-ins {len(stand)}, wind x{w:.2f}, input errors {len(c.err)} {c.err[:2]}\n   FELL {s['fell']} blocks in {len(g)} groups, rounds {s['rounds']}; standing but over 60%: {len(hot)}",flush=True)
    if not quiet:
        for q in sorted(dn,key=lambda q:(q['round'],-q['load']))[:7]: print('     r',q['round'],q['id'],round(q['load']),q['limit'],'|',q['reason'][:70])
        if g: print('     groups that lost something:',dict(g.most_common(12)))
        if hot: print('     hot:',[(q['id'],round(q['load']),q['limit']) for q in hot[:6]])
        if notes: print('     feet not fully on ground:',len(notes),notes[:4])
    return dn,hot
if __name__=='__main__':
    for n in sys.argv[1:]: run(n)
