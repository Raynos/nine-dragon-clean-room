"""take the shared files again from the city folder; never touch my own files, never write to the city folder"""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import shutil, os, filecmp
A = (_ROOT+'/city/')
B = (_ROOT+'/upper/')
for f in 'ground districts kit bridges stairs skeleton band fill_under fill_mix fill_upper scene wind shot sheet check measure sight teststand trial city under'.split():
    a, b = A+f+'.py', B+f+'.py'
    if os.path.exists(a) and not (os.path.exists(b) and filecmp.cmp(a, b, False)): shutil.copy(a, b); print('took', f)
# the street kit is the under city's: life.py, as it is. A shell may be drawn with its shop front cut out ('draw'); the shared scene.py does not know that key yet, so it is added to my copy, as in under/patch_ts.py
U=_ROOT+'/under/life.py'
if os.path.exists(U) and not (os.path.exists(B+'life.py') and filecmp.cmp(U,B+'life.py',False)): shutil.copy(U,B+'life.py'); print('took life, the street kit')
t=open(B+'scene.py').read(); a="        if q.get('tilt'):"
if "q.get('draw')" not in t:
    assert t.count(a)==1; open(B+'scene.py','w').write(t.replace(a,"        if q.get('draw'):\n            out+=[rec(0,c,[v/2 for v in z],q['yaw'],q['mat'],q['col'],q['em'],sd,q['dist'],(b,)+tuple(q['p'])[1:]) for c,z,b in q['draw']]; continue\n"+a)); print('scene.py knows cut-out shop fronts')
if not filecmp.cmp(A+'look', B+'look', False): shutil.copy(A+'look', B+'look'); print('took look')

# signs say real words and puddles have ragged edges: look.c and shot.py from the city folder, then the under city's own change to both, never one without the other
shutil.copy(A+'look.c',B+'look.c'); shutil.copy(A+'shot.py',B+'shot.py')
_t=open(_ROOT+'/under/patch_ts.py').read(); _m='# signs say real words'; assert _t.count(_m)==1
_c=os.getcwd(); os.chdir(B); exec(_t[_t.index(_m):],{}); os.chdir(_c); print('look.c and shot.py know the real words')
t=open(B+'look.c').read(); a="b=mul(b,1-.35f*wet);}"; assert t.count(a)==1      # up in the sun and the wind a floor dries: above +70 the paving is dull, and wet only where somebody spilled something
open(B+'look.c','w').write(t.replace(a,"if(p.y>70)wet*=.05f; "+a).replace("m!=6)wet=.15f;","m!=6)wet=p.y>70?0.f:.15f;"))
t=open(B+'shot.py').read(); a="CAM={}\n"; assert t.count(a)==1             # one more light: an hour before the sun goes, just north of west (April and September), when it shines in between the towers
open(B+'shot.py','w').write(t.replace(a,"LOOK['low']=dict(sun=(-.963,.262,-.055),sc=(3.6,2.05,1.0),top=(.24,.38,.64),hor=(.86,.74,.62),fog=(.00030,.0011,60),ex=.92,vg=1.0,dl=.30)\n"+a))

# my own copy of the export: names may start with u. or d., and a leaning strut has the size it is drawn with (patched here until the owner takes it)
t=open(B+'teststand.py').read()
if 'def SP(' not in t:
    t=t.replace("LV={}\n","def SP(i): return (i.replace('.','_',1) if i[:2] in ('u.','d.') else i).split('.')\nLV={}\n",1).replace("q['id'].split('.')","SP(q['id'])").replace("size=[2.4,2.4])); continue","size=[min(2.4,q['size'][1]),min(2.4,q['size'][2])])); continue")
    t=t.replace("id=f'cliff.{i[0]}.{i[1]}.{j}'","id=f'cliff.{i[0]}.{i[1]}.{j}'")
    open(B+'teststand.py','w').write(t); print('patched teststand')
_c=os.getcwd(); os.chdir(B); import patch_ts; patch_ts.main(); os.chdir(_c)
