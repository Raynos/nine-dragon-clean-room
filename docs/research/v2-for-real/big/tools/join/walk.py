"""Can he walk it?   python walk.py
JOIN_DIR says which city: a joined one, or a folder with one plain build in it (where scene.py has run).
A walker half a metre wide, who steps 0.55 m up or down and needs 1.9 m of air, goes over everything that is drawn, dressing and all (walk.c). He uses no lift, no ladder, no glide and no climbing.
Says which walkable floors he reaches from the start square, how big the separate pieces of ground are, and, for each meeting place, every storey he cannot get to from the one below."""
import collections, json, os, struct, subprocess, sys
from shapes import *
P,F,W=load(); R=np.load(A+'/prims.npy',mmap_mode='r'); t=np.array(R[:,0]); near=np.array(R[:,15])!=22
m=np.isin(t,(0,1))&near; Q=np.array(R[m],np.float32); B=np.zeros((len(Q),12),np.float32); B[:,0]=Q[:,0]; B[:,1:9]=Q[:,1:9]; i=Q[:,0]==1; B[i,9:12]=Q[i,16:19]
H=(np.load(A+'/holes.npy') if os.path.exists(A+'/holes.npy') else np.zeros(0)).reshape(-1,8); O=np.load(A+'/voids.npy').reshape(-1,9); C=np.zeros((len(H)+len(O),12),np.float32); C[:,0]=7; C[:len(H),1:9]=H
C[len(H):,1:4]=(O[:,[0,2,4]]+O[:,[1,3,5]])/2; C[len(H):,4:7]=(O[:,[1,3,5]]-O[:,[0,2,4]])/2; C[len(H):,7]=1; B=np.vstack([B,C]).astype(np.float32)
with open(D+'/walk-in.bin','wb') as f: f.write(struct.pack('i',len(B))); f.write(B.tobytes()); f.write(np.asarray(G,np.float32).tobytes())
exe=D+'/walk'; subprocess.run(['clang','-O3','-o',exe,os.path.dirname(os.path.abspath(__file__))+'/walk.c'],check=True); print(NAME,'\n',subprocess.run([exe,D+'/walk-in.bin',D+'/walk-out.bin'],capture_output=True,text=True,check=True).stdout.strip())
raw=open(D+'/walk-out.bin','rb').read(); n,nc=struct.unpack('ii',raw[:8]); col=np.frombuffer(raw,np.int32,n,8); Y=np.frombuffer(raw,np.float32,n,8+4*n); K=np.frombuffer(raw,np.int32,n,8+8*n); first=np.searchsorted(col,np.arange(1000*1000+1))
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
with open(D+'/walked.json','w') as f: json.dump(dict(version=V['id'],floors=out),f,default=float)
