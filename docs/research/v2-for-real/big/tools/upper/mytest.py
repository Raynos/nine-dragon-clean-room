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
        x,y,z=q['c']; L,H,D=q['size']; top=y+H/2; v=rock_v(x,z,q['yaw'],top); id='bolt.'+q['id']; a=math.radians(q['yaw'])
        if v is None or v>D/2+.05: print('   NO ROCK TO BOLT TO',q['id'],v,D/2); continue
        v=max(v,-D/2+.02); d['pieces'].append(dict(id=id,kind='ground',mat='rock',mid=[x+math.sin(a)*(v+2.),(top-262)/2,z+math.cos(a)*(v+2.)],size=[max(L,1.)*.98,top+262,4.],yaw=q['yaw'])); d['joints'].append(dict(a=q['id'],b=id,type='anchor'))
def beachrock(sel,d):
    """the hall is cut in solid rock: rock beside its walls up to where the ribs begin, and all the rock above lying on the ribs"""
    S=[q for q in sel if q['id'].startswith('u.beach.side')]
    if not S: return
    a=math.radians(S[0]['yaw']); c=[(S[0]['c'][i]+S[1]['c'][i])/2 for i in range(3)]
    for q in S:
        sg=1 if (q['c'][0]-c[0])*math.cos(a)-(q['c'][2]-c[2])*math.sin(a)>0 else -1; u=5.; x,z=q['c'][0]+sg*u*math.cos(a),q['c'][2]-sg*u*math.sin(a); top=q['c'][1]+q['size'][1]/2+3.; d['pieces'].append(dict(id=f'siderock{sg}',kind='ground',mat='rock',mid=[x,(top-262)/2,z],size=[8.,top+262,q['size'][2]],yaw=q['yaw']))
    for q in sel:
        if '.rib' in q['id'] and q['id'].startswith('u.beach'): y=q['ay']+q['rise']+1.; h=150.-y; d['pieces'].append(dict(id=q['id']+'.over',group=q['id']+'.over',kind='wall',mid=[q['c'][0],y+h/2,q['c'][2]],size=[q['size'][0]*.99,h,q['size'][2]*.97],yaw=q['yaw'],weight=26.,cell=[9,99,99]))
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
    c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None).go(); s=r.summary(); rep=r.report(); dn=[q for q in rep if q['fell']>0]; hot=sorted([q for q in rep if q['load']>=60 and not q['fell']],key=lambda q:-q['load']); g=collections.Counter('.'.join(q['id'].split('.')[:2]) for q in dn); n=len({q['g'] for q in sel})
    print(f"== {names}: groups {n}, pieces {len(d['pieces'])}, blocks {s['of']}, stand-ins {len(stand)}, wind x{w:.2f}, input errors {len(c.err)} {c.err[:2]}\n   FELL {s['fell']} blocks in {len(g)} groups, rounds {s['rounds']}; standing but over 60%: {len(hot)}",flush=True)
    if not quiet:
        for q in sorted(dn,key=lambda q:(q['round'],-q['load']))[:7]: print('     r',q['round'],q['id'],round(q['load']),q['limit'],'|',q['reason'][:70])
        if g: print('     groups that lost something:',dict(g.most_common(12)))
        if hot: print('     hot:',[(q['id'],round(q['load']),q['limit']) for q in hot[:6]])
        if notes: print('     feet not fully on ground:',len(notes),notes[:4])
    return dn,hot
if __name__=='__main__':
    for n in sys.argv[1:]: run(n)
