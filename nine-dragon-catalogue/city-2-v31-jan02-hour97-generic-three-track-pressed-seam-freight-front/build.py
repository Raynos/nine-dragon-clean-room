"""Original generic three-track industrial pressed sheet frontage. Source-neutral procedural assets."""
from pathlib import Path
import hashlib,io,json,math,struct
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image
ROOT=Path(__file__).resolve().parent;SIZE=384
def sha(x):return hashlib.sha256(x).hexdigest()
def norm(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-12)
def enc(a,fmt):
 b=io.BytesIO();Image.fromarray(a).save(b,fmt,quality=93,subsampling=0,optimize=True);return b.getvalue()
def textures(theme,k):
 rng=np.random.default_rng(78461+theme*101+k*719);Y,X=np.mgrid[0:SIZE,0:SIZE]
 def per(a,b):return map_coordinates(rng.normal(0,.22,(a,b)),[Y*a/SIZE,X*b/SIZE],order=3,mode='grid-wrap')
 macro=per(5,7);patch=per(11,14);streak=per(3,72);fine=per(90,90);grit=rng.normal(0,.025,(SIZE,SIZE));wear=np.clip((macro*.45+patch*.7+streak*.25+.08)*1.25,0,.39);rim=np.exp(-((macro*.25+patch*.5+fine*.2-.095)/.028)**2);chip=np.clip((fine+patch*.35-.34)*3.6,0,.5)
 palette=[[[.58,.30,.205],[.37,.25,.19],[.48,.31,.23]],[[.28,.49,.40],[.23,.34,.29],[.34,.37,.27]]];base=np.array(palette[theme][k]);rust=np.array([.29,.145,.078]);old=np.array([.39,.36,.31])
 pix=base[None,None,:]*(1-wear[:,:,None])+rust*wear[:,:,None];pix= pix*(1-chip[:,:,None])+old*chip[:,:,None];pix*=1+(.20*macro+.105*streak+.07*patch)[:,:,None];pix+=(.037*fine+.028*rim+.42*grit)[:,:,None]
 # Fine actual metal micro relief from material only; larger seams are physically pressed geometry.
 h=.00019*patch+.00025*fine-.00024*wear-.0002*chip;dy,dx=np.gradient(h);normal=norm(np.stack([-dx*SIZE*11,-dy*SIZE*11,np.ones_like(h)],axis=-1))
 rou=np.clip(.66+.28*wear+.18*chip+.10*patch,.47,.9);metal=np.clip(.57-.41*wear+.31*chip,.12,.8);orm=np.stack([np.ones_like(rou),rou,metal],axis=-1)
 return enc(np.uint8(np.clip(pix,0,1)*255+.5),'JPEG'),enc(np.uint8((normal*.5+.5)*255+.5),'PNG'),enc(np.uint8(orm*255+.5),'JPEG')
