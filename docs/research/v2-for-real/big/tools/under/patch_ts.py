import re
A='if q.get(\'tm\'): r[\'mat\']=q[\'tm\']\n        if q.get(\'raw\') is not None: out+=[dict(r,**w) for w in q[\'raw\']]; continue\n        if q.get(\'peg\'):                                                        # a beam let into the rock: only what sticks out, held at the rock face\n            L2=L-q[\'peg\']+.3; e=(x-tx*(L/2-q[\'peg\']+.3),z-tz*(L/2-q[\'peg\']+.3)); box(r,k,(e[0]+tx*L2/2,y,e[1]+tz*L2/2),(L2,H,D),q[\'yaw\']); nr=f"peg.{q[\'id\']}"; out.append(dict(id=nr,kind=\'ground\',mat=\'rock\',mid=[e[0]-tx*1.5,y,e[1]-tz*1.5],size=[3.,3.,2.],yaw=q[\'yaw\'])); J.append(dict(a=q[\'id\'],b=nr,type=\'anchor\')); continue\n        '
B="    ties={}\n    for q in sel:                                                               # fins bolted to the cliff behind them\n        if q.get('tie'): ties.setdefault(q['id'].rsplit('.',1)[0],[]).append(q)\n    for nm,qs in ties.items():\n        q=max(qs,key=lambda q:q['c'][1]); a=math.radians(q['yaw']); tx,tz=math.cos(a),-math.sin(a); L,H,D=q['size']; hi=q['c'][1]+H/2-.6; out.append(dict(id=f'cliff.{nm}',kind='ground',mat='rock',mid=[q['c'][0]-tx*(L/2+3.),(hi-262)/2,q['c'][2]-tz*(L/2+3.)],size=[8.,hi+262,5.],yaw=q['yaw'])); J+=[dict(a=p['id'],b=f'cliff.{nm}',type='pin') for p in qs]\n"
t=open("teststand.py").read()
if "peg." not in t:
    assert "if k in('x-haunch'" in t; t=t.replace("if k in('x-haunch'",A+"if k in('x-haunch'",1)
    m=re.search(r"    for q in sel:\n        i=SP\(q\['id'\]\)\n        if i\[0\] in LV",t); assert m; t=t[:m.start()]+B+t[m.start():]; open("teststand.py","w").write(t)

t=open("teststand.py").read(); t=t.replace("else y+.4","else y-.4"); open("teststand.py","w").write(t)      # the top street sits in a notch cut in the ledge, not held by its edge

t=open("teststand.py").read(); a="if i[0] in LV and k=='slab' and i[-1] in('floor','top')"
if a in t: open("teststand.py","w").write(t.replace(a,"if i[0] in LV and not i[0].startswith('d_') and k=='slab' and i[-1] in('floor','top')"))      # the under city's stacks stand on their own feet, free to settle beside the rock

# a prop between the back of a wall of streets and the cliff, pinned at both ends: it stops the wall leaning and lets it settle. The rock behind it is solid to the base
C="""if q.get('pend'):                                                       # wall, pin, steel strut, pin, a concrete block bolted to the rock face
            r2=dict(r,group=q['id'],mat=q.get('tm','steel')); S0=.5; L1=L-S0; at=lambda u:(x+tx*u,z+tz*u); a0,a1,a2=at(-L/2),at(L/2-S0),at(L/2-S0/2); out.append(dict(r2,kind='beam',**{'from':[a0[0],y+H/2,a0[1]],'to':[a1[0],y+H/2,a1[1]]},size=[D,H])); nr='cliff.'+q['id']; ns='stub.'+q['id']
            out.append(dict(id=ns,group=ns,kind='wall',mat='rc',mid=[a2[0],y,a2[1]],size=[S0,2.,2.],yaw=q['yaw'],cell=[9,9,9])); out.append(dict(id=nr,kind='ground',mat='rock',mid=[x+tx*(L/2+2.),(y+1.05-262)/2,z+tz*(L/2+2.)],size=[4.,y+1.05+262,2.4],yaw=q['yaw'])); J+=[dict(a=ns,b=nr,type='anchor'),dict(a=q['id'],b=ns,type='pin')]+([dict(a=q['id'],b=q['pend'],type='pin')] if q['pend'] in have else []); continue
        """
