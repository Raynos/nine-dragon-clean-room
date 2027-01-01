"""CPU material study on native City 2 ring faces. Approximates the stock individual-window paint/emission branch.
Not a render of the game's TSL, actual haze, tone mapping, dynamic lighting or LOD masks.
"""
import json,sys,math
from pathlib import Path
import numpy as np
from PIL import Image
src=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(exist_ok=True,parents=True)
d=json.loads(src.read_text()); faces=[f for f in d['faces'] if f['gateSamples']]
W,H,cols=96,128,24
rows=math.ceil(len(faces)/cols)
atlas={k:np.zeros((rows*H,cols*W,3),np.float32) for k in ('stock-color','stone-color','stock-emission','lamps-emission')}
uv=[]
U,V=np.meshgrid((np.arange(W)+.5)/W,(np.arange(H)+.5)/H)
def mix(a,b,t):
 a=np.array(a);b=np.array(b);t=np.array(t);return a+(b-a)*t
def m3(a,b,t):return mix(a,b,np.asarray(t)[...,None])
def fract(a):return a-np.floor(a)
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def st(a,x):return (x>=a).astype(np.float32)
def pcg(seed):
 # Three/TSL PCG Hash.js. Uint inputs are nonnegative for these seeded expressions.
 a=np.asarray(np.maximum(seed,0),np.uint32)
 with np.errstate(over='ignore'):
  state=a*np.uint32(747796405)+np.uint32(2891336453)
  word=((state >> ((state>>np.uint32(28))+np.uint32(4)))^state)*np.uint32(277803737)
  return ((word>>np.uint32(22))^word).astype(np.float64)/(2**32)
def ls(p,k):
 p=np.array(p);return p[np.minimum(len(p)-1,np.floor(k*len(p)).astype(int))]
