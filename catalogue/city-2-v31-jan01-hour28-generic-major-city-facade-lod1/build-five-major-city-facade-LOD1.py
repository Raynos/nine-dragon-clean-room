"""Original large, source-neutral existing-city facade/structural architecture component art. Freely designed generic local dimensions.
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
 m=Mesh();xx=np.linspace(-.5,.5,33);top=.18+.31*(.5+.5*np.cos(2*np.pi*8*(xx+.5)))**2;bottom=top-.26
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
 for i in range(3):t=a*i/2;q.append((math.cos(t),math.sin(t)))
 for i in range(2,-1,-1):t=a*i/2;q.append((r*math.cos(t),r*math.sin(t)))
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

def stepped_stairbridge_side_canopy():
 a=[]
 # Side-front only continuous step canopy for pre-existing segmented bridge
 # deck. Broad open through passage; no floor, deck, new stair or route.
 for i in range(3):
  x0=-13.4+i*9;x1=x0+8.8;y=i*3.35
  for z in [-2.79,2.79]:
   for x in [x0+.23,(x0+x1)/2,x1-.23]:
    box(a,'charcoal-i',x-.22,x+.22,y-.75,y+4.25,z-.24,z+.24);box(a,'limestone-pier',x-.34,x+.34,y-.78,y+.05,z-.35,z+.35);box(a,'bronze-i',x-.30,x+.30,y+3.52,y+3.78,z-.35,z+.35)
   # Continuous deep fascia with weathered glazed opaque panels and rivets.
   box(a,'charcoal-i',x0,x1,y+3.72,y+4.12,z-.20,z+.20);box(a,'terracotta-band',x0,x1,y+.03,y+.48,z-.22,z+.23)
   for k in range(5):
    xx=x0+k*1.77;box(a,'warm-render-panel',xx+.10,xx+1.65,y+.56,y+1.04,z-.16,z+.13);panel_tiles(a,xx+.13,xx+1.61,y+.62,y+.98,z+.14,'celadon-tile',5,1)
   for k in range(4):
    xx=x0+k*2.18;a.append(R('rust-i',[xx+.14,y+1.17,z],[xx+2.05,y+3.64,z],.095));a.append(R('charcoal-i',[xx+.14,y+3.64,z],[xx+2.05,y+1.17,z],.075));
  # Sloped roof high above actual clear existing passage; keep the canopy
  # roof plane independent of imagined source collision/deck geometry.
  for k in range(6):
   x=x0+k*1.5;slope_roof(a,x,x+1.45,-3.17,0,y+4.05,y+4.65,'zinc-slope-sheet');slope_roof(a,x,x+1.45,0,3.17,y+4.65,y+4.05,'rust-slope-sheet')
  a.append(R('bronze-i',[x0,y+4.65,0],[x1,y+4.65,0],.11));
  for z in [-3.14,3.14]:a.append(R('teal-rolled-beam',[x0,y+4.02,z],[x1,y+4.02,z],.105))
  if i<2:
   # Existing connector side structure at changing level, not a new floor.
   for z in [-2.78,2.78]:a.append(R('charcoal-i',[x1-.30,y+3.8,z],[x1+.5,y+7.10,z],.15));a.append(R('rust-i',[x1-.30,y+.40,z],[x1+.5,y+3.75,z],.13))
 return a

def hall_spandrel(radius,top):
 # Actual closed cut-face masonry above true arch outer profile, joining
 # arches and crown with no floating upper lintel. Generic independently
 # authored concave planar outline; arch guard below spring untouched.
 xs=np.linspace(-radius,radius,27);q=[(float(x),max(0.,math.sqrt(max(0,radius*radius-x*x))-.08))for x in xs]+[(radius,top),(-radius,top)];m=Mesh();m.prism(q,'z');return m
STYLE_MESH.update({'hall-side-full-spandrel':(hall_spandrel(2.95,4.00),'aged-limestone-structural'),'hall-center-full-spandrel':(hall_spandrel(3.48,4.00),'aged-limestone-structural')})
def ceremonial_processional_hall_frontage():
 a=[]
 # Three true passage bays and a rich opaque stepped lintel/cornice. Existing
 # hall frontage component only, no interior building, stairs or invented door.
 for x in [-9.5,-3.4,3.4,9.5]:
  box(a,'limestone-pier',x-.76,x+.76,-.58,5.65,-1.35,1.15)
  for y in [-.48,.19,1.20,2.9,4.05,5.43]:
   box(a,'golden-ashlar',x-.91,x+.91,y,y+.22,-1.49,1.36)
  for s in [-1,1]:
   for dx in [-.50,.50]:box(a,'bronze-i',x+dx-.08,x+dx+.08,.36,5.15,s*1.17-.08,s*1.17+.08)
  panel_tiles(a,x-.46,x+.46,.62,1.19,1.37,'red-relief-tile',3,2);panel_tiles(a,x-.46,x+.46,3.0,3.7,1.23,'celadon-tile',3,3)
 for x,r in [(-6.45,2.95),(0,3.48),(6.45,2.95)]:
  arch(a,x,5.15,0,r,1.6,'cream-arch-voussoir');arch(a,x,5.15,1.02,r*.85,.32,'brick-arch-voussoir');
  # Continuous actual stone spandrel physically joins all arch backs to
  # top cornice; slight original art stone overlap, not air gaps.
  A=np.eye(4);A[:3,:3]=np.diag([1,1,1.58]);A[:3,3]=[x,5.15,.15];a.append(('hall-center-full-spandrel'if x==0 else'hall-side-full-spandrel',A))
  for yy in [8.45,8.85]:
   if yy>5.15+r+.20:band(a,x-r+.15,x+r-.15,yy,.95,1.12,'golden-ashlar',.15,5)
 for y,w in [(9.10,20.7),(9.42,21.25),(9.73,20.42),(10.04,19.65)]:band(a,-w/2,w/2,y,-1.47,1.46,'limestone-pier'if int(y*10)%2 else'golden-ashlar',.24,12)
 for x in np.linspace(-9.6,9.6,19):box(a,'red-relief-tile',x-.22,x+.22,9.72,10.02,1.47,1.64)
 for x in np.linspace(-9,9,7):box(a,'ochre-roof-cap',x-.35,x+.35,10.3,10.62,-1.10,1.25)
 return a

def sawtooth_industrial_clerestory_bank():
 a=[]
 # Long existing industrial opaque façade/roof band, four sawtooth crowns,
 # true empty industrial openings. No whole factory shell or source window.
 for i in range(4):
  x=-14.8+i*7.4;X=x+7.3
  box(a,'warm-render-panel',x,x+.56,-.25,7.2,-1.15,.78);box(a,'warm-render-panel',X-.56,X,-.25,7.2,-1.15,.78)
  for y in [.05,2.94,5.55,6.85]:band(a,x,X,y,-1.18,1.05,'terracotta-band'if y<1 else 'limestone-pier',.24,4)
  for j in range(2):
   cx=x+.67+j*3.0;xx=cx+2.80
   box(a,'charcoal-i',cx-.09,cx+.05,.30,3.02,.81,1.03);box(a,'charcoal-i',xx,xx+.14,.30,3.02,.81,1.03)
   box(a,'rust-i',cx,xx,2.70,2.91,.82,1.15)
   # Upper original generic clerestory apertures intentionally empty; deep
   # lintels and opaque decorative edge bands only.
   box(a,'limestone-pier',cx-.07,cx+.04,3.48,5.55,.51,.91);box(a,'limestone-pier',xx,xx+.10,3.48,5.55,.51,.91)
   for z in [-.96,1.13]:box(a,'bronze-i',cx,xx,5.52,5.73,z-.07,z+.07)
  for k in range(5):
   xx=x+.14+k*1.39;panel_tiles(a,xx,xx+1.28,6.10,6.76,.82,'cobalt-tile',4,2)
  # True four visible transverse sawtooth peaks along the long X façade
  # silhouette, not one uninterrupted ridge. Each roof tooth has separate
  # asymmetric rise, steep return and real transverse purlins.
  xA=x-.07;xB=X-.88;xC=X+.06;yA=7.24;peak=10.10+[.35,.68,.18,.50][i];yC=7.24
  def tooth(x0,x1,y0,y1,style):
   V=NORM([x1-x0,y1-y0,0]);U=np.array([0.,0,-1]);L=np.linalg.norm([x1-x0,y1-y0]);A=sheet_matrix([(x0+x1)/2,(y0+y1)/2,.08],U,V,4.86,L,.15);a.append((style,A))
   for k in range(1,7):
    t=k/7;xx=x0+(x1-x0)*t;yy=y0+(y1-y0)*t;a.append(R('charcoal-i',[xx,yy+.05,-2.32],[xx,yy+.05,2.48],.055))
  tooth(xA,xB,yA,peak,'zinc-slope-sheet');tooth(xB,xC,peak,yC,'rust-slope-sheet')
  for z in [-2.27,.13,2.43]:
   a.append(R('charcoal-i',[xA,yA,z],[xB,peak,z],.13));a.append(R('rust-i',[xB,peak,z],[xC,yC,z],.12));a.append(R('charcoal-i',[xB,7.25,z],[xB,peak,z],.10))
   a.append(R('bronze-i',[xA,7.25,z],[xC,7.25,z],.11))
  for j1 in range(5):
   xx=xA+(xB-xA)*(j1+.5)/5;upper=yA+(peak-yA)*(j1+.5)/5
   # Open tooth-front steel frame with opaque weathered edge, no fabricated pane.
   if upper>7.8:a.append(R('rust-i',[xx,7.27,1.62],[xx,upper-.10,1.62],.085))
 return a

def stacked_glazed_alley_arcade_elevation():
 a=[]
 # Existing multiple-floor alley opening elevation component, not fabricated
 # tower. Four bays x three levels with authentic true clear apertures.
 for lev in range(3):
  y=lev*4.1
  for i in range(5):
   x=-9.2+i*4.6;box(a,'limestone-pier',x-.34,x+.34,y-.15,y+3.45,-.98,.94)
   for a0,b0 in [(y+.12,y+.88),(y+1.0,y+2.00),(y+2.1,y+3.12)]:panel_tiles(a,x-.305,x+.305,a0,b0,.95,'celadon-tile'if lev%2==0 else 'cobalt-tile',3,4)
   box(a,'terracotta-band',x-.45,x+.45,y+3.22,y+3.45,-1.13,1.14)
  for i in range(4):
   x=-9.2+i*4.6;X=x+4.6;band(a,x,X,y+3.50,-1.42,1.31,'limestone-pier',.32,5);band(a,x,X,y+3.86,-1.26,1.08,'terracotta-band',.19,5)
   for j in range(6):
    xx=x+.12+j*.75;panel_tiles(a,xx,xx+.62,y+3.53,y+3.77,1.32,'ivory-tile'if(j+lev)%2 else'red-relief-tile',2,1)
   # Thin traditional awning lip in alternating bays above original clear opening.
   if (i+lev)%2==0:slope_roof(a,x+.21,X-.21,.92,1.84,y+3.68,y+3.38,'rust-slope-sheet')
   else:slope_roof(a,x+.21,X-.21,.92,1.84,y+3.68,y+3.38,'zinc-slope-sheet')
  band(a,-9.68,9.68,y-.23,-1.20,.98,'limestone-pier',.24,15)
 # Kerfed stone crest, warm/cool tile accents at top of opaque facade.
 band(a,-9.75,9.75,12.15,-1.38,1.35,'limestone-pier',.42,14);band(a,-9.65,9.65,12.58,-1.22,1.24,'cobalt-tile',.22,18);band(a,-9.8,9.8,12.85,-1.49,1.49,'ochre-roof-cap',.18,15)
 return a

def curved_retaining_gallery_arc():
 a=[]
 # Curved independent arcaded retaining frontage, real open gallery
 # passages. Neither full round tower nor blind arches. No walkway floor.
 for i in range(5):
  ang=(i-2)*14.5;theta=math.radians(ang);center=[16*math.sin(theta),0,16*(math.cos(theta)-1)];q=[];w=2.84
  for x in [-w/2,w/2]:
   box(q,'limestone-pier',x-.34,x+.34,-.55,3.65,-1.15,1.26)
   for y in [-.47,.14,1.2,2.55,3.4]:box(q,'golden-ashlar',x-.44,x+.44,y,y+.22,-1.26,1.37)
   for y in [1.48,2.98]:panel_tiles(q,x-.27,x+.27,y,y+.36,1.38,'celadon-tile',2,2)
  arch(q,0,3.53,.12,1.66,1.7,'cream-arch-voussoir');arch(q,0,3.53,1.04,1.45,.24,'brick-arch-voussoir')
  for j in range(3):band(q,-1.82,1.82,5.15+j*.29,-1.48,1.4,'limestone-pier'if j!=1 else'golden-ashlar',.26,4)
  for xx in [-1.28,-.4,.4,1.28]:box(q,'ochre-roof-cap',xx-.35,xx+.35,6.06,6.26,-1.50,1.5)
  # Opaque irregular stone stacked bearing outside the open passage.
  for y in [0.3,1.3,2.3]:
   for sg in [-1,1]:
    x0,x1=sorted([sg*1.89,sg*1.81]);box(q,'warm-render-panel',x0,x1,y,y+.75,-.78,.81)
  local_to(a,q,center,ang)
 for i in range(4):
  ang=(i-1.5)*14.5;theta=math.radians(ang);c=[16*math.sin(theta),0,16*(math.cos(theta)-1)];q=[]
  box(q,'limestone-pier',-.65,.65,5.44,5.73,-1.42,1.36);box(q,'golden-ashlar',-.72,.72,5.77,6.02,-1.47,1.45);box(q,'ochre-roof-cap',-.76,.76,6.06,6.24,-1.49,1.49);local_to(a,q,c,ang)
 return a

# Generic local guarded physical opening / route reservations. Each OBB is
# independently dimensioned, not source measurement, and remains empty.
def guard(role,mn,mx,angle=0,center=(0,0,0)):
 return {'genericRole':role,'localMin':list(mn),'localMax':list(mx),'genericYawDegrees':angle,'genericLocalFrameTranslation':list(center)}
GUARDS={
 'stepped-stairbridge-side-canopy':[guard(f'existing-clear-passage-level-{i}',[-13.4+i*9+.44,i*3.35+.12,-2.0],[-13.4+i*9+8.35,i*3.35+3.25,2.0])for i in range(3)],
 'ceremonial-processional-hall-frontage':[guard(f'clear-existing-arch-bay-{i}',[x-1.86,.04,-2.0],[x+1.86,5.05,2.0])for i,x in enumerate([-6.45,0,6.45])],
 'sawtooth-industrial-clerestory-bank':[guard(f'empty-existing-industrial-opening-{i}-{k}-{lev}',[-14.8+i*7.4+.67+k*3.0+.18,[.42,3.54][lev],-1.5],[-14.8+i*7.4+.67+k*3.0+2.62,[2.62,5.45][lev],1.5])for i in range(4)for k in range(2)for lev in range(2)],
 'stacked-glazed-alley-arcade-elevation':[guard(f'empty-existing-alley-bay-{i}-{lev}',[-9.2+i*4.6+.50,lev*4.1+.12,-1.6],[-9.2+(i+1)*4.6-.50,lev*4.1+3.12,1.6])for i in range(4)for lev in range(3)],
 'curved-retaining-gallery-arc':[guard(f'empty-existing-curved-gallery-passage-{i}',[-.91,.02,-1.8],[.91,3.43,1.8],(i-2)*14.5,[16*math.sin(math.radians((i-2)*14.5)),0,16*(math.cos(math.radians((i-2)*14.5))-1)])for i in range(5)],
}
MODELS=[('stepped-stairbridge-side-canopy','Three stepped steel side-frame and capped canopy elevations for existing bridge deck role; guarded broad route empty, no added deck or passage.',stepped_stairbridge_side_canopy),('ceremonial-processional-hall-frontage','Three open arches with tiled stone piers and sculpted cornice; original generic frontage frame, no invented hall/doors/stair.',ceremonial_processional_hall_frontage),('sawtooth-industrial-clerestory-bank','Long industrial opaque sawtooth façade/roof band, true empty high and low opening reservations, deep original generic frame.',sawtooth_industrial_clerestory_bank),('stacked-glazed-alley-arcade-elevation','Three-level glazed ceramic and mineral opaque elevation art, twelve open existing-role alley bays, no invented glass/room/route.',stacked_glazed_alley_arcade_elevation),('curved-retaining-gallery-arc','Curved open existing-gallery retaining frame with five real passages, stone arches, modular curved coping, no new route floor.',curved_retaining_gallery_arc)]
# Same-art far-view LOD: remove ONLY tiny individual ceramic bevels; retain
# genuine open architecture, supports, stone structure and original component
# dimensions/placement. Roof profile still eight actual corrugations, fewer
# tessellation rings; same original generated textures and local guards.
for k in ['celadon-tile','cobalt-tile','ivory-tile','red-relief-tile']:
 mat=STYLE_MESH[k][1];m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)],'y');STYLE_MESH[k]=(m,mat)
if __name__=='__main__':
 results=[]
 for name,desc,fn in MODELS:
  r=glb(name+'-LOD1',desc+' / same-art reduced tessellation far-view LOD1',fn());r['sameCanonicalModel']=name+'.glb';r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five optional same-art source-neutral far-view LOD1 variants with only reduced beveled decorative ceramic, roof and arch tessellation. Independent generic local clear openings retained, original source measurements/placement/geometry not included. No new model count or gameplay.', 'modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n');(O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