t=open("teststand.py").read()
if "q.get('pend')" in t: t=t[:t.index("if q.get('pend')")]+t[t.index("if k in('x-haunch'"):]
if 1: assert "if k in('x-haunch'" in t; t=t.replace("if k in('x-haunch'",C+"if k in('x-haunch'",1)
if "q.get('cut')" not in t: a="            box(r,k,q['c'],q['size'],q['yaw'],**p)"; assert a in t; t=t.replace(a,"            if q.get('cut'): p['cell']=q['cut']\n"+a)      # the size of its blocks, so that no raft or post is one block
open("teststand.py","w").write(t)

# a needle deep in the rock is held by the grout round 2.5 m of it, not by its own end: a block of concrete 1.4 m square stands for that
t=open("teststand.py").read()
if "grout." not in t:
    a="J.append(dict(a=q['id'],b=nr,type='anchor')); continue"; assert t.count(a)==1
    t=t.replace(a,"""big=q['peg']>=2.4
            if big: out[-1]['mid']=[e[0]-tx*2.1,y,e[1]-tz*2.1]; out.append(dict(id='grout.'+q['id'],group=g,kind='wall',mat='rc',mid=[e[0]-tx*.25,y,e[1]-tz*.25],size=[.7,1.4,1.4],yaw=q['yaw'],cell=[9,9,9]))
            J.append(dict(a=('grout.' if big else '')+q['id'],b=nr,type='anchor')); continue"""); open("teststand.py","w").write(t)

# a raw piece with bolt=<rock> is bolted to that rock by a named joint: the tester drops the plain anchor mark on a wall
t=open("teststand.py").read(); a="out+=[dict(r,**w) for w in q['raw']]; continue"
if a in t: open("teststand.py","w").write(t.replace(a,"out+=[dict(r,**{k_:v_ for k_,v_ in w.items() if k_!='bolt'}) for w in q['raw']]; J+=[dict(a=w['id'],b=w['bolt'],type='anchor') for w in q['raw'] if w.get('bolt')]; continue"))

# a shell may be drawn with its shop front cut out: only the picture changes, never what is tested
t=open("scene.py").read(); a="        if q.get('truss'): continue\n"
if "q.get('draw')" not in t:
    assert t.count(a)==1; open("scene.py","w").write(t.replace(a,a+"        if q.get('draw'):\n            out+=[rec(0,c,[v/2 for v in z],q['yaw'],q['mat'],q['col'],q['em'],sd,q['dist'],(b,)+tuple(q['p'])[1:]) for c,z,b in q['draw']]; continue\n"))

# signs say real words, all of them from story-v2/NAMES.md. A sign picks a word that fits it, and a seed of 10000+k asks for word k: the order is WORDS below
WORDS=['市','燈','夜市','晚安','樓梯街','河底湯','即將開幕','紅門戲院','紅門大廈','第一發電站','非工作人員禁止入內','貨梯','後門','往電梯','請勿攜帶刀具','閘門']      # the first seven can hang anywhere, the rest only where they are asked for
t=open("shot.py").read(); a="    for c in '"
if '# real words' not in t:
    i=t.index(a); j=t.index(": im=Image.new('L'",i); s=''.join(WORDS); assert len(s)<96; open("shot.py","w").write(t[:i]+f"    for c in '{s}'.ljust(96):                                          # real words\n        im=Image.new('L'"+t[j+len(": im=Image.new('L'"):])
