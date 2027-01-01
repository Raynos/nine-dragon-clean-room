"""Actual GLB binary CPU studio QA with embedded base-color/normal/ORM and mesh directional shadow maps.
Approximate PBR diagnostic lighting, not a native engine or game screenshot."""
from pathlib import Path
import numpy as np,math,json,struct,io
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).resolve().parents[1];M=json.loads((D/'manifest.json').read_text());O=D/'proof'
def norm(x):x=np.asarray(x,float);return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-15)
def linear(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def srgb(x):x=np.clip(x,0,1);return np.where(x<=.0031308,12.92*x,1.055*x**(1/2.4)-.055)
def parse(row):
 raw=(D/'models'/row['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[28+n:]
 def view(i):v=j['bufferViews'][i];a=v.get('byteOffset',0);return b[a:a+v['byteLength']]
 def acc(i):a=j['accessors'][i];v=np.frombuffer(view(a['bufferView']),dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);return v.reshape(-1,{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']])
 def tex(i):t=j['textures'][i];im=j['images'][t['source']];return np.asarray(Image.open(io.BytesIO(view(im['bufferView']))),dtype=np.float32)/255
 prim=[]
 for part in j['meshes'][0]['primitives']:
  a=part['attributes'];idx=acc(part['indices']).reshape(-1,3);p=acc(a['POSITION']).astype(float)[idx];n=acc(a['NORMAL']).astype(float)[idx];u=acc(a['TEXCOORD_0']).astype(float)[idx];ma=j['materials'][part['material']];pbr=ma['pbrMetallicRoughness'];base=linear(tex(pbr['baseColorTexture']['index']));normal=tex(ma['normalTexture']['index'])*2-1;orm=tex(pbr['metallicRoughnessTexture']['index']);col=acc(a['COLOR_0']).astype(float)[idx]if 'COLOR_0'in a else np.ones_like(p);prim.append((p,n,u,base,normal,orm,col))
 return prim

def camera(look,points,W,H,fill=.86):
 v=norm(look);horizontal=norm(np.cross([0,1,0],v));up=np.cross(v,horizontal);M=np.stack([horizontal,up,v]);center=(points.min(0)+points.max(0))*.5;pp=(points-center)@M.T;extent=pp.max(0)-pp.min(0);scale=min(W*fill/extent[0],H*fill/extent[1]);origin=(pp.max(0)+pp.min(0))/2
 def proj(p):q=(p-center)@M.T;q[:,:2]-=origin[:2];q[:,0]=W*.5+q[:,0]*scale;q[:,1]=H*.5-q[:,1]*scale;return q
 return proj,v

def sample(tex,uv):
 H,W=tex.shape[:2];x=(uv[:,0]%1)*W-.5;y=(uv[:,1]%1)*H-.5;ix=np.floor(x).astype(int);iy=np.floor(y).astype(int);a=(x-ix)[:,None];b=(y-iy)[:,None];return (tex[iy%H,ix%W]*(1-a)+tex[iy%H,(ix+1)%W]*a)*(1-b)+(tex[(iy+1)%H,ix%W]*(1-a)+tex[(iy+1)%H,(ix+1)%W]*a)*b

def pixel_tri(p,W,H,xx,yy,zbuf):
 low=np.maximum(np.floor(p[:,:2].min(0)).astype(int),0);high=np.minimum(np.ceil(p[:,:2].max(0)).astype(int)+1,[W,H]);x0,y0=low;x1,y1=high
 if x1<=x0 or y1<=y0:return None
 div=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
 if abs(div)<1e-9:return None
 X=xx[y0:y1,x0:x1]+.5;Y=yy[y0:y1,x0:x1]+.5;A=((p[1,1]-p[2,1])*(X-p[2,0])+(p[2,0]-p[1,0])*(Y-p[2,1]))/div;B=((p[2,1]-p[0,1])*(X-p[2,0])+(p[0,0]-p[2,0])*(Y-p[2,1]))/div;C=1-A-B;depth=A*p[0,2]+B*p[1,2]+C*p[2,2];z=zbuf[y0:y1,x0:x1];hit=(A>=-1e-8)&(B>=-1e-8)&(C>=-1e-8)&(depth>z)
 if not hit.any():return None
 return (x0,y0,x1,y1),np.stack([A[hit],B[hit],C[hit]],axis=1),depth,hit,z

def shadowmap(prim,points,key,size=820):
 proj,v=camera(key,points,size,size,.94);yy,xx=np.indices((size,size));zbuf=np.full((size,size),-1e20)
 for world,*_ in prim:
  P=proj(world.reshape(-1,3)).reshape(-1,3,3);face=np.cross(world[:,1]-world[:,0],world[:,2]-world[:,0]);vis=face@v>1e-8
  for p in P[vis]:
   r=pixel_tri(p,size,size,xx,yy,zbuf)
   if r is not None:_,_,d,h,z=r;z[h]=d[h]
 return proj,zbuf

def light_shade(base,nn,orm,V,L,F,world,shadow):
 AO=orm[:,0:1];rough=np.clip(orm[:,1:2],.08,1);metal=orm[:,2:3];NdotL=np.maximum(0,nn@L)[:,None];NdotF=np.maximum(0,nn@F)[:,None];NdotV=np.maximum(.04,nn@V)[:,None];H=norm(L+V);NdH=np.maximum(0,nn@H)[:,None];VdH=max(0,np.dot(V,H));F0=.04*(1-metal)+base*metal;fres=F0+(1-F0)*(1-VdH)**5;a2=rough**4;D=a2/(math.pi*np.maximum((NdH*NdH*(a2-1)+1)**2,1e-8));k=(rough+1)**2/8;G=NdotL/(NdotL*(1-k)+k)*NdotV/(NdotV*(1-k)+k);spec=D*G*fres/np.maximum(4*NdotL*NdotV,.001)
 sproj,depth=shadow;q=sproj(world);sx=np.rint(q[:,0]-.5).astype(int);sy=np.rint(q[:,1]-.5).astype(int);bias=.045+.04*(1-NdotL[:,0]);unshadowed=np.zeros(len(q))
 for dy in (-1,0,1):
  for dx in (-1,0,1):
   a=np.clip(sx+dx,0,depth.shape[1]-1);b=np.clip(sy+dy,0,depth.shape[0]-1);unshadowed+=(q[:,2]>=depth[b,a]-bias)
 vis=(unshadowed/9)[:,None];hemi=.64+.36*np.maximum(0,nn[:,1:2]);ambient=base*(1-metal)*(.34*AO*hemi)+.055*F0;direct=(base*(1-metal)*(1-fres)+spec*math.pi)*NdotL*1.12*vis*np.array([1.05,1.,.91]);fill=base*(1-metal)*NdotF*.26*np.array([.88,.96,1.05]);rgb=ambient+direct+fill
 return np.rint(srgb(np.maximum(rgb,0)/(1+.075*np.maximum(rgb,0)))*255).astype('u1')

def render(prim,points,look,shadow,W=840,H=650):
 proj,V=camera(look,points,W,H,.87);L=norm([-.58,.76,.64]);F=norm([.7,.34,.56]);yy,xx=np.indices((H,W));t=yy/H;rgb=np.rint(np.array([29,39,43])+t[:,:,None]*np.array([19,19,17])).astype('u1');zbuf=np.full((H,W),-1e20)
 for world,norms,uv,base,normal,orm,colors in prim:
  P=proj(world.reshape(-1,3)).reshape(-1,3,3);face=np.cross(world[:,1]-world[:,0],world[:,2]-world[:,0]);vis=face@V>1e-8
  for p,w,n,u,col in zip(P[vis],world[vis],norms[vis],uv[vis],colors[vis]):
   result=pixel_tri(p,W,H,xx,yy,zbuf)
   if result is None:continue
   (x0,y0,x1,y1),bc,dep,hit,z=result;uv0=bc@u;pos=bc@w;nv=norm(bc@n);e1=w[1]-w[0];e2=w[2]-w[0];d1=u[1]-u[0];d2=u[2]-u[0];det=d1[0]*d2[1]-d1[1]*d2[0];ta=(e1*d2[1]-e2*d1[1])/det;bi=(e2*d1[0]-e1*d2[0])/det;ta=norm(ta[None,:]-nv*np.sum(nv*ta,axis=1)[:,None]);b=np.cross(nv,ta);hand=np.sign(np.sum(b*bi,axis=1))[:,None];b*=hand;nm=norm(sample(normal,uv0));nn=norm(ta*nm[:,0:1]+b*nm[:,1:2]+nv*nm[:,2:3]);color=light_shade(sample(base,uv0)*(bc@col),nn,sample(orm,uv0),V,L,F,pos,shadow);rgb[y0:y1,x0:x1][hit]=color;z[hit]=dep[hit]
 return Image.fromarray(rgb,'RGB'),int((zbuf>-1e19).sum())
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';f=lambda n,b=False:ImageFont.truetype(BOLD if b else FONT,n)
labels=['Elevated bamboo canopy street','Deep market undercroft portal bank','Stair-house slab aperture and grille','Giant colorful outdoor festival stage','Overstreet roof rehearsal loft'];fronts=[[.07,.14,-1],[.02,.14,-1],[.10,.46,-1],[.04,.11,-1],[.02,.10,-1]];obliques=[[.62,.51,-1],[.56,.46,-1],[-.55,.80,-1],[.47,.38,-1],[.57,.49,-1]];board=Image.new('RGB',(2100,910),(18,26,30));d=ImageDraw.Draw(board);d.text((20,12),'TRESTLE / MARKET / STAIR HOUSE / FESTIVAL / LOFT',font=f(31,True),fill=(237,228,208));d.text((20,54),'Actual GLB geometry and embedded base-color / tangent normal / ORM maps · approximate CPU PBR and actual mesh shadow maps · no game placement',font=f(17),fill=(171,191,188));results=[]
for i,row in enumerate(M['models']):
 prim=parse(row);pts=np.concatenate([q[0].reshape(-1,3)for q in prim]);key=norm([-.58,.76,.64]);shadow=shadowmap(prim,pts,key);a,pa=render(prim,pts,fronts[i],shadow);b,pb=render(prim,pts,obliques[i],shadow);assert pa>1000 and pb>1000
 x=12+(i%3)*696;y=92+(i//3)*400;d.rounded_rectangle((x,y,x+680,y+390),radius=8,fill=(29,39,43),outline=(70,84,85));d.text((x+12,y+9),labels[i],font=f(21,True),fill=(233,222,201));d.text((x+12,y+40),f"{row['triangles']:,} triangles · standard textured GLB",font=f(14),fill=(162,186,181));d.text((x+16,y+350),'FRONT',font=f(12,True),fill=(190,206,200));d.text((x+356,y+350),'OBLIQUE',font=f(12,True),fill=(190,206,200));
 for j,im in enumerate([a,b]):board.paste(im.resize((334,258),Image.Resampling.LANCZOS),(x+5+j*337,y+66))
 single=Image.new('RGB',(1690,720),(18,26,30));dr=ImageDraw.Draw(single);dr.text((15,8),labels[i].upper(),font=f(29,True),fill=(232,225,205));dr.text((15,43),'Actual binary GLB / approximate CPU PBR texture + geometric shadow QA / independently authored',font=f(15),fill=(171,191,188));single.paste(a,(5,68));single.paste(b,(845,68));fn=O/(Path(row['file']).stem+'-actual-binary-two-angle.jpg');single.save(fn,quality=88,optimize=True,subsampling=1);results.append({'file':row['file'],'actualModelSha256':row['sha256'],'frontVisiblePixels':pa,'obliqueVisiblePixels':pb,'actualEmbeddedBaseNormalORMRead':True,'actualGeometryShadowMap':True,'individualBoard':fn.name});print(row['file'],pa,pb,flush=True)
x=12+2*696;y=92+400;d.rounded_rectangle((x,y,x+680,y+390),radius=8,fill=(29,39,43),outline=(70,84,85));d.text((x+19,y+30),'FIVE INDEPENDENT CIVIL ASSEMBLIES',font=f(24,True),fill=(233,222,201));for_lines=[f"{M['distinctDesignFamilies']} distinct major assemblies",f"{M['triangles']:,} actual canonical mesh triangles",f"{M['bytes']/2**20:.2f} MiB embedded GLB bytes",'Closed geometric edge parity, open structures', 'Periodic porcelain, mineral and metal PBR', 'Independent source-neutral local metres','No installed placement or simulation'];
for i,t in enumerate(for_lines):d.text((x+22,y+80+i*39),t,font=f(18,i<3),fill=(176,195,191))
board.save(O/'h34-five-major-civic-architecture-actual-pbr-studio.jpg',quality=88,optimize=True,subsampling=1);(O/'actual-binary-studio-receipt.json').write_text(json.dumps({'scope':'Actual standard embedded GLB CPU approximate PBR textures and mesh directional shadow map, no native engine/gameplay.','models':results},indent=2)+'\n')
