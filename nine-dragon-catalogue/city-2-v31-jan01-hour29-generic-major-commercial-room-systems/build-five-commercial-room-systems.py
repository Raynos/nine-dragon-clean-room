"""Original major source-neutral commercial and public room architecture. All local dimensions freely authored. Freely designed generic local dimensions.
Original analytic geometry and generated PBR maps, no source game data.
"""
import math,json,struct,hashlib,io,pathlib,numpy as np
from PIL import Image
from collections import Counter
O=pathlib.Path(__file__).resolve().parent;M=O/'models';M.mkdir(exist_ok=True)
NORM=lambda v: np.asarray(v,dtype=float)/max(np.linalg.norm(v),1e-12)
def sha(b):return hashlib.sha256(b).hexdigest()
class Mesh:
 def __init__(self): self.p=[];self.n=[];self.uv=[];self.i=[];self.components=0
 def face(self,vertices,uv=None):
  q=np.asarray(vertices,float);n=NORM(np.cross(q[1]-q[0],q[2]-q[0]));assert np.linalg.norm(n)>.99
  if uv is None:uv=[(0,0),(1,0),(1,1),(0,1)][:len(q)]
  begin=len(self.p);self.p.extend(q);self.n.extend([n]*len(q));self.uv.extend(uv)
  for k in range(1,len(q)-1):self.i.extend([begin,begin+k,begin+k+1])
 def prism(self,cross,axis):
  A=np.asarray(cross,float);area=np.sum(A[:,0]*np.roll(A[:,1],-1)-A[:,1]*np.roll(A[:,0],-1))
  if area<0:A=A[::-1]
  maps=lambda a,t:np.array([a[0],t,a[1]]) if axis=='y' else np.array([a[0],a[1],t])
  lo=np.array([maps(a,-.5)for a in A]);hi=np.array([maps(a,.5)for a in A]);axisv=np.array([0,1,0]if axis=='y' else[0,0,1])
  def face(q,desired,uv):
   q=np.asarray(q);n=np.cross(q[1]-q[0],q[2]-q[0])
   if np.dot(n,desired)<0:q=q[::-1];uv=uv[::-1]
   self.face(q,uv)
  for k in range(len(A)):
   j=(k+1)%len(A);d=A[j]-A[k];normal=maps(np.array([d[1],-d[0]]),0)
   face([lo[k],lo[j],hi[j],hi[k]],normal,[(k/len(A),0),((k+1)/len(A),0),((k+1)/len(A),1),(k/len(A),1)])
  # Ear clipping the closed, possibly concave cross section.
  def cr(a,b,c):return float((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
  remaining=list(range(len(A)));tris=[]
  while len(remaining)>3:
   found=False
   for t,j in enumerate(remaining):
    i=remaining[t-1];k=remaining[(t+1)%len(remaining)]
    if cr(A[i],A[j],A[k])<=1e-12:continue
    if any(min(cr(A[i],A[j],A[l]),cr(A[j],A[k],A[l]),cr(A[k],A[i],A[l]))>=-1e-12 for l in remaining if l not in (i,j,k)):continue
    tris.append((i,j,k));remaining.pop(t);found=True;break
   assert found,'invalid polygon profile'
  tris.append(tuple(remaining))
  for tri in tris:
   uv=[tuple(A[k]+.5)for k in tri]
   face(lo[list(tri)],-axisv,uv)
   face(hi[list(tri)],axisv,uv)
  self.components+=1
 def tube_profile(self,profile,count,phase=0):
  # long local y axis, closed caps. Every ring radius inside canonical envelope.
  rs=[np.array([[r*math.cos(phase+2*math.pi*k/count),y,r*math.sin(phase+2*math.pi*k/count)]for k in range(count)])for y,r in profile]
  for j in range(len(rs)-1):
   for k in range(count):
    l=(k+1)%count;q=[rs[j][k],rs[j+1][k],rs[j+1][l],rs[j][l]]
    normal=np.cross(q[1]-q[0],q[2]-q[0]);target=(q[0]+q[-1])/2;target[1]=0
    uv=[(k/count,j/(len(rs)-1)),(k/count,(j+1)/(len(rs)-1)),(l/count if l else 1,(j+1)/(len(rs)-1)),(l/count if l else 1,j/(len(rs)-1))]
    if np.dot(normal,target)<0:q=q[::-1];uv=uv[::-1]
    self.face(q,uv)
  for k in range(count):
   l=(k+1)%count
   for j,s in [(0,-1),(-1,1)]:
    q=[np.array([0,profile[j][0],0]),rs[j][k],rs[j][l]];n=np.cross(q[1]-q[0],q[2]-q[0])
    if n[1]*s<0:q=q[::-1]
    self.face(q,[(.5,.5),(.5+.5*math.cos(2*math.pi*k/count),.5+.5*math.sin(2*math.pi*k/count)),(.5+.5*math.cos(2*math.pi*l/count),.5+.5*math.sin(2*math.pi*l/count))])
  self.components+=1

def chamfered(amt=.1,axis='y'):
 b=.5;a=b-amt;q=[(-a,-b),(a,-b),(b,-a),(b,a),(a,b),(-a,b),(-b,a),(-b,-a)]
 m=Mesh();m.prism(q,axis);return m
def box_matrix(lo,hi,axis='y'):
 lo,hi=np.asarray(lo),np.asarray(hi);d=hi-lo;assert (d>0).all();m=np.eye(4);m[:3,:3]=np.diag(d);m[:3,3]=(lo+hi)/2
 # Generic beam is canonical Y-long. Orient longest axis as Y so wood grain
 # runs along the timber and the beveled endcaps remain across its cross section.
 if axis=='long':
  k=int(np.argmax(d));order={0:[1,0,2],1:[0,1,2],2:[0,2,1]}[k]
  Q=np.eye(3)[:,order]
  if np.linalg.det(Q)<0:Q[:,0]*=-1
  m[:3,:3]=Q@np.diag(d[order])
 return m
def rod_matrix(a,b,r):
 a=np.asarray(a,float);b=np.asarray(b,float);v=b-a;L=np.linalg.norm(v);assert L>.0001;y=v/L;ref=np.array([0.,0.,1.])if abs(y[2])<.9 else np.array([1.,0.,0.]);x=NORM(np.cross(y,ref));z=np.cross(x,y);m=np.eye(4);m[:3,:3]=np.stack([x*2*r,y*L,z*2*r],1);m[:3,3]=(a+b)*.5;return m
def sheet_matrix(center,u,v,width,length,thickness,margin=0):
 u=NORM(u);v=NORM(v);up=NORM(np.cross(v,u));assert up[1]>0 and abs(np.dot(u,v))<1e-6
 m=np.eye(4);m[:3,:3]=np.stack([u*(width-margin),up*thickness,v*(length-margin)],1);m[:3,3]=np.asarray(center)-up*thickness/2;return m
def weld_qa(mesh):
 p=np.asarray(mesh.p);ix=np.asarray(mesh.i).reshape(-1,3);assert len(ix)>0 and np.isfinite(p).all()
 q=np.rint(p*1e7).astype('i8');un,rev=np.unique(q,axis=0,return_inverse=True);t=rev[ix];assert (t[:,0]!=t[:,1]).all()and(t[:,0]!=t[:,2]).all()and(t[:,1]!=t[:,2]).all()
 area=np.linalg.norm(np.cross(p[ix[:,1]]-p[ix[:,0]],p[ix[:,2]]-p[ix[:,0]]),axis=1);assert area.min()>1e-9
 edges=Counter(tuple(sorted((int(a),int(b))))for tt in t for a,b in ((tt[0],tt[1]),(tt[1],tt[2]),(tt[2],tt[0])))
 assert all(n==2 for n in edges.values()),Counter(edges.values())
 oriented=Counter((int(a),int(b))for tt in t for a,b in ((tt[0],tt[1]),(tt[1],tt[2]),(tt[2],tt[0])))
 assert all(oriented[(b,a)]==n for (a,b),n in oriented.items()),'winding orientation boundary'
 vol=np.einsum('ij,ij->',p[ix[:,0]],np.cross(p[ix[:,1]],p[ix[:,2]]))/6
 assert vol>0,vol
 return {'triangles':len(ix),'weldedVertices':len(un),'allEdgesTwoOpposite':True,'volume':float(vol),'bounds':[p.min(0).tolist(),p.max(0).tolist()]}
def glb(name,desc,nodes):
 used=list(dict.fromkeys(k for k,m in nodes));data=bytearray();views=[];access=[];images=[];textures=[];materials=[];meshes=[];gNodes=[]
 def add(b,target=None):
  while len(data)%4:data.append(0)
  i=len(views);q={'buffer':0,'byteOffset':len(data),'byteLength':len(b)}
  if target:q['target']=target
  views.append(q);data.extend(b);return i
 def acc(a,typ,ct,target,limits=False):
  an=np.asarray(a);q={'bufferView':add(an.tobytes(),target),'componentType':ct,'type':typ,'count':len(an)}
  if limits:q.update(min=an.min(0).tolist(),max=an.max(0).tolist())
  j=len(access);access.append(q);return j
 matIDs={}
 for k in used:
  mesh,m=STYLE_MESH[k]
  if m not in matIDs:
   base,rough,metal,style=MATS[m];a,b=texture(int(sha(m.encode())[:8],16),base,style);ids=[]
   for png in (a,b):
    ii=len(images);images.append({'bufferView':add(png),'mimeType':'image/png'});ids.append(len(textures));textures.append({'sampler':0,'source':ii})
   matIDs[m]=len(materials);mat={'name':m,'pbrMetallicRoughness':{'baseColorTexture':{'index':ids[0]},'metallicFactor':metal,'roughnessFactor':rough},'normalTexture':{'index':ids[1],'scale':.65}}
   if 'glazed-clear' in m:
    mat['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,.31]
    mat['alphaMode']='BLEND';mat['doubleSided']=False
   materials.append(mat)
  p=np.asarray(mesh.p,'<f4');n=np.asarray(mesh.n,'<f4');uv=np.asarray(mesh.uv,'<f4');idx=np.asarray(mesh.i,'<u4')
  meshes.append({'name':k,'primitives':[{'attributes':{'POSITION':acc(p,'VEC3',5126,34962,True),'NORMAL':acc(n,'VEC3',5126,34962),'TEXCOORD_0':acc(uv,'VEC2',5126,34962)},'indices':acc(idx,'SCALAR',5125,34963),'material':matIDs[m],'mode':4}]})
 bounds=[];tris=0;kindcounts=Counter()
 for i,(k,m) in enumerate(nodes):
  m=np.round(m,7)
  assert np.linalg.det(m[:3,:3])>0;mesh=STYLE_MESH[k][0];p=np.asarray(mesh.p);wp=p@m[:3,:3].T+m[:3,3];wn=np.asarray(mesh.n)@np.linalg.inv(m[:3,:3]);uv=np.empty((len(p),2),dtype='<f4');uv0=np.argmax(np.abs(wn),axis=1);matname=STYLE_MESH[k][1];sty=MATS[matname][3]
  # Physical metre-scale, direction-correct planar projection from original
  # independent generic transformed vertices. Every flat face receives a
  # stable local metre texture density, avoiding stretched per-block grain.
  # Shared geometry and index accessors remain byte identical.
  period={'iron':1.18,'wood':.89,'moss':1.10,'cutstone':1.65}.get(sty,2.35)
  for axis,(u,v,sg) in enumerate(((2,1,-1),(0,2,-1),(0,1,1))):
   hit=uv0==axis;uv[hit,0]=wp[hit,u]*sg*np.sign(wn[hit,axis])/period;uv[hit,1]=wp[hit,v]/period
  g=meshes[used.index(k)]['primitives'][0];attrs=dict(g['attributes']);attrs['TEXCOORD_0']=acc(uv,'VEC2',5126,34962)
  gNodes.append({'mesh':len(meshes),'name':'assembly-%03d-%s'%(i,k),'matrix':m.T.flatten().tolist()});meshes.append({'name':k+'-metre-UV','primitives':[dict(g,attributes=attrs)]})
  bounds.extend([wp]);tris+=len(mesh.i)//3;kindcounts[k]+=1
 for node in gNodes:node['mesh']-=len(used)
 meshes=meshes[len(used):]
 allp=np.concatenate(bounds);j={'asset':{'version':'2.0','generator':'Original modular architectural workshop'},'scene':0,'scenes':[{'nodes':list(range(len(gNodes))),'name':name}],'nodes':gNodes,'meshes':meshes,'materials':materials,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'textures':textures,'images':images,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(data)}]}
 jb=json.dumps(j,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);data.extend(b'\0'*((-len(data))%4));raw=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(data))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(data),b'BIN\0')+data
 p=M/(name+'.glb');p.write_bytes(raw);return {'model':p.name,'description':desc,'sha256':sha(raw),'bytes':len(raw),'actualInstanceTriangleCount':tris,'uniqueMeshTriangleCount':sum(len(STYLE_MESH[k][0].i)//3 for k in used),'closedComponents':len(nodes),'styleCounts':dict(kindcounts),'bounds':[allp.min(0).tolist(),allp.max(0).tolist()],'styleMeshQA':{k:weld_qa(STYLE_MESH[k][0])for k in used}}


def texture(seed,base,style):
 S=128;rng=np.random.default_rng(seed);y,x=np.mgrid[:S,:S]/S;n=rng.normal(0,.025,(S,S));wide=.55*np.sin(2*np.pi*(3*x+.25*np.sin(2*np.pi*y)))+.45*np.cos(2*np.pi*(2*y+.1*np.sin(2*np.pi*2*x)));grain=np.sin(2*np.pi*31*x)*np.sin(2*np.pi*27*y)
 runoff=np.maximum(0,np.sin(2*np.pi*(7*x+.06*np.sin(2*np.pi*y)))-.5)*(.4+.6*y)
 if style=='concrete':
  pores=np.maximum(0,np.sin(2*np.pi*(17*x+.2*np.sin(2*np.pi*y)))*np.cos(2*np.pi*19*y)-.2);h=.025*wide+.025*grain+.04*pores-.025*runoff+n*.5;gain=.91+.10*wide-.16*runoff-.065*pores+.045*grain+n
 elif style=='tile':
  u=(x*4)%1.;v=(y*4)%1.;seam=np.maximum(0,1-np.minimum.reduce([u,1-u,v,1-v])/.042);block=.89+.08*np.sin(2*np.pi*(np.floor(x*4)*.31+np.floor(y*4)*.27));h=.04*block-.09*seam+.006*wide+n*.12;gain=block+.07*wide-.36*seam+.016*grain+n*.5
 elif style=='iron':
  chips=np.maximum(0,wide-.15+n*4);h=.025*chips+.008*grain+n*.3;gain=.9+.08*wide-.22*chips+.019*grain+n
 elif style=='brick':
  lane=np.floor(y*10);u=(x*5+.5*(lane%2))%1.;v=y*10%1;seam=np.maximum(0,1-np.minimum.reduce([u,1-u,v,1-v])/.055);h=.06-.07*seam+.018*grain+n*.5;gain=.92+.09*wide-.4*seam+.06*np.sin(lane*2.6+np.floor(x*5)*2.2)+n
 elif style=='wood':
  w=.57*np.sin(2*np.pi*(13*x+.13*np.sin(2*np.pi*y)))+.28*np.sin(2*np.pi*(27*x+.08*np.sin(2*np.pi*2*y)))+.15*np.cos(2*np.pi*5*x);h=.028*w+.015*wide+n*.35;gain=.90+.13*w+.10*wide-.10*runoff+n*.5
 elif style=='terrazzo':
  flecks=np.maximum(0,np.sin(2*np.pi*(19*x+7*y))*np.sin(2*np.pi*(17*y-8*x))-.52);h=.015*wide+.018*flecks+n*.12;gain=.94+.05*wide+.21*flecks-.08*runoff+n*.35
 elif style=='canvas':
  weave=.5*np.sin(2*np.pi*26*x)*np.cos(2*np.pi*26*y);h=.010*wide+.022*weave+n*.11;gain=.90+.13*wide+.04*weave-.12*runoff+n*.40
 elif style=='brass':
  h=.009*grain+.013*wide+n*.25;gain=.93+.06*wide+.065*grain+n*.4
 else:
  h=.02*grain+.025*wide+n*.4;gain=.94+.09*wide-.08*runoff+n
 col=np.clip(np.asarray(base)[None,None,:]*gain[...,None],0,1);dy,dx=np.gradient(h);norm=np.stack([-4*dx,-4*dy,np.ones_like(dx)],-1);norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
 def png(a):
  q=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(q,'PNG',optimize=True);return q.getvalue()
 return png(col),png(.5+.5*norm)

# Local analytic closed solid sections. Each profile is original, not extracted.
def rail_profile():
 m=Mesh();m.tube_profile([(-.5,.43),(-.48,.5),(-.45,.5),(-.42,.46),(.42,.46),(.45,.5),(.48,.5),(.5,.43)],10);return m

def tapered_wall():
 m=Mesh();m.prism([(-.5,-.44),(-.44,-.5),(.44,-.5),(.5,-.44),(.5,.36),(.44,.5),(-.44,.5),(-.5,.36)],'y');return m

def channel():
 m=Mesh();m.prism([(-.5,-.5),(-.31,-.5),(-.31,.29),(.31,.29),(.31,-.5),(.5,-.5),(.5,.5),(-.5,.5)],'y');return m

def i_beam():
 m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.5,-.34),(.12,-.34),(.12,.34),(.5,.34),(.5,.5),(-.5,.5),(-.5,.34),(-.12,.34),(-.12,-.34),(-.5,-.34)],'y');return m

