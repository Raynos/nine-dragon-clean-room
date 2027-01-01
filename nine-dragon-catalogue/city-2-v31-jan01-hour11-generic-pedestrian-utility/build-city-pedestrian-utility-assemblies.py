"""Original modular pedestrian and utility city infrastructure.
Completely generic source-independent designs in local model coordinates.
Original analytic geometry and generated PBR maps; no game data.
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
   matIDs[m]=len(materials);materials.append({'name':m,'pbrMetallicRoughness':{'baseColorTexture':{'index':ids[0]},'metallicFactor':metal,'roughnessFactor':rough},'normalTexture':{'index':ids[1],'scale':.65}})
  p=np.asarray(mesh.p,'<f4');n=np.asarray(mesh.n,'<f4');uv=np.asarray(mesh.uv,'<f4');idx=np.asarray(mesh.i,'<u4')
  meshes.append({'name':k,'primitives':[{'attributes':{'POSITION':acc(p,'VEC3',5126,34962,True),'NORMAL':acc(n,'VEC3',5126,34962),'TEXCOORD_0':acc(uv,'VEC2',5126,34962)},'indices':acc(idx,'SCALAR',5125,34963),'material':matIDs[m],'mode':4}]})
 bounds=[];tris=0;kindcounts=Counter()
 for i,(k,m) in enumerate(nodes):
  assert np.linalg.det(m[:3,:3])>0;gNodes.append({'mesh':used.index(k),'name':'assembly-%03d-%s'%(i,k),'matrix':m.T.flatten().tolist()});mesh=STYLE_MESH[k][0];p=np.asarray(mesh.p);bounds.extend([p@m[:3,:3].T+m[:3,3]]);tris+=len(mesh.i)//3;kindcounts[k]+=1
 allp=np.concatenate(bounds);j={'asset':{'version':'2.0','generator':'Original modular architectural workshop'},'scene':0,'scenes':[{'nodes':list(range(len(gNodes))),'name':name}],'nodes':gNodes,'meshes':meshes,'materials':materials,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'textures':textures,'images':images,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(data)}]}
 jb=json.dumps(j,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);data.extend(b'\0'*((-len(data))%4));raw=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(data))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(data),b'BIN\0')+data
 p=M/(name+'.glb');p.write_bytes(raw);return {'model':p.name,'description':desc,'sha256':sha(raw),'bytes':len(raw),'actualInstanceTriangleCount':tris,'uniqueMeshTriangleCount':sum(len(STYLE_MESH[k][0].i)//3 for k in used),'closedComponents':len(nodes),'styleCounts':dict(kindcounts),'bounds':[allp.min(0).tolist(),allp.max(0).tolist()],'styleMeshQA':{k:weld_qa(STYLE_MESH[k][0])for k in used}}


def texture(seed,base,style):
 S=160;rng=np.random.default_rng(seed);y,x=np.mgrid[:S,:S]/S;n=rng.normal(0,.025,(S,S));wide=.55*np.sin(2*np.pi*(3*x+.25*np.sin(2*np.pi*y)))+.45*np.cos(2*np.pi*(2*y+.1*np.sin(2*np.pi*2*x)));grain=np.sin(2*np.pi*31*x)*np.sin(2*np.pi*27*y)
 runoff=np.maximum(0,np.sin(2*np.pi*(7*x+.06*np.sin(2*np.pi*y)))-.5)*(.4+.6*y)
 if style=='concrete':
  pores=np.maximum(0,np.sin(2*np.pi*(17*x+.2*np.sin(2*np.pi*y)))*np.cos(2*np.pi*19*y)-.2);h=.025*wide+.025*grain+.04*pores-.025*runoff+n*.5;gain=.91+.10*wide-.16*runoff-.065*pores+.045*grain+n
 elif style=='tile':
  u=(x*4)%1.;v=(y*4)%1.;seam=np.maximum(0,1-np.minimum.reduce([u,1-u,v,1-v])/.042);block=.89+.08*np.sin(2*np.pi*(np.floor(x*4)*.31+np.floor(y*4)*.27));h=.04*block-.09*seam+.006*wide+n*.12;gain=block+.07*wide-.36*seam+.016*grain+n*.5
 elif style=='iron':
  chips=np.maximum(0,wide-.15+n*4);h=.025*chips+.008*grain+n*.3;gain=.9+.08*wide-.22*chips+.019*grain+n
 elif style=='brick':
  lane=np.floor(y*10);u=(x*5+.5*(lane%2))%1.;v=y*10%1;seam=np.maximum(0,1-np.minimum.reduce([u,1-u,v,1-v])/.055);h=.06-.07*seam+.018*grain+n*.5;gain=.92+.09*wide-.4*seam+.06*np.sin(lane*2.6+np.floor(x*5)*2.2)+n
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

def switchback_tower():
 a=[];H=3.4;n=3;W=4.2;D=5.1
 # enclosure core is open where actual stair flights pass. Four anchors,
 # platforms, floor beams, twin return stair paths and slatted rear wall.
 for x in [-W/2,W/2]:
  for z in [-D/2,D/2]:a.append(B('mass-cool',[x-.22,-.2,z-.22],[x+.22,n*H+.28,z+.22]));a.append(B('teal-ceramic-panel',[x-.24,0,z-.24],[x+.24,.85,z+.24]))
 for i in range(n+1):
  y=i*H
  for z in [-D/2,D/2]:a.append(B('mass-stone',[-W/2-.18,y-.28,z-.28],[W/2+.18,y,z+.28]))
  # complete entry platform includes access mouth; no filled stair shaft.
  a.append(B('paving-tread',[-W/2,y-.18,-D/2],[W/2,y,-D/2+.85]));
  if i<n:
   ym=y+H*.5;turnz=D/2-1.05;a.append(B('paving-tread',[-W/2,ym-.23,turnz],[W/2,ym,D/2]));flight(a,-W/2+.14,-.12,-D/2+.82,turnz,y,ym,10);flight(a,.12,W/2-.14,turnz,-D/2+.82,ym,y+H,10)
   screen(a,-W/2+.22,W/2-.22,y+.1,y+H-.14,D/2+.08)
   for x in [-W/2+.05,W/2-.05]:
    a.append(B('mass-ochre',[x-.14,y,-D/2+.86],[x+.14,y+.75,D/2-.26]))
    rail(a,[x,y+.73,-D/2+.86],[x,y+.73,D/2-.26],style='oxide-rail',top='brass-handrail')
  rail(a,[-W/2+.16,y,-D/2+.07],[-.50,y,-D/2+.07]);rail(a,[.50,y,-D/2+.07],[W/2-.16,y,-D/2+.07]);
 # rear full-height rain pipes with open-sided clip collars; no functional equipment.
 for x in [-W/2+.34,W/2-.34]:
  a.append(R('dark-tie',[x,.05,D/2+.22],[x,n*H+.28,D/2+.22],.055))
  for y in np.arange(.55,n*H,1.25):a.append(R('pipe-collar',[x,y-.035,D/2+.22],[x,y+.035,D/2+.22],.075))
 return a

def terrace_stair_wall():
 # Tall public access gallery stack. Stone utility wall has real relief
 # between piers, through-wall vent recesses, open alternating deck mouths.
 a=[];W=9.2;H=3.35;n=5;D=.75
 for x in [-W/2,0,W/2]:
  a.append(B('mass-stone',[x-.25,-.3,-D],[x+.25,n*H+.45,.18]));a.append(B('brick-infill',[x-.19,0,.185],[x+.19,n*H+.15,.29]))
 for i in range(n):
  y=i*H
  for x in [-W/4,W/4]:
   a.append(B('mass-cool',[x-2.00,y,-D],[x+2.00,y+.73,.1]));a.append(B('mass-cool',[x-2.00,y+2.4,-D],[x+2.00,y+H,.1]));
   # closed jambs and actual open vent slot grid; backing plane recessed.
   a.append(B('mass-ochre',[x-2.00,y+.73,-D],[x-.95,y+2.4,.10]));a.append(B('mass-ochre',[x+.95,y+.73,-D],[x+2,y+2.4,.10]));a.append(B('teal-ceramic-panel',[x-.95,y+.73,-.70],[x+.95,y+2.4,-.60]));
   for k in range(7):
    xx=x-.81+k*.27;a.append(B('dark-louver',[xx-.045,y+.78,-.21],[xx+.045,y+2.34,-.06]))
   a.append(B('granite-sill',[x-1.02,y+.7,-.07],[x+1.02,y+.83,.24]))
  # one external level landing per wall bay, original geometric silhouette
  # for repeated urban access. Independent generic module, not actual placement.
  if i%2==0:x0,x1=-W/2,-.12
  else:x0,x1=.12,W/2
  a.append(B('mass-stone',[x0,y-.32,.05],[x1,y,2.45]));tile_bands(a,x0+.1,x1-.1,y-.27,y-.075,2.46,'teal-ceramic-panel')
  for x in [x0+.15,x1-.15]:a.append(R('green-steel-channel',[x,y-.20,2.35],[x,y-2.4,.2],.12))
  rail(a,[x0+.10,y,2.26],[x1-.10,y,2.26],style='oxide-rail',top='brass-handrail');rail(a,[x0+.1,y,.22],[x0+.1,y,2.26]);rail(a,[x1-.1,y,.22],[x1-.1,y,2.26]);
  a.append(B('mass-ochre',[-W/2-.12,y+H-.14,-D-.1],[W/2+.12,y+H+.05,.23]))
 return a

def cantilever_cliff_terrace():
 a=[];W=16;D=6.2;H=5.2
 a.append(B('mass-stone',[-W/2,-.48,0],[W/2,0,D]));a.append(B('mass-ochre',[-W/2,-.64,D-.4],[W/2,-.05,D+.22]));tile_bands(a,-W/2+.1,W/2-.1,-.5,-.07,D+.23,'cream-tile-panel',2)
 for x in np.linspace(-W/2+.55,W/2-.55,5):
  a.append(B('dark-steel-i-beam',[x-.23,-.85,.1],[x+.23,-.38,D-.12]));v=[x,-.85,D-.48];q=[x,-H+.55,.32];a.append(R('rust-red-i-beam',v,q,.20));a.append(R('dark-tie',[x,-1.0,D*.55],[x,-H+.72,.18],.085));
  a.append(B('mass-cool',[x-.40,-H,0],[x+.40,-H+.80,.60]));a.append(B('stiffener-plate',[x-.30,-H+.08,.61],[x+.30,-H+.62,.68]));
  for xx in [x-.19,x+.19]:
   for yy in [-H+.22,-H+.49]:a.append(R('pipe-collar',[xx,yy,.65],[xx,yy,.80],.045))
 for x in [-W/2+.08,W/2-.08]:rail(a,[x,0,.05],[x,0,D-.10],style='oxide-rail',top='brass-handrail')
 rail(a,[-W/2+.08,0,D-.10],[W/2-.08,0,D-.10],style='oxide-rail',top='brass-handrail')
 # surface slabs and edge drainage reveal; no new buildings.
 for i in range(12):
  x=-W/2+W*i/12;X=-W/2+W*(i+1)/12
  for z in range(3):a.append(B('paving-tread',[x+.012,-.035,.1+z*(D-.2)/3],[X-.012,.015,.1+(z+1)*(D-.2)/3-.025]))
 return a

def rail_utility_wall():
 a=[];W=13.8;Ht=7.8
 # Lower service portal is genuinely open, not a dark decal on a solid box.
 for x0,x1 in [(-W/2,-1.65),(1.65,W/2)]:
  a.append(B('mass-cool',[x0,0,-.58],[x1,3.15,.0]));tile_bands(a,x0+.03,x1-.03,.12,1.20,.01,'teal-ceramic-panel',3)
  a.append(B('mass-ochre',[x0-.02,1.2,-.02],[x1+.02,1.37,.10]))
 a.append(B('mass-stone',[-W/2,3.15,-.58],[W/2,4.22,.00]));a.append(B('granite-sill',[-1.72,3.07,-.15],[1.72,3.31,.19]));
 for x in [-1.73,1.73]:a.append(B('mass-ochre',[x-.18,0,-.16],[x+.18,3.2,.24]))
 # Upper six independent vent bays with actual closed louvers, rear wall
 # recessed by .4 m to keep ventilation rhythm from inter-district views.
 for i in range(6):
  x0=-W/2+i*W/6;x1=-W/2+(i+1)*W/6
  a.append(B('brick-infill',[x0,.0+4.22,-.6],[x1,4.78,0]));a.append(B('mass-stone',[x0,7.05,-.6],[x1,Ht,0]));a.append(B('mass-cool',[x0,4.78,-.6],[x0+.30,7.05,0]));a.append(B('mass-cool',[x1-.30,4.78,-.6],[x1,7.05,0]));a.append(B('dark-louver',[x0+.30,4.78,-.58],[x1-.30,7.05,-.48]));
  for k in range(10):
   y=4.79+k*.218;a.append(B('green-steel-channel',[x0+.34,y,-.18],[x1-.34,y+.11,.08]))
  a.append(B('granite-sill',[x0+.27,4.67,-.10],[x1-.27,4.83,.18]))
 # layered utilities at both columns and repeated ceramic lintel.
 tile_bands(a,-W/2+.09,W/2-.09,3.38,4.04,.015,'cream-tile-panel',2)
 for x in [-W/2+.25,W/2-.25]:
  a.append(R('pipe-collar',[x,.18,.18],[x,Ht+.08,.18],.08))
  for y in np.arange(.5,Ht,1.25):a.append(R('pipe-collar',[x,y-.035,.18],[x,y+.04,.18],.10))
 a.append(B('mass-stone',[-W/2-.1,Ht,-.68],[W/2+.1,Ht+.23,.16]));return a

def gallery_undercroft():
 a=[];W=14;D=5.6;H=3.7;n=3
 # Independent modular pedestrian tier, open undercroft and upper gallery.
 for x in np.linspace(-W/2+.25,W/2-.25,4):
  for z in [.24,D-.24]:
   a.append(B('mass-stone',[x-.26,-.25,z-.20],[x+.26,n*H+.28,z+.20]));
   for i in range(n):
    y=i*H;a.append(B('brick-infill',[x-.27,y,z-.21],[x+.27,y+.85,z+.21]))
 for i in range(n+1):
  y=i*H
  a.append(B('mass-cool',[-W/2,y-.30,0],[W/2,y,D]));a.append(B('mass-ochre',[-W/2,y-.39,D-.14],[W/2,y-.13,D+.18]));
  tile_bands(a,-W/2+.09,W/2-.09,y-.34,y-.15,D+.19,'teal-ceramic-panel',1)
  if i<n:
   for x0,x1 in [(-W/2,-W/2+W/3),(-W/2+W/3,-W/2+2*W/3),(-W/2+2*W/3,W/2)]:
    rail(a,[x0+.13,y,D-.08],[x1-.13,y,D-.08],top='brass-handrail')
    # rear wall is non-load-bearing tiled lower screen; broad open top.
    a.append(B('brick-infill',[x0+.08,y,.04],[x1-.08,y+1.15,.23]));tile_bands(a,x0+.12,x1-.12,y+.1,y+1.08,.24,'cream-tile-panel',2)
    screen(a,x0+.08,x1-.08,y+1.13,y+H-.32,.25,pitch=.37)
   for x0 in np.linspace(-W/2+.5,W/2-.5,4):a.append(R('rust-red-i-beam',[x0,y+.35,D-.35],[x0,y+H-.38,.35],.12))
 for x in [-W/2+.08,W/2-.08]:
  for i in range(n+1):rail(a,[x,i*H,.15],[x,i*H,D-.08],style='oxide-rail')
 return a

SPECS=[
 ('three-storey-perforated-switchback-access-tower',switchback_tower,'Complete three-storey return stair, lantern-ready open slatted enclosure, structural columns and landings'),
 ('five-level-external-access-utility-wall',terrace_stair_wall,'Tall weathered ceramic/mineral access wall with vent recesses, alternating cantilever landing decks and guards'),
 ('cliffside-cantilever-terrace-platform',cantilever_cliff_terrace,'Large concrete access terrace, triangulated steel underside, anchor plates, guardrail and stone paving'),
 ('vented-rail-service-portal-wall',rail_utility_wall,'Tall service corridor wall with open portal, recessed vent bays, ceramic plinth and masonry'),
 ('three-tier-pedestrian-undercroft-gallery',gallery_undercroft,'Complete multi-level pedestrian gallery with rear perforated screens, concrete decks, posts, bracing and tiled lower layers')]
if __name__=='__main__':
 rows=[]
 for name,fn,desc in SPECS:
  vals=fn();x=glb(name,desc,vals);rows.append(x);print(name,x['bytes'],x['actualInstanceTriangleCount'],x['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independently authored generic complete pedestrian and utility architecture modules; local standard dimensions. Original generated embedded PBR textures. No game data, source files, actual placements, source IDs, collision or gameplay integration.','distinctModelDesigns':len(rows),'models':rows,'totalBytes':sum(x['bytes']for x in rows)},indent=2)+'\n')
 (O/'sha256.txt').write_text(''.join(x['sha256']+'  models/'+x['model']+'\n'for x in rows))