# Width 21.1m, height 4.2m, three identical clear openings each 3.1m wide and 3.35m tall.
X=[0,.25,3.35,8.75,11.85,17.25,20.35,21.1];RECT=[(X[i],3.35 if i%2 else 0,X[i+1],4.2) for i in range(7)]
def panel(idx,r):
 x0,y0,x1,y1=r;W=x1-x0;H=y1-y0;edge=min(.32,W*.485);ey=min(.25,H*.35);rib=min(.045,W*.045);n=max(1,round((W-2*edge)/.68));pitch=(W-2*edge)/n
 # Full literal perimeter held at original edge depth=0. Wide pressed fold fields, subtle intermediate ribs, horizontal original-fit service rails.
 xs={edge,W-edge}
 for i in range(n+1):
  q=edge+i*pitch
  for d in [-rib,-rib*.48,0,rib*.48,rib]:
   if edge<q+d<W-edge:xs.add(q+d)
  if i<n:
   q+=pitch*.5
   for d in [-.016,0,.016]:
    if edge<q+d<W-edge:xs.add(q+d)
 xs=sorted(set(round(v,6)for v in xs))
 ys={ey,H-ey};bands=[H*.32,H*.72] if H>2 else [H*.5]
 for y in bands:
  for d in [-.076,-.038,0,.038,.076]:
   if ey<y+d<H-ey:ys.add(y+d)
 ys=sorted(set(round(v,6)for v in ys))
 def Z(x,y):
  if W<.8:return 0.
  if x<=edge+1e-8 or x>=W-edge-1e-8 or y<=ey+1e-8 or y>=H-ey-1e-8:return 0.
  d=min(abs(x-edge-i*pitch)for i in range(n+1));f=np.clip((d-rib*.48)/(rib*.52),0,1)
  sec=min(abs(x-edge-(i+.5)*pitch)for i in range(n));k=1-.28*np.clip((.016-sec)/.016,0,1)
  d2=min(abs(y-k)for k in bands);g=np.clip((d2-.037)/.039,0,1)
  return float(.037*f*g*k)
 def pt(x,y,back=False):return (x+x0,y+y0,.16 if back else Z(x,y))
 rec=[]
 def add(P,mat,role,col=1,phase=(0,0)):
  p=np.asarray(P,np.float32);normal=np.cross(p[1]-p[0],p[2]-p[0]);assert np.linalg.norm(normal)>1e-10
  uv=np.stack([p[:,0]/1.74+phase[0],p[:,1]/2.73+phase[1]],axis=1);rec.append((idx,mat,role,p,uv,np.tile(np.float32(col),(3,3)),norm(normal)))
 def quad(p,mat,role,col=1,phase=(0,0)):
  add([p[0],p[1],p[2]],mat,role,col,phase);add([p[0],p[2],p[3]],mat,role,col,phase)
 # Negative local Z is exterior. Same source envelope; recessed material folds only.
 for a,b in zip(xs[:-1],xs[1:]):
  for c,d in zip(ys[:-1],ys[1:]):
   x=(a+b)/2;y=(c+d)/2;distance=min(abs(x-edge-i*pitch)for i in range(n+1));h=min(abs(y-z)for z in bands);bay=min(n-1,max(0,int((x-edge)/pitch)))
   band=h<.076;strong=distance<rib;mat=2 if band and (idx+bay)%4!=2 else 1 if strong or band else 0
   tone=[.97,.91,1,.94,.96,.87,.98][(idx*5+bay*3)%7];phase=((idx*.381966+bay*.618034)%1,(idx*.1618+bay*.2718)%1) if mat==0 else (0,0)
   quad([pt(a,c),pt(a,d),pt(b,d),pt(b,c)],mat,'front',tone if mat==0 else 1.,phase)
   quad([pt(a,c,True),pt(b,c,True),pt(b,d,True),pt(a,d,True)],1,'closure',1.)
 # Unsplit exact original outer perimeter, inner boundary tessellation.
 # Thin rolled frame ring and flat source-contact wide border are on exactly original face plane.
 f=min(.075,W*.16,H*.12)
 outer=[[(0,0),(0,H),(f,H-f),(f,f)],[(W,H),(W,0),(W-f,f),(W-f,H-f)],[(W,0),(0,0),(f,f),(W-f,f)],[(0,H),(W,H),(W-f,H-f),(f,H-f)]]
 inner=[[(f,f),(f,H-f)]+[(edge,y)for y in ys[::-1]],[(W-f,H-f),(W-f,f)]+[(W-edge,y)for y in ys],[(W-f,f),(f,f)]+[(x,ey)for x in xs],[(f,H-f),(W-f,H-f)]+[(x,H-ey)for x in xs[::-1]]]
 for rs,mat in [(outer,1),(inner,0)]:
  for r in rs:
   for i in range(1,len(r)-1):
    t=[r[0],r[i],r[i+1]]
    add([pt(*q)for q in t],mat,'front',.97);add([pt(*q,True)for q in t[::-1]],1,'closure')
 for a,b in [((0,0),(W,0)),((W,0),(W,H)),((W,H),(0,H)),((0,H),(0,0))]:
  quad([pt(*a),pt(*b),pt(*b,True),pt(*a,True)],1,'closure')
 # exact weld by each closed source-neutral prefabricated panel; touching panels are independently assembled components.
 P=np.array([r[3]for r in rec]);V=np.round(P.reshape(-1,3),6);_,ii=np.unique(V,axis=0,return_inverse=True);edges={}
 for t in ii.reshape(-1,3):
  for a,b in zip(t,np.roll(t,-1)):
   k=(min(a,b),max(a,b));edges.setdefault(k,[0,0]);edges[k][0]+=1;edges[k][1]+=1 if a<b else -1
 assert all(a==2 and b==0 for a,b in edges.values());vol=float(np.einsum('ij,ij->i',P[:,0],np.cross(P[:,1],P[:,2])).sum()/6);assert vol>0,vol
 return rec,{'panel':idx,'bounds':[P.min((0,1)).tolist(),P.max((0,1)).tolist()],'volumeM3':vol,'boundaryEdges':0,'nonmanifoldEdges':0,'triangles':len(P)}