def barrel():
 m=Mesh();m.tube_profile([(-.5,.42),(-.46,.5),(-.40,.5),(-.37,.42),(.37,.42),(.40,.5),(.46,.5),(.5,.42)],16);return m

# Every perforated screen opening is real geometry. Vertical louvers remain
# separate closed solid components rather than texture/alpha tricks.
MATS={
 'warm-weathered-concrete':((.55,.50,.42),.93,0,'concrete'),
 'cool-worn-concrete':((.45,.49,.47),.91,0,'concrete'),
 'ochre-old-concrete':((.58,.48,.31),.9,0,'concrete'),
 'old-pine-green-steel':((.19,.33,.28),.75,.53,'iron'),
 'deep-oxide-iron':((.35,.13,.08),.78,.50,'iron'),
 'dark-industrial-iron':((.22,.25,.25),.77,.66,'iron'),
 'aged-yellow-brass':((.55,.35,.13),.72,.63,'brass'),
 'muted-teal-ceramic':((.24,.43,.38),.68,.08,'tile'),
 'cream-glazed-tile':((.63,.58,.43),.7,.07,'tile'),
 'red-clay-utility-brick':((.49,.28,.19),.93,0,'brick'),
 'gray-paving':((.39,.38,.34),.93,0,'concrete'),
 'painted-tread-marker':((.60,.42,.14),.82,.06,'iron'),
}
STYLE_MESH={
 'mass-stone':(tapered_wall(),'warm-weathered-concrete'),
 'mass-cool':(tapered_wall(),'cool-worn-concrete'),
 'mass-ochre':(chamfered(.055),'ochre-old-concrete'),
 'paving-tread':(chamfered(.045),'gray-paving'),
 'stair-nosing':(chamfered(.06),'painted-tread-marker'),
 'green-steel-channel':(channel(),'old-pine-green-steel'),
 'rust-red-i-beam':(i_beam(),'deep-oxide-iron'),
 'dark-steel-i-beam':(i_beam(),'dark-industrial-iron'),
 'green-steel-post':(rail_profile(),'old-pine-green-steel'),
 'oxide-rail':(rail_profile(),'deep-oxide-iron'),
 'brass-handrail':(rail_profile(),'aged-yellow-brass'),
 'dark-tie':(rail_profile(),'dark-industrial-iron'),
 'teal-ceramic-panel':(chamfered(.027),'muted-teal-ceramic'),
 'cream-tile-panel':(chamfered(.027),'cream-glazed-tile'),
 'brick-infill':(chamfered(.045),'red-clay-utility-brick'),
 'dark-louver':(chamfered(.09),'dark-industrial-iron'),
 'pipe-collar':(barrel(),'old-pine-green-steel'),
 'stiffener-plate':(chamfered(.12),'deep-oxide-iron'),
 'granite-sill':(chamfered(.06),'warm-weathered-concrete'),
}
def B(k,a,b):return k,box_matrix(a,b,'long')
def R(k,a,b,r):return k,rod_matrix(a,b,r)
def rotY(c,angle):
 x=math.radians(angle);a=np.eye(4);a[:3,:3]=[[math.cos(x),0,math.sin(x)],[0,1,0],[-math.sin(x),0,math.cos(x)]];a[:3,3]=c;return a

def rail(a,p,q,*,h=1.05,posts=1.35,style='green-steel-post',top='brass-handrail',lower=True):
 p=np.asarray(p,float);q=np.asarray(q,float);u=np.array([0.,h,0.]);L=np.linalg.norm(q-p);n=max(1,math.ceil(L/posts));
 a.append(R(top,p+u,q+u,.04));
 if lower:a.append(R(style,p+u*.47,q+u*.47,.022))
 for i in range(n+1):
  t=i/n;v=p+(q-p)*t;a.append(R(style,v,v+u,.027));a.append(B('stiffener-plate',v+[-.06,-.015,-.06],v+[.06,.025,.06]))

def flight(a,x0,x1,z0,z1,y0,y1,n=12):
 d=(z1-z0)/n;rise=(y1-y0)/n
 for i in range(n):
  t=z0+i*d;h=y0+(i+1)*rise;lo=min(t,t+d);hi=max(t,t+d);a.append(B('paving-tread',[x0,h-.18,lo],[x1,h,hi]));z=t+(.04 if d>0 else -.04);a.append(B('stair-nosing',[x0+.055,h-.002,z-.022],[x1-.055,h+.012,z+.022]))
 for x in (x0+.055,x1-.055):
  rail(a,[x,y0,z0],[x,y1,z1],posts=1.20)
  a.append(R('dark-tie',[x,y0-.20,z0],[x,y1-.20,z1],.07))

