"""STAND-IN for the upper city, only here so that early pictures read as a city. It is used while there is no upper.py."""
from kit import *
from fill_mix import mix
begin('upper'); rn=random.Random(6)
for x,z,r,b,t in ((147,-104,16,80,212),(147,-142,16,80,212),(147,-180,16,80,212),(147,-218,16,80,212),(-194,-140,21,150,241),(-236,-166,8,200,240)): PLACED.append((x,z,r,b,t))
def wall(k,s0,s1):
    s=s0; q=0
    while s<s1-14:
        L=min(rn.uniform(36,60),s1-s)
        for j in (3,4,5):
            T=TOPS[k]; hi=T[j]; step=rn.choice((15.,18.7,25.)); 
            if rn.random()<.93: cliff_streets(f'u.{k}{q}.{j}',k,j,s,s+L,step=step,open=rn.random()<.5,style=mix(f'u{k}{q}{j}',(.44,.34,.16,.06)),lit=.3)
        s+=L+rn.uniform(4,9); q+=1
wall('W',at_z('W',-214),at_z('W',250)); wall('E',at_z('E',250),at_z('E',-214))
for k in 'WE':
    a,c=(at_z(k,-214),at_z(k,250)) if k=='W' else (at_z(k,250),at_z(k,-214))
    ledge_houses(f'u.{k}3',k,3,a,c,h=lambda r:r.choice((8,11,14,20,26,38,52)),rows=2,street=6.); ledge_houses(f'u.{k}4',k,4,a,c,h=lambda r:r.choice((11,17,26,38,50,64)),rows=2,street=6.); ledge_houses(f'u.{k}5',k,5,a,c,h=lambda r:r.choice((8,14,20,28,36)),rows=3,street=6.)
rq=random.Random(3)
import os; NEWTOP=float(os.environ.get('NEWTOP','215'))
# the New Tower, on the Drum: an open ground floor of short walls and posts, a ring beam from 5 to 9.5 m, then a light steel frame. The road runs through where walls 0 and 16 are left out
for i in range(32):
    a=2*math.pi*(i+.5)/32; b=2*math.pi*i/32; pr=f'u.new.sill{i}'; at_=lambda r,y,t:(120+math.cos(t)*r,y,140+math.sin(t)*r)
    if i not in (0,16): add('wall',f'u.new.foot{i}',at_(34.6,2.5,b),(3.6 if i in (1,15,17,31) else 2.4,5.,20.6),90-math.degrees(b),on=[f'drum.deck{i}'],col=CONC,g='drum',dist=24)
    else: add('column',f'u.new.post{i}',at_(25.5,2.5,b),(2.4,5.,2.4),90-math.degrees(b),on=[f'drum.deck{i}'],col=CONC,g='drum',dist=24)
    add('beam',f'u.new.sill{i}',at_(34.5,7.25,a),(2*45*math.tan(math.pi/32)*1.002,4.5,21.),90-math.degrees(a),on=[f'u.new.{"post" if k in (0,16) else "foot"}{k}' for k in (i,(i+1)%32)],col=CONC,g='drum',dist=24)
    for q in range(9):
        h0,h1=9.5+(NEWTOP-9.5)*q/9,9.5+(NEWTOP-9.5)*(q+1)/9; r0,r1=24.,45.; L=2*r1*math.tan(math.pi/32)*1.002; pr=add('shell',f'u.new.{q}.{i}',at_((r0+r1)/2,(h0+h1)/2,a),(L,h1-h0,r1-r0),90-math.degrees(a),on=[pr],mat=1,col=(.42,.45,.47),em=.75,g='drum',dist=24,strong='steel')
        if i%2==0: b=2*math.pi*i/32; dress((120+math.cos(b)*45.2,(h0+h1)/2,140+math.sin(b)*45.2),(1.4,h1-h0,1.8),90-math.degrees(b),0,(.5,.5,.48),dist=24)
        if q in (2,4,6): dress((120+math.cos(a)*45.6,h0+1.2,140+math.sin(a)*45.6),(9.3,2.4,1.6),90-math.degrees(a),0,(.46,.46,.45),dist=24)
# four rich towers, and the Last Stair with the highest roof
for q,z in enumerate((-104,-142,-180,-218)): tower(f'u.rich{q}',147,z,26,26,(204,210,198,207)[q],0,col=(.45,.50,.54),lit=.55,podium=False,dist=20)
tower('u.laststair',-194,-140,34,34,240,0,col=(.40,.33,.28),lit=.2,podium=False,dist=19)
for q in range(6): x,z=-232-8*(q%2),-116-20*q; add('column',f'u.engine{q}',(x,210,z),(2.2,24,2.2),0,on='rock',col=(.5,.2,.15),g=f'u.engine{q}',dist=19); [dress((x+1.6,222+11*math.sin(b)*.5,z+11*math.cos(b)*.5),(.4,1.2+10*abs(math.sin(b)),1.2+10*abs(math.cos(b))),0,0,(.6,.6,.58),dist=19) for b in (0,2.09,4.19)]
for i in range(13):                                      # homes along the back of the Long Arch
    x=-149.5+23*i
    if abs(x-6)<14: continue
    for q in (-1,1):
        n=rq.choice((2,3,3,4)); dk=f'arch.deck{int(round((x+172.5)/23+.5))}'
        if dk in IX and rq.random()<.88: add('shell',f'u.archhome{i}.{q}',(x,87.75+n*1.5,-61+q*6.9),(21.,n*3,6),0,on=[dk],mat=1,col=rq.choice(HOME),em=.4,g=f'u.archhome{i}.{q}',dist=17,strong='timber'); dress((x,89.5,-61+q*3.8),(20.6,3.6,.3),0,8,WOOD,p=(3.6,),dist=17,seed=i*3+q); roof(lambda u,d,q=q,x=x:(x+u,-61+q*(3.8+d)),20,87.75+n*3,0,5.8,0 if q>0 else 180,17,rq,n)
