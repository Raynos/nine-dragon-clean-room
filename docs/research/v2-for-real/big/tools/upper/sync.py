"""take the shared files again from the city folder; never touch my own files, never write to the city folder"""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import shutil, os, filecmp
import subprocess
H=_ROOT+'/upper/t/head'; shutil.rmtree(H,ignore_errors=True); os.makedirs(H)      # what is committed, never somebody's unfinished work
subprocess.run('git archive HEAD city under | tar -x -C upper/t/head',shell=True,check=True,cwd=_ROOT); print('from commit',subprocess.run(['git','log','-1','--format=%h %s','--','city'],capture_output=True,text=True,cwd=_ROOT).stdout.strip())
A = H+'/city/'
B = (_ROOT+'/upper/')
import needs
_mine={'upper','careful','look1','mytest'}; _from=needs.follow(('scene','teststand','cams','sheet','check','measure','sight','trial','city'),needs.read(A))[0]-_mine      # everything the city's own files import, found by following them, not by a list that gets old
for f in sorted(_from):
    a, b = A+f+'.py', B+f+'.py'
    if not (os.path.exists(b) and filecmp.cmp(a, b, False)): shutil.copy(a, b); print('took', f)
# the street kit is the under city's: life.py, as it is. A shell may be drawn with its shop front cut out ('draw'); the shared scene.py does not know that key yet, so it is added to my copy, as in under/patch_ts.py
U=H+'/under/life.py'
if os.path.exists(U) and not (os.path.exists(B+'life.py') and filecmp.cmp(U,B+'life.py',False)): shutil.copy(U,B+'life.py'); print('took life, the street kit')
t=open(B+'scene.py').read(); a="        if q.get('tilt'):"
if "q.get('draw')" not in t:
    assert t.count(a)==1; open(B+'scene.py','w').write(t.replace(a,"        if q.get('draw'):\n            out+=[rec(0,c,[v/2 for v in z],q['yaw'],q['mat'],q['col'],q['em'],sd,q['dist'],(b,)+tuple(q['p'])[1:]) for c,z,b in q['draw']]; continue\n"+a)); print('scene.py knows cut-out shop fronts')
if not filecmp.cmp(_ROOT+'/city/look', B+'look', False): shutil.copy(_ROOT+'/city/look', B+'look'); print('took look')