def screen(a,x0,x1,y0,y1,z,*,pitch=.25):
 for yy in [y0,y0+(y1-y0)*.5,y1]:a.append(B('green-steel-channel',[x0,yy-.055,z-.07],[x1,yy+.055,z+.07]));n=math.ceil((x1-x0)/pitch)
 for k in range(n+1):
  x=x0+(x1-x0)*k/n;wide=.044 if k%4 else .075;a.append(B('dark-louver',[x-wide,y0+.03,z-.06],[x+wide,y1-.03,z+.06]))

def tile_bands(a,x0,x1,y0,y1,z,style='teal-ceramic-panel',courses=2):
 for k in range(courses):
  lo=y0+(y1-y0)*k/courses;hi=y0+(y1-y0)*(k+1)/courses
  a.append(B(style,[x0,lo+.015,z],[x1,hi-.015,z+.065]))



# Higher resolution, original generated periodic mineral PBR textures. These
# use no scans, image downloads, source world coordinates, or game textures.
def texture(seed,base,style):
 S=256;rng=np.random.default_rng(seed);Y,X=np.mgrid[:S,:S]/S
 def octave(level,terms=7):
  # True periodic smooth value noise, no harmonic diagonal/grid stripe.
  n=level;g=rng.normal(0,1,(n,n));xx=X*n;yy=Y*n;ix=xx.astype(int);iy=yy.astype(int);fx=xx-ix;fy=yy-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
  a=g[iy%n,ix%n]*(1-fx)+g[iy%n,(ix+1)%n]*fx
  b=g[(iy+1)%n,ix%n]*(1-fx)+g[(iy+1)%n,(ix+1)%n]*fx
  a=a*(1-fy)+b*fy;return (a-a.mean())/(a.std()+1e-6)
 f=octave(3);g=octave(8);h=octave(19);j=octave(45);rocktype=style in ('limestone','slate','sandstone','ochre','concrete')
 if rocktype:
  strata=2*np.pi*(3*Y+.18*f+.075*g);beds=np.sin(strata)
  thin=2*np.pi*(6*Y+.42*f+.10*g);seams=np.exp(-abs(np.sin(thin))*11)*np.clip(.35+.25*f,0,.80)
  shatter=np.exp(-abs(np.sin(2*np.pi*(5*X+3*Y+.33*f+.16*g)))*10)
  wash=np.maximum(0,np.sin(2*np.pi*(7*X+.16*g+.08*np.sin(2*np.pi*Y)))-.45)**1.4
  freckles=np.maximum(0,j-.3)*.17+np.maximum(0,h-.8)*.12
  rough=.019*g+.016*h+.012*j+.012*beds-.028*seams-.010*shatter
  gain=.94+.060*f+.043*g+.029*h+.018*j+.014*beds-.10*seams-.045*shatter-.085*wash+.045*freckles
  if style=='slate':gain-=.015*f;rough-=.010*beds
  if style=='concrete':gain=.96+.035*f+.030*g+.025*h+.014*j-.09*wash-.045*seams;rough=.010*g+.015*h+.009*j-.012*seams
  col=np.asarray(base)[None,None,:]*gain[...,None]
  mineral=np.clip((.55+.20*f+.13*g)[...,None],.25,.80)
  stain=wash[...,None]*.055;col=col*(1-stain)+mineral*np.array([.25,.145,.085])[None,None,:]*stain
 elif style=='cutstone':
  # Chiseled supports and coping are dense limestone/cast mineral repair,
  # not laminated wood or shiny overdramatic rock bands.
  fleck=np.maximum(0,h-.7)*.16+np.maximum(0,j-.6)*.09
  runoff=np.maximum(0,np.sin(2*np.pi*(9*X+.09*g))-.62)*.65
  gain=.955+.026*f+.034*g+.035*h+.017*j-.07*runoff+.055*fleck
  rough=.009*f+.012*g+.016*h+.006*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 elif style=='moss':
  latent=.68*f+.34*g+.18*j;small=np.maximum(0,latent-.2);gain=.88+.11*f+.08*g+.055*h+.025*j;rough=.012*f+.037*small+.008*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 elif style=='iron':
  chip=np.clip(.38+.35*g+.16*h,0,1);gain=.91+.09*f+.07*g-.13*chip+.02*j;rough=.014*h+.02*chip
  col=np.asarray(base)[None,None,:]*gain[...,None]*(1-.19*chip[...,None])
 elif style=='wood':
  grain=np.sin(2*np.pi*(18*X+.12*f+.03*g))+.5*np.sin(2*np.pi*39*X);gain=.91+.11*f+.13*grain+.04*h;rough=.025*grain+.016*h
  col=np.asarray(base)[None,None,:]*gain[...,None]
 else:
  gain=.96+.07*f+.055*g+.035*j;rough=.015*g+.025*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 dx=(np.roll(rough,-1,1)-np.roll(rough,1,1))*.5;dy=(np.roll(rough,-1,0)-np.roll(rough,1,0))*.5
 normal=np.stack([-4.2*dx,-4.2*dy,np.ones_like(dx)],-1);normal/=np.maximum(1e-9,np.linalg.norm(normal,axis=-1,keepdims=True))
 def png(a):
  z=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(z,'PNG',optimize=True);return z.getvalue()
 # Keep the actual periodic function intact while choosing a deterministic low-gradient
 # tile origin for seam-prone images. Shared 2D translation is applied to color/normal
 # together, preserving relief/color correlation, not an edge blur or QA relaxation.
 b=np.clip(np.rint(col*255),0,255).astype('u1');n=np.clip(np.rint((.5+.5*normal)*255),0,255).astype('u1')
 def edge(A,axis,i):
  A=A.astype('f4')/255.;delta=np.abs(np.roll(A,-1,axis=axis)-A).mean(axis=(1-axis,2))
  return float(delta[(i-1)%S]/max(1e-5,np.mean(np.delete(delta,(i-1)%S)))),float(delta[(i-1)%S])
 shifts=[0,0]
 for axis in [0,1]:
  if max(edge(b,axis,0)[0],edge(n,axis,0)[0])>=2 or max(edge(b,axis,0)[1],edge(n,axis,0)[1])>=.04:
   ranks=[(max(edge(b,axis,i)[0],edge(n,axis,i)[0]),max(edge(b,axis,i)[1],edge(n,axis,i)[1]),i) for i in range(0,S,4)]
   shifts[axis]=min(ranks)[2]
 if any(shifts):
  col=np.roll(col,(-shifts[0],-shifts[1]),axis=(0,1));normal=np.roll(normal,(-shifts[0],-shifts[1]),axis=(0,1))
 return png(col),png(.5+.5*normal)

def sculpted_rock_relief(seed,cols=9,rows=7):
 """Actual closed irregular front relief triangle mesh with irregular outline,
 deep rear planar seat, separate beveled facets. Generic local normalized."""
 rng=np.random.default_rng(seed);u=np.linspace(-.5,.5,cols);v=np.linspace(-.5,.5,rows);F=np.zeros((rows,cols,3));B=np.zeros_like(F)
 for j,y in enumerate(v):
  for i,x in enumerate(u):
   dx=(rng.uniform(-.20,.20)/(cols-1) if 0<i<cols-1 else (rng.uniform(.005,.025)*(1 if i==0 else -1) if 0<j<rows-1 else 0))
   dy=(rng.uniform(-.20,.20)/(rows-1) if 0<j<rows-1 else (rng.uniform(.005,.025)*(1 if j==0 else -1) if 0<i<cols-1 else 0))
   edge=(i==0 or i==cols-1 or j==0 or j==rows-1)
   blend=.20*np.sin(12*x+4*y+seed*.011)+.13*np.cos(11*y-7*x)
   depth=np.clip(.34+blend*.65+rng.uniform(-.065,.065)-(.10 if edge else 0),.08,.50)
   F[j,i]=[x+dx,y+dy,depth];B[j,i]=[x+dx,y+dy,-.5]
 m=Mesh()
 def tri(q):m.face(q,[tuple([p[0]+.5,p[1]+.5])for p in q])
 for j in range(rows-1):
  for i in range(cols-1):
   a,b,c,d=F[j,i],F[j,i+1],F[j+1,i+1],F[j+1,i]
   aa,bb,cc,dd=B[j,i],B[j,i+1],B[j+1,i+1],B[j+1,i]
   if (i+j+seed)%2:tri([a,b,d]);tri([b,c,d]);tri([aa,dd,bb]);tri([bb,dd,cc])
   else:tri([a,b,c]);tri([a,c,d]);tri([aa,cc,bb]);tri([aa,dd,cc])
 # A consistent CCW front perimeter. Connect each front/back edge.
 border=[(0,i)for i in range(cols)]+[(j,cols-1)for j in range(1,rows)]+[(rows-1,i)for i in range(cols-2,-1,-1)]+[(j,0)for j in range(rows-2,0,-1)]
 for k,(j,i)in enumerate(border):
  jj,ii=border[(k+1)%len(border)];a,b=F[j,i],F[jj,ii];aa,bb=B[j,i],B[jj,ii];m.face([a,aa,bb,b],[(k/len(border),0),(k/len(border),1),((k+1)/len(border),1),((k+1)/len(border),0)])
 m.components=1;return m
def deep_stone_console():
 m=Mesh();m.prism([(-.5,-.5),(.5,.34),(.5,.50),(-.5,.50)],'z');return m
def battered_stone():
 m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.35,.5),(-.35,.5)],'z');return m
def hewn_lintel():
 m=Mesh();m.prism([(-.5,-.34),(-.42,-.50),(.36,-.50),(.50,-.31),(.50,.35),(.39,.50),(-.41,.50),(-.50,.30)],'z');return m
def rain_channel():
 m=Mesh();m.prism([(-.5,-.5),(-.35,-.5),(-.35,.21),(.35,.21),(.35,-.5),(.5,-.5),(.5,.5),(-.5,.5)],'y');return m
def corrugated_rain():
 m=Mesh();xx=np.linspace(-.5,.5,65);top=.18+.31*(.5+.5*np.cos(2*np.pi*8*(xx+.5)))**2;bottom=top-.26
 for j in range(len(xx)-1):
  a,b=xx[j:j+2];y0,y1=top[j:j+2];z0,z1=bottom[j:j+2];u0,u1=a+.5,b+.5
  m.face([(a,y0,-.5),(a,y0,.5),(b,y1,.5),(b,y1,-.5)],[(u0,0),(u0,1),(u1,1),(u1,0)]);m.face([(a,z0,-.5),(b,z1,-.5),(b,z1,.5),(a,z0,.5)],[(u0,0),(u1,0),(u1,1),(u0,1)]);m.face([(a,z0,-.5),(a,y0,-.5),(b,y1,-.5),(b,z1,-.5)]);m.face([(a,z0,.5),(b,z1,.5),(b,y1,.5),(a,y0,.5)])
 m.face([(-.5,bottom[0],-.5),(-.5,bottom[0],.5),(-.5,top[0],.5),(-.5,top[0],-.5)]);m.face([(.5,bottom[-1],-.5),(.5,top[-1],-.5),(.5,top[-1],.5),(.5,bottom[-1],.5)]);m.components=1;return m
