# what the under city adds to the shared PICTURE tools. The test bridge needs nothing any more: tools/city/teststand.py holds it all since b22b2c6b
# a shell may be drawn with its shop front cut out: only the picture changes, never what is tested
t=open("scene.py").read(); a="        if q.get('truss'): continue\n"
if "        if q.get('draw'):\n" not in t:      # the line itself. Until 22 December any mention of q.get('draw') would do, and the join writes one into its list of looks first: so no joined city had a door in the Red Door's walls
    assert t.count(a)==1; open("scene.py","w").write(t.replace(a,a+"        if q.get('draw'):\n            out+=[rec(0,c,[v/2 for v in z],q['yaw'],q['mat'],q['col'],q['em'],sd,q['dist'],(b,)+tuple(q['p'])[1:]) for c,z,b in q['draw']]; continue\n"))

# signs with a name of their own, all of them from story-v2/NAMES.md: a seed of 10000+k asks for word k, the order is WORDS below. Every other sign takes the shared words
import re
WORDS=['市','燈','夜市','晚安','樓梯街','河底湯','即將開幕','紅門戲院','紅門大廈','第一發電站','非工作人員禁止入內','貨梯','後門','往電梯','請勿攜帶刀具','閘門']      # the first seven can hang anywhere, the rest only where they are asked for
t=open("shot.py").read(); a="    for c in WORDS: im=Image.new('L'"
if '# my words' not in t:
    assert t.count(a)==1; s=''.join(WORDS); assert len(s)<=64; open("shot.py","w").write(t.replace(a,f"    for c in WORDS.ljust(32)+'{s}'.ljust(64): im=Image.new('L'").replace("def glyphs(","# my words: the shared ones first, the under city's own behind them from place 32\ndef glyphs(",1))
m=re.search(r"^WORDS='([^']*)'\+'([^']*)'",t,re.M); n0=len(m.group(1)+m.group(2)); assert n0<=32                            # how many letters the shared tool has
t=open("look.c").read()
if 'wown' not in t:
    st=[]; n=32
    for w in WORDS: st.append('{%d,%d}'%(n,len(w))); n+=len(w)
    F="static const int WD[%d][2]={%s}; "%(len(WORDS),','.join(st))+"I float wown(int sd,int i,float a,float b){ int w=(sd-10000)%%%d; if(i<0||i>=WD[w][1]||a<0||a>=1||b<0||b>=1)return 0; return GL[WD[w][0]+i][(int)(b*32)][(int)(a*32)]/255.f; } "%len(WORDS)
    a=" static V SUN,SC,SKT,SKH;"; assert t.count(a)==1; t=t.replace(a,' '+F+a,1)
    for a,b in (("ng=fread(GL,1024,96,f);","ng=fread(GL,1024,96,f); ng=ng<%d?ng:%d;"%(n0,n0)),("int nw=sd==1000?1:(int)","int LW=sd>=10000?WD[(sd-10000)%%%d][1]:2,nw=sd==1000||sd>=10000?1:(int)"%len(WORDS)),("cq=lng/(nw*2.6f-.6f)","cq=lng/(nw*(LW+.6f)-.6f)"),("int k=(int)(ll/(2.6f*cq)); float lk=ll-k*2.6f*cq;","int k=(int)(ll/((LW+.6f)*cq)); float lk=ll-k*(LW+.6f)*cq;"),("if(lk>2*cq){","if(lk>LW*cq){"),("2*cq-lk<.06f*sml","LW*cq-lk<.06f*sml"),("else if(word(sd==1000?sd:(k*7+sd)%1000,id,(a-.08f)/.84f,(1-c2-.08f)/.84f)>.5f)","else if((sd>=10000?wown(sd,id,(a-.08f)/.84f,(1-c2-.08f)/.84f):word(sd==1000?sd:(k*7+sd)%1000,id,(a-.08f)/.84f,(1-c2-.08f)/.84f))>.5f)")):
        if a.startswith("if(lk") and t.count(a)==2: i=t.rindex(a); t=t[:i]+b+t[i+len(a):]; continue                       # the same line stands in the shop fronts' boards too
        assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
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
