"""Every flight of stairs in my part, walked in the drawing from 0.8 m before its foot to 0.8 m past its head, and back.   python stepcheck.py BUILD      (try: a good flight and three bad ones)
Every 5 cm along its middle and along two lines 0.3 m to the sides: what is drawn under the foot, dressing and all? No step may be higher than 0.18 m, up or down, there must be 1.9 m of air, and something to stand on at both ends.
Then the landings: from the lowest one of each stair, over good flights only, how many can't be reached"""
import json,math,sys,re,collections
import numpy as np
STEP=.186; AIR=1.9
def walkline(R,a,b,off,ground=lambda x,z:-1e9):
    """R: boxes x,y,z,hx,hy,hz,cos,sin. a,b: (x,y,z) on the line of the steps, foot and head"""
    L=math.hypot(b[0]-a[0],b[2]-a[2]); u=((b[0]-a[0])/L,(b[2]-a[2])/L); h=None; worst=0.; bad=None
    for s in np.arange(-.8,L+.81,.05):
        x,z=a[0]+u[0]*s-u[1]*off,a[2]+u[1]*s+u[0]*off; line=a[1]+(b[1]-a[1])*min(1.,max(0.,s/L)); dx,dz=x-R[:,0],z-R[:,2]; m=(abs(dx*R[:,6]-dz*R[:,7])<=R[:,3])&(abs(dx*R[:,7]+dz*R[:,6])<=R[:,5]); lo,hi=R[m,1]-R[m,4],R[m,1]+R[m,4]
        g=float(ground(x,z)); hi=np.append(hi,g); lo=np.append(lo,-1e9); t=hi[(hi>line-.6)&(hi<line+.6)]
        if not len(t): return f'nothing to stand on {s:.2f} m along of {L:.2f}'
        y=t.max()
        if ((lo<y+.55)&(hi>y+.65)).any(): return f'inside something solid, {s:.2f} m along of {L:.2f}'
        if h is not None and abs(y-h)>STEP: return f'a step of {y-h:+.2f} m, {s:.2f} m along of {L:.2f}'
        if ((lo<y+AIR)&(lo>y+.6)).any(): return f'only {lo[(lo<y+AIR)&(lo>y+.6)].min()-y:.2f} m of air, {s:.2f} m along of {L:.2f}'
        h=y
    return None
def check(P,R,pre='u.',ground=lambda x,z:-1e9):
    F=[q for q in P if q['kind']=='flight' and q['id'].startswith(pre) and not q['id'].endswith('.rail') and q.get('ends3')]; out=[]; ok=[]; T=[q for q in P if q['kind']=='slab' and re.fullmatch(r'u\.(cl\w+s|vstair|climb|watermain|sevenstair|newstair)\.\d+',q['id'])]
    def over(t,x,z): g=math.radians(t['yaw']); dx,dz=x-t['c'][0],z-t['c'][2]; return abs(dx*math.cos(g)-dz*math.sin(g))<t['size'][0]/2 and abs(dx*math.sin(g)+dz*math.cos(g))<t['size'][2]/2
    for q in F:
        a,b=sorted(q['ends3'],key=lambda e:e[1]); c=q['c']; L=math.hypot(b[0]-a[0],b[2]-a[2]); n=R[(np.hypot(R[:,0]-c[0],R[:,2]-c[2])<L/2+1.5+np.hypot(R[:,3],R[:,5]))&(R[:,1]+R[:,4]>a[1]-1)&(R[:,1]-R[:,4]<b[1]+3)]
        why=next((w for w in (walkline(n,a,b,o,ground) for o in (0.,-.3,.3)) if w),None); (out if why else ok).append((q['id'],why,q['on']+[t['id'] for t in T if t['id'] not in q['on'] and abs(t['c'][1]+t['size'][1]/2-b[1])<.35 and over(t,b[0]+(b[0]-a[0])/L*.5,b[2]+(b[2]-a[2])/L*.5)]))      # and the landing right behind its head, if the head is free and only a gap of 5 cm away from it
    J=collections.defaultdict(set)
    for i,_,on in ok:
        for x in on: J[x]|=set(on)
    S=collections.defaultdict(list)
    for q in P:
        m=re.fullmatch(r'(u\.(?:cl\w+s|vstair|climb|watermain|sevenstair|newstair))\.(\d+|foot)',q['id']); m and S[m[1]].append((q['c'][1],q['id']))
    miss=[]; n=0
    for s,l in S.items():
        l.sort(); n+=len(l); st=[l[0][1]] if s!='u.vstair' else ['u.vfoot']; seen=set(st)
        while st: new=J[st.pop()]-seen; seen|=new; st+=new
        miss+=[i for _,i in l if i not in seen]
    return len(F),out,n,miss,len(S)
if __name__=='__main__':
    if sys.argv[1]=='try':
        def stair(run=4.6,n=18,h=3.2,roof=9.):
            t=run/(n-1); B=[(-2,-.2,0,2,.2,1),(run+2,h-.2,0,2,.2,1),(run/2,roof+.1,0,6,.1,1)]+[((i-.5)*t,i*h/n-.1,0,t/2+.01,.1,.6) for i in range(1,n)]; R=np.array([(*b,1.,0.) for b in B],float); return walkline(R,(0,0,0),(run,h,0),0.)
        r=[stair(),stair(n=12),stair(run=4.6,roof=4.),stair(h=3.2,n=18,run=4.6) if 0 else walkline(np.array([(-2,-.2,0,2,.2,1,1.,0.)]),(0,0,0),(4.6,3.2,0),0.)]; print(r,'as it should' if r[0] is None and all(r[1:]) else 'WRONG'); sys.exit(not(r[0] is None and all(r[1:])))
    D=sys.argv[1]; r=np.load(D+'/prims.npy',mmap_mode='r'); t=np.array(r[:,0]); R=np.array(r[(t==0)&(np.array(r[:,15])!=22)][:,1:9],float); sys.path.insert(0,D); from ground import ground; n,out,m,miss,s=check(json.load(open(D+'/pieces.json')),R,ground=ground)
    print(n,'flights, not walkable:',len(out)); [print('  ',i,w) for i,w,_ in out[:int((sys.argv+['60'])[2] if len(sys.argv)>2 else 60)]]; print(m,'landings on',s,'stairs, not reached from the lowest one:',len(miss),miss[:30]); sys.exit(bool(out or miss))