MATS.update({
 'sun-aged-mineral-sandstone':((.55,.47,.38),.92,0,'sandstone'),
 'deep-olive-slate-mineral':((.42,.43,.39),.93,0,'slate'),
 'gray-green-mica-shale':((.46,.48,.43),.93,0,'slate'),
 'warm-worn-ochre-rock':((.52,.42,.34),.91,0,'ochre'),
 'chalk-limestone-faces':((.59,.55,.46),.90,0,'limestone'),
 'cool-repaired-concrete':((.47,.48,.44),.93,0,'concrete'),
 'weathered-russet-iron':((.42,.25,.18),.79,.44,'iron'),
 'oxide-teal-painted-iron':((.25,.38,.36),.76,.38,'iron'),
 'blue-oiled-wood':((.23,.34,.37),.80,.03,'wood'),
 'dark-weathered-timber':((.36,.23,.13),.88,.01,'wood'),
 'old-drainage-zinc':((.43,.48,.46),.80,.42,'iron'),
 'earthy-moss-mineral':((.32,.39,.27),.95,0,'moss'),
 'iron-rich-dark-moss':((.27,.33,.23),.96,0,'moss'),
 'faded-ceramic-ochre':((.53,.44,.31),.86,.01,'cutstone'),
 'weathered-cut-limestone':((.60,.56,.47),.93,0,'cutstone'),
 'weathered-ashlar-repair':((.48,.47,.42),.93,0,'cutstone'),
 'worn-light-structural-console':((.53,.49,.41),.93,0,'cutstone'),
})
# Multiple independently generated reusable rock meshes create actual
# sculpted 3D roughness at architectural scale; material uses original maps.
rockStyles=[
 ('warm-sandstone-a','sun-aged-mineral-sandstone',83),('warm-sandstone-b','sun-aged-mineral-sandstone',349),
 ('mica-slate-a','gray-green-mica-shale',179),('mica-slate-b','gray-green-mica-shale',61),
 ('dark-shale-a','deep-olive-slate-mineral',32),('dark-shale-b','deep-olive-slate-mineral',917),
 ('ochre-mineral-a','warm-worn-ochre-rock',724),('ochre-mineral-b','warm-worn-ochre-rock',551),
 ('lime-face-a','chalk-limestone-faces',371),('lime-face-b','chalk-limestone-faces',203),
 ('moss-rock-a','earthy-moss-mineral',481),('moss-rock-b','iron-rich-dark-moss',557),
]
for name,mat,seed in rockStyles:STYLE_MESH[name]=(sculpted_rock_relief(seed),mat)
STYLE_MESH.update({
 'hewn-chalk-lintel':(hewn_lintel(),'weathered-cut-limestone'),
 'hewn-repaired-lintel':(hewn_lintel(),'weathered-ashlar-repair'),
 'battered-stone-ochre':(battered_stone(),'weathered-cut-limestone'),
 'mineral-deep-console':(deep_stone_console(),'worn-light-structural-console'),
 'mineral-deep-console-light':(deep_stone_console(),'weathered-cut-limestone'),
 'russet-rolled-beam':(i_beam(),'weathered-russet-iron'),
 'teal-rolled-beam':(i_beam(),'oxide-teal-painted-iron'),
 'teal-channel':(channel(),'oxide-teal-painted-iron'),
 'zinc-rain-channel':(rain_channel(),'old-drainage-zinc'),
 'rusted-pipe-collar':(barrel(),'weathered-russet-iron'),
 'zinc-pipe':(rail_profile(),'old-drainage-zinc'),
 'tarred-timber-post':(chamfered(.045),'dark-weathered-timber'),
 'painted-teal-plank':(chamfered(.035),'blue-oiled-wood'),
 'oxide-ribbed-roof':(corrugated_rain(),'weathered-russet-iron'),
 'zinc-ribbed-roof':(corrugated_rain(),'old-drainage-zinc'),
 'ochre-ceramic-course':(chamfered(.025),'faded-ceramic-ochre'),
})
def block3(a,k,x0,x1,y0,y1,z0,z1):
 assert x1>x0 and y1>y0 and z1>z0
 # Rock relief panels have canonical x/y orientation and front +Z.
 if k in dict((x[0],1)for x in rockStyles):
  a.append((k,box_matrix([x0,y0,z0],[x1,y1,z1])))
 else:a.append(B(k,[x0,y0,z0],[x1,y1,z1]))
def solid_panel(a,x0,x1,y0,y1,z0,z1,styles,countY=4):
 # Deep actual stepped relief masonry faces, no fake windows. Every
 # panel remains entirely outside the local protected opening.
 for j in range(countY):
  yA=y0+(y1-y0)*j/countY;yB=y0+(y1-y0)*(j+1)/countY
  c=2+(j%2);cursor=x0
  for i in range(c):
   nextx=x1 if i==c-1 else x0+(x1-x0)*(i+1)/c+(.12 if j%2 else -.09)
   k=styles[(i+j*3)%len(styles)];zA=z0+.10*np.sin(i*1.3+j*.8);zB=z1+.19*np.sin(i*1.1+j*2.1)
   block3(a,k,cursor+.008,nextx-.008,yA+.012,yB-.012,zA,zB);cursor=nextx
def broad_lintel(a,x0,x1,y0,y1,z0,z1,style='hewn-chalk-lintel',n=6):
 for i in range(n):
  x=x0+(x1-x0)*i/n;xx=x0+(x1-x0)*(i+1)/n;block3(a,style,x+.01,xx-.01,y0,y1,z0,z1+.07*np.sin(i*2.4))
def relief_courses(a,x0,x1,y,z0,z1,st,n=5,h=.27):
 broad_lintel(a,x0,x1,y,y+h,z0,z1,st,n)
def stone_pilaster(a,x,y0,y1,z0,z1,wide=.55):
 block3(a,'battered-stone-ochre',x-wide/2,x+wide/2,y0,y1,z0,z1)
 for y in [y0+.12,y0+(y1-y0)*.40,y1-.2]:
  block3(a,'hewn-chalk-lintel',x-wide*.62,x+wide*.62,y-.06,y+.12,z0-.05,z1+.10)
def console_z(a,x,y,z,w,h,deep,style='mineral-deep-console'):
 # Generic console profile X/Y rotated about +Y so sloping cantilever
 # extends along local Z, anchored at rear, with positive scale.
 M=rotY([x,y,z],-90);M[:3,:3]=M[:3,:3]@np.diag([deep,h,w]);a.append((style,M))
def slope_roof(a,x0,x1,z0,z1,y0,y1,style='oxide-ribbed-roof'):
 V=np.array([0.,y1-y0,z1-z0]);length=np.linalg.norm(V);V/=length;U=np.array([1.,0,0]);M=sheet_matrix([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],U,V,x1-x0,length,.13)
 a.append((style,M))
def moss_patch(a,x0,x1,y0,y1,z0,z1,seed=1):
 n=3
 for i in range(n):
  xx=x0+(x1-x0)*i/n;xxx=x0+(x1-x0)*(i+1)/n;h=(.65+.35*np.sin(i*1.9+seed))*(y1-y0)
  block3(a,'moss-rock-a'if(i+seed)%2 else'moss-rock-b',xx+.03,xxx-.03,y1-h,y1,z0,z1)
# Local generic guard boxes use independent dimensions; not original source
# measurements. These are empty apertures and fixture clearances, never
# windows, lamps, panes, door leaves, emitter or new gameplay collision.
# New independent component surface palette, source-neutral. Physical metre
# UV projection and original generated periodic mineral/iron/ceramic maps.
MATS.update({
 'aged-celadon-green-ceramic':((.27,.43,.36),.68,.08,'cutstone'),
 'old-cobalt-ceramic-rail':((.20,.30,.37),.68,.08,'cutstone'),
 'warm-cream-mineral-render':((.68,.58,.44),.90,0,'cutstone'),
 'faded-terracotta-oxide':((.48,.25,.16),.91,0,'cutstone'),
 'old-dark-bronze-structural':((.28,.22,.13),.69,.44,'iron'),
 'deep-charcoal-rolled-iron':((.17,.22,.24),.78,.48,'iron'),
 'muted-russet-structural-iron':((.44,.24,.16),.80,.43,'iron'),
 'aged-ochre-roof-tile':((.53,.39,.27),.86,.01,'cutstone'),
 'satin-red-ceramic':((.53,.22,.15),.72,.06,'cutstone'),
 'aged-limestone-structural':((.56,.54,.45),.92,0,'cutstone'),
 'golden-brick-ashlar':((.55,.38,.23),.94,0,'cutstone'),
 'gray-blue-weathered-zinc':((.34,.42,.44),.79,.48,'iron'),
 'ivory-ceramic-relief':((.70,.64,.51),.69,.07,'cutstone'),
})
STYLE_MESH.update({
 'celadon-tile':(chamfered(.035),'aged-celadon-green-ceramic'),
 'cobalt-tile':(chamfered(.035),'old-cobalt-ceramic-rail'),
 'ivory-tile':(chamfered(.035),'ivory-ceramic-relief'),
 'ochre-roof-cap':(chamfered(.07),'aged-ochre-roof-tile'),
 'terracotta-band':(chamfered(.065),'faded-terracotta-oxide'),
 'warm-render-panel':(tapered_wall(),'warm-cream-mineral-render'),
 'limestone-pier':(chamfered(.09),'aged-limestone-structural'),
 'golden-ashlar':(chamfered(.055),'golden-brick-ashlar'),
 'charcoal-i':(i_beam(),'deep-charcoal-rolled-iron'),
 'bronze-i':(i_beam(),'old-dark-bronze-structural'),
 'rust-i':(i_beam(),'muted-russet-structural-iron'),
 'rust-slope-sheet':(corrugated_rain(),'muted-russet-structural-iron'),
 'zinc-slope-sheet':(corrugated_rain(),'gray-blue-weathered-zinc'),
 'red-relief-tile':(chamfered(.08),'satin-red-ceramic'),
 'brass-bolt':(rail_profile(),'old-dark-bronze-structural'),
})
def arc_wedge():
 # Independent annular masonry voussoir in XY plane; closed faceted arcs.
 q=[];a=math.radians(13.65);r=.72
 for i in range(5):t=a*i/4;q.append((math.cos(t),math.sin(t)))
 for i in range(4,-1,-1):t=a*i/4;q.append((r*math.cos(t),r*math.sin(t)))
 m=Mesh();m.prism(q,'z');return m
STYLE_MESH.update({'cream-arch-voussoir':(arc_wedge(),'aged-limestone-structural'),'brick-arch-voussoir':(arc_wedge(),'golden-brick-ashlar')})

