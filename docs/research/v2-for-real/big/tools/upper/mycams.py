from shot import *
import sys, json, os
import cams
J=dict(cams.J)
S=(-9.1,.9,75.6)
J.update(ustart=(S,(12,88,-70),92,'day',{},16,9), ubridge=((40,70,40),(4,100,-61),60,'dusk',{},16,9), bstreet=((-52,89.5,-61.6),(20,93,-60.6),78,'dusk',dict(ex=1.2),16,9), out2=((-60,250,480),(0,40,-60),50,'day',{},16,9),
 uwest=((-40,112,20),(-200,112,-110),70,'day',{},16,9), ueast=((10,120,40),(175,120,-130),70,'day',{},16,9), gold=((-149.6,76.7,-166),(-150.6,79,-118),80,'dusk',dict(ex=1.2),16,9), white=((-34,96,-78),(4,104,-116),70,'dusk',{},16,9), wards=((9,96,-150),(-14,102,-122),84,'dusk',dict(ex=1.1),16,9), carp=((-120,60,10),(-190,72,-42),52,'dusk',{},16,9),
 high=((-181,242.2,-133),(10,30,10),84,'day',{},16,9), lawn=((224,175,-42),(-40,80,-60),84,'day',{},16,9), kite=((186,176,-172),(150,150,-100),84,'dusk',{},16,9), village=((-120,120,-60),(-190,108,-95),62,'day',{},16,9),
 utop=((0,900,.1),(0,0,0),30,'flat',dict(ortho=262,haze=0),1,1), ulong=((900,0,0),(0,0,0),30,'flat',dict(ortho=255,cut=2,axis=0,haze=0),1,1), ucut=((0,0,900),(0,0,0),30,'flat',dict(ortho=255,cut=-61,haze=0),1,1), ufront=((0,60,900),(0,60,0),30,'day',dict(ortho=200,haze=0),1,1))
try: exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'morecams.py')).read())
except FileNotFoundError: pass
def go(k,big=0,spp=4):
    e,l,f,m,kw,w,h=J[k]; q=int(os.environ.get('PX',2400 if big else 800)); shoot(k+'.jpg',e,l,f,m,q,q*h//w,int(os.environ.get('SPP',spp)),2 if not big else 3,**kw)
if __name__=='__main__': [go(k) for k in sys.argv[1:]]