def box(x,a,b,w):return smooth(a-w,a+w,x)*(1-smooth(b-w,b+w,x))
def line(q,width):return (1-smooth(width/2,width/2+.06,np.abs(fract(q)-.5)))
WASH=[[1.02,.72,.36],[.5,.82,.66],[1,.6,.54],[.52,.72,.96],[1.02,.94,.74],[.86,.42,.32],[.36,.68,.7],[.84,.84,.82]]
GAY=[[.62,.1,.07],[.08,.36,.3],[.1,.22,.5],[.72,.5,.12],[.72,.7,.64]]
def preview_face(f):
 P=np.array(f['pos']); T=np.array(f['tone']); n=np.array(f['n']);n/=np.linalg.norm(n)
 # UV oriented in native vertex sequence; image rows flip later.
 w0=(1-U)*(1-V);w1=U*(1-V);w2=U*V;w3=(1-U)*V
 sample=lambda a:w0[...,None]*a[0]+w1[...,None]*a[1]+w2[...,None]*a[2]+w3[...,None]*a[3]
 p=sample(P); z=sample(T)[:,:,2]; own=T[0,3]
 x,y,zz=p[:,:,0],p[:,:,1],p[:,:,2]
 no=np.floor(z); across=fract(z); floors=y/3-(f['as']-64)/12;storey=np.floor(floors);high=fract(floors)*3
 up=smooth(70,300,y);side=.025;soft=.07
 shift=math.floor(own*1.7); house=np.floor((no+shift)/4);tier=np.floor((storey+own*3)/7)
 HH=pcg(house*13+tier*71+own*29+1700);h=lambda a:fract(HH*a)
 cell=pcg(no*3+storey*127+own*31+500);c=lambda a:fract(cell*a)
 K=np.where(c(53)>.8,c(131),h(37))
 barred=st(K,.24);wide=st(.24,K)*st(K,.5);balcony=st(.5,K)*st(K,.78);shut=st(.78,K);some=st(.1,c(17))
 x0=barred*.3+wide*.14+balcony*.16+shut*.32+h(91)*.06
 x1=barred*.68+wide*.84+balcony*.82+shut*.66
 y0=barred*1.3+wide*.92+balcony*.12+shut*.8;y1=2.36+h(57)*.2
 hole=box(across,x0,x1,side)*box(high,y0,y1,soft)*some
 rim=box(across,x0-.028,x1+.028,side)*box(high,y0-.09,y1+.07,soft)*some*(1-hole)
 k=(across-x0)/np.maximum(.01,x1-x0)
 rgb=np.array([(d['palette'][115]>>16)&255,(d['palette'][115]>>8)&255,d['palette'][115]&255])/255
 base=np.minimum(.85,rgb**2*1.2);grey=base@np.array([.3,.55,.15]);wash=ls(WASH,h(7))
 paint=m3(base*(h(19)[...,None]*.35+.62),max(grey,.16)*wash*(h(23)[...,None]*.5+.95),up*.6+.32)
 # macro wash and window layout follow native individual-window formulas; procedural noise and detailed room/shutter effects omitted.
 course=np.maximum(box(high,-.1,.14,soft),box(high,2.95,4,soft))
 q=paint*(1-course[...,None]*.26)
 q=m3(q,m3([.3,.29,.27],paint*1.25,h(29)),rim)
 pane=m3([.022,.028,.036],[.1,.125,.15],smooth(y0,y1,high)*c(97))
 bars=np.maximum(np.maximum(box(k,.32,.35,side),box(k,.65,.68,side))*wide,np.maximum(box(k,.485,.515,side),box(high,1.86,1.92,soft))*np.maximum(shut,balcony))
 grid=np.maximum(line(k*7,.2),line(high/.5,.1))*barred
 veil=st(.64,c(211))*st(mix(y0,y1,c(311)*.7+.1),high);cloth=ls(GAY,c(401))*.55+.12
 reveal=np.maximum(box(high,y1-.16,y1+.1,soft),box(k,-.1,.06,side))
 q=m3(q,m3(m3(pane,cloth,veil),[.16,.14,.12],np.maximum(bars,grid*.8))*(1-.6*reveal[...,None]),hole)
 # native lower balcony slab/parapet and shutter wings at their own positions
 span=box(across,.06,.94,side);rail=span*box(high,.14,1.06,soft)*balcony*some
 slab=span*box(high,-.02,.16,soft)*balcony*some
 q=m3(q,m3([.07,.075,.075],paint*1.2,st(.45,h(83))),rail*.65);q=m3(q,[.33,.32,.3],slab)
 flat=pcg(np.floor(no/2)+storey*29+own*53+7);l=lambda a:fract(flat*a)
 awake=st(.67-up*.03,flat)
 hue=np.where((l(91)<.62)[...,None],m3([1,.48,.17],[1,.72,.4],l(37)),np.where((l(91)<.8)[...,None],[.62,.86,1],np.where((l(91)<.9)[...,None],[1,.24,.12],[.5,1,.74])))
 drawn=mix(1,.3,st(l(17)*1.6,k));lamp=mix(.45,1.3,smooth(y0,y1,high));shade=m3([1,1,1],ls(GAY,l(59))*1.6+.25,st(.7,l(43)))
 em=hue*shade*(drawn*lamp*(l(23)**2*1.9+.35)*hole*(1-np.maximum(bars,grid*.8))*awake*(1-rail*.65))[...,None]
 # Apply the exact candidate macro arithmetic, approximate fixed pixel-footprint AA.
 dx=x-120;dz=zz-140;r=np.hypot(dx,dz);lat=np.abs(n[2]*dx-n[0]*dz)
 edge=smooth(3.52-.12,4.12+.12,lat);level=(y-259.5)/11.4166666667;sect=np.floor(level);height=fract(level)*11.4166666667
 co=smooth(.17-.10,.4+.1,height)*(1-smooth(.72-.1,.96+.1,height))
 ledge=smooth(.02-.1,.10+.1,height)*(1-smooth(.24-.1,.42+.1,height))
 sector=math.floor(n[0]*32+.5)*71+math.floor(n[2]*32+.5)*131
 cluster=pcg(sector+np.floor(sect/2)*393+11071)
 stone=m3([.84,.93,1.02],[1.12,1.02,.87],cluster)
 sculpt=q*stone*(1-edge[...,None]*.54)*(1-co[...,None]*.42)
 stoneq=m3(sculpt,mix(sculpt,base*1.05,.56),ledge*.64)
 lamps=mix(.27,.70,cluster)*(1-edge*.77)*(1-co*.63)
 mask=(r>44.985)&(r<45.26)&((n[0]*dx+n[2]*dz)/np.maximum(r,.01)>.985)&(y>259.52)&(y<464.98)
 return q,m3(q,stoneq,mask),em,m3(em,em*lamps[...,None],mask)
for i,f in enumerate(faces):
 X=(i%cols)*W;Y=(i//cols)*H
 vals=preview_face(f)
 for k,v in zip(atlas,vals):atlas[k][Y:Y+H,X:X+W,:]=np.flipud(v)
 # UV from bottom-left image coordinates
 x0=(X+.5)/(cols*W);x1=(X+W-.5)/(cols*W);y0=1-(Y+H-.5)/(rows*H);y1=1-(Y+.5)/(rows*H)
 uv.append({'row':f['row'],'face':f['face'],'uv':[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]})
# store linear image data; Blender uses Non-Color, with multiplier 3 for emission.
for k,v in atlas.items():
 if 'emission' in k:v=v/3
 Image.fromarray((np.clip(v,0,1)*255+.5).astype(np.uint8),'RGB').save(out/(k+'.png'))
(out/'uv.json').write_text(json.dumps(uv))
print('atlas',cols*W,rows*H,'faces',len(faces))