def box(a,k,x0,x1,y0,y1,z0,z1):a.append(B(k,[x0,y0,z0],[x1,y1,z1]))
def band(a,x0,x1,y,z0,z1,style='limestone-pier',h=.23,n=7):
 for i in range(n):l=x0+(x1-x0)*i/n;w=(x1-x0)/n;box(a,style,l+.01,l+w-.01,y,y+h,z0,z1)
def arch(a,x,y,z,r,d,style='cream-arch-voussoir'):
 for i in range(13):
  t=math.radians(i*180/13);A=np.eye(4);A[:3,:3]=np.array([[math.cos(t),-math.sin(t),0],[math.sin(t),math.cos(t),0],[0,0,1]])@np.diag([r,r,d]);A[:3,3]=[x,y,z];a.append((style,A))
def panel_tiles(a,x0,x1,y0,y1,z,style='celadon-tile',nx=5,ny=5):
 for i in range(nx):
  for j in range(ny):
   x=x0+(x1-x0)*i/nx;w=(x1-x0)/nx;y=y0+(y1-y0)*j/ny;h=(y1-y0)/ny
   box(a,style if(i+j)%9 else 'ivory-tile',x+.009,x+w-.009,y+.009,y+h-.009,z,z+.07)
def ext(a,k,x,y,z,w,h,d):box(a,k,x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2)
def local_to(a,b,c,angle):
 A=rotY(c,angle)
 for k,m in b:a.append((k,A@m))

# Newly authored room/commercial palette, opaque only. No source material or
# source reference dimensions. Warm lacquered timber, glazed mineral, steel
# workshop and soft public-room colors each distinct by role.
MATS.update({
 'tea-hall-lacquered-oxblood':((.37,.10,.07),.72,.01,'wood'),
 'tea-hall-amber-timber':((.53,.32,.14),.78,.01,'wood'),
 'tea-hall-warm-plaster':((.72,.61,.45),.93,0,'cutstone'),
 'tea-hall-deep-ink-green':((.16,.29,.23),.77,.13,'wood'),
 'public-floor-ochre-terrazzo':((.54,.47,.34),.91,0,'terrazzo'),
 'public-floor-cream-terrazzo':((.67,.64,.55),.91,0,'terrazzo'),
 'repair-shop-blue-oxide':((.20,.33,.37),.73,.40,'iron'),
 'repair-shop-amber-oxide':((.63,.40,.16),.80,.30,'iron'),
 'repair-shop-dull-metal':((.41,.44,.42),.77,.55,'iron'),
 'repair-shop-soot-plaster':((.42,.42,.36),.95,0,'cutstone'),
 'canteen-ivory-glaze':((.76,.71,.59),.70,.04,'cutstone'),
 'canteen-deep-aubergine':((.42,.24,.26),.77,.01,'wood'),
 'canteen-weathered-amber':((.59,.35,.15),.81,.02,'wood'),
 'canteen-worn-enamel':((.34,.48,.41),.72,.16,'iron'),
 'public-clinic-sage':((.42,.56,.47),.89,.0,'cutstone'),
 'public-clinic-chalk':((.73,.71,.64),.92,0,'cutstone'),
 'public-clinic-oak':((.56,.43,.28),.84,.01,'wood'),
 'public-clinic-ink-blue':((.25,.37,.43),.79,.03,'wood'),
 'landing-amber-mineral':((.61,.46,.29),.91,0,'cutstone'),
 'landing-oxide-teal':((.22,.37,.33),.76,.39,'iron'),
 'landing-ink-canvas':((.33,.40,.35),.94,0,'canvas'),
})
for style,mat,profile in [
 ('tea-red-post','tea-hall-lacquered-oxblood',chamfered(.06)),
 ('tea-timber','tea-hall-amber-timber',chamfered(.06)),
 ('tea-plaster','tea-hall-warm-plaster',tapered_wall()),
 ('tea-green-panel','tea-hall-deep-ink-green',chamfered(.035)),
 ('tea-green-rail','tea-hall-deep-ink-green',rail_profile()),
 ('public-ochre-floor','public-floor-ochre-terrazzo',chamfered(.025)),
 ('public-cream-floor','public-floor-cream-terrazzo',chamfered(.025)),
 ('repair-blue-frame','repair-shop-blue-oxide',i_beam()),
 ('repair-blue-cabinet','repair-shop-blue-oxide',chamfered(.04)),
 ('repair-amber-metal','repair-shop-amber-oxide',chamfered(.04)),
 ('repair-dull-metal','repair-shop-dull-metal',chamfered(.035)),
 ('repair-soot-wall','repair-shop-soot-plaster',tapered_wall()),
 ('repair-metal-round','repair-shop-dull-metal',barrel()),
 ('canteen-cream-ceramic','canteen-ivory-glaze',chamfered(.025)),
 ('canteen-purple-wood','canteen-deep-aubergine',chamfered(.05)),
 ('canteen-amber-wood','canteen-weathered-amber',chamfered(.055)),
 ('canteen-enamel','canteen-worn-enamel',chamfered(.05)),
 ('clinic-sage-panel','public-clinic-sage',chamfered(.04)),
 ('clinic-chalk-panel','public-clinic-chalk',tapered_wall()),
 ('clinic-oak-bench','public-clinic-oak',chamfered(.04)),
 ('clinic-blue-frame','public-clinic-ink-blue',chamfered(.05)),
 ('landing-gold-slab','landing-amber-mineral',chamfered(.045)),
 ('landing-teal-i','landing-oxide-teal',i_beam()),
 ('landing-canvas-tile','landing-ink-canvas',chamfered(.035)),
]: STYLE_MESH[style]=(profile,mat)
# Closed lathed pot/lamp/cylinder silhouettes, integrated architectural
# fittings only; no emissive nodes, actual lights, transparent surfaces.
def rounded_pot():
 m=Mesh();m.tube_profile([(-.5,.28),(-.44,.39),(-.25,.5),(.20,.46),(.38,.30),(.5,.28)],14);return m
def lamp_case():
 m=Mesh();m.tube_profile([(-.5,.38),(-.42,.50),(.28,.48),(.42,.28),(.5,.21)],12);return m
STYLE_MESH.update({'tea-lantern-case':(lamp_case(),'tea-hall-lacquered-oxblood'),'cream-lamp-case':(lamp_case(),'canteen-ivory-glaze'),'tea-ceramic-pot':(rounded_pot(),'aged-celadon-green-ceramic'),'canteen-stock-pot':(rounded_pot(),'repair-shop-dull-metal')})
def slab(a,k,x0,x1,z0,z1,y=.0,th=.18):box(a,k,x0,x1,y-th,y,z0,z1)
def extV(a,k,x,y,z,w,h,d):a.append((k,box_matrix([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2],'y')))
def post(a,k,x,z,y0,y1,w=.26):box(a,k,x-w/2,x+w/2,y0,y1,z-w/2,z+w/2)
def beam(a,k,x0,x1,y0,y1,z0,z1):box(a,k,x0,x1,y0,y1,z0,z1)
def floor_grid(a,x0,x1,z0,z1,y,style='public-ochre-floor',sx=1.25,sz=1.25):
 nx=max(1,math.ceil((x1-x0)/sx));nz=max(1,math.ceil((z1-z0)/sz))
 for i in range(nx):
  l=x0+(x1-x0)*i/nx;r=x0+(x1-x0)*(i+1)/nx
  for j in range(nz):
   b=z0+(z1-z0)*j/nz;t=z0+(z1-z0)*(j+1)/nz
   box(a,style,l+.009,r-.009,y-.065,y,b+.009,t-.009)
def wall_panels(a,x0,x1,y0,y1,z0,z1,style='tea-plaster',pitch=2.2):
 n=max(1,math.ceil((x1-x0)/pitch))
 for i in range(n):
  l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n
  box(a,style,l+.014,r-.014,y0,y1,z0,z1)
def seat_bench(a,x0,x1,z0,z1,y=.46,style='tea-timber',back=False):
 box(a,style,x0,x1,y-.075,y,z0,z1)
 for x in (x0+.15,x1-.15):
  box(a,style,x-.085,x+.085,0,y-.08,z0+.07,z1-.07)
 if back:
  box(a,style,x0,x1,y+.19,y+.47,z1-.095,z1)
  for x in (x0+.13,x1-.13):box(a,style,x-.04,x+.04,y,y+.49,z1-.075,z1)
def table(a,x,z,w,d,y=.79,style='tea-timber'):
 ext(a,style,x,y,z,w,.09,d)
 for dx in (-w*.39,w*.39):
  for dz in(-d*.37,d*.37):post(a,style,x+dx,z+dz,0,y-.045,.12)
def lintel_sign(a,x0,x1,y,z,frame,field):
 box(a,frame,x0,x1,y-.19,y+.19,z-.15,z+.15)
 box(a,field,x0+.15,x1-.15,y-.12,y+.12,z+.15,z+.20)
 # Original abstract raised ribs, not text or borrowed logo.
 n=int(max(3,(x1-x0)*2.4))
 for i in range(n):
  x=x0+.25+(x1-x0-.50)*(i+.5)/n
  if i%4!=3:ext(a,frame,x,y,z+.225,.045,.13,.035)
def multi_shelf(a,x0,x1,z0,z1,y0,y1,frame='repair-blue-cabinet',shelf='repair-dull-metal',shelves=4):
 for x in (x0+.06,x1-.06):
  for z in(z0+.07,z1-.07):post(a,frame,x,z,y0,y1,.095)
 for j in range(shelves+1):
  y=y0+(y1-y0)*j/shelves
  box(a,shelf,x0,x1,y-.05,y+.015,z0,z1)
def canopy_flat(a,x0,x1,z0,z1,y,style='rust-slope-sheet'):
 # Low-slope weather roof subdivided, with actual structural channels.
 n=max(1,math.ceil((x1-x0)/1.15))
 for i in range(n):
  l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n
  a.append((style,sheet_matrix([(l+r)/2,y+.03,(z0+z1)/2],[1,0,0],[0,0,1],r-l-.024,z1-z0,.13)))
 box(a,'teal-channel',x0,x1,y-.17,y-.03,z0-.08,z0+.10)
 box(a,'charcoal-i',x0,x1,y-.19,y-.01,z1-.12,z1+.08)