# signs say real words and puddles have ragged edges: look.c and shot.py from the city folder, then the under city's own change to both, never one without the other
shutil.copy(A+'look.c',B+'look.c'); shutil.copy(A+'shot.py',B+'shot.py')
_t=open(H+'/under/patch_ts.py').read(); _m='# signs say real words'; assert _t.count(_m)==1
_t=_t.replace("['市','燈','夜市','晚安','樓梯街','河底湯','即將開幕'","['茶','麵','夜市','酒家','涼茶鋪','河底湯','即將開幕'"); assert '涼茶鋪' in _t      # up here 晚安 and Stair Street do not hang on every shop: tea, noodles, night market, restaurant, herb tea. Plain shop words, for the names writer to check
_c=os.getcwd(); os.chdir(B)
if "WORDS='" in open(B+'shot.py').read(): print('look.c and shot.py bring their own words')      # the city's own list of shop words, since 22 December
else: exec(_t[_t.index(_m):],{}); print('look.c and shot.py know the real words')
os.chdir(_c)
t=open(B+'look.c').read(); a="b=mul(b,1-.35f*wet);}"; assert t.count(a)==1      # up in the sun and the wind a floor dries: above +70 the paving is dull, and wet only where somebody spilled something
open(B+'look.c','w').write(t.replace(a,"if(p.y>70)wet*=.05f; "+a).replace("m!=6)wet=.15f;","m!=6)wet=p.y>70?0.f:.15f;"))
t=open(B+'look.c').read(); a=" if(m==4&&!side){b=mul(b,.1f);}"; assert t.count(a)==1      # by day six signs in seven are off: painted letters on a faded board. And a floor in full sun is a shade darker, warm and dusty
t=t.replace(a," if(m==4&&side&&DAYL<.5f&&p.y>-40){ V c=v(q->col[0],q->col[1],q->col[2]); float s_=e.x+e.y+e.z,l_=(c.x+c.y+c.z)*on; int let=s_>1.6f*l_; if(hs(sd,3,8)>.14f){ b=let?lerp(v(.62f,.57f,.48f),c,.25f):add(mul(c,.20f),v(.05f,.045f,.04f)); b=mul(b,.75f+.5f*vn(p.x*3,p.y*3,p.z*3)); e=mul(e,.02f); } else e=mul(e,.7f); }\n if((m==2||m==0||m==11)&&!side&&DAYL<.5f&&p.y>10)b=mv(b,v(.80f,.73f,.62f));\n"+a); open(B+'look.c','w').write(t)
t=open(B+'look.c').read()                                              # leaves in clumps: a crown is torn at two sizes, and every tuft turns its own way to the light
if 'LEAF' not in t:
    assert t.count("vn(w.x*1.1f,w.y*1.1f,w.z*1.1f)<.42f")==2; t=t.replace("vn(w.x*1.1f,w.y*1.1f,w.z*1.1f)<.42f","LEAF(w)<.45f")
    a="h->t=t;h->n=nrm(mv(q,k));h->id=id;h->ax=0;h->u=h->w=h->q=0;return 1;}"; assert t.count(a)==1; t=t.replace(a,"h->t=t;h->n=nrm(mv(q,k)); if((int)p->mat==6){V w=add(o,mul(d,t)); h->n=nrm(add(h->n,v(1.5f*vn(w.x*3.7f,w.y*3.7f,w.z*3.7f)-.75f,1.5f*vn(w.x*3.7f+31,w.y*3.7f,w.z*3.7f)-.6f,1.5f*vn(w.x*3.7f,w.y*3.7f+57,w.z*3.7f)-.75f)));} h->id=id;h->ax=0;h->u=h->w=h->q=0;return 1;}")
    i=t.index("I int hitball("); t=t[:i]+"I float LEAF(V w){return .50f*vn(w.x*1.1f,w.y*1.1f,w.z*1.1f)+.32f*vn(w.x*4.3f,w.y*5.1f,w.z*4.3f)+.18f*vn(w.x*12.f,w.y*15.f,w.z*12.f);}\n"+t[i:]
    a=" if(m==6){ float g=vn(p.x*2,p.y*2,p.z*2); b=mul(b,.5f+g); }"; assert t.count(a)==1; t=t.replace(a," if(m==6){ float g=vn(p.x*2,p.y*2,p.z*2),g2=vn(p.x*11,p.y*13,p.z*11); b=mul(b,(.45f+g)*(.55f+.9f*g2)); }"); open(B+'look.c','w').write(t)
t=open(B+'shot.py').read(); a="CAM={}\n"; assert t.count(a)==1             # one more light: an hour before the sun goes, just north of west (April and September), when it shines in between the towers
open(B+'shot.py','w').write(t.replace(a,"LOOK['low']=dict(sun=(-.963,.262,-.055),sc=(3.6,2.05,1.0),top=(.24,.38,.64),hor=(.86,.74,.62),fog=(.00030,.0011,60),ex=.92,vg=1.0,dl=.30)\n"+a))

# my own copy of the export: names may start with u. or d., and a leaning strut has the size it is drawn with (patched here until the owner takes it)
t=open(B+'teststand.py').read()
if 'def SP(' not in t:
    t=t.replace("LV={}\n","def SP(i): return (i.replace('.','_',1) if i[:2] in ('u.','d.') else i).split('.')\nLV={}\n",1).replace("q['id'].split('.')","SP(q['id'])").replace("size=[2.4,2.4])); continue","size=[min(2.4,q['size'][1]),min(2.4,q['size'][2])])); continue")
    t=t.replace("id=f'cliff.{i[0]}.{i[1]}.{j}'","id=f'cliff.{i[0]}.{i[1]}.{j}'")
    open(B+'teststand.py','w').write(t); print('patched teststand')
_c=os.getcwd(); os.chdir(B); import patch_ts; patch_ts.main(); os.chdir(_c)