def build(theme):
 name=['three-track-pressed-seam-industrial-front-oxide','three-track-pressed-seam-industrial-front-jade'][theme];r0=[panel(i,r)for i,r in enumerate(RECT)];rows=[q for r,_ in r0 for q in r];proof=[q for _,q in r0];raw=bytearray();views=[];acc=[];images=[];tex=[];mats=[];prims=[]
 def view(b,target=None):
  raw.extend(b'\0'*((-len(raw))%4));a=len(raw);raw.extend(b);q={'buffer':0,'byteOffset':a,'byteLength':len(b)}
  if target:q['target']=target
  views.append(q);return len(views)-1
 def put(a,typ,comp,target,limits=False):
  a=np.ascontiguousarray(a);q={'bufferView':view(a.tobytes(),target),'componentType':comp,'count':len(a),'type':typ}
  if limits:q.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  acc.append(q);return len(acc)-1
 def T(b,mime):
  images.append({'bufferView':view(b),'mimeType':mime});tex.append({'source':len(images)-1,'sampler':0});return len(tex)-1
 for k,n in enumerate(['aged-painted-steel-field','pressed-and-folded-iron-frame','weathered-metal-reinforcement']):
  c,nm,o=textures(theme,k);mats.append({'name':n,'pbrMetallicRoughness':{'baseColorTexture':{'index':T(c,'image/jpeg')},'metallicRoughnessTexture':{'index':T(o,'image/jpeg')},'metallicFactor':1,'roughnessFactor':1},'normalTexture':{'index':T(nm,'image/png'),'scale':.66}})
 for i in range(7):
  for k in range(3):
   for role in ['front','closure']:
    sel=[r for r in rows if r[0]==i and r[1]==k and r[2]==role]
    if not sel:continue
    p=np.array([r[3]for r in sel],'<f4').reshape(-1,3);u=np.array([r[4]for r in sel],'<f4').reshape(-1,2);c=np.array([r[5]for r in sel],'<f4').reshape(-1,3);n=np.repeat(np.array([r[6]for r in sel],'<f4'),3,axis=0)
    v=np.concatenate([p,np.round(n,6),u,c],axis=1);_,ix,ind=np.unique(v,axis=0,return_index=True,return_inverse=True);prims.append({'attributes':{'POSITION':put(p[ix],'VEC3',5126,34962,True),'NORMAL':put(n[ix],'VEC3',5126,34962),'TEXCOORD_0':put(u[ix],'VEC2',5126,34962),'COLOR_0':put(c[ix],'VEC3',5126,34962)},'indices':put(ind.astype('<u4'),'SCALAR',5125,34963),'material':k,'mode':4,'extras':{'partRole':role,'panelIndex':i}})
 raw.extend(b'\0'*((-len(raw))%4));g={'asset':{'version':'2.0','generator':'Independent industrial architectural art toolkit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':prims}],'materials':mats,'images':images,'textures':tex,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(raw)}]};g=json.dumps(g,separators=(',',':')).encode();g+=b' '*((-len(g))%4);b=struct.pack('<4sII',b'glTF',2,12+8+len(g)+8+len(raw))+struct.pack('<I4s',len(g),b'JSON')+g+struct.pack('<I4s',len(raw),b'BIN\0')+raw;f=ROOT/'models'/(name+'.glb');f.write_bytes(b)
 return {'name':f.name,'sha256':sha(b),'bytes':len(b),'triangles':len(rows),'frontTriangles':sum(r[2]=='front'for r in rows),'completeSevenIndependentClosedPanels':proof,'threeClearOpeningWidthsM':3.1,'clearOpeningHeightM':3.35,'maxInwardReliefM':.037,'originalStandaloneEnvelopeM':[21.1,4.2,.16]}
if __name__=='__main__':
 r=[build(i)for i in [0,1]];(ROOT/'manifest.json').write_text(json.dumps(r,indent=2)+'\n');print([(x['name'],x['triangles'],x['frontTriangles'],x['bytes'])for x in r])
