"""Upright seams whose level joints lie at different heights, in the whole joined city, by owner and part. The rule is city/uneven.py's; here it runs once over all pieces and keeps every seam.
  JOIN_DIR=... python stepped.py          a table, and stepped.json for JOIN.md. One core
  python stepped.py try                   two walls cast together side by side: with level joints 0 seams, with one joint moved by half a block some
Two blocks cast together, both carrying, slide past each other in the tester as the building shortens, and in truth nothing slides. The seam then reads too stiff, on the kind side, and has shear that isn't there.
A confirmed false stand: two walls 184 m high lean over with level joints (1.57) and stand with joints 5 m apart (0.33).
So the lead's rule: a part over TALL (20) m high with such seams, both sides over 0.3 MPa, is OPEN, whatever the storm says."""
import os,sys,json,types,collections; sys.dont_write_bytecode=True
HERE=os.path.dirname(os.path.abspath(__file__)); TALL=float(os.environ.get('TALL','20'))
def rule():
    """uneven.py's count(), cut before it sums up, so that it hands over every seam"""
    s=open(HERE+'/../city/uneven.py').read(); end="    w=np.argsort(-f)[:4]; return dict("; assert s.count(end)==1,'city/uneven.py has changed: look at how count() ends'
    s=s[:s.index(end)]+"    return dict(pair=[(ids[c.pc[p]],ids[c.pc[q]]) for p,q in zip(a[k[un]],b[k[un]])],apart=dy[un],shear=f[un],area=c.area[k][un],at=(c.pos[a[k[un]]]+c.pos[b[k[un]]])/2,all=[ids[c.pc[p]] for p in a[k[both]]],blocks=int((~c.held).sum()))\n"
    g=dict(__file__=HERE+'/../city/uneven.py',__name__='uneven'); exec(compile(s,'uneven.py','exec'),g); return g['count']
part=lambda i:'.'.join(i.split('.')[:2 if i[:2] in ('u.','d.') or i[:5]=='rise.' else 1])
def tester(A):
    os.environ.setdefault('COLLAPSE',os.path.dirname(HERE)+'/collapse'); os.chdir(A); sys.path.insert(0,A); sys.argv=['x']; import teststand as T; return T
if __name__=='__main__':
    D=os.environ['JOIN_DIR'].rstrip('/') if len(sys.argv)<2 else None
    if sys.argv[1:]==['try']:
        T=tester(os.environ['JOIN_DIR'].rstrip('/')+'/all'); n=[]
        for off in (0,1.5):
            wall=lambda i,x,y,h:dict(id=i,group='t',kind='wall',mat='rc',mid=[x,y+h/2,0],size=[4,h,.5],cell=[4,3,9])
            P=[dict(id='g',kind='ground',mat='rock',mid=[0,-5,0],size=[30,10,10]),wall('a',-2,0,60),wall('b',2,0,60)] if not off else [dict(id='g',kind='ground',mat='rock',mid=[0,-5,0],size=[30,10,10]),wall('a',-2,0,60),wall('b0',2,0,off),wall('b',2,off,60-off)]
            J=[dict(a=p['id'],b='g',type='fixed') for p in P[1:3]]+[dict(a='a',b='b',type='fixed')]+([dict(a='b0',b='b',type='fixed'),dict(a='a',b='b0',type='fixed')] if off else [])
            r=rule()(types.SimpleNamespace(pick=lambda p:[1],export=lambda q,p:(dict(name='t',pieces=P,joints=J),None),City=T.City),'t'); n.append(len(r['pair'])); print('one joint moved by',off,'m:',n[-1],'uneven of',len(r['all']))
        assert n[0]==0 and n[1]>0; print('both right'); sys.exit()
    V=json.load(open(D+'/versions.json')); T=tester(D+'/all'); P={q['id']:q for q in T.PC}; r=rule()(types.SimpleNamespace(pick=lambda p:T.PC,export=T.export,City=T.City),'all')
    def own(i):
        while i not in P and '.' in i: i=i.rsplit('.',1)[0]
        return P[i].get('own','?') if i in P else '?'
    H=collections.defaultdict(lambda:[1e9,-1e9])
    raw=json.load(open(D+'/all/pieces.json'))
    for q in raw:
        h=H[part(q['id'])]; y=q['c'][1]; e=q['size'][1]/2; h[0]=min(h[0],y-e); h[1]=max(h[1],y+e)
    G={}; every=collections.Counter(part(i) for i in r['all'])
    for (a,b),dy,f,ar,at in zip(r['pair'],r['apart'],r['shear'],r['area'],r['at']):
        g=G.setdefault((own(a),part(a)),dict(n=0,over1=0,over2=0,m2=0.,worst=0.,where=None)); g['n']+=1; g['over1']+=int(f>1); g['over2']+=int(f>2); g['m2']+=float(ar)
        if f>=g['worst']: g['worst']=float(f); g['where']=[a,b,[round(float(v),1) for v in at],round(float(dy),1)]
    rows=[dict(own=o,part=p,seams=every[p],height=round(H[p][1]-H[p][0]) if p in H else 0,**g) for (o,p),g in sorted(G.items(),key=lambda t:-t[1]['n'])]
    with open(D+'/stepped.json','w') as f: json.dump(dict(version=V['id'],tall=TALL,blocks=r['blocks'],all=len(r['all']),uneven=len(r['pair']),rows=rows),f)
    print(f"city {V['id']}: {len(r['pair'])} of {len(r['all'])} upright seams between two carrying blocks have their level joints over 0.3 m apart; false shear guessed over 1 MPa in {sum(q['over1'] for q in rows)}, over 2 in {sum(q['over2'] for q in rows)}")
    tall=[q for q in rows if q['height']>TALL]; print(f"OPEN, whatever the storm says: {len(tall)} parts over {TALL:.0f} m high with such seams: "+', '.join(f"{q['part']} ({q['n']})" for q in tall))
    for o in sorted({q['own'] for q in rows}):
        R=[q for q in rows if q['own']==o]; print(f"\n{o}: {sum(q['n'] for q in R)} seams in {len(R)} parts")
        for q in R: print(f"  {'OPEN' if q['height']>TALL else '    '} {q['part']:18s} {q['n']:6d} of {q['seams']:6d}  {q['m2']:7.0f} m2  {q['height']:4d} m high  over 1 MPa {q['over1']:5d}, over 2 {q['over2']:5d}, at most {q['worst']:.1f}: {q['where'][0]} | {q['where'][1]} at {q['where'][2]}, middles {q['where'][3]} m apart")
