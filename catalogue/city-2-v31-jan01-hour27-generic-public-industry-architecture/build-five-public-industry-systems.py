"""Original standalone city architecture systems; freely designed local generic dimensions.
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
  assert np.linalg.det(m[:3,:3])>0;gNodes.append({'mesh':used.index(k),'name':'assembly-%03d-%s'%(i,k),'matrix':m.T.flatten().tolist()});mesh=STYLE_MESH[k][0];p=np.asarray(mesh.p);bounds.extend([p@m[:3,:3].T+m[:3,3]]);tris+=len(mesh.i)//3;kindcounts[k]+=1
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


# Additional original analytic profiles, no imported meshes.
def tank_shell():
 m=Mesh();m.tube_profile([(-.5,.31),(-.483,.42),(-.466,.48),(-.44,.50),(-.407,.50),(-.39,.48),(-.27,.48),(-.255,.50),(-.238,.50),(-.225,.48),(.0,.48),(.015,.5),(.031,.5),(.046,.48),(.26,.48),(.275,.50),(.293,.50),(.308,.48),(.40,.48),(.43,.45),(.46,.35),(.49,.22),(.5,.09)],24);return m

def drum():
 m=Mesh();m.tube_profile([(-.5,.38),(-.475,.50),(-.42,.50),(-.385,.42),(-.17,.42),(-.14,.49),(-.09,.49),(-.055,.42),(.28,.42),(.31,.5),(.45,.5),(.50,.41)],20);return m

def corrugated(ribs=9):
 m=Mesh();xx=np.linspace(-.5,.5,ribs*7+1);top=.10+.40*(.5+.5*np.cos(2*np.pi*ribs*(xx+.5)))**2;bottom=top-.31
 for j in range(len(xx)-1):
  a,b=xx[j:j+2];y0,y1=top[j:j+2];z0,z1=bottom[j:j+2];u0,u1=a+.5,b+.5
  m.face([(a,y0,-.5),(a,y0,.5),(b,y1,.5),(b,y1,-.5)],[(u0,0),(u0,1),(u1,1),(u1,0)]);m.face([(a,z0,-.5),(b,z1,-.5),(b,z1,.5),(a,z0,.5)],[(u0,0),(u1,0),(u1,1),(u0,1)]);m.face([(a,z0,-.5),(a,y0,-.5),(b,y1,-.5),(b,z1,-.5)],[(u0,0),(u0,1),(u1,1),(u1,0)]);m.face([(a,z0,.5),(b,z1,.5),(b,y1,.5),(a,y0,.5)],[(u0,0),(u1,0),(u1,1),(u0,1)])
 m.face([(-.5,bottom[0],-.5),(-.5,bottom[0],.5),(-.5,top[0],.5),(-.5,top[0],-.5)]);m.face([(.5,bottom[-1],-.5),(.5,top[-1],-.5),(.5,top[-1],.5),(.5,bottom[-1],.5)]);m.components=1;return m

def arch_wedge():
 m=Mesh();A=math.pi/24-.004;rr=.72;q=[(-math.sin(A)*rr,math.cos(A)*rr),(-math.sin(A),math.cos(A)),(0,1),(math.sin(A),math.cos(A)),(math.sin(A)*rr,math.cos(A)*rr),(0,rr)];m.prism(q,'z');return m

def panel_louver():
 # A folded aerodynamic steel blade, closed polygon with a slight inward
 # return and clipping corner. Instanced horizontally, rotated for shadow.
 m=Mesh();m.prism([(-.5,-.39),(-.28,-.5),(.42,-.22),(.50,.14),(.28,.39),(-.5,.5)],'y');return m

MATS.update({
 'weathered-teal-water-enamel':((.25,.39,.37),.75,.43,'iron'),
 'oxide-orange-water-enamel':((.48,.26,.15),.79,.40,'iron'),
 'dull-galvanized-roof':((.44,.51,.48),.83,.48,'iron'),
 'weathered-aubergine-roof':((.36,.28,.27),.85,.39,'iron'),
 'blue-green-plant-iron':((.19,.34,.38),.77,.53,'iron'),
 'aged-cream-lime-plaster':((.64,.56,.41),.92,0,'concrete'),
 'muted-mint-shutter':((.25,.43,.37),.76,.37,'iron'),
 'old-umber-brick':((.47,.32,.23),.93,0,'brick'),
 'dark-window-return':((.12,.20,.19),.82,.20,'iron'),
})
STYLE_MESH.update({
 'teal-band-tank':(tank_shell(),'weathered-teal-water-enamel'),
 'oxide-band-tank':(tank_shell(),'oxide-orange-water-enamel'),
 'galvanized-exhaust-drum':(drum(),'dull-galvanized-roof'),
 'sage-industrial-exhaust-drum':(drum(),'blue-green-plant-iron'),
 'galvanized-ribbed-sheet':(corrugated(8),'dull-galvanized-roof'),
 'aubergine-ribbed-sheet':(corrugated(8),'weathered-aubergine-roof'),
 'stone-arch-voussoir':(arch_wedge(),'warm-weathered-concrete'),
 'ochre-arch-voussoir':(arch_wedge(),'ochre-old-concrete'),
 'mint-folded-louver':(panel_louver(),'muted-mint-shutter'),
 'bluefold-louver':(panel_louver(),'blue-green-plant-iron'),
 'cream-lime-shell':(chamfered(.035),'aged-cream-lime-plaster'),
 'umber-masonry-shell':(chamfered(.04),'old-umber-brick'),
 'recess-dark-return':(chamfered(.03),'dark-window-return'),
})
# Local helpers for modular 3D wall bays and artist-visible structural relief.
def transform(c,angle=0,scale=(1,1,1)):
 q=rotY(c,angle);q[:3,:3]=q[:3,:3]@np.diag(scale);return q

def append_local(a,b,c,angle=0):
 A=rotY(c,angle);a.extend((k,A@m)for k,m in b)

def arch(a,x,y,z,r=1.29,thick=.45):
 for i in range(12):
  t=math.pi*(i+.5)/12-math.pi/2;Q=np.eye(4);Q[:3,:3]=[[math.cos(t)*r,-math.sin(t)*r,0],[math.sin(t)*r,math.cos(t)*r,0],[0,0,thick]];Q[:3,3]=[x,y,z];a.append(('ochre-arch-voussoir'if i in [0,5,6,11]else'stone-arch-voussoir',Q))

def louver(a,x0,x1,y0,y1,z,style='mint-folded-louver',count=10):
 for k in range(count):
  yy=y0+(y1-y0)*(k+.5)/count;a.append(B(style,[x0,yy-(y1-y0)/count*.39,z-.13],[x1,yy+(y1-y0)/count*.39,z+.12]))

def window_bay(a,x0,x1,y0,y1,z0,front=0.,*,masonry='cream-lime-shell',frame='mass-stone',kind='louver',vertical=False):
 W=x1-x0;H=y1-y0;side=max(.24,W*.17);bot=max(.30,H*.22);top=max(.26,H*.16);d=.45
 a.extend([B(masonry,[x0,y0,z0-d],[x1,y0+bot,z0]),B(masonry,[x0,y1-top,z0-d],[x1,y1,z0]),B(masonry,[x0,y0+bot,z0-d],[x0+side,y1-top,z0]),B(masonry,[x1-side,y0+bot,z0-d],[x1,y1-top,z0])])
 # Real opening is recessed by .35m, not an ink-black flat front decal.
 X0=x0+side;X1=x1-side;Y0=y0+bot;Y1=y1-top
 a.append(B('recess-dark-return',[X0,Y0,z0-.43],[X1,Y1,z0-.39]));a.append(B(frame,[X0-.10,Y0-.12,z0-.08],[X1+.10,Y0+.035,z0+.11]));a.append(B('mass-ochre',[X0-.06,Y1-.045,z0],[X1+.06,Y1+.07,z0+.07]))
 for x in [X0,X1]:a.append(B('green-steel-channel',[x-.052,Y0,z0-.21],[x+.052,Y1,z0+.025]))
 if kind=='louver':louver(a,X0+.07,X1-.07,Y0+.025,Y1-.02,z0-.10,'mint-folded-louver'if not vertical else'bluefold-louver',max(5,round((Y1-Y0)/.21)))
 else:
  # distinct perforated grille, individually solid iron mullions.
  n=max(4,round((X1-X0)/.20))
  for i in range(n+1):
   x=X0+(X1-X0)*i/n;a.append(B('dark-louver',[x-.025,Y0+.035,z0-.10],[x+.025,Y1-.035,z0+.025]))
  for y in [Y0+.11,(Y0+Y1)/2,Y1-.11]:a.append(B('green-steel-channel',[X0,y-.035,z0-.11],[X1,y+.035,z0+.025]))

def roof_sheet(a,x0,x1,z0,z1,y0,y1,k='galvanized-ribbed-sheet',th=.09):
 V=np.array([0,y1-y0,z1-z0],float);L=np.linalg.norm(V);V/=L;U=np.array([1.,0,0]);N=np.cross(V,U);assert N[1]>0;Q=np.eye(4);Q[:3,:3]=np.stack([U*(x1-x0),N*th,V*L],1);Q[:3,3]=[(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5];a.append((k,Q))


MATS.update({
 'glazed-clear-turquoise':((.43,.65,.60),.20,.12,'brass'),
 'glazed-clear-amber':((.72,.66,.43),.22,.10,'brass'),
 'aged-timber-warm':((.40,.27,.14),.89,.02,'wood'),
 'dark-soil':((.20,.14,.085),.99,0,'concrete'),
 'garden-leaf-sage':((.31,.49,.18),.92,0,'concrete'),
 'garden-leaf-dark':((.18,.34,.16),.94,0,'concrete'),
 'cooling-zinc-panel':((.53,.53,.45),.76,.46,'iron'),
 'fan-blade-dark':((.16,.21,.20),.74,.52,'iron'),
 'sage-painted-plant-steel':((.28,.41,.37),.78,.41,'iron'),
 'aged-terracotta-tile':((.52,.23,.12),.89,.02,'tile'),
 'old-cream-utility-brick':((.60,.50,.33),.94,0,'brick'),
 'warm-copper-roof-frame':((.44,.27,.12),.73,.48,'brass'),
 'deep-oxide-fire-escape':((.38,.18,.095),.82,.37,'iron'),
})
def leaf():
 m=Mesh();m.prism([(-.5,0),(-.33,-.43),(0,-.50),(.38,-.32),(.5,0),(.32,.31),(0,.50),(-.28,.36)],'y');return m
def fan_wedge():
 m=Mesh();m.prism([(-.47,-.10),(-.34,-.30),(.28,-.48),(.50,-.28),(.40,-.03),(-.06,.23),(-.30,.30)],'y');return m
def ring_wedge():
 m=Mesh();t=math.pi/16-.002;q=[(-.76*math.sin(t),.76*math.cos(t)),(-math.sin(t),math.cos(t)),(0,1),(math.sin(t),math.cos(t)),(.76*math.sin(t),.76*math.cos(t)),(0,.76)];m.prism(q,'z');return m
STYLE_MESH.update({
 'turquoise-glazed-pane':(chamfered(.014),'glazed-clear-turquoise'),
 'amber-glazed-pane':(chamfered(.014),'glazed-clear-amber'),
 'timber-plank':(chamfered(.05),'aged-timber-warm'),
 'planter-soil':(chamfered(.05),'dark-soil'),
 'leaf-sage':(leaf(),'garden-leaf-sage'),
 'leaf-dark':(leaf(),'garden-leaf-dark'),
 'zinc-coil-panel':(corrugated(15),'cooling-zinc-panel'),
 'plant-iron':(chamfered(.06),'sage-painted-plant-steel'),
 'fan-boss':(barrel(),'fan-blade-dark'),
 'fan-blade':(fan_wedge(),'fan-blade-dark'),
 'fan-ring-wedge':(ring_wedge(),'cooling-zinc-panel'),
 'terracotta-tile-panel':(chamfered(.028),'aged-terracotta-tile'),
 'old-cream-brick':(chamfered(.035),'old-cream-utility-brick'),
 'copper-frame':(channel(),'warm-copper-roof-frame'),
 'oxide-escape-channel':(channel(),'deep-oxide-fire-escape'),
 'oxide-escape-plank':(chamfered(.05),'deep-oxide-fire-escape'),
})
# Freely designed standard local sizes; no city source geometry or identifiers.
def pane(a,x0,x1,y0,y1,z,*,k='turquoise-glazed-pane'):
 a.append(B(k,[x0+.045,y0+.045,z-.036],[x1-.045,y1-.045,z+.036]))
 for x in (x0,x1):
  a.append(B('copper-frame',[x-.04,y0,z-.065],[x+.04,y1,z+.065]))
 for y in (y0,y1):
  a.append(B('copper-frame',[x0,y-.04,z-.065],[x1,y+.04,z+.065]))
def pane_wall(a,x0,x1,y0,y1,z,n,rows=2):
 for i in range(n):
  for j in range(rows):
   pane(a,x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n,y0+(y1-y0)*j/rows,y0+(y1-y0)*(j+1)/rows,z,k='amber-glazed-pane'if(i+3*j)%8==0 else'turquoise-glazed-pane')

MATS.update({
 'kiln-fired-oxide-masonry':((.48,.23,.12),.93,0,'brick'),
 'kiln-blackened-refractory':((.28,.18,.12),.95,0,'brick'),
 'warm-industrial-lime-plaster':((.59,.48,.31),.92,0,'concrete'),
 'salvaged-red-painted-steel':((.45,.21,.12),.81,.43,'iron'),
 'industrial-blue-green-enamel':((.22,.38,.37),.77,.47,'iron'),
 'dull-ochre-industrial-panel':((.51,.36,.18),.82,.35,'iron'),
 'old-coal-metal':((.18,.22,.22),.79,.54,'iron'),
 'industrial-window-dark-teal':((.17,.34,.33),.42,.25,'iron'),
 'industrial-window-amber':((.38,.33,.18),.44,.21,'iron'),
 'deep-filter-water-colour':((.12,.30,.30),.24,.30,'brass'),
 'filter-bed-olive-mineral':((.41,.46,.26),.94,0,'concrete'),
 'old-public-aqua-ceramic':((.25,.47,.42),.70,.08,'tile'),
 'old-public-cream-tile':((.68,.59,.41),.72,.07,'tile'),
 'old-public-terracotta-tile':((.52,.29,.16),.82,.04,'tile'),
 'slate-roof-corrugated':((.31,.37,.37),.82,.40,'iron'),
 'old-bronze-stained-mortar':((.42,.33,.26),.95,0,'brick'),
})
def chimney_profile():
 m=Mesh();m.tube_profile([(-.5,.5),(-.47,.5),(-.45,.41),(-.35,.39),(-.33,.44),(-.31,.44),(-.29,.39),(.32,.30),(.35,.34),(.40,.34),(.42,.42),(.46,.42),(.48,.34),(.5,.34)],20);return m
def kiln_arch_profile():
 m=Mesh();A=math.pi/24-.002;rr=.70;q=[(-math.sin(A)*rr,math.cos(A)*rr),(-math.sin(A),math.cos(A)),(0,1),(math.sin(A),math.cos(A)),(math.sin(A)*rr,math.cos(A)*rr),(0,rr)];m.prism(q,'z');return m
def hopper_profile():
 m=Mesh();m.prism([(-.5,-.50),(.5,-.50),(.40,.15),(.20,.50),(-.20,.50),(-.40,.15)],'z');return m
def crown_ridge():
 m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.5,-.25),(.25,.5),(-.25,.5),(-.5,-.25)],'y');return m
STYLE_MESH.update({
 'kiln-oxide-shell':(chamfered(.04),'kiln-fired-oxide-masonry'),
 'refractory-black-shell':(chamfered(.045),'kiln-blackened-refractory'),
 'industrial-lime-shell':(chamfered(.04),'warm-industrial-lime-plaster'),
 'kiln-brick-voussoir':(kiln_arch_profile(),'kiln-fired-oxide-masonry'),
 'brick-chimney':(chimney_profile(),'kiln-fired-oxide-masonry'),
 'blackened-chimney':(chimney_profile(),'kiln-blackened-refractory'),
 'oxide-industrial-panel':(chamfered(.055),'salvaged-red-painted-steel'),
 'blue-enamel-metal':(chamfered(.055),'industrial-blue-green-enamel'),
 'ochre-industrial-panel':(chamfered(.045),'dull-ochre-industrial-panel'),
 'coal-metal-gate':(chamfered(.035),'old-coal-metal'),
 'dark-industrial-glaze':(chamfered(.025),'industrial-window-dark-teal'),
 'amber-industrial-glaze':(chamfered(.025),'industrial-window-amber'),
 'water-opaque-basin':(chamfered(.02),'deep-filter-water-colour'),
 'filter-mineral-bed':(chamfered(.025),'filter-bed-olive-mineral'),
 'aqua-bath-ceramic':(chamfered(.025),'old-public-aqua-ceramic'),
 'cream-bath-ceramic':(chamfered(.025),'old-public-cream-tile'),
 'terracotta-bath-ceramic':(chamfered(.025),'old-public-terracotta-tile'),
 'slate-corrugated-roof':(corrugated(8),'slate-roof-corrugated'),
 'bronze-industrial-shell':(chamfered(.04),'old-bronze-stained-mortar'),
 'closed-hopper-profile':(hopper_profile(),'industrial-blue-green-enamel'),
 'cast-roof-ridge':(crown_ridge(),'old-public-terracotta-tile'),
})
def industrial_window(a,x0,x1,y0,y1,z,seed=0,shell='kiln-oxide-shell',depth=.48):
 W=x1-x0;H=y1-y0;side=max(.26,W*.16);bot=max(.38,H*.22);top=max(.32,H*.16);X=x0+side;xx=x1-side;Y=y0+bot;YY=y1-top
 a.append(B(shell,[x0,y0,z-depth],[x1,Y,z]));a.append(B(shell,[x0,YY,z-depth],[x1,y1,z]))
 for A,B0 in [(x0,X),(xx,x1)]:a.append(B(shell,[A,Y,z-depth],[B0,YY,z]))
 a.append(B('amber-industrial-glaze'if seed%4==2 else'dark-industrial-glaze',[X+.03,Y+.03,z-depth+.055],[xx-.03,YY-.03,z-depth+.105]))
 a.append(B('mass-ochre',[X-.09,Y-.10,z-.13],[xx+.09,Y+.045,z+.11]))
 a.append(B('mass-stone',[X-.06,YY-.045,z-.12],[xx+.06,YY+.08,z+.08]))
 n=max(3,round((xx-X)/.38))
 for j in range(n+1):
  x=X+(xx-X)*j/n;a.append(B('green-steel-channel',[x-.028,Y,z-depth+.12],[x+.028,YY,z-depth+.19]))
 for y in [Y+.10,(Y+YY)/2,YY-.10]:a.append(B('oxide-industrial-panel',[X,y-.032,z-depth+.13],[xx,y+.032,z-depth+.19]))
def industrial_wall(a,x0,x1,y0,y1,z,count,seed=0,shell='kiln-oxide-shell'):
 for j in range(count):
  X=x0+(x1-x0)*j/count;xx=x0+(x1-x0)*(j+1)/count
  industrial_window(a,X,xx,y0,y1,z,seed+j,shell)
def round_arch(a,x,y,z,r=1.5,th=.55):
 for i in range(12):
  t=math.pi*(i+.5)/12-math.pi/2;T=np.eye(4);T[:3,:3]=[[math.cos(t)*r,-math.sin(t)*r,0],[math.sin(t)*r,math.cos(t)*r,0],[0,0,th]];T[:3,3]=[x,y,z];a.append(('kiln-brick-voussoir'if i%4 else'ochre-arch-voussoir',T))
def whole_roof(a,x0,x1,z0,z1,y,rise,style='slate-corrugated-roof'):
 z=(z0+z1)/2;roof_sheet(a,x0,x1,z0,z,y,y+rise,style,.17);roof_sheet(a,x0,x1,z,z1,y+rise,y,style,.17);a.append(R('galvanized-exhaust-drum',[x0-.08,y+rise+.09,z],[x1+.08,y+rise+.09,z],.12))
 for x in [x0+.10,x1-.10]:
  for p,q,Y,H in [(z0,z,y,y+rise),(z,z1,y+rise,y)]:a.append(R('dark-steel-i-beam',[x,Y-.12,p],[x,H-.12,q],.10))

# Interior kit materials and original analytic closed solids. All geometry and dimensions freely authored.
MATS.update({
 'aged-rosewood-structural':((.34,.19,.10),.88,.01,'wood'), 'polished-dark-oak':((.29,.20,.13),.76,.01,'wood'),
 'warm-oiled-timber':((.51,.34,.16),.86,0,'wood'), 'pale-worn-maple':((.61,.45,.24),.89,0,'wood'),
 'cream-terrazzo-interior':((.61,.56,.45),.83,0,'terrazzo'), 'deep-olive-terrazzo':((.34,.40,.32),.86,0,'terrazzo'),
 'charcoal-terrazzo':((.29,.31,.30),.88,0,'terrazzo'), 'oxide-russet-canvas':((.48,.20,.13),.96,0,'canvas'),
 'muted-sage-canvas':((.35,.46,.35),.96,0,'canvas'), 'old-cream-canvas':((.66,.56,.35),.95,0,'canvas'),
 'warm-cast-machine-iron':((.28,.34,.32),.77,.48,'iron'), 'oiled-steel-dark':((.20,.23,.23),.57,.67,'iron'),
 'old-enamel-mustard':((.59,.40,.17),.76,.22,'iron'), 'deep-porcelain-green':((.20,.42,.37),.62,.09,'tile'),
 'aged-antique-bronze':((.42,.28,.13),.65,.59,'brass'), 'cream-glazed-wall-ceramic':((.71,.63,.45),.64,.05,'tile'),
 'worn-blue-wall-ceramic':((.22,.38,.42),.69,.08,'tile'), 'worn-terracotta-interior':((.52,.28,.15),.88,.02,'tile'),
 'limewashed-umber-interior':((.63,.50,.36),.94,0,'concrete'), 'dark-plaster-interior':((.38,.32,.26),.95,0,'concrete'),
 'old-red-lacquer':((.45,.15,.10),.73,.14,'wood'), 'cream-brick-interior':((.61,.47,.32),.95,0,'brick'),
 'dusty-railway-cream':((.68,.61,.43),.92,0,'concrete'), 'warehouse-jute':((.53,.42,.24),.98,0,'canvas'),
})
def bracket_profile():
 m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.5,-.32),(.28,-.28),(.16,-.16),(.08,.05),(-.16,.14),(-.28,.34),(-.50,.5)],'z');return m
def canvas_fold_profile():
 m=Mesh();q=[(-.5,-.18),(-.35,-.065),(-.14,.19),(.14,.26),(.34,.20),(.5,.07),(.5,.015),(.34,.145),(.14,.205),(-.14,.13),(-.35,-.12),(-.5,-.235)];m.prism(q,'z');return m
def stepped_console_profile():
 m=Mesh();m.prism([(-.5,-.5),(.38,-.5),(.50,-.32),(.50,.22),(.28,.50),(-.38,.50),(-.5,.35)],'y');return m
def bearing_drum():
 m=Mesh();m.tube_profile([(-.5,.5),(-.46,.5),(-.42,.36),(-.27,.36),(-.22,.42),(.22,.42),(.27,.36),(.42,.36),(.46,.5),(.5,.5)],20);return m
STYLE_MESH.update({
 'rosewood-post':(chamfered(.055),'aged-rosewood-structural'),'dark-oak-board':(chamfered(.04),'polished-dark-oak'),
 'oiled-timber-board':(chamfered(.04),'warm-oiled-timber'),'pale-timber-board':(chamfered(.035),'pale-worn-maple'),
 'cream-terrazzo':(chamfered(.035),'cream-terrazzo-interior'),'olive-terrazzo':(chamfered(.035),'deep-olive-terrazzo'),
 'black-terrazzo':(chamfered(.035),'charcoal-terrazzo'),'jade-interior-tile':(chamfered(.026),'deep-porcelain-green'),
 'ivory-interior-tile':(chamfered(.026),'cream-glazed-wall-ceramic'),'blue-interior-tile':(chamfered(.026),'worn-blue-wall-ceramic'),
 'rust-interior-tile':(chamfered(.026),'worn-terracotta-interior'),'umber-lime-interior':(chamfered(.032),'limewashed-umber-interior'),
 'dark-lime-interior':(chamfered(.032),'dark-plaster-interior'),'station-stone':(chamfered(.033),'dusty-railway-cream'),
 'cream-brick-bank':(chamfered(.035),'cream-brick-interior'),'red-lacquer-board':(chamfered(.045),'old-red-lacquer'),
 'wood-carved-bracket':(bracket_profile(),'aged-rosewood-structural'),'bronze-console':(stepped_console_profile(),'aged-antique-bronze'),
 'canvas-oxide-fold':(canvas_fold_profile(),'oxide-russet-canvas'),'canvas-sage-fold':(canvas_fold_profile(),'muted-sage-canvas'),
 'canvas-cream-fold':(canvas_fold_profile(),'old-cream-canvas'),'machinery-green-shell':(chamfered(.085),'warm-cast-machine-iron'),
 'oiled-machine-beam':(i_beam(),'oiled-steel-dark'),'mustard-machinery-shell':(chamfered(.060),'old-enamel-mustard'),
 'cast-machine-drum':(bearing_drum(),'warm-cast-machine-iron'),'steel-machine-drum':(bearing_drum(),'oiled-steel-dark'),
 'bronze-bearing-drum':(bearing_drum(),'aged-antique-bronze'),'warehouse-jute-block':(chamfered(.07),'warehouse-jute'),
})

def floor_layout(a,X,Z,base='cream-terrazzo',accent='olive-terrazzo',axis='z',aisle=3.2):
 a.append(B('mass-cool',[-X-.12,-.36,-Z-.12],[X+.12,-.08,Z+.12]));a.append(B(base,[-X,-.08,-Z],[X,0,Z]))
 # Broad floor procession stripe and alternating real floor border inlays. No decorative microprops.
 if axis=='z':
  for x in [-aisle,aisle]:a.append(B(accent,[x-.12,0,-Z+.08],[x+.12,.018,Z-.08]))
  for z in np.arange(-Z+.7,Z-.3,2.5):a.append(B(accent,[-aisle+.15,0,z-.07],[aisle-.15,.019,z+.07]))

def portal(a,x0,x1,y0,y1,z,skin='umber-lime-interior',band='station-stone',depth=.42):
 W=x1-x0;H=y1-y0;side=max(.30,W*.15);top=max(.30,H*.18)
 a.extend([B(skin,[x0,y0,z-depth],[x0+side,y1,z]),B(skin,[x1-side,y0,z-depth],[x1,y1,z]),B(skin,[x0+side,y1-top,z-depth],[x1-side,y1,z])])
 for x in (x0+side,x1-side):a.append(B(band,[x-.07,y0+.02,z-depth-.05],[x+.07,y1-top+.10,z+.06]))
 a.append(B(band,[x0+side-.08,y1-top-.055,z-depth-.06],[x1-side+.08,y1-top+.09,z+.08]))

def stair_z(a,x0,x1,z0,z1,y0,y1,n=16,style='station-stone'):
 dz=(z1-z0)/n;dy=(y1-y0)/n
 for i in range(n):
  z=z0+i*dz;y=y0+(i+1)*dy;lo=min(z,z+dz);hi=max(z,z+dz);a.append(B(style,[x0,y-.16,lo],[x1,y,hi]));tip=z+(.028 if dz>0 else -.028);a.append(B('dark-oak-board',[x0+.03,y-.005,tip-.034],[x1-.03,y+.018,tip+.034]))
 for x in [x0+.07,x1-.07]:rail(a,[x,y0,z0],[x,y1,z1],posts=1.0,top='brass-handrail');a.append(R('dark-steel-i-beam',[x,y0-.27,z0],[x,y1-.27,z1],.12))

def real_arch_rib(a,x,y,z,r,depth=.24,wedge='stone-arch-voussoir',metal=False):
 arch(a,x,y,z,r,depth)
 if metal:
  # Thin inner arch with real rods around the opening, safely off circulation zone.
  for i in range(12):
   ang=math.pi*i/12;ang2=math.pi*(i+1)/12;p=[x+(r*.69)*math.cos(ang),y+r*.69*math.sin(ang),z];q=[x+r*.69*math.cos(ang2),y+r*.69*math.sin(ang2),z];a.append(R('oxide-rail',p,q,.055))

# Five separately designed architecture systems; all dimensions freely authored,
# local Y-up and game-ready static standard opaque PBR, no source-world data.
MATS.update({
 'ice-frosted-matte':((.56,.76,.78),.69,.03,'concrete'),
 'blue-cold-enamel':((.16,.38,.46),.69,.38,'iron'),
 'cream-saltwashed-brick':((.69,.59,.41),.91,0,'brick'),
 'pale-ice-slate':((.36,.47,.47),.90,0,'concrete'),
 'light-newspaper-pulp':((.70,.63,.41),.96,0,'canvas'),
 'burgundy-silk-weave':((.52,.11,.14),.94,0,'canvas'),
 'indigo-silk-weave':((.13,.24,.43),.93,0,'canvas'),
 'saffron-silk-weave':((.68,.48,.15),.94,0,'canvas'),
 'peacock-silk-weave':((.14,.43,.37),.95,0,'canvas'),
 'blackened-sand':((.30,.22,.15),.96,0,'concrete'),
 'copper-oxidized-metal':((.29,.43,.33),.74,.52,'brass'),
 'warm-copper-metal':((.57,.31,.13),.69,.56,'brass'),
 'old-saucer-cream':((.74,.67,.47),.65,.05,'tile'),
 'painted-rust-maroon-iron':((.43,.15,.15),.77,.28,'iron'),
 'tannery-sheet-blue':((.31,.40,.46),.9,.12,'canvas')
})
def broad_panel():
 m=Mesh();m.prism([(-.5,-.43),(-.44,-.50),(.44,-.50),(.5,-.43),(.5,.43),(.44,.5),(-.44,.5),(-.5,.43)],'y');return m
def fluted_door():
 m=Mesh();p=[(-.5,-.4),(-.4,-.5),(.41,-.5),(.5,-.4),(.50,.38),(.42,.5),(-.42,.5),(-.50,.38)];m.prism(p,'y');return m
def cloth_fold():
 # Broad closed pleated wall sheet, gentle surface relief and doubled hems.
 m=Mesh();xs=np.linspace(-.5,.5,25);zs=.15*np.cos(2*np.pi*4*(xs+.5));th=.10
 p=[(x,z) for x,z in zip(xs,zs+th*.5)]+[(x,z)for x,z in zip(xs[::-1],(zs-th*.5)[::-1])];m.prism(p,'y');return m
def pan_ring():
 m=Mesh();m.tube_profile([(-.5,.44),(-.45,.5),(.35,.50),(.43,.46),(.50,.37)],20);return m
STYLE_MESH.update({
 'cold-opaque-ice':(broad_panel(),'ice-frosted-matte'),
 'cold-enamel-leaf':(fluted_door(),'blue-cold-enamel'),
 'salt-brick-bank':(chamfered(.04),'cream-saltwashed-brick'),
 'blue-gray-drainage-stone':(chamfered(.035),'pale-ice-slate'),
 'letter-pulp-crate':(chamfered(.075),'light-newspaper-pulp'),
 'folded-burgundy-silk':(cloth_fold(),'burgundy-silk-weave'),
 'folded-indigo-silk':(cloth_fold(),'indigo-silk-weave'),
 'folded-saffron-silk':(cloth_fold(),'saffron-silk-weave'),
 'folded-teal-silk':(cloth_fold(),'peacock-silk-weave'),
 'casting-sand-bank':(chamfered(.018),'blackened-sand'),
 'patina-copper-duct':(pan_ring(),'copper-oxidized-metal'),
 'copper-vat-shell':(pan_ring(),'warm-copper-metal'),
 'ivory-glaze-basin':(pan_ring(),'old-saucer-cream'),
 'maroon-industrial-door':(fluted_door(),'painted-rust-maroon-iron'),
 'blue-dry-screen':(cloth_fold(),'tannery-sheet-blue')
})
def deliberate_floor(a,X,Z,base='cream-terrazzo',edges='black-terrazzo'):
 a.extend([B('mass-cool',[-X-.14,-.46,-Z-.14],[X+.14,-.1,Z+.14]),
           B(base,[-X,-.1,-Z],[X,0,Z])])
 for x in [-X+.28,X-.28]:
  a.append(B(edges,[x-.1,0,-Z+.15],[x+.1,.012,Z-.15]))
 for z in [-Z+.30,Z-.30]:
  a.append(B(edges,[-X+.38,0,z-.1],[X-.38,.012,z+.1]))
def bargrid(a,x0,x1,y0,y1,z,style='green-steel-channel',count=6):
 for x in np.linspace(x0,x1,count+1):
  a.append(B(style,[x-.047,y0,z-.06],[x+.047,y1,z+.06]))
 for y in [y0,y0+(y1-y0)*.5,y1]:
  a.append(B(style,[x0-.06,y-.05,z-.065],[x1+.06,y+.05,z+.065]))
def through_window(a,x0,x1,y0,y1,z,seed=0,shell='cream-brick-bank',depth=.46,style='green-steel-channel'):
 W=x1-x0;H=y1-y0;side=W*.17;bot=H*.25;top=H*.16
 lo=x0+side;hi=x1-side;low=y0+bot;high=y1-top
 a.extend([B(shell,[x0,y0,z-depth*.5],[x1,low,z+depth*.5]),
           B(shell,[x0,high,z-depth*.5],[x1,y1,z+depth*.5]),
           B(shell,[x0,low,z-depth*.5],[lo,high,z+depth*.5]),
           B(shell,[hi,low,z-depth*.5],[x1,high,z+depth*.5]),
           B('station-stone',[lo-.12,low-.12,z-depth*.5-.13],[hi+.12,low+.04,z+depth*.5+.13]),
           B('mass-ochre',[lo-.07,high-.04,z-depth*.5-.09],[hi+.07,high+.10,z+depth*.5+.09])])
 for xx in [lo,hi]:
  for sidez in [-1,1]:
   zp=z+sidez*(depth*.5+.02)
   a.append(B('station-stone',[xx-.065,low,zp-.075],[xx+.065,high,zp+.075]))
 # The actual aperture stays perforated through either side, with vertical timber
 # or steel mullions and transverse framing, no hidden opaque rear backboard.
 for xx in np.linspace(lo+.06,hi-.06,6):
  a.append(B(style,[xx-.045,low,z-.075],[xx+.045,high,z+.075]))
 for yy in [low+.05,(low+high)*.5,high-.05]:
  a.append(B(style,[lo+.04,yy-.043,z-.09],[hi-.04,yy+.043,z+.09]))
 if seed%3==0:
  for k in range(6):
   yy=low+.10+(k+.5)*(high-low-.2)/6
   a.append(B('mint-folded-louver',[lo+.065,yy-.045,z-.13],[lo+(hi-lo)*.25,yy+.045,z+.13]))
 for zz in [z-depth*.5-.025,z+depth*.5+.025]:
  a.append(B('jade-interior-tile',[lo-.10,y0+.07,zz-.027],[hi+.10,low-.14,zz+.027]))

def broad_cross_frame(a,X,z,eaves,ridge,style='dark-steel-i-beam',purlin='green-steel-channel',support=True):
 # Actual closed connected truss system with diagonals terminating at chord.
 if support:
  for x in [-X,X]:
   a.extend([B('mass-ochre',[x-.27,0,z-.31],[x+.27,.7,z+.31]),
             B(style,[x-.17,.7,z-.18],[x+.17,eaves,z+.18])])
 a.append(R(style,[-X,eaves,z],[0,ridge,z],.16))
 a.append(R(style,[0,ridge,z],[X,eaves,z],.16))
 a.append(R(style,[-X,eaves-.16,z],[X,eaves-.16,z],.14))
 xs=[-X,-2*X/3,-X/3,0,X/3,2*X/3,X]
 for i,x in enumerate(xs[1:-1]):
  Y=eaves+(ridge-eaves)*(1-abs(x)/X)
  a.append(R(purlin,[x,eaves-.16,z],[x,Y,z],.069))
 for i in range(len(xs)-1):
  x0,x1=xs[i:i+2];h0=eaves+(ridge-eaves)*(1-abs(x0)/X);h1=eaves+(ridge-eaves)*(1-abs(x1)/X)
  if i<3:a.append(R(purlin,[x0,eaves-.16,z],[x1,h1,z],.062))
  else:a.append(R(purlin,[x1,eaves-.16,z],[x0,h0,z],.062))


# New public infrastructure and civic industry structures: original generic model
# dimensions, profiles and materials. All routes shown in the model are actual
# solid floors, steps, handrails and open portals; no placement claim.
MATS.update({
 'warm-civic-travertine':((.66,.56,.42),.91,0,'concrete'),
 'washed-sandstone-red':((.48,.30,.23),.92,0,'brick'),
 'civic-blue-enamel-rail':((.19,.37,.43),.66,.45,'iron'),
 'chalk-celadon-tile':((.55,.67,.49),.64,.07,'tile'),
 'cerulean-water-ceramic':((.13,.42,.50),.28,.25,'brass'),
 'iron-brown-bracket':((.34,.23,.16),.81,.6,'iron'),
 'soft-ivory-printed-paper':((.73,.68,.53),.91,0,'canvas'),
 'indigo-bookbinding-cloth':((.18,.27,.40),.93,0,'canvas'),
 'moss-slate-seat':((.35,.43,.36),.91,0,'concrete'),
 'plum-ochre-ceramic':((.52,.25,.16),.72,.08,'tile'),
 'salt-blue-white-ceramic':((.40,.56,.59),.59,.08,'tile'),
})
STYLE_MESH.update({
 'civic-travertine':(chamfered(.025),'warm-civic-travertine'),
 'washed-red-brick':(chamfered(.032),'washed-sandstone-red'),
 'civic-blue-rail':(rail_profile(),'civic-blue-enamel-rail'),
 'civic-blue-beam':(i_beam(),'civic-blue-enamel-rail'),
 'celadon-facing':(chamfered(.02),'chalk-celadon-tile'),
 'pool-surface-cerulean':(chamfered(.02),'cerulean-water-ceramic'),
 'bronze-brown-bracket':(i_beam(),'iron-brown-bracket'),
 'ivory-paper-stack':(chamfered(.014),'soft-ivory-printed-paper'),
 'indigo-binding-cloth':(cloth_fold(),'indigo-bookbinding-cloth'),
 'moss-slate-tread':(chamfered(.027),'moss-slate-seat'),
 'plum-ceramic':(chamfered(.025),'plum-ochre-ceramic'),
 'salt-glazed-blue':(chamfered(.025),'salt-blue-white-ceramic'),
})
def timber_posts(a,x,z,y0,y1,style='rosewood-post',w=.24):
 a.extend([B('station-stone',[x-w,y0,z-w],[x+w,y0+.18,z+w]),
           B(style,[x-w*.65,y0+.18,z-w*.65],[x+w*.65,y1-.18,z+w*.65]),
           B('oiled-timber-board',[x-w,y1-.18,z-w],[x+w,y1,z+w])])
def open_arch_bay(a,x,y,z,r=1.20,h=2.,skin='civic-travertine'):
 for s in [-1,1]:
  X=x+s*r*.89
  a.extend([B(skin,[X-.22,y,z-.33],[X+.22,y+h,z+.33]),
            B('mass-ochre',[X-.31,y,z-.40],[X+.31,y+.26,z+.40]),
            B('station-stone',[X-.32,y+h-.18,z-.40],[X+.32,y+h+.16,z+.40])])
 for i in range(12):
  t=math.pi*(i+.5)/12-math.pi/2;Q=np.eye(4);Q[:3,:3]=[[math.cos(t)*r,-math.sin(t)*r,0],[math.sin(t)*r,math.cos(t)*r,0],[0,0,.68]];Q[:3,3]=[x,y+h,z];a.append(('ochre-arch-voussoir'if i in [0,5,6,11]else'stone-arch-voussoir',Q))
def roof_x(a,x0,x1,z0,z1,y0,y1,k='galvanized-ribbed-sheet',th=.13):
 # Actual sheet centered on X sloped truss chord; no roof overhang through
 # roof-plane or diagonal trusses from mismatched orthogonal slope.
 v=np.array([x1-x0,y1-y0,0.]);L=np.linalg.norm(v);v/=L;u=np.array([0.,0.,-1.]);Q=sheet_matrix([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],u,v,z1-z0,L,th)
 a.append((k,Q))
def slab(a,x0,x1,z0,z1,y,k='station-stone'):
 a.extend([B('mass-cool',[x0,y-.28,z0],[x1,y-.10,z1]),B(k,[x0,y-.10,z0],[x1,y,z1])])
def trough(a,x0,x1,z0,z1,y0,h=.48,water=True,skin='celadon-facing'):
 a.extend([B('aqua-bath-ceramic',[x0,y0,z0],[x1,y0+.15,z1]),
           B(skin,[x0,y0,z0],[x0+.24,y0+h,z1]), B(skin,[x1-.24,y0,z0],[x1,y0+h,z1]),
           B(skin,[x0+.24,y0,z0],[x1-.24,y0+h,z0+.24]),B(skin,[x0+.24,y0,z1-.24],[x1-.24,y0+h,z1])])
 if water:a.append(B('pool-surface-cerulean',[x0+.25,y0+.16,z0+.25],[x1-.25,y0+h*.47,z1-.25]))
 for d in [z0+.08,z1-.08]:
  a.append(B('cream-bath-ceramic',[x0-.025,y0+h-.035,d-.11],[x1+.025,y0+h+.06,d+.11]))
 for d in [x0+.12,x1-.12]:
  a.append(B('cream-bath-ceramic',[d-.11,y0+h-.035,z0+.18],[d+.11,y0+h+.06,z1-.18]))
def deck_rail(a,x0,x1,z0,z1,y,st='civic-blue-rail'):
 for z in [z0,z1]:rail(a,[x0,y,z],[x1,y,z],posts=1.23,style=st,top='brass-handrail')
def wall_arcade(a,x0,x1,z,y0,y1,count=4,skin='civic-travertine'):
 w=(x1-x0)/count
 for i in range(count):open_arch_bay(a,x0+(i+.5)*w,y0,z,r=w*.46,h=y1-y0-w*.55,skin=skin)
 a.append(B(skin,[x0,y1-.34,z-.36],[x1,y1,z+.36]))
def raised_thermal_court():
 a=[];X=9.2;Z=9.0
 deliberate_floor(a,X,Z,base='cream-terrazzo')
 # Open bath approach with true ascending tier decks, not a roofed bath.
 # Center broad staircase stays clear; lateral stepped mass sits on piers.
 for i,(ya,za,zb) in enumerate([(0.,-8.6,-3.4),(1.65,-3.4,1.65),(3.3,1.65,6.9)]):
  for sx in [-1,1]:
   x0,x1=sorted((sx*2.05,sx*8.7))
   a.append(B('civic-travertine',[x0,0,za],[x1,max(.18,ya-.15),zb]))
   slab(a,x0,x1,za,zb,max(.18,ya),k='cream-terrazzo')
   yy=max(.18,ya);trough(a,x0+.68,x1-.68,za+.68,zb-1.05,yy+.08, h=.66)
   for z in [za+.24,zb-.24]:
    rail(a,[x0+.2,yy,z],[x1-.2,yy,z],style='civic-blue-rail',top='brass-handrail',posts=1.45)
   for x in [x0+.08,x1-.08]:
    rail(a,[x,yy,za+.24],[x,yy,zb-.24],style='civic-blue-rail',top='brass-handrail',posts=1.44)
   # Mineral ceramic outer fascia and independently modeled sluice support.
   outer=x0 if sx<0 else x1
   # Every colored relief band terminates on the actual existing generic
   # exterior wall; original blind masonry panels between pilasters.
   outX0,outX1=sorted((outer,outer+sx*.13))
   if yy>.38:
    a.append(B('mass-ochre',[outX0,0,za],[outX1,.16,zb]))
    a.append(B('civic-travertine',[outX0,yy-.20,za],[outX1,yy-.06,zb]))
    for k in range(4):
     zz=za+.38+(zb-za-.76)*(k+.5)/4
     aa,bb=sorted((outer+sx*.025,outer+sx*.18))
     a.append(B('washed-red-brick',[aa,.17,zz-.12],[bb,yy-.30,zz+.12]))
     a.append(B('celadon-facing',[outX0,yy-.42,zz-.38],[outX1,yy-.25,zz+.38]))
    if yy>1:
     for zz in np.linspace(za+.43,zb-.45,5):
      aa,bb=sorted((outer,outer+sx*.27));a.append(B('washed-red-brick',[aa,0,zz-.18],[bb,yy-.22,zz+.18]))
      a.append(B('civic-travertine',[aa-.025,.00,zz-.25],[bb+.025,.23,zz+.25]))
 for y,z0,z1 in [(0,-6.2,-3.4),(1.65,-1.2,1.65)]:
  stair_z(a,-1.92,1.92,z0,z1,y,y+1.65,12,'civic-travertine')
  for s in [-1,1]:
   xx=s*1.88;rail(a,[xx,y,z0],[xx,y+1.65,z1],posts=.95,style='civic-blue-rail',top='brass-handrail')
  slab(a,-2,2,z1,z1+2.23,y+1.65)
 slab(a,-2,2,-8.9,-6.2,.02)
 slab(a,-2.04,2.04,3.87,6.91,3.3,k='cream-terrazzo')
 for x in [-1.97,1.97]:a.append(R('civic-blue-beam',[x,3.03,3.88],[x,3.03,6.90],.12))
 # Top arcade cantilever has real independent undercroft load-bearing
 # stone piers and blind red masonry side panels at the far end.
 slab(a,-8.7,8.7,6.9,8.65,3.3)
 for z in [7.15,8.42]:
  wall_arcade(a,-8.68,8.68,z,0,3.28,count=6,skin='washed-red-brick')
 for x in [-8.62,8.62]:
  a.append(B('civic-travertine',[x-.18,0,6.87],[x+.18,.33,8.67]))
  a.append(B('mass-ochre',[x-.13,2.98,6.86],[x+.13,3.25,8.67]))

 for z in [6.9,8.55]:
  wall_arcade(a,-8.7,8.7,z,3.3,7.32,count=5)
 for x in np.linspace(-8.45,8.45,9):
  a.append(R('civic-blue-beam',[x,7.3,6.7],[x,8.5,7.72],.105));a.append(R('civic-blue-beam',[x,8.5,7.72],[x,7.3,8.77],.105))
 for xa,xb in [(-8.8,-5.4),(2.85,8.8)]:
  whole_roof(a,xa,xb,6.65,8.9,7.45,1.07,'aubergine-ribbed-sheet')
 for x in [-6.8,-3.4,3.4,6.8]:
  a.append(B('mass-ochre',[x-.34,3.3,7.55],[x+.34,4.15,8.1]))
  a.append(('galvanized-exhaust-drum',transform([x,4.7,7.83],0,(.47,1.55,.47))))
 return a

def dye_sluice_bridge_court():
 a=[];deliberate_floor(a,10.6,8.8,base='blue-gray-drainage-stone')
 # Actual independently open shallow central channel bordered by stone banks.
 trough(a,-10.2,10.2,-1.25,1.25,.02,.62)
 for x in [-9.4,-5.8,6.1,9.4]:
  for z in [-3.8,3.7]:
   trough(a,x-1.23,x+1.23,z-1.2,z+1.2,.03,.80,water=(int(x)%2==0),skin='plum-ceramic' if x<0 else'salt-glazed-blue')
 # Three independent raised washing decks at staggered elevations.
 for x0,x1,z0,z1,y in [(-10.25,-4.2,-8.35,-5.05,2.3),(3.4,10.25,-8.35,-5.1,3.65),(-3.75,4.45,5.15,8.35,1.7)]:
  slab(a,x0,x1,z0,z1,y,k='dark-oak-board')
  for x in [x0+.25,x1-.25]:
   for z in [z0+.2,z1-.2]:
    timber_posts(a,x,z,0,y,w=.25)
    timber_posts(a,x,z,y,y+3.,w=.21)
  for z in [z0+.14,z1-.14]:
   rail(a,[x0+.21,y,z],[x1-.21,y,z],style='oxide-rail',top='brass-handrail',posts=1.1)
  for x in np.linspace(x0+.22,x1-.22,5):
   a.append(R('rosewood-post',[x,y+3.0,z0-.16],[x,y+3.9,(z0+z1)*.5],.10))
   a.append(R('rosewood-post',[x,y+3.9,(z0+z1)*.5],[x,y+3.0,z1+.15],.10))
  for z in [z0+.08,(z0+z1)*.5,z1-.08]:
   a.append(B('rosewood-post',[x0-.09,y+3.0,z-.09],[x1+.09,y+3.16,z+.09]))
  for k in range(5):
   x=x0+.53+(x1-x0-1.06)*k/4
   a.append(R('dark-tie',[x,y+2.9,z0+.35],[x,y+2.9,z1-.35],.045))
   for z,st in [(z0+.88,'folded-indigo-silk'),(z1-.87,'folded-saffron-silk'if k%2 else'folded-burgundy-silk')]:
    a.append((st,transform([x,y+2.10,z],90,(1.16,1.54,.18))))
  # Broad heavy footings, diagonal bracket timber supports and two low
  # perforated masonry end bays make suspended open verandas believable.
  for z in [z0+.25,z1-.25]:
   for x,sx in [(x0+.25,1),(x1-.25,-1)]:
    a.append(R('rosewood-post',[x,.45,z],[x+sx*1.18,y-.12,z],.115))
    a.append(B('station-stone',[x-.31,0,z-.31],[x+.31,.32,z+.31]))
  for x0p,x1p in [(x0+.26,x0+1.92),(x1-1.92,x1-.26)]:
   a.append(B('washed-red-brick',[x0p,.32,z0+.14],[x1p,min(y-.07,1.24),z0+.42]))
   a.append(B('celadon-facing',[x0p,.35,z0+.10],[x1p,min(y-.07,.57),z0+.15]))
  # Partial roof segments demonstrate real gallery shape; hanging cloth kept seen.
  whole_roof(a,x0,x0+(x1-x0)*.34,z0-.22,z1+.22,y+3.1,.82,'galvanized-ribbed-sheet')
 # Two non-intersecting stair flights connect each independent raised deck.
 stair_z(a,-4.0,-2.22,-8.3,-4.95,0,2.30,15,'station-stone')
 slab(a,-4.38,-2.15,-4.97,-4.50,2.30)
 slab(a,-5.90,-4.02,-5.34,-4.50,2.30,k='dark-oak-board')
 stair_z(a,1.55,3.32,-8.4,-3.8,0,3.65,22,'station-stone')
 slab(a,1.50,4.98,-3.82,-3.40,3.65)
 slab(a,3.36,4.98,-5.32,-3.40,3.65,k='dark-oak-board')
 stair_z(a,-4.0,-2.28,2.65,5.15,0,1.7,12,'station-stone')
 slab(a,-4.06,-2.22,5.14,5.48,1.7,k='dark-oak-board')
 for x in [-3.92,-2.28]:
  rail(a,[x,0,-8.3],[x,2.3,-4.95],style='oxide-rail',top='brass-handrail',posts=.9)
 for x in [1.62,3.26]:
  rail(a,[x,0,-8.4],[x,3.65,-3.8],style='oxide-rail',top='brass-handrail',posts=.9)
 for x in [-3.93,-2.34]:
  rail(a,[x,0,2.65],[x,1.7,5.15],style='oxide-rail',top='brass-handrail',posts=.9)
 # Broad center crossing follows original independent model design slopes.
 # Suspended bridge segment on actual tall masonry arch supports, no occlusion tricks.
 slab(a,-1.65,1.65,-4.1,4.2,1.7,k='dark-oak-board')
 for x in [-1.58,1.58]:
  rail(a,[x,1.7,-4.1],[x,1.7,4.2],posts=.92,style='civic-blue-rail',top='brass-handrail')
  a.append(R('oxide-rail',[x,1.4,-4.1],[x,1.4,4.2],.12))
  for z in [-3.85,3.9]:
   a.append(B('washed-red-brick',[x-.35,0,z-.36],[x+.35,1.42,z+.36]))
  for z in [-3.6,-1.8,0,1.8]:
   a.append(R('oxide-rail',[x,.65,z],[x,1.4,z+1.65],.075))
 for z0,z1,y0,y1 in [(-6.3,-4.1,0,1.7),(4.2,6.15,1.7,1.7)]:
  if y1>y0: stair_z(a,-1.6,1.6,z0,z1,y0,y1,12,'station-stone')
  else:slab(a,-1.6,1.6,z0,z1,y1,k='dark-oak-board')
 return a

def radial_section(outer,inner,span):
 # Exact closed annular sector, Y from -.5 to .5; curved front seat and
 # actual open radial gaps. 20 segments conservative for visual silhouette.
 A=math.radians(span)/2;T=np.linspace(-A,A,21)
 pts=[(math.sin(t)*outer,math.cos(t)*outer) for t in T]+[(math.sin(t)*inner,math.cos(t)*inner)for t in T[::-1]]
 m=Mesh();m.prism(pts,'y');return m
def open_radial_civic_stair():
 a=[];deliberate_floor(a,13.2,10.9,base='paving-tread')
 # Panoramic radial open-air stepped plaza with uncovered clear sky rather
 # than previously authored covered amphitheatre. Radial seats / transverse
 # aisles actually stepped and split into 6 non-overlapping seating banks.
 for i in range(8):
  inn=4.7+i*.94;out=inn+.9;y=.36+i*.43
  for bank,angle in enumerate([-79,-49,-19,19,49,79]):
   style=f'civic-sector-stone-{i}'
   if style not in STYLE_MESH: STYLE_MESH[style]=(radial_section(out,inn,25.8),'warm-civic-travertine'if i%3 else 'moss-slate-seat')
   a.append((style,transform([0,y*.5,-2.9],angle,(1,y,1))))
   stone=f'civic-seat-lip-{i}'
   if stone not in STYLE_MESH:STYLE_MESH[stone]=(radial_section(out,inn+.58,25.5),'washed-sandstone-red')
   a.append((stone,transform([0,y+.085,-2.9],angle,(1,.18,1))))
  # Actual parallel treads in each gap, cut angularly in the ring.
  for angle in [-94,-64,-34,0,34,64,94]:
   key=f'civic-aisle-{i}';key2=f'civic-aisle-lip-{i}'
   if key not in STYLE_MESH:
    STYLE_MESH[key]=(radial_section(out,inn+.47,4.15),'moss-slate-seat')
    STYLE_MESH[key2]=(radial_section(inn+.47,inn,4.15),'warm-civic-travertine')
   a.append((key,transform([0,y*.5,-2.9],angle,(1,y,1))))
   y2=max(.15,y-.22);a.append((key2,transform([0,y2*.5,-2.9],angle,(1,y2,1))))
   if angle==0:
    for k0 in [-3.8,3.8]:
     a.append((key,transform([0,y*.5,-2.9],k0,(1,y,1))))
   if i>0:
    # Small central landing nosings create clearly readable step risers.
    t=math.radians(angle);p=[math.sin(t)*(inn+.11),y2+.035,math.cos(t)*(inn+.11)-2.9]
    a.append(('station-stone',transform(p,angle,(.29,.12,.18))))
 # Three concentric pedestrian landing thresholds, stage platform and
 # a low half-circle edge. Distinct from structural facade-ring model.
 for i in range(5):
  r0=.45+i*.77;r1=r0+.74;k=f'civic-stage-strip{i}'
  STYLE_MESH[k]=(radial_section(r1,r0,160),'warm-civic-travertine' if i%2 else 'chalk-celadon-tile')
  a.append((k,transform([0,.17,-2.9],0,(1,.33,1))))
 a.append(B('station-stone',[-3.2,-.02,-4.1],[3.2,.22,-2.9]))
 outerKey='civic-upper-walk-sector';STYLE_MESH[outerKey]=(radial_section(13.06,12.18,12.95),'warm-civic-travertine')
 for outerA in np.arange(-91,92,13):a.append((outerKey,transform([0,1.78,-2.9],float(outerA),(1,3.56,1))))
 for bi,(y0,mat) in enumerate([(.22,'washed-sandstone-red'),(1.22,'chalk-celadon-tile'),(3.37,'washed-sandstone-red')]):
  k='civic-rear-continuous-band-'+str(bi);STYLE_MESH[k]=(radial_section(13.18,13.02,12.95),mat)
  for outerA in np.arange(-91,92,13):a.append((k,transform([0,y0,-2.9],float(outerA),(1,.17,1))))
 for ang in np.arange(-91,92,13):
  t=math.radians(ang);r=13.10;x=math.sin(t)*r;z=math.cos(t)*r-2.9
  a.append(('washed-red-brick',transform([x,1.78,z],float(ang),(.48,3.52,.31))))
  a.append(('civic-travertine',transform([x,.24,z],float(ang),(.67,.38,.52))))
  a.append(('station-stone',transform([x,3.49,z],float(ang),(.63,.31,.46))))
 for t in np.radians(np.arange(-91,92,13)):
  r=12.91;x=math.sin(t)*r;z=math.cos(t)*r-2.9;Y=3.80
  a.append(B('civic-travertine',[x-.18,Y-.43,z-.18],[x+.18,Y+.73,z+.18]))
 for aa,bb in zip(np.arange(-91,92,13),np.arange(-78,105,13)):
  t=math.radians(aa);u=math.radians(min(bb,91));r=12.91
  if aa==91:continue
  for y in [4.25,4.58]:
   a.append(R('civic-blue-rail',[r*math.sin(t),y,r*math.cos(t)-2.9],[r*math.sin(u),y,r*math.cos(u)-2.9],.052))
 # Two stone side arrival terraces join the lowest radial edge/stage,
 # with actual wide coarse stairs and a raised bench edge, not a roof.
 for sx in [-1,1]:
  x0,x1=sorted((sx*.25,sx*3.25));z0,z1=-8.6,-4.4
  slab(a,x0,x1,z0,z1,.22,k='civic-travertine')
  for j in range(5):
   z=z0+.42+j*.72
   a.append(B('celadon-facing',[x0+.15,.22,z-.047],[x1-.15,.235,z+.047]))
  xedge=x0 if sx<0 else x1
  a.append(B('washed-red-brick',[xedge-.17,.22,z0+.08],[xedge+.17,.62,z1-.08]))
  a.append(B('civic-travertine',[xedge-.24,.60,z0+.05],[xedge+.24,.73,z1-.05]))
 # Outer rear central landmark open arcade has actual circulation at the top.
 for ang in [-70,-40,0,40,70]:
  t=math.radians(ang);r=12.75;x=math.sin(t)*r;z=math.cos(t)*r-2.9
  local=[];open_arch_bay(local,0,0,0,r=1.05,h=1.7)
  append_local(a,local,[x,3.72,z],ang)
 return a

def stepped_woodblock_print_veranda():
 a=[];X=7.6;Z=6.2;deliberate_floor(a,X,Z,base='cream-terrazzo')
 # Three vertically offset working floors, each open veranda face and
 # recessed heavy masonry rear; actual full depth stair wells and open entry.
 levels=[(0,-6.0,5.8),(3.55,-6.0,4.0),(7.10,-6.0,2.2),(10.65,-6.0,-.05)]
 for k,(y,z0,z1) in enumerate(levels):
  xa=-7.24+.52*k;xb=7.24-.52*k
  if k>0:
   # left independent enclosed stair shaft with actual opening to each deck.
   slab(a,xa,-5.36,z0,z1,y,k='dark-oak-board');slab(a,-2.19,xb,z0,z1,y,k='dark-oak-board')
   slab(a,-5.36,-2.19,z0,-4.98,y,k='dark-oak-board');slab(a,-5.36,-2.19,-.57,z1,y,k='dark-oak-board')
   for xx in [-5.30,-2.25]: rail(a,[xx,y,-4.98],[xx,y,-.57],posts=.93,style='oxide-rail',top='brass-handrail')
  for x in [xa+.20,xa+(xb-xa)*.33,xa+(xb-xa)*.66,xb-.20]:
   for z in [z0+.15,z1-.14]:
    timber_posts(a,x,z,y,y+3.4,w=.25-.027*k)
  for z in [z0+.12,z1-.1]:
   a.append(B('rosewood-post',[xa,y+3.16,z-.17],[xb,y+3.4,z+.17]))
  # Actual perforated masonry rear, original coded palette.
  for j in range(4):
   A=xa+j*(xb-xa)/4;B0=xa+(j+1)*(xb-xa)/4
   through_window(a,A,B0,y+.10,y+3.11,z0+.14,seed=k*4+j,shell='washed-red-brick',style='green-steel-channel')
  for x in [xa+.12,xb-.12]:
   wall=[];through_window(wall,z0,z1,y+.10,y+3.11,0,seed=k,shell='cream-brick-bank')
   append_local(a,wall,[x,0,0],90)
  rail(a,[xa+.3,y,z1-.12],[xb-.25,y,z1-.12],posts=1.1,style='civic-blue-rail',top='brass-handrail')
  # Distinct press beds, broad printing tables and paper drying rack in each
  # open workshop gallery; not a textile tower/roof replacement.
  for x in np.linspace(-1.37,xb-1.17,3):
   zz=(z0+z1)*.5
   a.extend([B('rosewood-post',[x-.48,y,zz-.42],[x+.48,y+.11,zz+.42]),
             B('mass-ochre',[x-.35,y+.1,zz-.28],[x+.35,y+1.04,zz+.28]),
             B('rosewood-post',[x-.62,y+1.0,zz-.67],[x+.62,y+1.19,zz+.67]),
             B('ivory-paper-stack',[x-.34,y+1.19,zz-.38],[x+.42,y+1.36,zz+.36])])
   for sx in [x-.48,x+.48]:
    a.append(B('bronze-brown-bracket',[sx-.08,y+1.26,zz-.29],[sx+.08,y+2.24,zz+.29]))
   a.append(B('rosewood-post',[x-.56,y+2.24,zz-.31],[x+.56,y+2.39,zz+.31]))
   a.append(R('brass-handrail',[x,y+1.42,zz],[x,y+2.34,zz],.065))
   a.append(R('oiled-timber-board',[x-.38,y+2.26,zz],[x+.38,y+2.26,zz],.08))
   zf=z1-.95
   for t in range(3):
    a.append(B('ivory-paper-stack',[x-.43,y+1.08+t*.42,zf-.16],[x+.43,y+1.16+t*.42,zf+.16]))
   for sx in [x-.52,x+.52]:
    a.append(B('rosewood-post',[sx-.07,y+.4,zf-.22],[sx+.07,y+2.3,zf+.22]))
  # Offset sloped veranda roof at each step-down, keep open views.
  if k<3:
   whole_roof(a,xa-.33,xb+.33,z1-.55,z1+.62,y+3.46,.40,'aubergine-ribbed-sheet')
   if k<3:
    # Fixed switchback stairwell, real half landing and both z directions,
    # all levels retain same shaft opening and unobstructed step access.
    zf=-4.98;zr=-1.65;mid=y+1.775
    stair_z(a,-5.30,-3.86,zf,zr,y,mid,11,'dark-oak-board')
    slab(a,-5.36,-2.19,zr,zr+1.10,mid,k='dark-oak-board')
    stair_z(a,-3.70,-2.25,zr,zf,mid,y+3.55,11,'dark-oak-board')
    rail(a,[-5.30,mid,zr+1.10],[-2.25,mid,zr+1.10],posts=.95,style='oxide-rail',top='brass-handrail')
 # Upper roof skeletal monitor and partial roof only, no occlusion of open
 # lower publishing verandas.
 for z in [-5.9,-3.85,-1.8]:
  broad_cross_frame(a,5.85,z,14.17,15.7,support=False,style='rosewood-post',purlin='green-steel-channel')
 for xa,xb in [(-6,-2.9),(2.1,6)]:
  ry=lambda x:14.22+1.53*(1-abs(x)/6.)
  roof_x(a,xa,xb,-6.25,.16,ry(xa),ry(xb),'aubergine-ribbed-sheet',.16)
 return a

def circular_omegamot_profile(outer,inner,span):
 return radial_section(outer,inner,span)
def kiln_firing_rotunda():
 a=[];X=10.9;Z=8.2;deliberate_floor(a,X,Z,base='blue-gray-drainage-stone')
 # Long shell enclosing a circular walk-through firing core, with chimney
 # collar tower and elevated firing gallery: not a prior three-bay kiln facade.
 for i,(x0,x1) in enumerate([(-10.55,-4.4),(4.4,10.55)]):
  for z in [-7.9,7.9]:
   q=[]
   for b in range(2):
    A=x0+(x1-x0)*b/2;B0=x0+(x1-x0)*(b+1)/2
    through_window(q,A,B0,0,3.55,z,seed=i+b,shell='washed-red-brick')
    through_window(q,A,B0,3.55,6.9,z,seed=2+i+b,shell='kiln-oxide-shell')
   a.extend(q)
  # Existing model open central openings face actual furnace core.
  for z in [-7.5,-2.5,2.5,7.5]:
   x=x0+.2 if i==0 else x1-.20
   a.extend([B('civic-travertine',[x-.25,0,z-.27],[x+.25,.6,z+.27]),B('rust-red-i-beam',[x-.15,.6,z-.15],[x+.15,9.1,z+.15])])
  # Real rectangular openings, including sloped approach clearance.
  xa,xb=(-10.36,-8.42) if i==0 else (8.42,10.36)
  slab(a,x0,xa,-7.7,7.7,3.56,k='cream-terrazzo')
  slab(a,xb,x1,-7.7,7.7,3.56,k='cream-terrazzo')
  slab(a,xa,xb,-7.7,-6.37,3.56,k='cream-terrazzo')
  slab(a,xa,xb,-.67,7.7,3.56,k='cream-terrazzo')
  for x in [xa+.045,xb-.045]:
   rail(a,[x,3.56,-6.37],[x,3.56,-.67],posts=1.03,style='oxide-rail',top='brass-handrail')
  rail(a,[xa,3.56,-6.37],[xb,3.56,-6.37],posts=.99,style='oxide-rail',top='brass-handrail')
  for zz in [-7.7,7.7]:rail(a,[x0+.15,3.56,zz],[x1-.15,3.56,zz],style='oxide-rail',top='brass-handrail')
  inner=x1-.12 if i==0 else x0+.12
  rail(a,[inner,3.56,-7.7],[inner,3.56,7.7],style='oxide-rail',top='brass-handrail')
 # Actual annular masonry kiln shell divided into 16 curved closed segments.
 # Two opposite real charging openings remain at ground level.
 for Y0,Y1,outer,inner,sty in [(0.25,2.8,3.55,2.25,'kiln-fired-oxide-masonry'),
 (2.8,4.2,3.55,2.27,'kiln-blackened-refractory'),(4.2,5.22,3.30,2.04,'kiln-fired-oxide-masonry'),
 (5.22,6.12,2.76,1.56,'kiln-fired-oxide-masonry'),(6.12,6.92,2.12,1.04,'kiln-blackened-refractory')]:
  n=round(Y0*10)
  key=f'kiln-curved-vault-{n}';STYLE_MESH[key]=(circular_omegamot_profile(outer,inner,21.9),sty)
  for ang in np.arange(0,360,22.5):
   if Y0<2.8 and (abs(ang)<1 or abs(ang-180)<1):continue
   a.append((key,transform([0,(Y0+Y1)*.5,0],float(ang),(1,Y1-Y0,1))))
 # Actual ceramic flue annular chimney open top (not sealed decorative drum).
 for i,(Y,R0,R1) in enumerate([(7.0,1.35,.92),(8.5,1.22,.82),(10.1,1.15,.76),(11.6,1.1,.73)]):
  key='firing-stack-sector-'+str(i);STYLE_MESH[key]=(radial_section(R0,R1,21.93),'kiln-blackened-refractory' if i%2 else 'kiln-fired-oxide-masonry')
  for ang in np.arange(0,360,22.5):a.append((key,transform([0,Y+.72,0],float(ang),(1,1.45,1))))
 # Radial firing gallery deck with proper real inner radius, outer guard.
 for i,ang in enumerate(np.arange(0,360,22.5)):
  key='firing-gallery-sector';STYLE_MESH.setdefault(key,(radial_section(4.65,3.56,22.40),'warm-civic-travertine'))
  a.append((key,transform([0,3.42,0],float(ang),(1,.28,1))))
  t=math.radians(ang);u=math.radians(ang+22.5)
  p=[4.50*math.sin(t),3.6,4.50*math.cos(t)];q=[4.5*math.sin(u),3.6,4.5*math.cos(u)]
  rail(a,p,q,posts=.95,style='oxide-rail',top='brass-handrail')
 # Actual paired connecting floors left/right, and non-crossing service
 # ladders at far shell ends connecting original independent model floor.
 for x0,x1 in [(-4.4,-3.75),(3.75,4.4)]:slab(a,x0,x1,-1.6,1.6,3.56)
 for x0,x1 in [(-10.25,-8.55),(8.55,10.25)]:
  stair_z(a,x0,x1,-6.3,-.7,0,3.56,20,'station-stone')
  for x in [x0+.08,x1-.08]:rail(a,[x,0,-6.3],[x,3.56,-.7],style='oxide-rail',top='brass-handrail',posts=.9)
 # Broad working galleries with refractory storage walls and actual
 # heavy ceramic preparation tables. Leave central ring and approach clear.
 for sx in [-1,1]:
  x=sx*7.55
  for z in [-4.6,-1.65,2.15,5.0]:
   a.append(B('mass-ochre',[x-.80,3.56,z-.48],[x+.8,3.76,z+.48]))
   a.append(B('refractory-black-shell',[x-.50,3.75,z-.35],[x+.5,4.49,z+.35]))
   a.append(B('station-stone',[x-.84,4.47,z-.56],[x+.84,4.66,z+.56]))
   for i in range(3):
    yy=4.66+i*.24;xx=x-.52+i*.15
    a.append(B('plum-ceramic',[xx,yy,z-.36],[xx+.90,yy+.18,z+.36]))
  for z in [-6.3,6.6]:
   # Tall actual load-bearing smoke duct tower with narrow masonry returns.
   a.append(B('kiln-oxide-shell',[x-.36,3.56,z-.37],[x+.36,7.25,z+.37]))
   a.append(('blackened-chimney',transform([x,7.83,z],0,(.75,1.40,.75))))
   a.append(R('galvanized-exhaust-drum',[x,7.2,z],[sx*4.72,7.2,z],.24))
  # Bronze-colored under-window beams and external masonry buttresses
  # support the far unbroken side of the large circulation gallery.
  for z in [-6.4,-3.2,0,3.2,6.4]:
   xx=sx*10.34
   a.append(B('washed-red-brick',[xx-.26,0,z-.26],[xx+.26,3.56,z+.26]))
   a.append(B('station-stone',[xx-.32,3.36,z-.32],[xx+.32,3.62,z+.32]))
 # Tall shed roof full steel truss, central large void around smoke tower.
 for z in [-7.8,-4.9,4.9,7.8]:
  broad_cross_frame(a,10.3,z,9.05,11.5,style='rust-red-i-beam',purlin='green-steel-channel',support=False)
 ry=lambda x:9.20+2.45*(1-abs(x)/10.5)
 for xa,xb in [(-10.5,-4.92),(4.92,10.5)]:
  roof_x(a,xa,xb,-8.05,8.05,ry(xa),ry(xb),'slate-corrugated-roof',.17)
 for za,zb in [(-8.05,-4.15),(4.15,8.05)]:
  for xa,xb in [(-4.92,0),(0,4.92)]:roof_x(a,xa,xb,za,zb,ry(xa),ry(xb),'aubergine-ribbed-sheet',.17)
 return a

MODELS=[
 ('stepped-thermal-court-water-galleries','Open ascending civic thermal court with six tiled water troughs, real connected broad steps and elevated ventilation arcade; original independently designed complete public architecture.',raised_thermal_court),
 ('dye-wash-sluice-hanging-gallery-court','Asymmetric independent dye/washing court, three raised hanging galleries, real sluice crossing and open service stairs.',dye_sluice_bridge_court),
 ('open-radial-panoramic-civic-stair-terrace','Uncovered panoramic public radial civic stair terrace, concentric stepped seating and true diagonal aisle treads, open upper arcade.',open_radial_civic_stair),
 ('stepped-four-level-woodblock-printing-veranda','Stepped urban four-level printing workshops with open verandas, real perforated masonry walls, print press/table and paper drying racks.',stepped_woodblock_print_veranda),
 ('circular-updraft-kiln-rotunda-firing-hall','Large circular annular articulated kiln core with actual charging openings, open chimney stack, elevated firing gallery and surrounding long industrial shell.',kiln_firing_rotunda),
]
if __name__=='__main__':
 import sys
 chosen=sys.argv[1:]
 results=[]
 for name,desc,fn in MODELS:
  if chosen and name not in chosen:continue
  n=fn();r=glb(name,desc,n);results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 if len(results)==len(MODELS):
  manifest={'scope':'Five independent source-neutral original standalone architecture GLBs. No source geometry or identifiers, no actual city placement, no gameplay or native capture claim. Original generated PBR base and normal maps.', 'modelCount':len(results),'actualTotalModelBytes':sum(x['bytes'] for x in results),'actualTotalInstanceTriangles':sum(x['actualInstanceTriangleCount']for x in results),'models':results}
  (O/'generic-model-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');(O/'sha256.txt').write_text('\n'.join(x['sha256']+'  models/'+x['model']for x in results)+'\n')
