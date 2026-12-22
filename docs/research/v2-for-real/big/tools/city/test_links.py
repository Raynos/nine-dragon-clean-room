"""python3 test_links.py: a way that is cleared of litter keeps every stair tread, its own and those of any other flight beside it, and does lose the litter"""
import sys
import kit, stairs, links
from kit import P, DR, IX, dress
def main():
    f=stairs.Fr(0.,0.,0.,(0.,1.)); box=lambda i,u,d,y:f.box('slab',i,u,d,(y-.4,y),on='rock',g='x',dist=3)
    box('low',(-6.,0.),(-6.,6.),0.); box('high',(8.,14.),(-6.,6.),2.7); links.OWN[0]=10**9
    skin=stairs.SKIN['plain']; stairs.flight(f,'other.f',(1.,2.2),(5.2,2.2),0.,2.7,1.5,15,'x',3,['low','high'],skin); other=len(DR); dress((3.,1.4,0.),(.4,.4,.4),0,0,(1,0,0)); links.OWN[0]=len(DR)
    links.bridge('t',(0.,0.,0.),(8.,2.7,0.),2.1,on=('low','high'))
    want=lambda y0,w,d:[o for o in DR if o[0] not in (2,3,4) and abs(o[2][2]-w)<.02 and .1<o[2][0]<.35 and abs(o[1][2]-d)<.05]
    a0,b0=len(want(0,2.1,0.)),len(want(0,1.5,2.2)); assert a0>=14 and b0==14,(a0,b0)
    links.clear(f,(-1.,9.),(-3.2,3.2),(0.,5.)); links.open_all(); a1,b1=len(want(0,2.1,0.)),len(want(0,1.5,2.2)); litter=[o for o in DR if o[2]==(.4,.4,.4)]
    assert a1==a0,f'the way lost {a0-a1} of its own treads'; assert b1==b0,f'the flight beside it lost {b0-b1} treads'; assert not litter,'the crate still stands in the way'; print('treads kept:',a1,'and',b1,'; litter gone')
main()
