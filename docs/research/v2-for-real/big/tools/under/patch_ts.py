# what the under city adds to the shared PICTURE tools. The test bridge needs nothing any more: tools/city/teststand.py holds it all since b22b2c6b
# a shell may be drawn with its shop front cut out: only the picture changes, never what is tested
t=open("scene.py").read(); a="        if q.get('truss'): continue\n"
if "q.get('draw')" not in t:
    assert t.count(a)==1; open("scene.py","w").write(t.replace(a,a+"        if q.get('draw'):\n            out+=[rec(0,c,[v/2 for v in z],q['yaw'],q['mat'],q['col'],q['em'],sd,q['dist'],(b,)+tuple(q['p'])[1:]) for c,z,b in q['draw']]; continue\n"))

# signs say real words, all of them from story-v2/NAMES.md. A sign picks a word that fits it, and a seed of 10000+k asks for word k: the order is WORDS below
WORDS=['市','燈','夜市','晚安','樓梯街','河底湯','即將開幕','紅門戲院','紅門大廈','第一發電站','非工作人員禁止入內','貨梯','後門','往電梯','請勿攜帶刀具','閘門']      # the first seven can hang anywhere, the rest only where they are asked for
t=open("shot.py").read(); a="    for c in WORDS: im=Image.new('L'"
if '# real words' not in t:
    assert t.count(a)==1; s=''.join(WORDS); assert len(s)<96; open("shot.py","w").write(t.replace(a,f"    for c in '{s}'.ljust(96): im=Image.new('L'").replace("def glyphs(","# real words, the under city's own\ndef glyphs(",1))
t=open("look.c").read()
if 'wglyph' not in t:
    st=[]; n=0
    for w in WORDS: st.append('{%d,%d}'%(n,len(w))); n+=len(w)
    F="static const int WD[%d][2]={%s}; "%(len(WORDS),','.join(st))+"I int uword(int sd,int n){ if(sd>=10000)return (sd-10000)%%%d; int k[7],c=0; for(int i=0;i<7;i++)if(WD[i][1]==n)k[c++]=i; if(!c)for(int i=0;i<7;i++)if(WD[i][1]<=n)k[c++]=i; return k[(int)(hs(sd,n,77)*c)%%c]; } I float wglyph(int sd,int i,int n,float a,float b){ int w=uword(sd,n),L=WD[w][1],r=(n+1)/(L+1); if(r<1)r=1; int all=r*(L+1)-1,o=i-(n-all)/2; if(o<0||o>=all||o%%(L+1)==L)return 0; return glyph(WD[w][0]+o%%(L+1),a,b);} "%len(WORDS)
    a=" static V SUN,SC,SKT,SKH;"; assert t.count(a)==1; t=t.replace(a,' '+F+a,1)
    for a,b in (("word((un*7+gi_/2+sd)%1000,gi_,ga,gb)","wglyph((un*7+sd)%9973,gi_,cnt,ga,gb)"),("word(sd==1000?sd:(id/2*5+sd)%1000,id,(a-.08f)","wglyph(sd,id,nc,(a-.08f)"),("int nc=2*(int)fmaxf(1,roundf(lng/sml/2));","int nc=sd>=10000?WD[uword(sd,1)][1]:(int)fmaxf(1,roundf(lng/sml));")): assert t.count(a)==1,a; t=t.replace(a,b)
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

# a strut is drawn as a sloping pipe from its raw ends. Its middle and size are only the level box round it, which must not be drawn as well
t=open("scene.py").read(); a="        if q.get('truss'): continue\n"
if "=='raker' and q.get('raw')" not in t: assert t.count(a)==1; open("scene.py","w").write(t.replace(a,a+"        if q['kind']=='raker' and q.get('raw'): continue\n"))
# the join's checks (as drawn?) want to know what every piece looks like, and where one can walk: written beside pieces.json, as join.py does
_s=open('scene.py').read(); _a="pickle.dump(WALK,open('walk.pkl','wb'))"
if "'look.json'" not in _s:
    assert _s.count(_a)==1
    open('scene.py','w').write(_s.replace(_a,"json.dump(WALK,open('walk.json','w'),default=float); json.dump({q['id']:dict(mat=q['mat'],col=q['col'],em=q['em'],p=q['p']) for q in P},open('look.json','w'),default=float); "+_a))
