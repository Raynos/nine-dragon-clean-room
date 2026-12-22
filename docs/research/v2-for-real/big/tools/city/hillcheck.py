"""hillcheck.py : why the posts of rock in teststand.py are marked "hill" and not "firm". Four cases whose answer is known, each with plain, firm and hill rock.
Then houses that hang over the edge of a cliff, on a 200 m block of ordinary rock and on a post that hills() cut to the hill. The two must agree. The cases are the ones the maker of the tester used to fool the first version of hills()."""
import sys, os, math; sys.dont_write_bytecode=True
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/../collapse'); import core, numpy as np
src=open(HERE+'/teststand.py').read(); a=src.index('class City('); exec('ground=None\n'+src[a:src.index('FX=json.load',a)])      # the class itself, without the drawing that teststand.py loads
q=lambda *a:None; post=dict(id='post',kind='ground',mat='rock',mid=[0,-50,0],size=[6,100,6]); house=dict(id='house',kind='shell',mid=[6,-20,0],size=[6,9,6]); pier=dict(id='pier',kind='column',mid=[0,5,0],size=[3,10,3]); bad=0
for name,ps,js,want in (('pier on a thin post',[pier],[],[]),('house in the air beside it, joint "none"',[house],[dict(a='house',b='post',type='none')],['house']),('house in the air beside it, nothing said',[house],[],['house']),('pier that presses with 24 MPa',[dict(pier,weight=2400)],[],['pier'])):
    for key in ('','firm','hill'):
        c=City(dict(name=name,base=-100,wind=1,edge=250,pieces=[dict(post,**({key:True} if key else {}))]+[dict(p) for p in ps],joints=js),log=q); r=core.Run(c,log=q).go(); f=sorted({c.pieces[i]['id'] for i in c.pc[r.fell>=0]}); ok=f==want; bad+=key=='hill' and not ok; print(f'{name:42} {key or "plain":6} fell {f}  {"right" if ok else "WRONG"}')
def house_at(over,H,real):
    e=6-12*over; h=dict(id='house',kind='shell',mid=[0,H/2,0],size=[12,H,12]); rock=dict(id='rock',kind='ground',mat='rock',mid=[e-100,-50,0],size=[200,100,200]); low=dict(id='low',kind='ground',mat='rock',mid=[e+100,-95,0],size=[200,10,200])
    ps=[rock,low] if real else hills([dict(id='post',kind='ground',mat='rock',mid=[0,-50,0],size=[12,100,12])],[],ground=lambda x,z:0. if x<=e else -90.)[0]
    c=City(dict(name='edge',base=-100,wind=1,edge=250,pieces=ps+[h],joints=[]),log=q); r=core.Run(c,log=q).go(); return any(c.pieces[i]['id']=='house' for i in c.pc[r.fell>=0])
for over,H in ((0.,60),(.2,60),(.33,60),(.44,30),(.44,60),(.6,30)):
    a,b=house_at(over,H,True),house_at(over,H,False); ok=b or not a; bad+=not ok; print(f'house {H} m tall, {over*100:3.0f}% over the edge: ordinary rock {"falls" if a else "stands"}, cut hill post {"falls" if b else "stands"}  {"right" if a==b else "stricter" if ok else "WRONG"}')
sys.exit(bool(bad))
