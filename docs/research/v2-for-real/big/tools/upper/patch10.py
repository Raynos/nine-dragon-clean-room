from patchlib import sub
sub('upper_f.py',("(taken(*f(0,dp/2),w/2,lo+1,top) or","(taken(*f(0,dp/2),w/2-1.6,lo+1,top) or"),
 ("            if nm in FELL_ONCE: lean(nm,k,j,a,c,random.Random(nm),64.); q+=1;","            if nm in FELL_ONCE: (terrace if sum(map(ord,nm))%3 else lean)(nm,k,j,a,c,*((lv,random.Random(nm)) if sum(map(ord,nm))%3 else (random.Random(nm),64.))); q+=1;"),
 ("def bare(k,j,s0,s1,rn):",'''def terrace(name,k,j,s0,s1,lv,rn):
    """streets inside a wall of homes: solid rooms, then a covered street through the storey on top of them, then rooms again. Each bay stops where it likes"""
    lo,hi=TOPS[k][j-1],TOPS[k][j]; b=B[k]; nb=max(1,round((s1-s0)/6.8)); w=(s1-s0)/nb; r=4.6; n=len(lv)-1; stop=n; red=[]
    for i in range(nb):
        s=s0+(i+.5)*w; d0=max(front(k,s,lo+1,12.5),edge(k,s,j-1)+4.4); f=on_wall(k,s,d0); L=math.dist(b.at(s-w/2,d0),b.at(s+w/2,d0))-.02; dep=lambda y:max(9.,inv(k,s,max(y,lo+.5))-d0); top=min(lv[-1],hi)
        if any(k_==k and abs(s_-s)<L/2+w_ and y0<top and y1>lo for k_,s_,w_,y0,y1 in STRIP): continue
        if rn.random()<.45: stop=rn.choice([q for q in range(max(1,n-3),n+1)])
        m=stop
        while m>0 and (taken(*f(0,5.),L/2-1.6,lo+1,lv[m]) or hit(f,-L/2,L/2,.1,dep(lo)-.6,lo+.4,lv[m]+1.)): m-=1
        if m<1 or back(k,s,j-1)-d0<6.: continue
        last=[bx('foundation',f'{name}.foot{i}',f,0,dep(lo)/2,lo-4.,lo+.1,L,dep(lo),on='rock',col=CONC,g=name)]; dd=P[-1]['dist']
        for q in range(m):
            y=lv[q]+(.1 if not q else 0); y1=lv[q+1]; ys=y1-min(5.6,(y1-lv[q])*.62); D=dep(y); St='mega' if m-q>3 else 'rc'; hc=rn.choice(HOME); shop=q==0
            if ys-y>3.4: h=bx('shell',f'{name}.{q}.{i}.a',f,0,D/2,y,ys-.4,L,D,on=last,mat=1,col=hc,em=rn.uniform(.35,.6),g=name,dist=dd,strong=St,seed=rn.randrange(9999)); fl=bx('slab',f'{name}.{q}.{i}.street',f,0,D/2,ys-.4,ys,L,D,on=[h],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel'); g_=f; grow(g_,L,y+(3.9 if shop else .5),ys-.6,0,f.yw,dd,rn,1.); mess(g_,L,y+(3.9 if shop else .3),ys-.5,0,dd,rn); shop and db(f,0,-.14,y,y+3.5,L-.3,.3,8,WOOD,p=(L/2,),dist=dd,seed=rn.randrange(999))
            else: ys=y; fl=last[0]
            Du=dep(ys); h2=bx('shell',f'{name}.{q}.{i}.shops',f,0,(r+Du)/2,ys,y1-.5,L,Du-r,on=[fl],mat=1,col=hc,em=.6,g=name,dist=dd,strong=St); pr=bx('shell',f'{name}.{q}.{i}.pier',f,0,r/2,ys,y1-.5,3.2,r,on=[fl],mat=0,col=OLD if i%3 else CONC,g=name,dist=dd,strong='mega'); last=[bx('slab',f'{name}.{q}.{i}.over',f,0,Du/2,y1-.5,y1,L,Du,on=[h2,pr],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel')]
            for e in (-1,1): db(f,e*(L/4+.8),r-.14,ys,ys+3.4,L/2-1.8,.3,8,WOOD,p=(2.,),dist=dd,seed=rn.randrange(999))
            rail(f,-L/2,L/2,.1,ys,dd); lamp(*[f(2.4,1.8)[0],ys+3.6,f(2.4,1.8)[1]],rn.choice(((1.,.66,.32),(1.,.45,.2),(.3,.9,.8),(1.,.3,.5))),4.5,dd); rn.random()<.5 and people(f,1.8,3.,1.,3.6,ys,1,rn); rn.random()<.4 and lantern(*[f(-2.6,-.4)[0],ys+3.2,f(-2.6,-.4)[1]],.34,d=dd)
        roof(f,L-.5,lv[m],1.,min(9.,dep(lv[m-1])-1),f.yw,dd,rn,4); MINE.append((*f(0,5.),L/2,lo,lv[m]))
def bare(k,j,s0,s1,rn):'''))
sub('upper_c.py',("CARP=(sW(-14)+14.,sW(-14)+14.+42.5)","CARP=(sW(-14)+17.5,sW(-14)+17.5+42.5)"))
sub('tall.py',('D=["u.W*","u.E*"]','D=["u.W*","u.E*"], C=["u.carp,u.carphall,u.carpden*","u.ledge*","u.beachwall,u.beach.ledge*"]'))