t=open("look.c").read()
if 'wglyph' not in t:
    st=[]; n=0
    for w in WORDS: st.append('{%d,%d}'%(n,len(w))); n+=len(w)
    F="static const int WD[%d][2]={%s}; "%(len(WORDS),','.join(st))+"I int word(int sd,int n){ if(sd>=10000)return (sd-10000)%%%d; int k[7],c=0; for(int i=0;i<7;i++)if(WD[i][1]==n)k[c++]=i; if(!c)for(int i=0;i<7;i++)if(WD[i][1]<=n)k[c++]=i; return k[(int)(hs(sd,n,77)*c)%%c]; } I float wglyph(int sd,int i,int n,float a,float b){ int w=word(sd,n),L=WD[w][1],r=(n+1)/(L+1); if(r<1)r=1; int all=r*(L+1)-1,o=i-(n-all)/2; if(o<0||o>=all||o%%(L+1)==L)return 0; return glyph(WD[w][0]+o%%(L+1),a,b);} "%len(WORDS)
    a=" static V SUN,SC,SKT,SKH;"; assert t.count(a)==1; t=t.replace(a,' '+F+a,1)
    for a,b in (("glyph(un*7+gi_+sd,ga,gb)","wglyph((un*7+sd)%9973,gi_,cnt,ga,gb)"),("glyph(id*5+sd,(a-.08f)","wglyph(sd,id,nc,(a-.08f)"),("int nc=(int)fmaxf(1,roundf(lng/sml));","int nc=sd>=10000?WD[word(sd,1)][1]:(int)fmaxf(1,roundf(lng/sml));")): assert t.count(a)==1,a; t=t.replace(a,b)
    # a puddle is a flat ball of water with a ragged edge. You see the wet floor through it
    a=" if((int)p->mat==6){V w=add(o,mul(d,t));"; assert t.count(a)==1
    t=t.replace(a," if((int)p->mat==7&&p->h[1]<.05f){V w=add(o,mul(d,t)); float r=sqrtf(q.x*q.x+q.z*q.z),e2=.62f*vn(w.x*1.7f,p->seed,w.z*1.7f)+.28f*vn(w.x*5.3f,p->seed,w.z*5.3f)+.10f*vn(w.x*17,p->seed,w.z*17); if(r>.25f+1.05f*e2)return 0;}\n"+a)
    a="if(m==7){ wet=1; b=v(.012f,.02f,.022f); }"; assert t.count(a)==1
    t=t.replace(a,"if(m==7){ wet=1; b=v(.012f,.02f,.022f); if((int)q->t==4&&q->h[1]<.05f){ wet=.75f; b=mul(v(.075f,.072f,.066f),.8f+.4f*vn(p.x*2.3f,1,p.z*2.3f)); } }")
    open("look.c","w").write(t)

# openings in the rock: the ground is one skin, so a room cut into a cliff would lie hidden behind it. Every box in kit.HOLES takes the skin away inside itself. Only the picture changes
t=open("kit.py").read()
if "HOLES=[]" not in t: a="PLACED=[]\n"; assert t.count(a)==1; open("kit.py","w").write(t.replace(a,"HOLES=[]                                                  # openings cut in the skin of the rock: (x,y,z, half sizes, cos, sin)\n"+a))
t=open("scene.py").read()
if "holes.npy" not in t: a="np.save('prims.npy',a);"; assert t.count(a)==1; open("scene.py","w").write(t.replace(a,a+" np.save('holes.npy',np.array(HOLES,np.float32).reshape(-1,8));"))
t=open("shot.py").read()
if "holes.npy" not in t:
    a="len(l),len(v),0))"; assert t.count(a)==1; t=t.replace(a,"len(l),len(v),len(ho)))"); a="f.write(glyphs())"; assert t.count(a)==1; t=t.replace(a,a+"; f.write(ho.astype(np.float32).tobytes())"); a="    s=LOOK[look];"; assert t.count(a)==1; t=t.replace(a,"    ho=np.load('holes.npy') if os.path.exists('holes.npy') else np.zeros((0,8),np.float32)\n"+a); open("shot.py","w").write(t)
t=open("look.c").read()
if "nholes" not in t:
    a="I int hittri("; assert t.count(a)==1; t=t.replace(a,"static float HO[256][8]; static int nholes; I int inhole(V p){ for(int i=0;i<nholes;i++){float*b=HO[i]; float dy=p.y-b[1]; if(fabsf(dy)>b[4])continue; float dx=p.x-b[0],dz=p.z-b[2]; if(fabsf(dx*b[6]-dz*b[7])<b[3]&&fabsf(dx*b[7]+dz*b[6])<b[5])return 1;} return 0;}\n"+a)
    a="if(t<1e-3f||t>=tm)return 0;V n=nrm(cross(e1,e2));"; assert t.count(a)==1; t=t.replace(a,"if(t<1e-3f||t>=tm)return 0; if(nholes&&(int)p->mat==5&&inhole(add(o,mul(d,t))))return 0; V n=nrm(cross(e1,e2));")
    a="fread(GL,1024,96,f);"; assert t.count(a)==1; t=t.replace(a,a+" nholes=hd[3]>256?256:hd[3]; fread(HO,32,nholes,f);"); open("look.c","w").write(t)