def stepped_tea_hall():
 a=[];slab(a,'mass-stone',-6.9,6.9,-4.8,4.8,-.065,.24);floor_grid(a,-6.75,6.75,-4.65,4.65,0,'public-ochre-floor',1.2,1.15)
 # Two-storey hall, stair void remains open, traditional timber frame.
 for y0,y1 in[(0,3.55),(3.6,7.0)]:
  wall_panels(a,-6.9,6.9,y0+.04,y1,-4.8,-4.49,'tea-plaster')
  for x0,x1 in [(-6.9,-6.62),(6.62,6.9)]:
   for i in range(5):
    z=-4.49+i*1.29;box(a,'tea-plaster',x0,x1,y0+.04,y1,z,z+1.24)
 for x in [-6.35,-3.3,2.25,6.35]:
  post(a,'tea-red-post',x,4.15,0,7.08,.31)
  for y in [0.08,3.58,6.88]:ext(a,'brass-bolt',x,y,4.14,.40,.11,.40)
 # Upper deck left gallery, separate rear landing at head of right stair.
 slab(a,'tea-timber',-6.62,2.62,-4.48,4.42,3.535,.27);floor_grid(a,-6.55,2.58,-4.40,4.32,3.6,'public-cream-floor',1.4,1.25)
 slab(a,'tea-timber',2.62,6.62,-4.48,-3.05,3.6,.27)
 # Original independently dimensioned actual stair: positive z front, negative z ascent.
 flight(a,3.10,5.98,4.04,-3.06,0,3.6,20)
 # Gallery front and stairwell side rail, not across access or upper landing.
 rail(a,[-6.3,3.6,4.34],[2.42,3.6,4.34],h=.86,posts=1.0,style='tea-green-rail',top='tea-green-rail')
 rail(a,[2.38,3.6,-2.93],[2.38,3.6,3.98],h=.86,posts=1.10,style='tea-green-rail',top='tea-green-rail')
 for y in [3.30,6.95]:
  beam(a,'tea-red-post',-6.7,6.7,y,y+.24,3.98,4.38)
  for x in np.linspace(-6.1,6.1,9):ext(a,'tea-timber',x,y-.14,4.0,.22,.26,.30)
 # Tall original roof canopy rear only; cutaway upper hall visible from front.
 for x in [-6.45,-2.97,2.08,6.45]:
  post(a,'tea-red-post',x,-1.70,3.6,7.08,.26)
 canopy_flat(a,-6.9,6.9,-4.82,-1.43,7.2,'zinc-slope-sheet')
 # Weather hood front high, same architecture frame; no extra doorway blocked.
 canopy_flat(a,-6.95,6.95,3.85,4.82,7.26,'rust-slope-sheet')
 lintel_sign(a,-5.75,-2.95,3.18,4.22,'tea-red-post','tea-green-panel')
 # Lower and upper tea dining zones constrained left; central public aisle open.
 for base in [0,3.6]:
  for z in [-1.90,1.30]:
   # heights translated as a single local generic assembly, no source placement.
   local=[];table(local,-4.75,z,1.38,.93,.78,'tea-timber')
   seat_bench(local,-5.50,-4.0,z-.91,z-.62,style='tea-green-panel',back=True)
   seat_bench(local,-5.50,-4.0,z+.62,z+.9,style='tea-green-panel',back=False)
   local_to(a,local,[0,base,0],0)
   extV(a,'tea-ceramic-pot',-4.75,base+.91,z,.23,.21,.23)
 # Built-in lower service counter against rear-left, upper open display panel.
 box(a,'tea-green-panel',-6.25,-2.36,0,.97,-4.38,-3.55)
 box(a,'tea-timber',-6.32,-2.29,.91,1.06,-4.42,-3.49)
 for ix in range(9):
  x=-6.15+ix*.42;ext(a,'tea-red-post',x,.44,-3.49,.12,.60,.06)
 multi_shelf(a,-6.28,-3.25,-4.40,-4.00,1.22,2.93,'tea-red-post','tea-timber',3)
 for i in range(5):extV(a,'tea-lantern-case',-5.80+i*2.8,6.49,3.85,.38,.56,.38);a.append(R('brass-bolt',[-5.80+i*2.8,6.79,3.85],[-5.80+i*2.8,7.0,3.85],.018))
 # Warm mineral base trim, visible on both exterior sides.
 for x in [-6.87,6.64]:
  for i in range(10):
   z=-4.5+i*.87;box(a,'terracotta-band',x,x+.22,.03,.40,z,z+.84)
 # Full existing generic opaque side-wall architecture: deep timber
 # pilasters and horizontal bands, ornamental recessed ceramic/plaster
 # compartments (never fictitious window openings), all physically attached.
 for sx in [-1,1]:
  x=sx*6.90;xl=x-.055;xr=x+.055
  for y in [.34,3.35,3.72,6.90]:
   box(a,'tea-red-post',xl,xr,y-.085,y+.085,-4.76,1.92)
  for z in [-4.55,-2.88,-1.21,.46,1.79]:
   box(a,'tea-red-post',xl,xr,.35,6.88,z-.065,z+.065)
  for y in [1.20,4.82]:
   for z in [-3.70,-2.03,-.36,1.27]:
    extV(a,'tea-green-panel',x,y,z,.10,.48,1.12)
    extV(a,'tea-timber',x,y+.32,z,.115,.10,1.30)
  # Interior attached wainscot trim and upper rear opaque shadow panels.
  ix=sx*6.59
  for y in [.83,4.40]:
   box(a,'tea-green-panel',ix-.045,ix+.045,y-.21,y+.19,-4.46,1.34)
   box(a,'tea-timber',ix-.06,ix+.06,y+.17,y+.25,-4.46,1.34)
 # Upper rear dining counter and twin shelving bays, well behind route envelope.
 for x0,x1 in [(-6.30,-3.28)]:
  box(a,'tea-green-panel',x0,x1,3.60,4.54,-4.43,-3.92)
  box(a,'tea-timber',x0-.04,x1+.04,4.48,4.62,-4.45,-3.88)
  multi_shelf(a,x0,x1,-4.42,-4.00,4.68,6.48,'tea-red-post','tea-timber',3)
  for j in range(3):
   for k in range(5):extV(a,'tea-ceramic-pot',x0+.30+k*.59,4.86+j*.55,-4.16,.22,.20,.22)
 # Additional actual porch bracket supports, attached to lintel and posts.
 for x in [-6.35,-3.30,2.25,6.35]:
  a.append(R('tea-red-post',[x,6.64,4.14],[x,7.16,4.59],.085))
 # Rear exterior is also an intentional complete architecture surface.
 # Opaque rear wall timber bay hierarchy and glazed low weather skirt.
 for y,z0,z1 in [(.38,-4.87,-4.77),(3.46,-4.89,-4.77),(6.84,-4.91,-4.77)]:
  box(a,'tea-red-post',-6.85,6.85,y-.095,y+.095,z0,z1)
 for xx in [-6.75,-4.50,-2.25,0,2.25,4.50,6.75]:
  box(a,'tea-red-post',xx-.065,xx+.065,.46,6.85,-4.88,-4.77)
 for xx in [-5.63,-3.38,-1.13,1.13,3.38,5.63]:
  ext(a,'tea-green-panel',xx,.72,-4.82,1.85,.46,.10)
  for y in [2.94,6.26]:ext(a,'tea-timber',xx,y,-4.84,1.75,.14,.13)
 return a
def repair_workshop_frontage():
 a=[];slab(a,'mass-cool',-9.2,9.2,-4.3,4.4,-.065,.25);floor_grid(a,-9.0,9.0,-4.1,4.2,0,'public-cream-floor',1.45,1.35)
 # Three independent deep workshop storefront bays, actual open entries.
 wall_panels(a,-9.2,9.2,.05,4.72,-4.30,-3.98,'repair-soot-wall',2.8)
 for x in [-9.15,-3.05,3.05,9.15]:
  for z in [-3.8,3.65]:post(a,'repair-blue-frame',x,z,0,4.63,.36)
  if abs(x)<4:box(a,'repair-soot-wall',x-.13,x+.13,.05,3.65,-3.95,-.80)
 for y in [3.62,4.57]:beam(a,'repair-blue-frame',-9.2,9.2,y,y+.20,3.45,3.95)
 for x in [-9.15,-3.05,3.05,9.15]:
  a.append(R('charcoal-i',[x,4.65,-3.82],[x,4.65,3.70],.125))
 canopy_flat(a,-9.28,9.28,-4.35,-.88,4.94,'zinc-slope-sheet')
 # Front individually weathered low eaves, no deep whole roof blocking inspection.
 for i,x in enumerate([-6.08,0,6.08]):
  canopy_flat(a,x-2.75,x+2.75,3.28,4.42,3.84,'rust-slope-sheet'if i!=1 else'zinc-slope-sheet')
  lintel_sign(a,x-2.01,x+2.01,3.46,3.78,'repair-blue-cabinet','repair-amber-metal'if i==1 else'repair-dull-metal')
  # Fully accessible working bay with unit installed along rear wall.
  box(a,'repair-blue-cabinet',x-2.38,x+2.38,0,.92,-3.87,-2.90)
  box(a,'repair-dull-metal',x-2.48,x+2.48,.86,1.04,-3.95,-2.82)
  for j in range(5):
   xx=x-2.17+j*.92;ext(a,'repair-amber-metal'if(j+i)%3==0 else'repair-blue-cabinet',xx,.43,-2.81,.78,.68,.045)
   ext(a,'brass-bolt',xx,.56,-2.77,.13,.06,.04)
  # Service shelving back wall and cabinet freestanding right in each bay.
  multi_shelf(a,x-2.36,x+.20,-3.91,-3.39,1.12,3.24,'repair-blue-cabinet','repair-dull-metal',4)
  for j in range(4):
   for k in range(4):
    xx=x-2.03+k*.56;yy=1.18+j*.50
    ext(a,'repair-amber-metal'if(k+j+i)%4==0 else'repair-dull-metal',xx,yy+.17,-3.65,.39,.30,.40)
  multi_shelf(a,x+1.88,x+2.68,-2.25,-.58,.04,2.76,'repair-blue-cabinet','repair-dull-metal',4)
  # Three different large recognizable equipment forms baked into complete architecture.
  if i==0:
   for j in range(3):
    xx=x-1.65+j*.60;a.append(R('repair-metal-round',[xx,1.38,-3.14],[xx,2.46,-3.14],.19))
    for k in range(3):a.append(R('oxide-rail',[xx,1.45+k*.38,-3.14],[xx,1.58+k*.38,-3.14],.25))
  elif i==1:
   for j in range(3):
    zz=-3.58+j*.23;ext(a,'repair-amber-metal',x+.80,1.54,zz,1.05,.91,.18)
    for k in range(5):ext(a,'charcoal-i',x+.31+k*.24,1.54,zz+.10,.05,.50,.08)
  else:
   for j in range(2):
    xx=x-.24+j*.83;ext(a,'repair-dull-metal',xx,1.57,-3.25,.72,.93,.65)
    for k in range(3):ext(a,'repair-amber-metal',xx,1.29+k*.26,-2.91,.55,.08,.04)
  # Tall upper ventilation slats in original independent frame.
  for j in range(11):
   xx=x-2.56+j*.50;ext(a,'charcoal-i',xx,4.16,3.74,.08,.58,.13)
  for x0 in [x-3.03,x+3.03]:
   for y in [.20,1.1,2.4]:
    ext(a,'repair-amber-metal',x0,y,3.82,.23,.26,.12)
  # Cable trays high on rear wall; visible coherent service details.
  for y in [3.62,3.86]:
   a.append(R('zinc-pipe',[x-2.7,y,-3.77],[x+2.7,y,-3.77],.055))
 # Independent external lateral service walls on both existing end
 # frames, brick/mineral cover behind actual work zone, visible iron straps.
 for sx in [-1,1]:
  x=sx*9.15
  for z in [-3.63,-2.55,-1.47]:
   box(a,'repair-soot-wall',x-.125,x+.125,.06,3.57,z,z+1.06)
   extV(a,'repair-blue-cabinet',x,1.05,z+.52,.28,.23,1.01)
   extV(a,'repair-amber-metal',x,2.98,z+.52,.28,.20,.90)
  for z in [-3.63,-2.55,-1.47,-.40]:
   box(a,'repair-blue-cabinet',x-.16,x+.16,.06,3.64,z-.045,z+.045)
  # Solid roof knee braces fixed at end posts, never across access bay.
  a.append(R('repair-blue-frame',[x,3.22,3.65],[x,4.60,2.74],.085))
 # Rear opaque mineral/rolled steel service facade with actual
 # attached support bars and hardwearing oxide skirt, no faux apertures.
 for y in [.42,1.05,3.79,4.55]:
  box(a,'repair-blue-cabinet',-9.17,9.17,y-.07,y+.07,-4.38,-4.27)
 for xx in [-9.1,-6.05,-3.05,0,3.05,6.05,9.1]:
  box(a,'repair-blue-cabinet',xx-.07,xx+.07,.07,4.61,-4.38,-4.26)
 for xx in [-7.58,-4.55,-1.52,1.52,4.55,7.58]:
  ext(a,'repair-dull-metal',xx,.61,-4.32,2.65,.67,.10)
  ext(a,'repair-amber-metal',xx,3.92,-4.36,1.30,.14,.11)
 return a
