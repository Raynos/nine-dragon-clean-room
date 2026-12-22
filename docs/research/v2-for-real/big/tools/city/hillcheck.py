"""hillcheck.py : why the posts of rock in teststand.py are marked "hill" and not "firm". Four cases whose answer is known, each with plain, firm and hill rock."""
import sys, os; sys.dont_write_bytecode=True
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/../collapse'); import core, numpy as np
src=open(HERE+'/teststand.py').read(); a=src.index('class City('); exec(src[a:src.index('CAVE=',a)])      # the class itself, without the drawing that teststand.py loads
q=lambda *a:None; post=dict(id='post',kind='ground',mat='rock',mid=[0,-50,0],size=[6,100,6]); house=dict(id='house',kind='shell',mid=[6,-20,0],size=[6,9,6]); pier=dict(id='pier',kind='column',mid=[0,5,0],size=[3,10,3]); bad=0
for name,ps,js,want in (('pier on a thin post',[pier],[],[]),('house in the air beside it, joint "none"',[house],[dict(a='house',b='post',type='none')],['house']),('house in the air beside it, nothing said',[house],[],['house']),('pier that presses with 24 MPa',[dict(pier,weight=2400)],[],['pier'])):
    for key in ('','firm','hill'):
        c=City(dict(name=name,base=-100,wind=1,edge=250,pieces=[dict(post,**({key:True} if key else {}))]+[dict(p) for p in ps],joints=js),log=q); r=core.Run(c,log=q).go(); f=sorted({c.pieces[i]['id'] for i in c.pc[r.fell>=0]}); ok=f==want; bad+=key=='hill' and not ok; print(f'{name:42} {key or "plain":6} fell {f}  {"right" if ok else "WRONG"}')
sys.exit(bool(bad))
