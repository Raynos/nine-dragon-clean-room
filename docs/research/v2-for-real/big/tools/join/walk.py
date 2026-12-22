"""Can he walk it?   python walk.py [try]
JOIN_DIR says which city: a joined one, or a folder with one plain build in it (where scene.py has run).
A walker half a metre wide, who steps 0.5 m up or down and needs 1.9 m of air (the game's own body: src/metrics.ts), goes over everything that is drawn, dressing and all (walk.c). He uses no lift, no ladder, no glide and no climbing.
A way counts only where it is 0.9 m clear everywhere (wide.py).
On a stair two or three treads lie in one half-metre column, so there 0.55 m between two columns is several small steps, not one high one.
A crack of up to 0.2 m between two floors of the same height is stepped over, like a joint in a pavement (wide.py had it from the start; here it cut streets in two until 22 December wherever it ran through the middle of a column).
Bare rock steeper than the hero can walk, 52 degrees over the 2 m of the hill's grid, is no place to stand. SLOPE=0.839 (rise per run) asks the same for 40 degrees.
Water (water.py) is never ground: what lies more than 0.5 m below it is no place to stand, up to 0.5 m he wades.
LESS=height,thickness or height,thickness,length, several with a ; between, leaves out every painted box of this size, to see what one line of a drawing shuts. Its walk is a trial: run walk.py again without it before anything else reads the folder.
Says which walkable floors he reaches from the start square, how big the separate pieces of ground are, and, for each meeting place, every storey he cannot get to from the one below. "try" makes a street on each side of a river 2.7 m deep, and of a ford: only the ford may be crossed; and two hillsides, of 48 and 54 degrees: only the first may be climbed."""
import collections, json, os, struct, subprocess, sys
from shapes import *
import water
HERE_=os.path.dirname(os.path.abspath(__file__))
SLOPE=float(os.environ.setdefault('SLOPE','1.28')); STEPUP=float(os.environ.setdefault('STEPUP','.505'))      # half a metre and a hair, so that a step of just 0.5 m counts
def tread(B,G,tmp):
    with open(tmp+'/walk-in.bin','wb') as f: f.write(struct.pack('i',len(B))); f.write(np.asarray(B,np.float32).tobytes()); f.write(np.asarray(G,np.float32).tobytes())
    exe=tmp+'/walk'; subprocess.run(['clang','-O3','-o',exe,HERE_+'/walk.c'],check=True); return subprocess.run([exe,tmp+'/walk-in.bin',tmp+'/walk-out.bin'],capture_output=True,text=True,check=True).stdout.strip()
def read(tmp):
    raw=open(tmp+'/walk-out.bin','rb').read(); n,nc=struct.unpack('ii',raw[:8]); return n,nc,np.frombuffer(raw,np.int32,n,8),np.frombuffer(raw,np.float32,n,8+4*n),np.frombuffer(raw,np.int32,n,8+8*n)