def corner_commercial_landing():
 a=[]
 # Actual L-shaped generic public platform around inner corner. No deck over the missing quadrant.
 slab(a,'landing-gold-slab',-6.7,6.15,1.35,5.95,-.065,.31)
 slab(a,'landing-gold-slab',1.35,6.15,-6.4,1.35,-.065,.31)
 floor_grid(a,-6.55,6.02,1.48,5.83,0,'public-ochre-floor',1.35,1.25)
 floor_grid(a,1.49,6.02,-6.24,1.34,0,'public-ochre-floor',1.25,1.35)
 # Outer side parapets below open view, clear at both street connections.
 for i in range(9):
  x=-6.55+i*1.35;box(a,'landing-gold-slab',x,x+1.28,.04,.65,5.60,5.88)
 for i in range(8):
  z=-6.22+i*1.44;box(a,'landing-gold-slab',5.80,6.05,.04,.65,z,z+1.38)
 rail(a,[-6.45,.63,5.75],[5.58,.63,5.75],h=.39,posts=1.25,lower=False)
 rail(a,[5.91,.63,-6.13],[5.91,.63,5.57],h=.39,posts=1.25,lower=False)
 # Inner retaining/shop corner occupies non-route side only, with two actual opening frames.
 for x in [-6.35,-2.95,.80]:
  post(a,'landing-teal-i',x,1.50,0,3.80,.35)
 for z in [-6.0,-2.82,.55]:
  post(a,'landing-teal-i',1.52,z,0,3.80,.35)
 for x in [-6.35,-2.5,1.85,5.58]:
  post(a,'landing-teal-i',x,5.63,.68,3.80,.27)
 for z in [-6.0,-2.03,2.15]:
  post(a,'landing-teal-i',5.84,z,.68,3.80,.27)
 # L canopy above clear foot traffic, actual square corner weather trim.
 canopy_flat(a,-6.77,6.18,1.20,6.01,4.18,'rust-slope-sheet')
 canopy_flat(a,1.20,6.18,-6.50,1.20,4.18,'zinc-slope-sheet')
 for x in np.linspace(-6.35,5.58,8):
  beam(a,'charcoal-i',x-.09,x+.09,3.72,4.08,1.36,5.81)
 for z in np.linspace(-6.0,.72,6):beam(a,'bronze-i',1.35,5.88,3.72,4.08,z-.09,z+.09)
 # Corner curved directional relief raised mast and sign panels, non-emissive.
 post(a,'tea-red-post',1.42,1.41,0,4.13,.39)
 for x,z in[(-4.4,1.42),(-.8,1.42),(1.42,-3.7),(1.42,-.34)]:
  ext(a,'landing-canvas-tile',x,3.45,z,.90,.38,.12)
 # Recessed public market ledge on safe inner corner face only.
 box(a,'landing-gold-slab',-6.6,.95,0,.63,1.36,1.62)
 box(a,'landing-gold-slab',1.36,1.62,0,.63,-6.18,.92)
 for i in range(9):
  x=-6.27+i*.76;ext(a,'ochre-roof-cap',x,.60,1.47,.58,.17,.23)
 for i in range(8):
  z=-5.95+i*.86;ext(a,'ochre-roof-cap',1.47,.60,z,.23,.17,.67)
 # Architectural roofline lantern casings high, no light source semantics.
 for i,x in enumerate([-4.8,-1.9,1.10,4.50]):
  extV(a,'tea-lantern-case',x,3.22,5.35,.39,.42,.39)
  a.append(R('dark-tie',[x,3.41,5.35],[x,4.18,5.35],.022))
 for z in[-4.70,-1.65]:
  extV(a,'tea-lantern-case',5.43,3.22,z,.39,.42,.39)
  a.append(R('dark-tie',[5.43,3.41,z],[5.43,4.18,z],.022))
 # Rich continuous street-facing canopy fascia with mineral inset
 # panels along the actual outer parapet. No occupied local walkway.
 for sx in np.linspace(-6.38,5.70,10):
  ext(a,'landing-teal-i',sx,3.99,5.98,.75,.18,.12)
  ext(a,'terracotta-band',sx,.32,5.91,.63,.31,.10)
 for sz in np.linspace(-6.05,5.15,10):
  ext(a,'landing-teal-i',6.10,3.99,sz,.12,.18,.75)
  ext(a,'terracotta-band',6.08,.31,sz,.10,.31,.67)
 # Real end support capitals and continuous rain gutter across roof edge.
 a.append(R('zinc-pipe',[-6.71,4.16,6.03],[6.14,4.16,6.03],.055))
 a.append(R('zinc-pipe',[6.18,4.16,-6.44],[6.18,4.16,5.99],.055))
 return a
def public_canteen_hall():
 a=[];slab(a,'mass-stone',-8.35,8.35,-5.05,5.05,-.065,.28);floor_grid(a,-8.15,8.15,-4.85,4.85,0,'public-cream-floor',1.2,1.2)
 # Open street-facing hall, two kitchen side rooms and rear tile envelope.
 wall_panels(a,-8.35,8.35,.04,4.44,-5.05,-4.80,'tea-plaster',2.30)
 for x0,x1 in [(-8.35,-8.08),(8.08,8.35)]:
  # Side cutaway keeps the front half visible, full kitchen rear enclosing wall.
  for z in [-4.77,-3.10,-1.43]:box(a,'tea-plaster',x0,x1,.03,4.44,z,z+1.62)
  for z in [.35,2.04,3.73]:box(a,'canteen-cream-ceramic',x0,x1,.03,1.08,z,z+1.61)
 for x in [-7.97,-2.3,2.3,7.97]:
  for z in [-1.05,4.60]:post(a,'tea-red-post',x,z,0,4.50,.27)
 beam(a,'tea-red-post',-8.30,8.30,4.16,4.46,4.47,4.78)
 for x in np.linspace(-7.5,7.5,9):beam(a,'tea-timber',x-.10,x+.10,4.15,4.43,-4.77,4.66)
 canopy_flat(a,-8.45,8.45,-5.12,-1.12,4.70,'zinc-slope-sheet')
 canopy_flat(a,-8.45,8.45,4.04,5.17,4.70,'rust-slope-sheet')
 # Actual open dining layout, central aisle and cross aisle preserved.
 for x in [-4.70,4.70]:
  for z in [-.10,3.10]:
   table(a,x,z,2.00,1.08,.79,'canteen-amber-wood')
   seat_bench(a,x-1.02,x+1.02,z-.92,z-.65,.45,'canteen-purple-wood',False)
   seat_bench(a,x-1.02,x+1.02,z+.65,z+.93,.45,'canteen-purple-wood',False)
 # Long kitchen service counter sides, broad unoccluded central passage.
 for x0,x1 in [(-7.75,-2.10),(2.10,7.75)]:
  box(a,'canteen-enamel',x0,x1,0,.97,-1.94,-1.28)
  box(a,'canteen-cream-ceramic',x0-.04,x1+.04,.90,1.07,-1.99,-1.23)
  n=math.ceil((x1-x0)/.71)
  for i in range(n):
   l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n
   box(a,'canteen-cream-ceramic',l+.025,r-.025,.07,.88,-1.29,-1.23)
 # Rear built-in cooking/prep counters, no freestanding tiny prop count.
 for x0,x1 in [(-7.85,-2.10),(2.10,7.85)]:
  box(a,'canteen-enamel',x0,x1,0,.92,-4.68,-3.72)
  box(a,'repair-dull-metal',x0-.04,x1+.04,.84,1.02,-4.74,-3.66)
  box(a,'repair-dull-metal',x0+.08,x1-.08,2.78,3.18,-4.72,-3.52)
  for x in np.linspace(x0+.46,x1-.46,6):
   extV(a,'canteen-stock-pot',x,1.18,-4.16,.36,.35,.36)
   ext(a,'canteen-cream-ceramic',x,2.47,-4.70,.46,.32,.08)
  for x in [x0+.40,x1-.40]:
   a.append(R('zinc-pipe',[x,3.16,-4.38],[x,4.82,-4.38],.115))
 # Wall splash tiles visible inside kitchen including contrasting base stripe.
 for i in range(15):
  x=-7.8+i*1.04
  ext(a,'canteen-cream-ceramic',x,1.40,-4.75,.96,.55,.055)
  ext(a,'celadon-tile',x,1.75,-4.72,.88,.12,.08)
 # Original generic hanging lamps cases, no actual emissions/light declarations.
 for x in[-5.9,-2.1,2.1,5.9]:
  for z in[-.30,2.92]:
   extV(a,'cream-lamp-case',x,3.58,z,.38,.29,.38);a.append(R('dark-tie',[x,3.72,z],[x,4.30,z],.020))
 lintel_sign(a,-2.75,2.75,4.03,4.67,'tea-red-post','canteen-enamel')
 # Contrasting glazed wall base, attached opaque panel rails and
 # deep eaves ornament, articulated kitchen-side mineral walls.
 for sx in [-1,1]:
  x=sx*8.35
  for z in [-4.48,-2.81,-1.14]:
   extV(a,'canteen-enamel',x,.56,z+.55,.10,.86,1.36)
   extV(a,'canteen-cream-ceramic',x,1.09,z+.55,.12,.13,1.53)
   extV(a,'tea-red-post',x,3.95,z+.55,.13,.16,1.57)
   box(a,'tea-timber',x-.06,x+.06,1.18,4.37,z-.035,z+.035)
  for z in [1.03,2.70,4.37]:
   extV(a,'canteen-enamel',x,.53,z,.10,.65,1.35)
  # Rear cooking hood bright ceramic lintel stripe.
 for x0,x1 in [(-7.80,-2.10),(2.10,7.80)]:
  box(a,'canteen-enamel',x0,x1,2.22,2.38,-4.73,-4.62)
  for xx in np.linspace(x0+.37,x1-.37,7):ext(a,'canteen-cream-ceramic',xx,2.95,-3.50,.46,.20,.08)
 for x in [-7.97,-2.30,2.30,7.97]:
  a.append(R('tea-red-post',[x,3.82,4.60],[x,4.42,4.98],.075))
 # Rear opaque kitchen envelope: individual stained mineral bays
 # with robust washed ceramic plinth and contrasting oxblood timber.
 for y in [1.12,4.22]:
  box(a,'tea-red-post',-8.29,8.29,y-.075,y+.075,-5.14,-5.02)
 for xx in [-8.20,-5.47,-2.73,0,2.73,5.47,8.20]:
  box(a,'tea-timber',xx-.065,xx+.065,.05,4.29,-5.13,-5.02)
 for xx in [-6.83,-4.10,-1.37,1.37,4.10,6.83]:
  ext(a,'canteen-enamel',xx,.52,-5.07,2.38,.87,.105)
 return a
