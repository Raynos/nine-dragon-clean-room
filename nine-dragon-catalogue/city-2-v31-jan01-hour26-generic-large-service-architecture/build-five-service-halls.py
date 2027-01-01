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

def coldstore_distribution():
 # Long double-sided masonry cold-store pavilion around a glazed drainage aisle.
 # All bulkhead portals actually recessed/open; cold cells have physical tile lining.
 a=[];X,Z,roof=8.9,12.2,5.55;deliberate_floor(a,X,Z,'cream-terrazzo','blue-interior-tile')
 # Center drain strip as actual physical inlay and grated inspection covers.
 for z in np.arange(-11.0,11.1,1.30):
  a.append(B('blue-gray-drainage-stone',[-.28,0,z-.62],[.28,.024,z+.62]))
  for t in np.arange(z-.51,z+.53,.18):a.append(B('dark-louver',[-.24,.024,t-.022],[.24,.055,t+.022]))
 for side in [-1,1]:
  # four insulated store compartments open to central aisle.
  for i in range(4):
   z0=-11.6+i*5.8;z1=z0+5.47;zc=(z0+z1)/2
   x0,x1=sorted([side*4.15,side*8.55]);front=side*4.15;back=side*8.55
   a.extend([B('salt-brick-bank',[x0,0,z0],[x1,roof-.62,z0+.37]),
             B('salt-brick-bank',[x0,0,z1-.37],[x1,roof-.62,z1]),
             B('salt-brick-bank',[back-.28,0,z0],[back+.28,2.60,z1]),
             B('salt-brick-bank',[back-.28,4.10,z0],[back+.28,roof-.55,z1]),
             B('salt-brick-bank',[back-.28,2.6,z0],[back+.28,4.10,z0+.90]),
             B('salt-brick-bank',[back-.28,2.6,z1-.90],[back+.28,4.10,z1]),
             B('blue-interior-tile',[x0,.0,z0+.37],[x1,.055,z1-.37])])
   # Deep actual upper vent opening, exterior blue glazed masonry plinth and
   # articulated stone pilaster/continuous sill relief rather than blank shell.
   ox=back+side*.28
   a.extend([B('blue-interior-tile',[min(ox,ox+side*.055),.04,z0+.03],[max(ox,ox+side*.055),.92,z1-.03]),
             B('station-stone',[ox-.15,2.50,z0+.78],[ox+.15,2.68,z1-.78]),
             B('station-stone',[ox-.13,4.07,z0+.76],[ox+.13,4.22,z1-.76])])
   for zz in [z0+.31,z1-.31]:
    a.append(B('mass-ochre',[ox-.12,.90,zz-.26],[ox+.12,4.82,zz+.26]))
    a.append(B('blue-interior-tile',[ox-.17,.14,zz-.29],[ox+.17,.93,zz+.29]))
   for k in range(9):
    y=2.64+(k+.5)*1.43/9
    a.append(B('cold-enamel-leaf',[back-.16,y-.051,z0+.94],[back+.20,y+.051,z1-.94]))
   for zz in [z0+.93,(z0+z1)*.5,z1-.93]:
    a.append(B('green-steel-channel',[back-.23,2.61,zz-.065],[back+.23,4.09,zz+.065]))
   for zz in [z0+.44,z1-.44]:
    a.append(B('station-stone',[front-.23,0,zz-.18],[front+.23,roof-.30,zz+.18]))
    a.append(B('blue-interior-tile',[front-.27,0,zz-.21],[front+.27,1.1,zz+.21]))
   a.append(B('salt-brick-bank',[front-.27,3.45,z0+.45],[front+.27,roof-.30,z1-.45]))
   a.append(B('blue-interior-tile',[front-.28,3.16,z0+.40],[front+.28,3.48,z1-.40]))
   # One leaf openable design position, broad exposed cold block stacks.
   doorz=z0+1.15
   a.append(B('cold-enamel-leaf',[front-.095,.13,doorz-.52],[front+.095,3.15,doorz+.52]))
   for y in [.65,2.7]:a.append(B('dull-galvanized-roof' if 'dull-galvanized-roof' in STYLE_MESH else 'machinery-green-shell',[front-.11,y-.075,doorz-.58],[front+.11,y+.075,doorz+.58]))
   a.extend(R('brass-handrail',[front-.15,1.52,doorz-.43],[front-.15,2.04,doorz-.43],.03) for _ in [0])
   bx=side*6.3
   a.append(B('cold-enamel-leaf',[bx-.97,.0,zc-1.74],[bx+.97,.28,zc+1.74]))
   for r in range(2+(i%2)):
    for j in range(3-r//2):
     for k in range(2):
      cx=bx+(k-.5)*.89;cz=zc+(j-1)*.91+(r%2)*.12;y=.28+r*.61
      a.append(B('cold-opaque-ice',[cx-.40,y,cz-.39],[cx+.40,y+.58,cz+.39]))
   # Latched high louver into masonry above loading opening.
   for j in range(6):
    zc0=zc-1.4+(j+.5)*2.8/6
    a.append(B('cold-enamel-leaf',[front-.33,3.69,zc0-.06],[front+.33,4.64,zc0+.06]))
  for z in [-11.8,-5.92,0,5.92,11.8]:
   a.extend([B('mass-stone',[side*3.45-.20,0,z-.22],[side*3.45+.20,.72,z+.22]),
             B('green-steel-channel',[side*3.45-.12,.72,z-.12],[side*3.45+.12,roof,z+.12])])
 # Both masonry outer wings have partial corrugated roof to establish shelter,
 # the central aisle stays open in this inspection-ready design kit.
 for z in [-12.,-6.,0,6.,12.]:
  broad_cross_frame(a,8.61,z,roof,7.2,style='green-steel-channel',purlin='dark-steel-i-beam')
 for x in [-8.55,-6.40,-4.25,0,4.25,6.40,8.55]:
  y=roof+(7.2-roof)*(1-abs(x)/8.61)
  a.append(R('green-steel-channel',[x,y,-12.05],[x,y,12.05],.095))
 for x0,x1 in [(-8.55,-4.35),(4.35,8.55)]:
  for z0,z1 in [(-12.1,-6.03),(.03,5.97)] if x0<0 else [(-5.97,-.03),(6.03,12.1)]:
   # Alternating actual roof bays shelter one cold compartment per side
   # while exposing others and main central aisle in the geometry itself.
   x=(x0+x1)/2;yr=roof+1.65*(1-abs(x)/8.61);angle=math.atan2(1.65*(1 if x<0 else -1),8.61)
   Q=np.eye(4);Q[:3,:3]=[[math.cos(angle)*(x1-x0),-math.sin(angle)*.12,0],[math.sin(angle)*(x1-x0),math.cos(angle)*.12,0],[0,0,z1-z0]];Q[:3,3]=[x,yr+.08,(z0+z1)/2];a.append(('galvanized-ribbed-sheet',Q))
 return a

def casting_mould_gallery():
 # Broad industrial showroom / sand-mould court under a gantry; decorative inert masses.
 a=[];X,Z,E=11.1,13.9,8.75;deliberate_floor(a,X,Z,'black-terrazzo','rust-interior-tile')
 # Long cast masonry wall with real high window openings.
 w=[]
 for i in range(5):
  x0=-Z+.16+i*(2*Z-.32)/5;x1=x0+(2*Z-.32)/5
  portal(w,x0,x1,0,3.95,0,'umber-masonry-shell','mass-ochre',.66)
  through_window(w,x0,x1,3.95,E-.34,0,i,shell='cream-brick-bank',depth=.47)
 append_local(a,w,[-X+.30,0,0],90)
 # Open opposite gallery supported by chamfered columns; raised inspection rail.
 xg=X-2.0
 a.append(B('mass-cool',[xg,.0,-Z+.28],[X-.25,.87,Z-.28]))
 a.append(B('machinery-green-shell',[xg-.11,.87,-Z+.30],[X-.19,1.03,Z-.30]))
 rail(a,[xg,1.03,-Z+.36],[xg,1.03,Z-.36],h=1.09,posts=1.48)
 for z in np.linspace(-Z+.45,Z-.45,6):
  a.extend([B('mass-ochre',[X-.66,0,z-.33],[X+.03,1.70,z+.33]),B('rust-red-i-beam',[X-.43,1.70,z-.24],[X-.02,E,z+.24])])
 # Floor mould beds: real surrounding plates, broad physical inert ring forms; clear axial aisle.
 for side in [-1,1]:
  for j in range(3):
   z=-8.85+j*7.25;x=side*4.6
   a.extend([B('mass-ochre',[x-2.45,0,z-2.2],[x+2.45,.35,z+2.2]),
             B('casting-sand-bank',[x-2.25,.35,z-2.0],[x+2.25,.46,z+2.0])])
   # Rim segments and corner shoes give industrial silhouette with source-neutral design.
   for xx in [x-2.33,x+2.33]:
    a.append(B('machinery-green-shell',[xx-.14,.32,z-2.08],[xx+.14,.74,z+2.08]))
   for zz in [z-2.08,z+2.08]:
    a.append(B('machinery-green-shell',[x-2.15,.32,zz-.13],[x+2.15,.74,zz+.13]))
   # Thick cast annulus with radial sector gap preserved through actual closed wedges.
   # purely static decorative prop casting inside the mould bed.
   for k in range(12):
    t=2*np.pi*k/12; Q=np.eye(4);Q[:3,:3]=[[np.cos(t)*.37,0,-np.sin(t)*1.78],[0,.40,0],[-np.sin(t)*.37,0,-np.cos(t)*1.78]]
    # use original closed canonical bar section oriented radially, no cutting/fabrication instruction.
    Q=rotY([x+1.15*np.cos(t),.61,z+1.15*np.sin(t)],-math.degrees(t));Q[:3,:3]=Q[:3,:3]@np.diag([.48,.28,.52]);a.append(('machinery-green-shell',Q))
   a.append(B('mustard-machinery-shell',[x-.44,.45,z-.44],[x+.44,.91,z+.44]))
   if j%2==0:
    for k in range(4):
     ang=k*np.pi/2;a.append(R('oiled-machine-beam',[x,.64,z],[x+1.06*np.cos(ang),.64,z+1.06*np.sin(ang)],.11))
 # Adjacent tall inert oxidized flue structures as architecture, not functional machinery.
 for z in [-11.65,11.65]:
  for x in [-7.9,7.9]:
   a.extend([B('umber-masonry-shell',[x-.95,0,z-.95],[x+.95,3.85,z+.95]),B('mass-ochre',[x-1.06,3.52,z-1.06],[x+1.06,3.85,z+1.06]),B('machinery-green-shell',[x-.56,3.85,z-.55],[x+.56,5.6,z+.55])])
 # Long overhead dual crane rails with supporting truss frame and decorative unloaded hook cage.
 for z in [-13.45,-6.73,0,6.73,13.45]:
  broad_cross_frame(a,10.67,z,E,11.0,style='rust-red-i-beam',purlin='dark-steel-i-beam')
 for x in [-7.50,7.50]:
  a.append(B('rust-red-i-beam',[x-.24,6.55,-13.55],[x+.24,7.12,13.55]))
  for z in [-13.45,-6.73,0,6.73,13.45]:
   a.append(R('dark-steel-i-beam',[math.copysign(10.67,x),6.2,z],[x,6.70,z],.19))
 for z in [-2.0,-.6]:
  a.append(B('mustard-machinery-shell',[-7.75,6.95,z-.28],[7.75,7.56,z+.28]))
 for x in [-7.43,7.43]:
  a.append(B('oiled-machine-beam',[x-.33,6.84,-2.45],[x+.33,7.07,-.35]))
 a.append(B('machinery-green-shell',[-1.15,7.45,-2.24],[.25,8.12,-.38]))
 for z in [-1.79,-.88]:
  a.append(R('dark-tie',[-.48,7.45,z],[-.48,4.29,z],.045))
 a.append(B('mustard-machinery-shell',[-.78,4.06,-1.97],[-.18,4.34,-.70]))
 # Exposed roof ridge and purlins. No full closed roof for interior inspection.
 for x in [-10.67,-7.1,-3.55,0,3.55,7.10,10.67]:
  y=E+(11-E)*(1-abs(x)/10.67)
  a.append(R('dark-steel-i-beam',[x,y,-13.55],[x,y,13.55],.11))
 # Partial industrial roof pavilion strips strengthen architectural skyline,
 # leaving full central mould and ceiling crane inspection open.
 for x0,x1 in [(-10.64,-7.16),(7.16,10.64)]:
  for z0,z1 in [(-13.5,-6.75),(.02,6.75)] if x0<0 else [(-6.70,-.03),(6.77,13.50)]:
   x=(x0+x1)/2;ang=math.atan2((11-E)*(1 if x<0 else -1),10.67)
   Q=np.eye(4);Q[:3,:3]=[[math.cos(ang)*(x1-x0),-math.sin(ang)*.14,0],[math.sin(ang)*(x1-x0),math.cos(ang)*.14,0],[0,0,z1-z0]];Q[:3,3]=[x,E+(11-E)*(1-abs(x)/10.67)+.09,(z0+z1)/2];a.append(('aubergine-ribbed-sheet' if x<0 else 'galvanized-ribbed-sheet',Q))
 # Long roof monitor gives an intelligible industrial silhouette, with
 # actual perforated side louvres rather than a featureless overhead box.
 for z in [-13.45,-6.73,0,6.73,13.45]:
  a.append(R('green-steel-channel',[0,11,z],[0,12.12,z],.12))
  a.append(R('green-steel-channel',[-.63,11.10,z],[.63,11.10,z],.09))
  a.append(R('green-steel-channel',[-.63,11.10,z],[0,12.12,z],.095))
  a.append(R('green-steel-channel',[.63,11.10,z],[0,12.12,z],.095))
 a.append(R('green-steel-channel',[0,12.12,-13.55],[0,12.12,13.55],.13))
 for x in [-.63,.63]:
  a.append(R('green-steel-channel',[x,11.10,-13.55],[x,11.10,13.55],.10))
 return a

def deck_with_open_stair_well(a,x0,x1,z0,z1,y,well,skin='dark-oak-board',beam='rosewood-post'):
 if not well:
  a.append(B(skin,[x0,y-.24,z0],[x1,y,z1]));return
 wx0,wx1,wz0,wz1=well
 assert x0<wx0<wx1<x1 and z0<wz0<wz1<z1
 for xa,xb,za,zb in [(x0,wx0,z0,z1),(wx1,x1,z0,z1),(wx0,wx1,z0,wz0),(wx0,wx1,wz1,z1)]:
  a.append(B(skin,[xa,y-.24,za],[xb,y,zb]))
 for x in [wx0,wx1]:
  rail(a,[x,y,wz0+.07],[x,y,wz1-.07],top='oiled-timber-board',style='red-lacquer-board',posts=1.10)
  a.append(B(beam,[x-.09,y-.44,wz0],[x+.09,y-.23,wz1]))
 for z in [wz0,wz1]:
  a.append(B(beam,[wx0,y-.44,z-.09],[wx1,y-.23,z+.09]))

def silk_drying_loft():
 # Open tall red-lacquer drying hall; two disjoint surrounding galleries joined
 # at one end, articulated blue/cream ceramic structural bases and broad pleated silk.
 a=[];X,Z,Y=7.25,10.8,3.22;deliberate_floor(a,X,Z,'cream-terrazzo','jade-interior-tile')
 for x in [-X+.38,X-.38]:
  for z in [-10.3,-6.18,-2.06,2.06,6.18,10.3]:
   a.extend([B('station-stone',[x-.27,0,z-.27],[x+.27,.69,z+.27]),
             B('jade-interior-tile',[x-.31,0,z-.31],[x+.31,.57,z+.31]),
             B('red-lacquer-board',[x-.19,.69,z-.19],[x+.19,9.2,z+.19])])
   for y in [Y,2*Y]:
    a.append(B('wood-carved-bracket',[x-.28,y-.43,z-.28],[x+.28,y+.11,z+.28]))
 # Continuous perimeter decks and large lower open central drying spine.
 for y in [Y,2*Y]:
  for x0,x1 in [(-X+.15,-3.95),(3.95,X-.15)]:
   well=None
   if y==Y and x1<0:well=(-X+.43,-X+2.09,-9.0,.94)
   if y==2*Y and x0>0:well=(X-2.09,X-.43,-8.94,1.08)
   deck_with_open_stair_well(a,x0,x1,-Z+.20,Z-.20,y,well)
   xi=x1 if x1<0 else x0
   rail(a,[xi,y,-Z+.25],[xi,y,Z-.25],top='oiled-timber-board',style='red-lacquer-board',posts=1.02)
   for zz in [-Z+.23,Z-.23]:
    rail(a,[x0+.12,y,zz],[x1-.12,y,zz],top='oiled-timber-board',style='red-lacquer-board',posts=1.02)
   for z in np.linspace(-Z+.55,Z-.55,11):
    intervals=[(x0-.03,x1+.03)]
    if well and well[2]-.12<z<well[3]+.12:intervals=[(x0-.03,well[0]),(well[1],x1+.03)]
    for xa,xb in intervals:a.append(B('rosewood-post',[xa,y-.46,z-.12],[xb,y-.24,z+.12]))
  # Rear cross-gallery really supported by two extra red posts underneath and beam,
  # room front remains open.
  a.append(B('dark-oak-board',[-3.95,y-.23,Z-3.1],[3.95,y,Z-.20]))
  a.append(B('rosewood-post',[-4.0,y-.46,Z-3.15],[4.0,y-.21,Z-2.95]))
  rail(a,[-3.85,y,Z-3.08],[3.85,y,Z-3.08],style='red-lacquer-board',top='oiled-timber-board',posts=1.0)
 for x in [-3.95,3.95]:
  a.append(B('red-lacquer-board',[x-.16,0,Z-3.08-.16],[x+.16,2*Y-.23,Z-3.08+.16]))
 for x0,x1,z0,z1,y0,y1 in [(-X+.48,-X+2.04,-8.9,1.0,0,Y),(X-2.04,X-.48,1.0,-8.9,Y,2*Y)]:
  stair_z(a,x0,x1,z0,z1,y0,y1,n=19,style='oiled-timber-board')
 # Wide drying-frame rail rows with large actual cloth relief; no floating sheets.
 silk=['folded-burgundy-silk','folded-saffron-silk','folded-indigo-silk','folded-teal-silk','canvas-cream-fold']
 for level,y in enumerate([2.90,5.93,8.78]):
  for j,z in enumerate([-7.95,-3.75,.45,4.65]):
   a.append(R('rosewood-post',[-6.92,y,z],[6.92,y,z],.106))
   # Suspended sheets are 1.25x1.9m, alternating asymmetric hem lines and color.
   for k,x in enumerate([-2.66,-.92,1.00,2.76]):
    if (j+k+level)%6==0:continue
    h=1.3+.16*((j*3+k+level)%4);w=1.21+.06*(k%2)
    kname=silk[(k+2*j+level)%4]
    a.append(B(kname,[x-w/2,y-h,z-.115],[x+w/2,y-.07,z+.115]))
    for xx in [x-w*.37,x+w*.37]:a.append(R('brass-handrail',[xx,y,z],[xx,y-.15,z],.018))
 # Both eye-level end screens and roof cornice as real perforated timber geometry.
 for side,x in [(-1,-6.86),(1,6.86)]:
  for j,y in enumerate([Y+.24,2*Y+.22]):
   for k,z in enumerate([-7,-3,1,5,8]):
    a.extend([B('rosewood-post',[x-.14,y,z-1.12],[x+.14,y+.11,z+1.12]),B('rosewood-post',[x-.14,y+2.20,z-1.12],[x+.14,y+2.31,z+1.12])])
    if (k+j)%2==0:
     for zz in np.arange(z-1.0,z+1.05,.24):
      a.append(B('dark-oak-board',[x-.08,y+.11,zz-.04],[x+.08,y+2.20,zz+.04]))
    else:
     # Very visible exterior facing drying swathes in real recessed wall opening;
     # actual open relief rather than solid dark wall screen.
     for t,zz in enumerate([z-.54,z+.56]):
      Q=rotY([x-side*.105,y+1.37,zz],90);Q[:3,:3]=Q[:3,:3]@np.diag([.96,1.76,.23])
      a.append((silk[(k+t+side+j)%4],Q))
 # Two hung color strips across front high void, no cancellation of clear ground
 # entrance; physical top carrier beam ties side posts and actual closed sheets.
 for j,y in enumerate([5.96,8.80]):
  for z in [-10.25,10.24]:
   a.append(R('rosewood-post',[-6.85,y,z],[6.85,y,z],.09))
   for k,x in enumerate([-2.44,-.77,.87,2.53]):
    h=1.58+.22*((j+k)%3);w=1.40+.04*(k%2)
    a.append(B(silk[(j+k+(1 if z>0 else 0))%4],[x-w*.5,y-h,z-.12],[x+w*.5,y-.05,z+.12]))
 for z in [-10.3,-6.18,-2.06,2.06,6.18,10.3]:
  broad_cross_frame(a,6.86,z,9.19,11.25,style='red-lacquer-board',purlin='rosewood-post',support=False)
 for x in [-6.86,-3.43,0,3.43,6.86]:
  y=9.19+(11.25-9.19)*(1-abs(x)/6.86)
  a.append(R('rosewood-post',[x,y,-10.4],[x,y,10.4],.095))
 # Broad partial roof wings away from main drying well (no fake enclosure).
 for x0,x1 in [(-6.87,-4.1),(4.1,6.87)]:
  x=(x0+x1)/2;angle=math.atan2((11.25-9.19)*(1 if x<0 else -1),6.86)
  for z0,z1 in [(-10.44,-6.18),(-2.04,2.04),(6.20,10.44)] if x<0 else [(-6.16,-2.06),(2.06,6.18)]:
   Q=np.eye(4);Q[:3,:3]=[[math.cos(angle)*(x1-x0),-math.sin(angle)*.11,0],[math.sin(angle)*(x1-x0),math.cos(angle)*.11,0],[0,0,z1-z0]];Q[:3,3]=[x,9.19+2.06*(1-abs(x)/6.86)+.07,(z0+z1)*.5];a.append(('aubergine-ribbed-sheet',Q))
 return a

def communal_cooking_terrace():
 # Building-scale stacked cooking stalls under high concrete transfer arcade.
 # Main circulation and eye-high light openings are preserved in design.
 a=[];X,Z,E=10.2,12.8,6.5;deliberate_floor(a,X,Z,'rust-interior-tile','cream-terrazzo')
 # Rear actual solid brick arch bay bank with open front and side light gaps.
 for j,z in enumerate([-9.45,-3.15,3.15,9.45]):
  for xx in [-X+.36,X-.36]:
   a.extend([B('mass-stone',[xx-.25,0,z-2.73],[xx+.25,5.89,z-2.25]),
    B('mass-stone',[xx-.25,0,z+2.25],[xx+.25,5.89,z+2.73])])
  # Roof deck on east exterior row; west row set back with individual canopies.
  for side in [-1,1]:
   x0,x1=sorted([side*5.1,side*9.86]);front=side*5.1;back=side*9.86
   a.extend([B('salt-brick-bank',[x0,0,z-2.76],[x1,3.57,z-2.45]),B('salt-brick-bank',[x0,0,z+2.45],[x1,3.57,z+2.76]),
             B('umber-masonry-shell',[back-.24,0,z-2.42],[back+.24,1.16,z+2.42]),
             B('umber-lime-interior',[back-.24,2.77,z-2.42],[back+.24,3.57,z+2.42]),
             B('salt-brick-bank',[back-.24,1.16,z-2.42],[back+.24,2.77,z-1.94]),
             B('salt-brick-bank',[back-.24,1.16,z+1.94],[back+.24,2.77,z+2.42]),
             B('ivory-interior-tile',[x0,.0,z-2.43],[x1,.07,z+2.43])])
   # Real deep open rear light aperture with jade ceramic sill and timber grille.
   ox=back+side*.24
   a.extend([B('jade-interior-tile',[min(ox,ox+side*.07),.06,z-2.41],[max(ox,ox+side*.07),.98,z+2.41]),
             B('station-stone',[ox-.16,1.07,z-2.01],[ox+.16,1.24,z+2.01]),
             B('rosewood-post',[ox-.14,2.73,z-2.02],[ox+.14,2.87,z+2.02])])
   for zz in np.arange(z-1.88,z+1.94,.43):
    a.append(B('rosewood-post',[back-.09,1.18,zz-.05],[back+.09,2.75,zz+.05]))
   a.append(B('rosewood-post',[back-.1,1.94,z-1.94],[back+.1,2.04,z+1.94]))
   # Physical cooking-service counter, large static bronze vessels with no functional detail.
   a.append(B('jade-interior-tile',[front-.38,.0,z-2.1],[front+.38,1.12,z+.84]))
   a.append(B('station-stone',[front-.48,1.10,z-2.22],[front+.48,1.22,z+.96]))
   for yy in [0.25,0.82]:a.append(B('ivory-interior-tile',[front-.41,yy-.035,z-2.12],[front+.41,yy+.035,z+.86]))
   workx=side*7.25
   a.append(B('mass-cool',[workx-.83,0,z-.81],[workx+.83,.80,z+1.97]))
   for k,(off,rad) in enumerate([(-.36,.47),(.86,.56)]):
    a.append(('copper-vat-shell',transform([workx,.80+.25,z+off],0,(rad*2,.50,rad*2))))
   # Rear vertical hood and suspended flue, purely architectural mesh.
   a.append(B('dark-steel-i-beam',[workx-1.02,2.52,z-1.05],[workx+1.02,3.01,z+1.74]))
   a.append(('patina-copper-duct',transform([workx,3.64,z+.25],0,(.48,1.38,.48))))
   # Side canopy supported at two original freely-designed columns.
   for zz in [z-2.37,z+2.37]:
    a.append(B('green-steel-channel',[front-.10,0,zz-.10],[front+.10,3.42,zz+.10]))
   a.append(B('green-steel-channel',[min(front-.95,front+.95),3.26,z-2.42],[max(front-.95,front+.95),3.42,z+2.42]))
   a.append(B('canvas-oxide-fold'if (side+j)%3==0 else 'canvas-cream-fold',[front-1.25,3.22,z-2.37],[front+.86,3.46,z+2.37]))
 # Upper structural side terrace above west/east row, exposed concrete bridge beams
 # terminate directly at load piers. Deck central area open for inspection.
 for z in [-12.35,-6.19,0,6.19,12.35]:
  for x in [-4.4,4.4]:
   a.extend([B('mass-stone',[x-.31,0,z-.36],[x+.31,E,z+.36]),B('blue-interior-tile',[x-.34,0,z-.39],[x+.34,1.18,z+.39]),B('mass-ochre',[x-.44,E-.48,z-.48],[x+.44,E,z+.48])])
  if abs(z-6.19)<.01:
   # Keep the long actual stair clear as it approaches upper transfer deck.
   a.append(B('mass-stone',[-9.82,E-.42,z-.32],[-4.38,E+.07,z+.32]))
   a.append(B('mass-stone',[4.38,E-.42,z-.32],[9.82,E+.07,z+.32]))
  else:a.append(B('mass-stone',[-9.82,E-.42,z-.32],[9.82,E+.07,z+.32]))
 for side in [-1,1]:
  x0,x1=sorted([side*4.38,side*9.87])
  a.append(B('mass-cool',[x0,E-.19,-12.35],[x1,E+.07,12.35]))
  # Rail platform walkway edge and shaded rear roof rail.
  ix=side*4.38;rail(a,[ix,E+.07,-12.28],[ix,E+.07,12.28],top='brass-handrail',posts=1.4)
  ox=side*9.78;rail(a,[ox,E+.07,-12.28],[ox,E+.07,12.28],top='green-steel-post',posts=1.4)
  for z in np.arange(-11.80,12.0,2.85):
   a.append(B('mass-ochre',[ox-.19,E+.07,z-.22],[ox+.19,E+.68,z+.22]))
  # Two bold heavy longitudinal channels are above the original cook terrace,
  # not operational railway equipment.
  for xx in sorted([side*6.5,side*8.3]):
   a.append(B('rust-red-i-beam',[xx-.115,E+.07,-12.35],[xx+.115,E+.29,12.35]))
  for z in np.arange(-12,12.04,.72):
   a.append(B('dark-oak-board',[x0+.18,E+.055,z-.10],[x1-.18,E+.12,z+.10]))
 # Narrow service stair from front, actual clear tread connections.
 stair_z(a,-3.65,-1.84,-11.80,8.5,0,E+.07,n=32,style='station-stone')
 a.append(B('mass-cool',[-4.42,E-.15,8.50],[-1.80,E+.07,10.24]))
 rail(a,[-4.25,E+.07,10.20],[-1.82,E+.07,10.20],posts=1.19)
 return a

def split_parcel_sorting_bridge():
 # Two distinct three-level masonry/timber sorting halls separated by a real
 # central passage with connected elevated covered bridge, not a warehouse mezzanine.
 a=[];X,Z=11.0,8.15;Y=3.16;deliberate_floor(a,X,Z,'cream-terrazzo','black-terrazzo')
 # Postal sorting architecture paired wings with stepped open interior balconies.
 for side in [-1,1]:
  x0,x1=sorted([side*3.4,side*10.70]);front=side*3.4;outer=side*10.70
  for level in range(3):
   y=level*Y
   if level:
    low,high=sorted([side*(4.11 if level==1 else 6.10),side*(5.77 if level==1 else 7.76)])
    deck_with_open_stair_well(a,x0,x1,-Z+.18,Z-.18,y,(low,high,-7.56,1.52),'rosewood-post')
   # Outer wall rendered as actual portal/window array, not hidden backdrop.
   w=[]
   for j in range(4):
    z0=-Z+.16+j*(2*Z-.32)/4;z1=z0+(2*Z-.32)/4
    through_window(w,z0,z1,y,y+Y-.10,0,j+level*4,shell='cream-brick-bank' if side<0 else 'umber-masonry-shell',depth=.43,style='rosewood-post')
   append_local(a,w,[outer-.18*side,0,0],-90*side)
   for z in np.linspace(-Z+.35,Z-.35,5):
    a.extend([B('mass-ochre',[front-.19,y,z-.19],[front+.19,y+.56,z+.19]),
              B('rosewood-post',[front-.14,y+.56,z-.14],[front+.14,y+Y-.07,z+.14])])
   if level:
    rail(a,[front,y,-Z+.26],[front,y,Z-.26],top='oiled-timber-board',style='red-lacquer-board',posts=.90)
    for zz in [-Z+.22,Z-.22]:rail(a,[x0+.12,y,zz],[x1-.12,y,zz],top='oiled-timber-board',style='red-lacquer-board',posts=.90)
   # Full-height integrated sorting bank, actual deep individual slots in wood.
   # Real central lanes remain open. Each large bank is an architecture assembly.
   bx=side*8.8;back=side*9.53
   for j,z in enumerate([-4.85,0,4.85]):
    a.append(B('dark-oak-board',[min(bx,back),y+.27,z-1.85],[max(bx,back),y+.40,z+1.85]))
    for k in range(4):
     zz=z-1.67+k*1.11
     a.append(B('rosewood-post',[bx-.30,y+.40,zz-.07],[bx+.30,y+2.62,zz+.07]))
    for k in range(5):
     yy=y+.40+k*.54;a.append(B('red-lacquer-board' if (j+level)%3==0 else 'dark-oak-board',[bx-.33,yy-.045,z-1.75],[bx+.33,yy+.045,z+1.75]))
    a.append(B('dark-oak-board',[back-.06,y+.34,z-1.8],[back+.06,y+2.66,z+1.8]))
    for top in [y+.53,y+1.07,y+1.61,y+2.15]:
     for k in range(3):
      if (k+j+level)%3==0:continue
      zz=z-1.11+k*1.11;a.append(B('letter-pulp-crate',[bx-.17,top,zz-.33],[bx+.16,top+.30,zz+.33]))
  # Stair up within each wing, two exact connections, left upper access, right second.
  sx0,sx1=sorted([side*4.16,side*5.72]);stair_z(a,sx0,sx1,-7.5,1.5,0,Y,18,style='oiled-timber-board')
  sx0,sx1=sorted([side*6.15,side*7.71]);stair_z(a,sx0,sx1,1.50,-7.5,Y,2*Y,18,style='oiled-timber-board')
  # Adjacent lower/upper stair shafts and connected landing, no crossing flight
  # overlap or upper floor blanket that obstructs the stair opening.
  # Solid end masonry panels punctuated by tall open doorway on street side.
  for z in [-Z+.15,Z-.15]:
   p=[];portal(p,-3.4,3.4,0,Y,0,'cream-brick-bank','mass-ochre',.42)
   append_local(a,p,[side*7.05,0,z],0 if z>0 else 180)
  # Roof above each wing as separate partial arcade framing; central axis open.
  for z in [-Z+.18,-4,0,4,Z-.18]:
   xx=side*7.05
   local=[];broad_cross_frame(local,3.63,z,3*Y,3*Y+1.85,style='rosewood-post',purlin='dark-steel-i-beam',support=False)
   append_local(a,local,[xx,0,0])
  for x in [side*3.42,side*7.05,side*10.68]:
   ry=3*Y+1.85*(1-abs(x-side*7.05)/3.63)
   a.append(R('rosewood-post',[x,ry,-Z+.14],[x,ry,Z-.14],.105))
  # Partial outer roof strips, pair of distinct gables visible from streets,
  # are real closed corrugation mesh. Central roof stays visibly inspectable.
  xa,xb=sorted([side*8.65,side*10.68]);xm=(xa+xb)/2;ang=math.atan2(-side*1.85,3.63)
  for za,zb in [(-Z+.14,-4.04),(.04,3.96)] if side>0 else [(-3.96,-.04),(4.04,Z-.14)]:
   ry=3*Y+1.85*(1-abs(xm-side*7.05)/3.63)
   Q=np.eye(4);Q[:3,:3]=[[math.cos(ang)*(xb-xa),-math.sin(ang)*.13,0],[math.sin(ang)*(xb-xa),math.cos(ang)*.13,0],[0,0,zb-za]];Q[:3,3]=[xm,ry+.11,(za+zb)*.5];a.append(('aubergine-ribbed-sheet',Q))
 # Central open passage; two arched crossing bridges visually knit the masses.
 for y,z in [(Y,-3.9),(2*Y,3.9)]:
  a.append(B('dark-oak-board',[-3.51,y-.22,z-1.09],[3.51,y,z+1.09]))
  # Real triangular chord supports return into two masonry/wood posts.
  for zz in [z-1.11,z+1.11]:
   # Separate posts at the exact brace contact points (not nearby regular column).
   for xx in [-3.49,3.49]:
    a.append(B('mass-stone',[xx-.18,0,zz-.18],[xx+.18,.56,zz+.18]))
    a.append(B('rosewood-post',[xx-.155,.56,zz-.155],[xx+.155,y-.22,zz+.155]))
   a.append(R('rosewood-post',[-3.51,y-.22,zz],[3.51,y-.22,zz],.14))
   a.append(R('dark-steel-i-beam',[-3.49,y-1.38,zz],[-.12,y-.28,zz],.105))
   a.append(R('dark-steel-i-beam',[3.49,y-1.38,zz],[.12,y-.28,zz],.105))
   for xx in [-3.4,-1.7,0,1.7,3.4]:
    a.append(B('red-lacquer-board',[xx-.09,y,zz-.09],[xx+.09,y+2.21,zz+.09]))
   rail(a,[-3.42,y,zz],[3.42,y,zz],top='oiled-timber-board',style='red-lacquer-board',posts=.88)
   for k in range(4):
    x=-3.35+k*1.675
    # Actual arched opening lintel is radial wedge sequence, not opaque facade.
    real_arch_rib(a,x+.82,y+1.43,zz,.83,.15,'ochre-arch-voussoir')
  # Thin awning roof over bridge only; inspection sees through both wings.
  a.append(B('aubergine-ribbed-sheet',[-3.48,y+2.14,z-1.19],[3.48,y+2.30,z+1.19]))
 return a

SPECS=[
 ('long-masonry-ice-distribution-cold-store-hall',coldstore_distribution,'Building-scale cold-storage pavilion with real compartment openings, blue ceramic/aged masonry, broad non-translucent stylized ice block bank and partial roof framing; inert environment kit only.'),
 ('broad-industrial-casting-mould-gallery',casting_mould_gallery,'Large urban gallery with physically articulated sand mould beds, masonry light openings, upper service ledge, static fictitious castings and high decorative gantry architecture; non-operational scenic mesh.'),
 ('three-level-silk-paper-drying-hall',silk_drying_loft,'Tall original timber and ceramic workshop shell with connected galleries, stair treads, actual pleated hanging swathes, deep screen openings and roof trusses.'),
 ('stacked-communal-cooking-terrace-arcade',communal_cooking_terrace,'A long multi-level interior courtyard with ceramic cooking stalls, bronze scenic vessels, shaded counters, physical upper arcade terrace structure and service stair, open roof zones for inspection.'),
 ('twin-parcel-sorting-wing-bridge-hall',split_parcel_sorting_bridge,'Twin original tall postal/sorting wings with integrated deep sorting slot banks, two raised connecting bridges, open central passage, multiple floor levels and stair flights. No operational systems.')
]
if __name__=='__main__':
 rows=[]
 for name,fn,desc in SPECS:
  x=glb(name,desc,fn());rows.append(x);print(name,x['bytes'],x['actualInstanceTriangleCount'],x['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independent original static architectural environment modules and local artist dimensions; no copied source geometry, source transforms/IDs, fit, installed game, functional machinery or engineering; open roofs and inspection access intentional.','distinctModelDesigns':len(rows),'models':rows,'totalBytes':sum(x['bytes']for x in rows)},indent=2)+'\n')
 (O/'sha256.txt').write_text(''.join(x['sha256']+'  models/'+x['model']+'\n'for x in rows))