if sys.argv[1:]==['try']:
    import tempfile
    bx=lambda t,x,y,z,hx,hy,hz,p=0:[t,x,y,z,hx,hy,hz,1,0,p,0,0]
    def cross(bed,wet,rim=0.):
        """two streets at 0, a river bed between them at this height, water up to -0.3 (rim: drawn that much short of its banks). Can he cross, and does he stand on the water?"""
        G=np.full((251,251),-200.); B=[bx(0,-20,-1,0,10,1,10),bx(0,20,-1,0,10,1,10)]+[bx(0,e*(10.-(k+.5)*.5),-.5*(k+1)-3.,0,.25,3.,10) for e in (-1,1) for k in range(int(-bed/.5))]+[bx(0,0,bed-3.,0,10.2,3.,10)]+([bx(8,0,-.6,0,10.-rim,.3,10.,0)] if wet else [])
        with tempfile.TemporaryDirectory() as t:
            tread(np.array(B,float),G,t); n,nc,c,y,k=read(t); at=lambda x:{int(k[i]) for i in range(n) if abs((c[i]%1000)*.5-250-x)<.3 and abs((c[i]//1000)*.5-250)<.3 and y[i]>-60}; return bool(at(-20.)&at(20.)),bool((np.abs(y+.3)<.01).any())
    dry,_=cross(-3.,False); ford,a=cross(-.7,True); deep,b=cross(-3.,True); edge,_=cross(-3.,True,.7); chest,_=cross(-1.5,True)
    def climb(deg,floor=False):
        """a bare hillside that falls to the north-west: does he get from the bottom to 40 m further up?"""
        s=math.tan(math.radians(deg))/2**.5; g=np.arange(251)*2.-250; G=np.clip((g[None,:]+g[:,None])*s,-90,90)
        with tempfile.TemporaryDirectory() as t:
            tread(np.array([bx(0,200,150,200,1,1,1)]+[bx(0,v+.25,2*(v+.25)*s-.52,v+.25,.25,.5,.25) for v in np.arange(-20,20,.5)]+[bx(0,v+.75,2*(v+.5)*s-.52,v+.25,.25,.5,.25) for v in np.arange(-20,20,.5)] if floor else [bx(0,200,150,200,1,1,1)],float),G,t); n,nc,c,y,k=read(t); at=lambda v:{int(k[i]) for i in np.flatnonzero((np.abs((c%1000)*.5-250-v)<.3)&(np.abs((c//1000)*.5-250-v)<.3))}; return bool(at(-15.)&at(15.))
    def flight(tread,rise,more=[]):
        """two floors 10 m apart in plan with a flight between them, treads this deep and this high"""
        k=int(10/tread); B=[bx(0,-10,-1,0,5,1,2),bx(0,10,k*rise-1,0,5,1,2)]+[bx(0,-5+(i+.5)*tread,(i+1)*rise-.5,0,tread/2,.5,2) for i in range(k)]+more
        with tempfile.TemporaryDirectory() as t:
            tread_(np.array(B,float),np.full((251,251),-200.),t); n,nc,c,y,k=read(t); at=lambda x:{int(k[i]) for i in range(n) if abs((c[i]%1000)*.5-250-x)<.3 and abs((c[i]//1000)*.5-250)<.3 and y[i]>-60}; return bool(at(-10.)&at(12.))
    tread_=tread; bar=lambda lo,hi:flight(.25,.26,[bx(0,-8.,(lo+hi)/2,0,.05,(hi-lo)/2,3)]); thin=[bar(1.75,2.25),bar(1.95,2.4),bar(0.,.45),bar(0.,1.1)]; print('a thin beam across the way with 1.75 m under it:',thin[0],'; with 1.95 m:',thin[1],'; a kerb of 0.45 m:',thin[2],'; a rail 1.1 m high:',thin[3])
    small,high,low=flight(.25,.26),flight(1.,.52),flight(1.,.48); print(f'a flight of steps 0.25 m deep and 0.26 m high: {small}; steps 1 m deep and 0.52 m high: {high}; 0.48 m high: {low}')
    def cracked(gap,wall=0.,drop=0.,off=0.,turn=0.):
        """two floors with a gap between them that lies on the middle of a row of columns, or off it; with a wall this high in it, or one floor lower; everything turned by so many radians"""
        co,si=math.cos(turn),math.sin(turn); B=[bx(0,(e*(5.+gap/2)+off)*co+.25,-1-(drop if e>0 else 0),-(e*(5.+gap/2)+off)*si+.25,5,1,2) for e in (-1,1)]+([bx(0,.25,wall/2,.25,.05,wall/2,3)] if wall else [])
        for b in B: b[7],b[8]=co,si
        with tempfile.TemporaryDirectory() as t:
            tread_(np.array(B,float),np.full((251,251),-200.),t); n,nc,c,y,k=read(t); at=lambda x:{int(k[i]) for i in range(n) if math.dist(((c[i]%1000)*.5-250,(c[i]//1000)*.5-250),(x*co,-x*si))<.5 and y[i]>-60}; return bool(at(-5.)&at(5.))
    crack=[cracked(.12),cracked(.2),cracked(.24),cracked(.45),cracked(.12,2.),cracked(.12,1.1),cracked(.12,0.,.45),cracked(.12,0.,.8),cracked(.12,0.,0.,.05,.4)]; os.environ['NOCRACK']='1'; crack.append(cracked(.12)); del os.environ['NOCRACK']; print('a crack of 0.12 m between two floors:',crack[0],'; 0.2 m:',crack[1],'; a plank of 0.24 m missing:',crack[2],'; 0.45 m:',crack[3],'; 0.12 m with a wall in it:',crack[4],'; with a rail in it:',crack[5],'; one floor 0.45 m lower:',crack[6],'; 0.8 m lower:',crack[7],'; 0.12 m, turned:',crack[8],'; 0.12 m as it was before 22 December:',crack[9])
    soft,hard=climb(48),climb(54); os.environ['SLOPE']='99'; loose=climb(54); os.environ['SLOPE']='0.839'; mild=climb(48); os.environ['SLOPE']='1.28'; laid=climb(54,True)
    print(f'hillside of 48 degrees: {soft}; of 54: {hard}; 54 without the limit, as before: {loose}; 48 with a limit of 40: {mild}; 54 with a stair laid flush with the rock: {laid}'); ok_=small and low and not high and soft and loose and laid and not hard and not mild and thin==[False,True,True,False] and crack==[True,True,False,False,False,False,False,False,True,False]
    ok=ok_ and dry and ford and not (deep or edge or chest or a or b); print(f'dry bed 3 m down, with steps: {dry}; ford of 0.4 m: {ford}; 1.2 m deep: {chest}; 2.7 m deep: {deep}; the same, drawn 0.7 m short of its banks: {edge}; stands on the water itself: {a or b}','; as it should' if ok else '; WRONG'); sys.exit(not ok)
P,F,W=load(); R=np.load(A+'/prims.npy',mmap_mode='r'); t=np.array(R[:,0]); near=np.array(R[:,15])!=22
wet=water.mask(R); m=np.isin(t,(0,1))&near&~wet; Q=np.array(R[m],np.float32)
if os.environ.get('LESS'):
    o_=np.zeros(len(Q),bool)
    for w_ in os.environ['LESS'].split(';'):
        l_=[float(v)/2 for v in w_.split(',')]; o_|=(abs(Q[:,5]-l_[0])<.004)&(abs(np.minimum(Q[:,4],Q[:,6])-l_[1])<.004)&((abs(np.maximum(Q[:,4],Q[:,6])-l_[2])<.006) if len(l_)>2 else True)&(np.arange(len(R))[m]>=len(P))
    print('left out to see what they shut:',int(o_.sum()),'painted boxes'); Q=Q[~o_]
B=np.zeros((len(Q),12),np.float32); B[:,0]=Q[:,0]; B[:,1:9]=Q[:,1:9]; i=Q[:,0]==1; B[i,9:12]=Q[i,16:19]
H=(np.load(A+'/holes.npy') if os.path.exists(A+'/holes.npy') else np.zeros(0)).reshape(-1,8); O=np.load(A+'/voids.npy').reshape(-1,9)[:None if os.environ.get('PLANNED')=='1' else 0]; C=np.zeros((len(H)+len(O),12),np.float32); C[:,0]=7; C[:len(H),1:9]=H
C[len(H):,1:4]=(O[:,[0,2,4]]+O[:,[1,3,5]])/2; C[len(H):,4:7]=(O[:,[1,3,5]]-O[:,[0,2,4]])/2; C[len(H):,7]=1; WB=water.boxes(R,wet)
rails=np.array([[0,x,(lo+hi)/2,z,l,(hi-lo)/2,w,math.cos(a),math.sin(a),0,0,0] for q in P if q['id'].endswith('rail') for x,z,l,w,a,lo,hi in boxes(q,.5)],float).reshape(-1,12)      # the rails of stairs are sloping bars, cut here into pieces of half a metre
B=np.vstack([B,C,rails,WB]).astype(np.float32)
t_=tread(B,G,D); print(NAME,'\n','\n '.join(l for l in t_.split('\n') if not l.startswith('water ')))
if os.environ.get('NARROW')!='1': import wide; print(' '+wide.narrow(D).replace('\n','\n '))      # what he only gets to through less than 0.9 m isn't reached; NARROW=1 counts it as before
told=[l.split() for l in t_.split('\n') if l.startswith('water ')]; water.write(D+'/water.json',V['id'],WB,[(int(c),float(d),int(e)) for _,_,c,d,e in told])
n,nc,col,Y,K=read(D); first=np.searchsorted(col,np.arange(1000*1000+1))
def spot(x,y,z,r=1.5,up=.7):
    """the places to stand near here: {piece of ground: how many}"""
    c=collections.Counter(); k=int(r/.5)
    for j in range(-k,k+1):
        for i in range(-k,k+1):
            a,b=int((x+250)/.5)+i,int((z+250)/.5)+j
            if 0<=a<1000 and 0<=b<1000:
                for q in range(first[b*1000+a],first[b*1000+a+1]):
                    if abs(Y[q]-y)<=up: c[int(K[q])]+=1
    return c
size=np.bincount(K,minlength=nc)*.25; home=spot(-9.1,0,75.6).most_common(1)[0][0]; mine=K==home
print(f'from the start square: {size[home]:.0f} m2 of ground, from {Y[mine].min():.0f} to {Y[mine].max():.0f} m')
print('largest separate pieces of ground (m2, lowest, highest, middle):')
for k in np.argsort(-size)[:14]: q=K==k; print(f'   {size[k]:8.0f}  {Y[q].min():5.0f} to {Y[q].max():5.0f}   x {((col[q]%1000)*.5-250).mean():5.0f} z {((col[q]//1000)*.5-250).mean():5.0f}',' <- the start' if k==home else '')
out=[]; by=collections.defaultdict(lambda:[0,0,0])
for w in W:
    x,y,z,l,d,yaw,_,id=w; a=math.radians(yaw); c=collections.Counter(); st=max(1.,l/4)
    for u in np.arange(-l*.8,l*.81,max(.5,l*.4)):
        for v in np.arange(-d*.7,d*.71,max(.5,d*.35)): c+=spot(x+u*math.cos(a)+v*math.sin(a),y,z-u*math.sin(a)+v*math.cos(a),.3)
    s='blocked' if not c else 'reached' if c[home] else 'cut off'; out.append(dict(id=id,at=[x,y,z],how=s,ground=c.most_common(1)[0][0] if c else None)); b=by[min(4,int((y+250)//100))]; b[('reached','cut off','blocked').index(s)]+=1
print('walkable floors by height: reached on foot from the start, cut off, no room to stand')
for k,b in sorted(by.items()): print(f'   {k*100-250:5d} to {k*100-150:5d}: {b}')
print('all:',dict(collections.Counter(o['how'] for o in out)))
print('ring streets: does each lead to the one below on foot?')
for T in ('lantern','gauge','well','drum'):
    lv=collections.defaultdict(list); [lv[int(o['id'].split('.')[1])].append(o) for o in out if o['id'].startswith(T+'.') and o['id'].endswith('.street') and o['id'].split('.')[1].isdigit()]; s={j:{o['ground'] for o in l if o['ground'] is not None} for j,l in lv.items()}
    print(f'   {T:8s}',[(f"{min(o['at'][1] for o in lv[j]):.0f}",'in %d pieces'%len(s[j]),'' if j-1 not in s else 'joined' if s[j]&s[j-1] else 'NOT joined') for j in sorted(lv)])
print('the six wall stairs: does one shelf lead to the next on foot?')
g=collections.defaultdict(list); [g[o['id'].split('.')[1]].append(o) for o in out if o['id'].startswith('rise.')]
for k,l in sorted(g.items()): lv=sorted({round(o['at'][1]) for o in l}); s=[{o['ground'] for o in l if round(o['at'][1])==v and o['ground'] is not None} for v in lv]; print(f'   {k:9s} shelves at {lv}; joined to the one below:',[bool(a&b) for a,b in zip(s,s[1:])])
with open(D+'/walked.json','w') as f: json.dump(dict(version=V['id'],steep=dict(degrees=round(math.degrees(math.atan(SLOPE))),step=STEPUP),floors=out),f,default=float)