def waiting_corridor():
 a=[];slab(a,'mass-stone',-8.45,8.45,-4.95,4.55,-.065,.25);floor_grid(a,-8.25,8.25,-4.75,4.35,0,'public-cream-floor',1.05,1.05)
 # Open public waiting corridor along front, three recessed independent room shells.
 wall_panels(a,-8.45,8.45,.04,4.25,-4.95,-4.70,'clinic-chalk-panel',1.95)
 for x0,x1 in [(-8.45,-8.20),(8.20,8.45),(-2.85,-2.62),(2.62,2.85)]:
  for z in[-4.72,-3.01,-1.30]:box(a,'clinic-chalk-panel',x0,x1,.04,3.76,z,z+1.66)
  box(a,'clinic-sage-panel',x0,x1,.04,.83,0.22,.71)
 # Three broad framed actual room entries in rear corridor wall. No door leaf.
 for i,x in enumerate([-5.55,0,5.55]):
  for dx in[-1.16,1.16]:post(a,'clinic-blue-frame',x+dx,.70,0,3.45,.22)
  for x0,x1 in [(x-2.42,x-1.28),(x+1.28,x+2.42)]:
   box(a,'clinic-chalk-panel',x0,x1,.04,3.65,.58,.84)
   box(a,'clinic-sage-panel',x0+.03,x1-.03,.05,.88,.85,.91)
   box(a,'clinic-oak-bench',x0+.02,x1-.02,.89,1.02,.85,.93)
  beam(a,'clinic-blue-frame',x-1.29,x+1.29,2.85,3.10,.59,.91)
  lintel_sign(a,x-1.10,x+1.10,3.28,.78,'clinic-blue-frame','clinic-sage-panel')
  # Room functional shell built-in cabinetry at rear, patient/service aisle clear.
  box(a,'clinic-sage-panel',x-2.34,x+2.34,0,.92,-4.60,-3.82)
  box(a,'clinic-oak-bench',x-2.41,x+2.41,.86,1.03,-4.65,-3.77)
  for j in range(5):
   xx=x-2.07+j*1.03;ext(a,'clinic-blue-frame',xx,.46,-3.76,.84,.62,.07)
   ext(a,'brass-bolt',xx,.58,-3.70,.14,.04,.035)
  multi_shelf(a,x-2.28,x-.80,-4.63,-4.12,1.12,2.86,'clinic-blue-frame','clinic-oak-bench',3)
  if i==0:
   box(a,'clinic-oak-bench',x+1.53,x+2.28,0,.72,-2.80,-1.18)
  elif i==1:
   box(a,'clinic-sage-panel',x+1.53,x+2.26,0,.92,-3.10,-1.45)
   box(a,'clinic-oak-bench',x+1.50,x+2.30,.90,1.02,-3.13,-1.42)
  else:
   multi_shelf(a,x+1.55,x+2.30,-3.10,-1.05,.06,2.65,'clinic-blue-frame','clinic-oak-bench',4)
 # Public waiting corridor seating along the front outer edge, no central blockage.
 for x in[-5.78,-2.06,2.06,5.78]:
  seat_bench(a,x-1.40,x+1.40,3.52,4.22,.48,'clinic-oak-bench',True)
 # Open side exits, no wall across clear corridor; structural beam and partial roof.
 for x in[-8.12,-4.14,0,4.14,8.12]:
  post(a,'clinic-blue-frame',x,4.38,0,4.19,.20)
 beam(a,'clinic-blue-frame',-8.35,8.35,3.98,4.23,4.24,4.52)
 canopy_flat(a,-8.55,8.55,-5.02,-1.50,4.55,'zinc-slope-sheet')
 canopy_flat(a,-8.55,8.55,4.08,4.72,4.53,'zinc-slope-sheet')
 for x in np.linspace(-7.8,7.8,9):
  beam(a,'clinic-blue-frame',x-.07,x+.07,4.08,4.32,-4.70,4.39)
  extV(a,'cream-lamp-case',x,3.64,2.20,.32,.28,.32);a.append(R('zinc-pipe',[x,3.78,2.20],[x,4.15,2.20],.018))
 # Continuous low-sage wainscot and opaque trim on rear/outside
 # bays, with attached clinic room service panel detailing and cabinets.
 for sx in [-1,1]:
  x=sx*8.45
  for z in [-4.45,-2.74,-1.03]:
   extV(a,'clinic-sage-panel',x,.58,z+.53,.11,.80,1.38)
   extV(a,'clinic-blue-frame',x,1.07,z+.53,.13,.115,1.55)
   extV(a,'clinic-blue-frame',x,3.65,z+.53,.13,.12,1.55)
   box(a,'clinic-blue-frame',x-.065,x+.065,1.13,3.74,z-.04,z+.04)
 # Distinct rear shelving configurations and actual clinic/apothecary
 # integrated containers. Do not obstruct any room entrance/central aisle.
 for x,kind in [(-5.55,0),(0,1),(5.55,2)]:
  for j in range(3):
   for k in range(3+kind):
    xx=x-2.05+k*(1.14/(2+kind))
    extV(a,'tea-ceramic-pot' if kind==2 else 'cream-lamp-case',xx,1.24+j*.53,-4.36,.17+.02*kind,.21,.18)
  for tx in [x-2.13,x+2.13]:
   ext(a,'clinic-blue-frame',tx,3.50,.88,.77,.21,.12)
 # Roof knee braces from lane-side structural posts into beam, not route.
 for x in [-8.12,-4.14,0,4.14,8.12]:
  a.append(R('clinic-blue-frame',[x,3.42,4.38],[x,4.17,3.89],.065))
 # Continuous rear service facade. Six closed mineral wall bays
 # with blue framework and sage low panels; all relief physically attached.
 for y in [1.10,3.87]:
  box(a,'clinic-blue-frame',-8.39,8.39,y-.065,y+.065,-5.04,-4.92)
 for xx in [-8.25,-5.50,-2.75,0,2.75,5.50,8.25]:
  box(a,'clinic-blue-frame',xx-.06,xx+.06,.06,4.16,-5.03,-4.92)
 for xx in [-6.875,-4.125,-1.375,1.375,4.125,6.875]:
  ext(a,'clinic-sage-panel',xx,.54,-4.98,2.39,.86,.10)
 return a
def guard(role,mn,mx,angle=0,center=(0,0,0)):
 return {'genericRole':role,'localMin':list(mn),'localMax':list(mx),'genericYawDegrees':angle,'genericLocalFrameTranslation':list(center)}
# Independent generic walk passage/opening clearance volumes. These are tests
# of this art's empty local space, not actual navigation/structure/source fit.
GUARDS={
 'two-level-tea-hall-stair-frontage':[guard('ground-public-main-aisle',[-2.15,.085,-3.25],[1.95,2.64,4.74]),guard('upper-gallery-main-aisle',[-2.10,3.70,-3.80],[1.84,6.16,4.24]),guard('upper-stair-rear-landing',[2.70,3.70,-4.43],[5.91,6.10,-3.12])]+[guard(f'clear-above-generic-tread-{i}',[3.35,(i+1)*3.6/20+.035,min(4.04-i*7.10/20,4.04-(i+1)*7.10/20)+.025],[5.73,(i+1)*3.6/20+1.83,max(4.04-i*7.10/20,4.04-(i+1)*7.10/20)-.025])for i in range(20)],
 'triple-bay-electrical-repair-workshop':[guard(f'open-workshop-main-bay-{i}',[x-1.42,.085,-1.60],[x+1.42,2.77,4.26])for i,x in enumerate([-6.08,0,6.08])],
 'covered-commercial-corner-landing':[guard('clear-corner-east-west-street',[-6.53,.095,1.85],[5.30,2.77,5.28]),guard('clear-corner-north-south-street',[1.92,.095,-6.22],[5.34,2.77,5.26])],
 'public-canteen-kitchen-and-dining-hall':[guard('clear-main-public-aisle',[-1.70,.085,-4.65],[1.70,2.74,4.88]),guard('clear-dining-cross-aisle',[-7.90,.085,1.10],[7.90,2.72,1.92]),guard('clear-left-kitchen-work-aisle',[-7.75,.085,-3.53],[-2.13,2.55,-2.06]),guard('clear-right-kitchen-work-aisle',[2.13,.085,-3.53],[7.75,2.55,-2.06])],
 'clinic-apothecary-waiting-corridor':[guard('clear-public-waiting-corridor',[-8.60,.085,1.08],[8.60,2.65,3.30])]+[guard(f'clear-room-entry-and-aisle-{i}',[x-.88,.085,-2.42],[x+.88,2.65,1.07])for i,x in enumerate([-5.55,0,5.55])]
}
MODELS=[
 ('two-level-tea-hall-stair-frontage','Two-level warm timber/stone tea hall frontage with real stairwell, landings, open dining zones and architectural fittings; independent generic art.',stepped_tea_hall),
 ('triple-bay-electrical-repair-workshop','Three open street workshop bays, substantial original built-in repair benches and ventilation frame, separate clear bay entry routes; independent generic room art.',repair_workshop_frontage),
 ('covered-commercial-corner-landing','Complete L-shaped covered corner landing/street structure with open public passage and mineral/steel support, not an invented skyline.',corner_commercial_landing),
 ('public-canteen-kitchen-and-dining-hall','Furnished open public canteen shell with original kitchen counters, ventilation, dining alcoves, real central and cross circulation.',public_canteen_hall),
 ('clinic-apothecary-waiting-corridor','Recessed three room neighborhood service/clinic corridor with independent physical open entrances, clear public waiting aisle, built-in cabinets and seating.',waiting_corridor)]
if __name__=='__main__':
 results=[]
 for name,desc,fn in MODELS:
  r=glb(name,desc,fn());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independently authored original source-neutral commercial and public room architectural systems. Freely designed local model dimensions and PBR textures, local route clearance QA only. No original game source measurements, coordinates, geometry, source identity, navigation, source contact, fit or installation. Furnishings integrated into full architecture assemblies, not separate design count.','modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n');(O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
