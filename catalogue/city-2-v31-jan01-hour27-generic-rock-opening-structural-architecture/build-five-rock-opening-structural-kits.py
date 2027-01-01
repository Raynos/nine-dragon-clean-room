"""Original standalone rock-home exterior structural art systems; freely designed generic local dimensions.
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
GUARDS={
 'tiered-mineral-rock-opening-bank':[
  {'role':'through-opening','min':[-1.5,2.55,-3.0],'max':[1.5,5.10,4.0]},
  {'role':'original-fixture-clear-volume-placeholder','min':[-2.24,1.9,.03],'max':[2.24,5.72,4.0]}],
 'side-anchored-rock-opening-service-ledge':[
  {'role':'through-opening','min':[-1.52,2.25,-3.0],'max':[1.52,4.85,4.3]},
  {'role':'source-window-fixture-placeholder','min':[-2.22,1.62,.04],'max':[2.22,5.45,4.30]},
  {'role':'already-existing-route-must-remain-clear','min':[-1.12,.20,-.03],'max':[1.12,2.20,4.3]}],
 'cut-face-terrace-bearing-rock-relief':[
  {'role':'through-opening','min':[-1.58,2.15,-3.2],'max':[1.58,5.16,4.2]},
  {'role':'source-frame-fixture-clearance-placeholder','min':[-2.32,1.50,.045],'max':[2.32,5.82,4.2]}],
 'tall-paired-rock-home-retaining-frame':[
  {'role':'continuous-reserved-existing-opening-band','min':[-1.83,2.10,-3.2],'max':[1.83,8.60,4.5]},
  {'role':'source-existing-fixtures-along-band-placeholder','min':[-2.56,1.45,.04],'max':[2.56,9.30,4.5]}],
 'rock-home-entry-rain-canopy-drain-frame':[
  {'role':'through-existing-door-opening','min':[-1.08,.05,-3.0],'max':[1.08,2.82,4.5]},
  {'role':'existing-lamp-fixture-and-approach-placeholder','min':[-1.92,.03,.025],'max':[1.92,3.54,4.5]},
  {'role':'existing-route-clearance-not-new-floor','min':[-1.24,.03,-.10],'max':[1.24,2.85,4.5]}]
}

def tiered_mineral_opening_bank():
 a=[]
 pal=['warm-sandstone-a','mica-slate-a','ochre-mineral-a','lime-face-b','dark-shale-b','warm-sandstone-b']
 # Full opaque base mass, safely below isolated window aperture. Every
 # layered segment above fixture level stays at the rear of reserved volume.
 solid_panel(a,-6.25,6.25,-.12,1.78,-1.75,.09,pal,2)
 solid_panel(a,-6.06,6.06,1.81,2.51,-1.72,-.30,pal,1)
 for x0,x1,j in [(-6.16,-1.54,0),(1.54,6.12,1)]:
  solid_panel(a,x0,x1,2.55,5.17,-1.74,-.32,pal[j:]+pal[:j],3)
 solid_panel(a,-6.06,6.06,5.14,5.74,-1.74,-.30,pal,1)
 solid_panel(a,-6.22,6.22,5.80,7.68,-1.76,-.03,pal[2:]+pal[:2],2)
 solid_panel(a,-5.73,5.73,7.69,9.10,-1.69,.08,pal[::-1],2)
 # Large stratified step and dry-stone embankment returns at flanks.
 for s in [-1,1]:
  for row in range(4):
   y0=.12+1.84*row;Y=y0+1.64
   x0,x1=sorted((s*(2.34+.21*row),s*(6.36-.12*row)))
   block3(a,pal[(row+3)%len(pal)],x0,x1,y0,Y,-1.07,1.04-.16*row)
   relief_courses(a,x0,x1,Y-.15,-.3,1.11-.13*row,'hewn-chalk-lintel',n=3,h=.24)
   if row%2==0:moss_patch(a,x0+.22,x1-.22,Y-.27,Y+.035,.04,1.05-.12*row,seed=row+3)
  x=s*3.10;stone_pilaster(a,x,.06,6.95,-.07,.78,.68)
  for x2 in [s*5.12,s*5.84]:
   stone_pilaster(a,x2,.01,4.73,-.24,.68,.52)
 # Conservative rear-only aperture jambs/sill/lintel. No pane, door, rail,
 # original fixture, lamp, new emitter, or opaque backboard in aperture.
 block3(a,'hewn-repaired-lintel',-2.06,-1.54,2.44,5.18,-1.65,-.13)
 block3(a,'hewn-repaired-lintel',1.54,2.06,2.44,5.18,-1.65,-.13)
 broad_lintel(a,-2.06,2.06,2.28,2.50,-1.65,-.16,'hewn-chalk-lintel',3)
 broad_lintel(a,-2.06,2.06,5.14,5.38,-1.65,-.14,'hewn-chalk-lintel',3)
 broad_lintel(a,-6.35,6.35,5.79,6.08,-.52,.48,'hewn-chalk-lintel',n=7)
 broad_lintel(a,-6.29,6.29,7.32,7.64,-.5,.58,'hewn-repaired-lintel',n=8)
 broad_lintel(a,-5.89,5.89,8.98,9.25,-1.71,.46,'hewn-chalk-lintel',n=6)
 moss_patch(a,-5.75,-2.43,8.72,9.14,-.09,.52,3);moss_patch(a,2.35,5.75,8.69,9.14,-.07,.52,4)
 return a

def side_anchored_rock_opening_ledge():
 a=[];pal=['mica-slate-a','lime-face-a','dark-shale-a','warm-sandstone-b','mica-slate-b']
 # Existing route is a conditional semantic placeholder, NOT a new floor.
 # Central route segment stays completely open from rear rock seat to front.
 solid_panel(a,-6.46,6.46,-.24,2.19,-1.84,-.45,pal,3)
 solid_panel(a,-6.36,-1.56,2.25,4.92,-1.79,-.34,pal,2)
 solid_panel(a,1.56,6.36,2.25,4.92,-1.79,-.34,pal[::-1],2)
 solid_panel(a,-6.21,6.21,4.92,7.45,-1.76,-.27,pal,3)
 for s in [-1,1]:
  x0,x1=sorted((s*2.32,s*6.60))
  # Large ledge sides are independently closed, not a central crossing.
  block3(a,'hewn-repaired-lintel',x0,x1,.60,.87,-.97,2.55)
  block3(a,'lime-face-b',x0+.12,x1-.12,.87,1.05,-.89,2.45)
  for k in range(3):
   xx=x0+.34+(x1-x0-.67)*k/2
   console_z(a,xx,.21,.7,.52,.94,2.25,'mineral-deep-console')
   a.append(R('russet-rolled-beam',[xx,-.13,.20],[xx,.64,2.24],.14))
   stone_pilaster(a,xx,.00,5.73,-.27,.51,.40)
  for z in [2.44,-.5]:
   rail(a,[x0+.18,1.07,z],[x1-.18,1.07,z],h=1.03,posts=1.12,style='teal-rolled-beam',top='brass-handrail')
  # Outer tall laced gallery support, fully outside complete fixture prism.
  Z=1.12
  for x in [x0+.16,x1-.16]:
   a.append(R('teal-rolled-beam',[x,1.06,Z],[x,5.93,Z],.13))
   a.append(R('russet-rolled-beam',[x,5.12,-.29],[x,5.92,Z],.095))
  a.append(R('teal-rolled-beam',[x0+.12,5.93,Z],[x1-.12,5.93,Z],.13))
  a.append(R('russet-rolled-beam',[x0+.20,3.98,Z],[x1-.20,5.84,Z],.07))
  a.append(R('russet-rolled-beam',[x1-.20,3.98,Z],[x0+.20,5.84,Z],.07))
  for i in range(4):
   y=2.0+i*.91
   block3(a,'ochre-ceramic-course',x0+.24,x1-.24,y,y+.10,-.14,.12)
  moss_patch(a,x0+.15,x1-.15,5.68,5.99,.02,.47,seed=5+s)
 # Rear-only lintels/jambs preserve opening and original fixture clearance.
 block3(a,'hewn-repaired-lintel',-2.10,-1.56,2.17,4.93,-1.70,-.12)
 block3(a,'hewn-repaired-lintel',1.56,2.10,2.17,4.93,-1.70,-.12)
 broad_lintel(a,-2.1,2.1,2.10,2.21,-1.67,-.15,'hewn-chalk-lintel',3)
 broad_lintel(a,-2.11,2.11,4.89,5.13,-1.67,-.12,'hewn-chalk-lintel',3)
 broad_lintel(a,-6.58,6.58,5.65,6.04,-.6,.78,'hewn-repaired-lintel',n=8)
 broad_lintel(a,-6.28,6.28,7.33,7.65,-.87,.36,'hewn-chalk-lintel',n=7)
 return a

def cut_face_terrace_bearing():
 a=[];pal=['dark-shale-a','ochre-mineral-b','mica-slate-b','warm-sandstone-a','dark-shale-b','lime-face-a']
 # Single existing-home opening clearance, surrounding inclined dark stone.
 solid_panel(a,-7.19,7.17,-.32,2.11,-2.32,-.35,pal,2)
 for x0,x1,j in [(-7.11,-1.62,0),(1.62,7.11,2)]:
  solid_panel(a,x0,x1,2.16,5.19,-2.31,-.32,pal[j:]+pal[:j],3)
 solid_panel(a,-7.03,7.03,5.20,5.83,-2.28,-.34,pal,1)
 # Actual large original generic bearing stratum above the opening,
 # supported by stone mass and consoles at the two flanks.
 for i,(x0,x1,y0,y1,zend) in enumerate([(-7.24,7.22,5.86,6.98,1.13),(-6.79,6.79,7.0,8.55,.85),(-6.20,6.18,8.58,10.05,.52)]):
  solid_panel(a,x0,x1,y0,y1,-2.3,zend,pal[i:]+pal[:i],2)
  broad_lintel(a,x0,x1,y1-.20,y1+.10,-1.69,zend+.16,'hewn-chalk-lintel',n=8)
 # Cut-face angled buttress blocks, heavy horizontal layered ribs and
 # rough mineral brows. No actual roof platform/room is fabricated.
 for s in [-1,1]:
  x0,x1=sorted((s*2.41,s*7.35))
  for k in range(3):
   y0=.20+k*1.74;Y=y0+1.56
   xx0,xx1=sorted((s*(2.47+.22*k),s*(7.39-.15*k)))
   block3(a,pal[(k+2)%len(pal)],xx0,xx1,y0,Y,-1.32,1.04+.25*k)
   broad_lintel(a,xx0,xx1,Y-.11,Y+.10,-.42,1.10+.24*k,'hewn-repaired-lintel',n=3)
  for x in [s*3.30,s*5.35,s*6.55]:
   console_z(a,x,4.81,.55,.66,2.11,2.25,'mineral-deep-console-light')
   a.append(R('russet-rolled-beam',[x,3.85,-.17],[x,5.79,1.65],.12))
   stone_pilaster(a,x,.10,5.54,-.42,.75,.73)
  for k in range(3):
   y=1.63+1.44*k
   moss_patch(a,x0+.15,x1-.15,y-.21,y+.04,.0,1.25,seed=k+11)
  # Strong dark shaded return near the protected void, with broad flanks
  # outside existing fixture safe margin.
  block3(a,'dark-shale-a',s*2.43 if s>0 else s*3.31,s*3.31 if s>0 else s*2.43,1.35,5.78,-1.08,.73)
 broad_lintel(a,-7.41,7.41,5.86,6.24,-1.04,2.17,'hewn-chalk-lintel',n=10)
 broad_lintel(a,-6.82,6.82,7.29,7.60,-1.03,1.35,'hewn-repaired-lintel',n=9)
 broad_lintel(a,-6.22,6.22,9.95,10.23,-2.27,.96,'hewn-chalk-lintel',n=7)
 # Rear-only aperture clear strip.
 block3(a,'hewn-repaired-lintel',-2.10,-1.62,2.12,5.20,-2.12,-.12);block3(a,'hewn-repaired-lintel',1.62,2.10,2.12,5.20,-2.12,-.12)
 broad_lintel(a,-2.13,2.13,1.94,2.10,-2.09,-.14,'hewn-chalk-lintel',4)
 broad_lintel(a,-2.13,2.13,5.20,5.41,-2.09,-.11,'hewn-repaired-lintel',4)
 return a

def tall_paired_retaining_frame():
 a=[];pal=['ochre-mineral-a','mica-slate-a','lime-face-a','dark-shale-b','warm-sandstone-b']
 # one uninterrupted central vertical source-fit reservation, no fabricated
 # door positions or artificial panes on multiple storeys.
 solid_panel(a,-5.62,5.62,-.2,2.06,-1.91,-.33,pal,2)
 for i,(x0,x1) in enumerate([(-5.68,-1.87),(1.87,5.68)]):
  solid_panel(a,x0,x1,2.10,8.59,-1.88,-.34,pal[i:]+pal[:i],5)
 solid_panel(a,-5.61,5.61,8.63,9.31,-1.84,-.33,pal,1)
 solid_panel(a,-5.53,5.53,9.34,11.38,-1.87,.35,pal[::-1],2)
 # Two deep battered monumental outer piers and layered fluting.
 for s in [-1,1]:
  cx=s*3.45
  block3(a,'battered-stone-ochre',cx-.75,cx+.75,.03,9.62,-.55,1.29)
  block3(a,'lime-face-a',cx-.62,cx+.62,.24,9.46,.25,1.51)
  for u in [-.43,0,.43]:
   xx=cx+u;block3(a,'hewn-repaired-lintel',xx-.13,xx+.13,.65,9.01,1.35,1.67)
  for y in [.40,2.05,3.86,5.62,7.39,9.12]:
   block3(a,'hewn-chalk-lintel',cx-.86,cx+.86,y,y+.27,-.24,1.84)
  # Outer apron is visibly separate and not an invented floor/window.
  x0,x1=sorted((s*4.36,s*5.82))
  for k in range(5):
   y0=.13+k*1.80;Y=y0+1.61
   block3(a,pal[k%len(pal)],x0,x1,y0,Y,-.7,1.05-.04*k)
   broad_lintel(a,x0,x1,Y-.10,Y+.12,-.42,1.17-.04*k,'hewn-repaired-lintel',3)
  for xx in [s*3.02,s*4.07]:
   x=xx
   for y in [1.98,5.48,9.02]:
    console_z(a,x,y,.40,.49,.71,1.41,'mineral-deep-console-light')
  moss_patch(a,x0,x1,9.03,9.34,.14,1.28,seed=3)
 # Lintel and bottom plinth sit safely outside uninterrupted fill band.
 broad_lintel(a,-5.72,5.72,9.34,9.75,-1.20,1.12,'hewn-chalk-lintel',8)
 broad_lintel(a,-5.63,5.63,10.96,11.39,-1.34,1.11,'hewn-repaired-lintel',8)
 broad_lintel(a,-5.69,5.69,.14,.46,-1.41,.56,'hewn-repaired-lintel',8)
 broad_lintel(a,-2.27,2.27,1.81,2.07,-1.83,-.13,'hewn-chalk-lintel',4)
 broad_lintel(a,-2.27,2.27,8.63,8.85,-1.83,-.13,'hewn-chalk-lintel',4)
 block3(a,'hewn-repaired-lintel',-2.22,-1.87,2.08,8.62,-1.82,-.10);block3(a,'hewn-repaired-lintel',1.87,2.22,2.08,8.62,-1.82,-.10)
 return a

def entry_canopy_drain_frame():
 a=[];pal=['warm-sandstone-b','mica-slate-b','ochre-mineral-b','lime-face-a','dark-shale-a']
 # Ground-level actual source door and entire fixture/approach envelope
 # remains EMPTY; no new generic landing, floor, door or ladder in central
 # approach; generic bearing pieces are flanks only.
 for x0,x1,j in [(-4.61,-1.28,0),(1.28,4.61,2)]:
  solid_panel(a,x0,x1,-.16,3.58,-1.85,-.32,pal[j:]+pal[:j],3)
 solid_panel(a,-4.55,4.55,2.86,3.57,-1.82,-.33,pal,1)
 solid_panel(a,-4.54,4.53,3.60,5.88,-1.81,.31,pal[::-1],3)
 # Outer repaired stone seats and deep structural bearing columns.
 for s in [-1,1]:
  x0,x1=sorted((s*2.00,s*4.75))
  for k in range(3):
   y0=.05+k*1.14;Y=y0+1.04;xx0,xx1=sorted((s*(2.03+.11*k),s*(4.76-.14*k)))
   block3(a,pal[(k+1)%len(pal)],xx0,xx1,y0,Y,-1.08,.98-.16*k)
   broad_lintel(a,xx0,xx1,Y-.12,Y+.08,-.41,1.04-.12*k,'hewn-chalk-lintel',n=3)
  xx=s*2.52;stone_pilaster(a,xx,.02,3.65,-.48,1.04,.78)
  for x in [s*3.65,s*4.25]:stone_pilaster(a,x,.05,3.62,-.15,.68,.37)
  for x in [s*2.45,s*3.71]:
   console_z(a,x,3.15,.82,.42,.83,2.02,'mineral-deep-console-light')
   a.append(R('russet-rolled-beam',[x,2.85,-.03],[x,3.82,2.03],.095))
   a.append(R('teal-rolled-beam',[x,3.78,-.2],[x,3.58,2.71],.12))
  # Flanking rainwater pipes/gutters only outside original fixture clearance;
  # current source pipe/lamp positions must be independently fitted.
  x=s*3.01;z=1.16
  a.append(R('zinc-pipe',[x,.24,z],[x,3.77,z],.082))
  a.append(R('zinc-pipe',[x,3.72,z],[x,3.62,2.75],.082))
  for y in [.65,1.62,2.59,3.45]:
   a.append(('rusted-pipe-collar',box_matrix([x-.095,y-.08,z-.095],[x+.095,y+.08,z+.095])))
  moss_patch(a,x0+.12,x1-.12,3.37,3.60,.05,.77,seed=8+s)
 # High rain canopy with proper actual slope, metal ribs and outward
 # eave entirely above the existing door-side fixture/approach guard.
 slope_roof(a,-4.18,4.18,-.30,2.72,4.45,3.83,'oxide-ribbed-roof')
 a.append(R('teal-rolled-beam',[-4.3,3.72,2.69],[4.3,3.72,2.69],.105))
 a.append(R('zinc-rain-channel',[-4.27,3.81,2.80],[4.27,3.81,2.80],.16))
 for x in np.linspace(-4.05,4.05,9):
  a.append(R('russet-rolled-beam',[x,4.32,-.22],[x,3.74,2.70],.081))
 broad_lintel(a,-4.65,4.65,3.59,3.91,-.64,.78,'hewn-repaired-lintel',7)
 broad_lintel(a,-4.65,4.65,5.69,5.99,-1.53,.75,'hewn-chalk-lintel',7)
 # Frame jambs and top rear only so the physical existing door, lamp and
 # current passage survive untouched. Deliberately no sill/landing.
 block3(a,'hewn-repaired-lintel',-1.62,-1.28,.04,2.83,-1.72,-.12)
 block3(a,'hewn-repaired-lintel',1.28,1.62,.04,2.83,-1.72,-.12)
 broad_lintel(a,-1.62,1.62,2.85,3.10,-1.72,-.12,'hewn-chalk-lintel',4)
 return a

MODELS=[
 ('tiered-mineral-rock-opening-bank','Broad stratified mineral retaining opening bank with actual deeply irregular layered rock, carved stone support returns and an empty physical opening/fixture envelope. Generic source-fit requirement, no windows/doors/fixtures or stock geometry.',tiered_mineral_opening_bank),
 ('side-anchored-rock-opening-service-ledge','Large heavy side-anchored mineral service ledge art frame with bracket-supported flanks, layered relief and laced gallery support; central pre-existing route/physical opening and fixture clearances remain empty. Existing route only, not a new landing.',side_anchored_rock_opening_ledge),
 ('cut-face-terrace-bearing-rock-relief','Irregular dark broad cut-face stratum, elevated original generic terrace bearing lintels and masonry consoles, entirely empty existing opening reservation. No source roof or landing added.',cut_face_terrace_bearing),
 ('tall-paired-rock-home-retaining-frame','Tall mineral flanking paired structural piers with real fluted relief, heavy layered lintels and one uninterrupted broad open source-fit reservation for actual physical existing aperture authority. No invented multiple windows or rooms.',tall_paired_retaining_frame),
 ('rock-home-entry-rain-canopy-drain-frame','Large generic weathered stone entrance canopy support with real sloping ribbed rain sheet, side drainage and empty original-door/fixture/approach envelopes. No new door, lamp, sill or unsupported platform.',entry_canopy_drain_frame)
]
if __name__=='__main__':
 import sys
 selected=sys.argv[1:];results=[]
 for name,desc,fn in MODELS:
  if selected and name not in selected:continue
  r=glb(name,desc,fn());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 if len(results)==len(MODELS):
  manifest={'scope':'Five independently authored source-neutral structural art kits, each with generic independently dimensioned empty opening/fixture/approach envelopes. No original source geometry, source positions or source IDs; no actual original opening created, no stock suppression, geometry install, route/collision/near/emission/physics change. Adapt ONLY to an independently proven pre-existing physical opening and fixture/route authority.', 'modelCount':5,'actualTotalModelBytes':sum(q['bytes']for q in results),'actualTotalInstanceTriangles':sum(q['actualInstanceTriangleCount']for q in results),'models':results}
  (O/'generic-model-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
  (O/'sha256.txt').write_text('\n'.join(q['sha256']+'  models/'+q['model']for q in results)+'\n')
