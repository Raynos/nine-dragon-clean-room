"""Pins that hold like clamps, in the whole joined city.   python pins.py [try] [rule=COMMIT]
A pin turns freely only where it touches one block on each side, or a row of blocks along its axis. Cut several blocks deep and several wide it is a clamp, and what must fall stays up. The rule is pins() in the shared teststand.py, and ends() beside it: all pins of one end of a deck must lie at one height, also where the end meets two pieces one above the other.
A run of a part stops at the first such pin (pincheck). Here the whole city is listed instead: piece, on what, joints, metres, by lane. Only the model is needed, no strength run. Before the lock the number has to be 0.
Pieces are cut into blocks as the export asks for (big blocks). Small blocks would find more.
The rule is always the newest one committed, also for an older city. rule=COMMIT takes another one, rule=city the city's own.
Writes pins.json. Ends with 1 when there are any. "try" lays a deck 6 m wide and 6 m deep on a wide pier: its pin must be found, and a deck on a narrow beam must not."""
import collections, contextlib, io, json, os, re, subprocess, sys, types
TRY='try' in sys.argv[1:]; RULE=next((a[5:] for a in sys.argv[1:] if a.startswith('rule=')),'HEAD'); RULE=None if RULE=='city' else RULE
from shapes import *
HERE=os.path.dirname(os.path.abspath(__file__)); os.environ.setdefault('COLLAPSE',os.path.dirname(HERE)+'/collapse'); os.chdir(A); sys.argv=['teststand.py']; import teststand as T
JUDGE=T
if RULE:
    RULE=subprocess.run(['git','log','-1','--format=%h',RULE,'--','teststand.py'],cwd=os.path.dirname(HERE)+'/city',capture_output=True,text=True,check=True).stdout.strip(); t=subprocess.run(['git','show',RULE+':./teststand.py'],cwd=os.path.dirname(HERE)+'/city',capture_output=True,text=True,check=True).stdout; JUDGE=types.ModuleType('newer'); JUDGE.__file__=A+'/teststand.py'; exec(compile(t,'teststand.py of '+RULE,'exec'),JUDGE.__dict__)
BRIDGES=re.search(r"^BRIDGES = r?'([^']*)'",open(os.path.dirname(HERE)+'/collapse-fast/causes.py').read(),re.M).group(1)      # whose piece is it: the same words as in the table of causes
QUIET=lambda *a,**k:None
def find(d):
    """(bad pins, walls tied to the rock at several heights, all pinned joints) of one export, after the leanings that are none are taken out, as every run does"""
    d=json.loads(json.dumps(d)); T.touching(d,T.City(json.loads(json.dumps(d)),log=QUIET)); c=T.City(json.loads(json.dumps(d)),log=QUIET); bad=JUDGE.pins(c); tied=list(JUDGE.pins.tied); two={(a,b) for a,b,*_ in bad}|{(b,a) for a,b,*_ in bad}
    ends=[q for q in JUDGE.ends(c) if (q[0],q[1]) not in two] if hasattr(JUDGE,'ends') else []; return [(*q,'') for q in bad]+[(*q,'end') for q in ends],tied,int(((c.jt==1)&c.outer&~c.cab).sum())
if TRY:
    def deck(w):
        P=[dict(id='rock',kind='ground',mat='rock',mid=[x,-2.,0.],size=[16.,4.,16.]) for x in (0.,)]
        P+=[dict(id='pier',kind='foundation',mid=[0.,3.,0.],size=[w,6.,6.]),dict(id='deck',kind='slab',mid=[0.,6.5,0.],size=[12.,1.,6.],cell=[2.,1.,2.]),]
        return dict(pieces=P,joints=[dict(type='pin',a='deck',b='pier')])
    def seam(low):
        """a deck whose end meets two walls, one on top of the other: with low=False it meets only the upper one"""
        P=[dict(id='rock',kind='ground',mat='rock',mid=[0.,-2.,0.],size=[16.,4.,16.]),dict(id='w0',kind='wall',mid=[-3.,2.,0.],size=[1.,4.,4.]),dict(id='w1',kind='wall',mid=[-3.,6.,0.],size=[1.,4.,4.]),dict(id='deck',kind='bridge',**{'from':[-2.5,4.6 if low else 5.6,0.],'to':[4.,4.6 if low else 5.6,0.]},size=[3.,1.2])]
        return dict(pieces=P,joints=[dict(type='pin',a='deck',b=w) for w in (('w0','w1') if low else ('w1',))])
    a,b=find(deck(6.))[0],find(deck(.8))[0]; ok=len(a)==1 and {a[0][0],a[0][1]}=={'pier','deck'} and not b
    if hasattr(JUDGE,'ends'): e,g=find(seam(True))[0],find(seam(False))[0]; ok=ok and [q[0] for q in e]==['deck'] and not g; print('across the seam of two walls:',e,'; on the upper one alone:',g)
    else: print('the rule for ends of decks (6e78b072) is not in this teststand.py');
    ok=bool(ok); print('on a pier 6 x 6 m:',a,'; on one 0.8 m wide:',b,'; as it should' if ok else '; WRONG'); sys.exit(not ok)
P,_,_=load(); ID={q['id']:q for q in P}
with contextlib.redirect_stdout(io.StringIO()): d,_=T.export([json.loads(json.dumps(p)) for p in P],'all')
bad,tied,n=find(d)
def drawn(i):
    i=i.split('#')[0]; i=i.split('.',1)[1] if i.startswith(('grout.','stub.','peg.')) else i
    while i and i not in ID: i=i.rpartition('.')[0]
    return i
def lane(i):
    i=drawn(i)
    if not i: return None
    q=ID[i]; return 'stairs' if q['g'].startswith('rise') else 'bridges' if q['own']=='skeleton' and re.match(BRIDGES,q['g']) else q['own']
L=[]
for a,b,m,w,sort in bad:
    if not sort and (not drawn(a) or ID[drawn(a)]['kind'] in ('foundation','ground')) and drawn(b): a,b=b,a      # name the piece first that lies on the other
    la,lb=lane(a),lane(b.split(' + ')[0]); i=drawn(a) or drawn(b); L.append(dict(piece=a,on=b,joints=m,metres=w,end=bool(sort),lane=la or lb or 'skeleton',other=lb if lb and lb!=la else None,at=[round(v,1) for v in ID[i]['c']] if i else None))
L.sort(key=lambda q:(q['lane'],-q['metres'])); c=collections.Counter(q['lane'] for q in L); print(NAME,'| rule of the city itself' if not RULE else '| rule of '+RULE); print(f'pins that hold like clamps: {len(L)}, {sum(q["joints"] for q in L)} of {n} pinned joints;',dict(c.most_common()),f'; walls tied to the rock at several heights, no error: {len(tied)}. Ends of decks held at several heights are marked "end"')
for w in c:
    print(f'\n{w}: {c[w]}'); [print(f"   {q['piece']} on {q['on']}: {q['joints']} joints, {q['metres']} m{' high, end' if q['end'] else ''}, at {q['at']}"+(f"   [{q['other']}]" if q['other'] else '')) for q in L if q['lane']==w]
with open(D+'/pins.json','w') as f: json.dump(dict(version=V['id'],rule=RULE or V.get('commit'),bad=L,joints=n,tied=tied),f)
sys.exit(bool(L))
