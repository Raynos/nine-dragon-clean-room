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
def greenhouse():
 a=[];a.append(B('mass-cool',[-8.2,-.36,-5.4],[8.2,0,5.4]));a.append(B('mass-stone',[-8.36,-.47,-5.53],[8.36,-.18,5.53]))
 # Two real greenhouse roof enclosures, with a central full-width terrace promenade.
 for k,(x0,x1)in enumerate([(-7.3,-.72),(.72,7.3)]):
  z0,z1=-3.7,3.45;mid=(z0+z1)/2;ey=2.75;ridge=4.05
  a.append(B('mass-ochre',[x0-.12,0,z0-.12],[x1+.12,.19,z1+.12]))
  for zz in [z0,z1]:
   # South side leaves true masonry and glazing entrance gap.
   if zz==z1:
    w=(x1-x0)*.22
    a.append(B('old-cream-brick',[x0,.19,zz-.12],[x0+w,.72,zz+.12]))
    a.append(B('old-cream-brick',[x0+w+1.55,.19,zz-.12],[x1,.72,zz+.12]))
    pane_wall(a,x0,x0+w,.72,ey,zz,2);pane_wall(a,x0+w+1.55,x1,.72,ey,zz,4)
    a.append(B('copper-frame',[x0+w,.19,zz-.075],[x0+w+.10,2.55,zz+.075]));a.append(B('copper-frame',[x0+w+1.45,.19,zz-.075],[x0+w+1.55,2.55,zz+.075]))
    a.append(B('copper-frame',[x0+w,2.55,zz-.075],[x0+w+1.55,2.65,zz+.075]))
   else:
    a.append(B('old-cream-brick',[x0,.19,zz-.12],[x1,.72,zz+.12]))
    pane_wall(a,x0,x1,.72,ey,zz,6)
  for xx in [x0,x1]:
   q=[];pane_wall(q,z0,z1,.19,ey,0,6);append_local(a,q,[xx,0,z0+z1],90)
   for j in range(8):
    za=z0+(z1-z0)*j/8;zb=z0+(z1-z0)*(j+1)/8
    H=ey+(ridge-ey)*(1-abs((za+zb-2*mid)/(z1-z0)))
    if H>ey+.10:a.append(B('turquoise-glazed-pane',[xx-.025,ey+.025,za+.025],[xx+.025,H-.035,zb-.025]))
   for p,q in [(z0,mid),(mid,z1)]:a.append(R('oxide-rail',[xx,ey if p==z0 else ridge,p],[xx,ridge if q==mid else ey,q],.055))
   a.append(R('oxide-rail',[xx,ey,mid],[xx,ridge,mid],.055))
  # Visible gabled glass roof panels with independent true brass rafters.
  for i in range(8):
   xa=x0+(x1-x0)*i/8;xb=x0+(x1-x0)*(i+1)/8
   roof_sheet(a,xa+.035,xb-.035,z0+.025,mid-.025,ey,ridge,'turquoise-glazed-pane',.065)
   roof_sheet(a,xa+.035,xb-.035,mid+.025,z1-.025,ridge,ey,'turquoise-glazed-pane',.065)
   for p,q,h,J in [(z0,mid,ey,ridge),(mid,z1,ridge,ey)]:a.append(R('copper-frame',[xa,h,p],[xa,J,q],.055))
  for z,h in [(z0,ey),(mid,ridge),(z1,ey)]:a.append(R('oxide-rail',[x0,h,z],[x1,h,z],.055))
  # Freestanding integral horticultural beds, real soil and foliage layer.
  for jj in range(3):
   za=z0+.62+jj*2.25;zb=za+1.12
   a.append(B('timber-plank',[x0+.40,.21,za],[x1-.43,.75,zb]));a.append(B('planter-soil',[x0+.49,.76,za+.09],[x1-.52,.83,zb-.09]))
   for i in range(8):
    x=x0+.76+i*(x1-x0-1.5)/7
    for j in range(3):
     z=za+.24+j*.31;h=.86+.19*((i*3+j*5+k)%4)/3;r=.14+.055*((i+j)%3)
     for angle in [18+i*17,75+j*19,139+i*6]:
      m=rotY([x,h,z],angle);t=math.radians(17);Q=np.array([[1,0,0],[0,math.cos(t),-math.sin(t)],[0,math.sin(t),math.cos(t)]])
      m[:3,:3]=m[:3,:3]@Q@np.diag([r*2,.07,r*1.35])
      a.append(('leaf-sage'if(i+j)%2 else'leaf-dark',m))
 # Rooftop edge masonry and garden seating/plant troughs built into terrace silhouette.
 for x in [-8.0,8.0]:
  a.append(B('mass-stone',[x-.13,0,-5.17],[x+.13,.62,5.17]));rail(a,[x,.62,-5.17],[x,.62,5.17],h=.52,posts=1.8,top='oxide-rail')
 for z in [-5.17,5.17]:
  a.append(B('mass-stone',[-8.0,0,z-.13],[8.0,.62,z+.13]));rail(a,[-8,.62,z],[8,.62,z],h=.52,posts=1.8,top='oxide-rail')
 for x in [-4.8,4.8]:
  a.append(B('old-cream-brick',[x-1.28,0,4.1],[x+1.28,.45,4.65]));a.append(B('timber-plank',[x-1.33,.45,4.04],[x+1.33,.55,4.71]))
 return a

def radial_fan(a,c,r):
 X,Y,Z=c
 # Dark recessed hollow bore, solid segmented zinc collar, real blade and guard.
 for j in range(16):
  t=2*math.pi*(j+.5)/16;Q=np.eye(4);Q[:3,:3]=[[math.cos(t)*r,-math.sin(t)*r,0],[math.sin(t)*r,math.cos(t)*r,0],[0,0,.15]];Q[:3,3]=[X,Y,Z];a.append(('fan-ring-wedge',Q))
 a.append(R('fan-boss',[X,Y,Z-.15],[X,Y,Z+.14],r*.15))
 # Blade is closed plate in original XY plane: rotate plate to front Z.
 for j in range(6):
  t=2*math.pi*j/6;u=np.array([math.cos(t),math.sin(t),0]);v=np.array([-math.sin(t),math.cos(t),0]);n=np.array([0,0,1.]);Q=np.eye(4);Q[:3,:3]=np.stack([u*r*.76,n*.065,-v*r*.62],1);Q[:3,3]=np.array(c)+u*r*.35+np.array([0,0,.02]);a.append(('fan-blade',Q))
 for j in range(6):
  t=j*math.pi/6;d=np.array([math.cos(t),math.sin(t),0])*r*.88;a.append(R('dark-tie',np.array(c)-d+[0,0,.14],np.array(c)+d+[0,0,.14],.018))
def cooling_plant():
 a=[];a.append(B('mass-cool',[-7.4,-.34,-3.9],[7.4,0,3.9]))
 for z in [-3.3,3.3]:
  for x in np.linspace(-6.9,6.9,5):a.append(B('mass-stone',[x-.27,0,z-.27],[x+.27,8.2,z+.27]))
 for y in [3.8,7.9]:
  a.append(B('mass-ochre',[-7.25,y-.18,-3.7],[7.25,y+.12,3.7]))
  rail(a,[-7.20,y+.12,3.64],[7.20,y+.12,3.64],style='oxide-rail',h=.88,posts=2.0)
  # Massive corrugated air-exchanger cases array, true fan openings defined by shell strips.
  for i in range(3):
   x=-4.65+i*4.65;za=-2.85;zb=2.68;h=y+.16;H=y+2.86
   a.append(B('plant-iron',[x-1.96,h,za],[x+1.96,H,za+.22]));a.append(B('plant-iron',[x-1.96,h,za],[x-1.70,H,zb]));a.append(B('plant-iron',[x+1.70,h,za],[x+1.96,H,zb]))
   a.append(B('plant-iron',[x-1.96,h,za],[x+1.96,h+.22,zb]));a.append(B('plant-iron',[x-1.96,H-.25,za],[x+1.96,H,zb]))
   a.append(B('zinc-coil-panel',[x-1.70,h+.32,za+.25],[x+1.70,H-.30,za+.42]))
   for xx in [x-.98,x+.98]:
    a.append(B('plant-iron',[xx-.95,h,zb-.17],[xx+.95,h+.43,zb]));a.append(B('plant-iron',[xx-.95,H-.44,zb-.17],[xx+.95,H,zb]));a.append(B('plant-iron',[xx-.99,h+.43,zb-.17],[xx-.83,H-.44,zb]));a.append(B('plant-iron',[xx+.83,h+.43,zb-.17],[xx+.99,H-.44,zb]))
    radial_fan(a,(xx,(h+H)/2,zb+.04),.89)
   # Upper roof coil frame and manifolds.
   for j in range(6):a.append(R('sage-industrial-exhaust-drum',[x-1.7+j*.68,H+.12,za+.3],[x-1.7+j*.68,H+.12,zb-.3],.105))
 for x in [-6.68,6.68]:
  for z in [-2.95,3.05]:
   a.append(R('sage-industrial-exhaust-drum',[x,.25,z],[x,10.92,z],.18))
   for y in np.arange(.6,10.8,1.4):a.append(R('galvanized-exhaust-drum',[x,y-.05,z],[x,y+.05,z],.215))
  for y in [3.64,7.74,10.89]:a.append(R('sage-industrial-exhaust-drum',[x,y,-2.95],[x,y,3.05],.18))
 # Real ground-level utility hall service bays; visible support columns stay separate.
 for i in range(4):
  x0=-6.7+i*3.35;x1=x0+3.35
  window_bay(a,x0,x1,0,3.6,-2.94,masonry='umber-masonry-shell',kind='louver')
 for x in [-7.03,7.03]:
  q=[];window_bay(q,-2.95,2.95,0,3.55,0,masonry='old-cream-brick',kind='grille');append_local(a,q,[x,0,0],90 if x>0 else -90)
 for x in [-6.6,6.6]:
  for y in [0.35,4.0]:
   a.append(R('rust-red-i-beam',[x,y,-3.15],[x,y+3.6,3.10],.085))
   a.append(R('rust-red-i-beam',[x,y,3.10],[x,y+3.6,-3.15],.085))
 return a

def courtyard_services():
 a=[];a.append(B('mass-cool',[-10.4,-.34,-6.45],[10.4,0,6.45]))
 # Deep L-returned masonry services on three sides; true courtyard and entry gallery.
 for z0,z1 in [(-6.25,-2.64)]:
  for y,Y in [(0,3.4),(3.4,6.76)]:
   for i in range(6):
    x0=-10.+i*20/6;x1=x0+20/6
    window_bay(a,x0,x1,y,Y,z1,masonry='umber-masonry-shell'if i%3 else'old-cream-brick',kind='grille'if(y==0 and i%2)else'louver')
    q=[];window_bay(q,x0,x1,y,Y,0,masonry='umber-masonry-shell',kind='louver');append_local(a,q,[0,0,z0],180)
   # Rear wing's two real short end-wall returns, formerly exposed.
   for side in [-1,1]:
    q=[];window_bay(q,z0,z1,y,Y,0,masonry='umber-masonry-shell',kind='grille')
    append_local(a,q,[side*10,0,z0+z1 if side>0 else 0],90 if side>0 else -90)
   a.append(B('mass-stone',[-10.18,Y-.14,z0-.12],[10.18,Y+.16,z1+.13]))
 for side in [-1,1]:
  x0,x1=(-10,-6.55)if side<0 else(6.55,10)
  for y,Y in [(0,3.4),(3.4,6.76)]:
   for i in range(3):
    z0=-2.64+i*3.0;z1=z0+3.0;q=[];window_bay(q,z0,z1,y,Y,0,masonry='umber-masonry-shell'if i!=1 else'old-cream-brick',kind='louver');append_local(a,q,[x0 if side>0 else x1,0,0 if side>0 else 3.72],-90 if side>0 else 90)
    q=[];window_bay(q,z0,z1,y,Y,0,masonry='umber-masonry-shell',kind='grille');append_local(a,q,[x1 if side>0 else x0,0,3.72 if side>0 else 0],90 if side>0 else -90)
   a.append(B('mass-stone',[x0-.14,Y-.14,-2.70],[x1+.14,Y+.16,6.43]))
  for z in [-2.51,6.20]:
   a.append(B('umber-masonry-shell',[x0,0,z-.13],[x1,6.76,z+.13]))
  roof_sheet(a,x0-.19,x1+.18,-2.8,6.5,6.98,6.98,'aubergine-ribbed-sheet',.19)
  rail(a,[x0+.08,6.98,6.37],[x1-.08,6.98,6.37],h=.64,top='oxide-rail')
 # Actual street-front open entry portico at first storey, connected upper circulation gallery.
 Y=3.4;z=5.91
 a.append(B('mass-stone',[-6.57,Y-.22,z-.75],[6.57,Y+.16,z+.65]))
 # Guard the open outer circulation gallery edge and corner returns.
 rail(a,[-6.5,Y+.16,z+.57],[6.5,Y+.16,z+.57],style='oxide-rail',top='oxide-rail',posts=1.15)
 for x0,x1 in [(-9.93,-6.62),(6.62,9.93)]:
  rail(a,[x0,Y+.16,6.38],[x1,Y+.16,6.38],style='oxide-rail',top='oxide-rail',posts=.82)
 for x in [-6.55,-3.35,0,3.35,6.55]:
  a.append(B('mass-ochre',[x-.28,0,z-.25],[x+.28,3.28,z+.25]));a.append(B('granite-sill',[x-.36,0,z-.35],[x+.36,.24,z+.35]))
 for x in [-4.95,-1.68,1.68,4.95]:
  arch(a,x,2.04,z,1.42,.42)
 for k in range(4):
  X=-6.45+3.2*k
  a.append(B('umber-masonry-shell',[X,Y+.16,z-.69],[X+3.2,Y+.88,z-.44]))
  rail(a,[X,Y+.88,z-.56],[X+3.2,Y+.88,z-.56],h=.62,top='oxide-rail',posts=.64)
 for x in [-5.6,5.6]:
  a.append(B('mass-stone',[x-.35,Y+.16,z-.78],[x+.35,6.65,z+.04]))
 # Actual front courtyard glazing/canopy strip high above open portal.
 a.append(B('mass-stone',[-6.65,6.54,z-.87],[6.65,6.90,z+.69]));roof_sheet(a,-10.16,10.16,-6.36,-2.57,6.96,6.96,'galvanized-ribbed-sheet',.18)
 # Broad mineral paving paths, service court drainage and twin raised courtyard beds.
 for x in [-4.5,4.5]:
  a.append(B('mass-ochre',[x-1.05,0,-1.65],[x+1.05,.35,2.4]));a.append(B('planter-soil',[x-.92,.36,-1.51],[x+.92,.42,2.25]))
  for i in range(7):
   z=-1.34+i*.55
   for j in range(3):a.append(('leaf-sage',transform([x-.55+j*.55,.52+(i+j)%3*.09,z],i*19+j*27,(.46,.07,.39))))
 a.append(B('recess-dark-return',[-.12,.004,-2.56],[.12,.025,5.16]))
 for j in range(15):
  z=-2.48+j*.50;a.append(B('dark-tie',[-.13,.025,z-.028],[.13,.05,z+.028]))
 return a

def barrel_roof_band(a,x0,x1,center_z,y,half,raise_y,n=10):
 # continuous segmented transparent arch, true shell volume and repeat structural ribs.
 for i in range(n):
  t0=math.pi*i/n;t1=math.pi*(i+1)/n
  z0=center_z-half*math.cos(t0);z1=center_z-half*math.cos(t1);h0=y+raise_y*math.sin(t0);h1=y+raise_y*math.sin(t1)
  roof_sheet(a,x0+.035,x1-.035,z0+.012,z1-.012,h0,h1,'turquoise-glazed-pane'if i%4 else'amber-glazed-pane',.07)
  a.append(R('copper-frame',[x0,h0,z0],[x0,h1,z1],.065));a.append(R('oxide-rail',[x0,h0,z0],[x1,h0,z0],.045))
  if i==n-1:a.append(R('oxide-rail',[x0,h1,z1],[x1,h1,z1],.045))
def circulation_atrium():
 a=[];X=10.9;Z=3.9
 a.append(B('mass-cool',[-X-.17,-.35,-Z-.2],[X+.17,0,Z+.2]))
 for z in [-Z,Z]:
  for i in range(8):
   x0=-X+i*2*X/8;x1=x0+2*X/8
   a.append(B('old-cream-brick',[x0,0,z-.16],[x1,.78,z+.16]))
   a.append(B('mass-stone',[x0-.11,0,z-.25],[x0+.11,6.2,z+.25]));a.append(B('mass-ochre',[x1-.10,0,z-.25],[x1+.10,6.2,z+.25]))
   pane_wall(a,x0+.12,x1-.12,.83,5.8,z,2,rows=3)
   a.append(B('terracotta-tile-panel',[x0+.10,2.89,z-.11],[x1-.10,3.18,z+.11]))
  a.append(B('mass-stone',[-X-.1,5.8,z-.25],[X+.1,6.24,z+.25]))
 # Entrance ends open ground; upper glass and real vertically integrated stairs.
 for x in [-X,X]:
  q=[];pane_wall(q,-Z,Z,3.17,6.04,0,6);append_local(a,q,[x,0,0],90)
  for z in [-Z+.25,-2.52,2.52,Z-.25]:a.append(B('mass-stone',[x-.15,0,z-.16],[x+.15,3.15,z+.16]))
  a.append(B('mass-stone',[x-.25,2.97,-Z],[x+.25,3.17,Z]))
 # Two open side balconies overlooking the central atrium, not a filled box.
 for z0,z1 in [(-3.77,-1.20),(1.20,3.77)]:
  a.append(B('mass-ochre',[-X+.25,2.92,z0],[X-.25,3.18,z1]))
  z=z1 if z0<0 else z0
  # Real open gaps where the cross-landing meets both balconies.
  for A,B0 in [(-X+.26,-5.50),(-3.90,3.90),(5.50,X-.26)]:rail(a,[A,3.18,z],[B0,3.18,z],posts=1.45,style='oxide-rail',top='brass-handrail')
 for x in [-7.8,7.8]:
  # Central opening holds flights from ground to a real cross-gallery landing.
  q=[];flight(q,-.77,.77,-2.3,2.3,.05,3.18,16);append_local(a,q,[x,0,0],90 if x<0 else -90)
  ax=x+2.3 if x<0 else x-2.3;xx=ax+1.60 if x<0 else ax-1.60
  a.append(B('mass-ochre',[min(ax,xx)-.06,2.94,-1.23],[max(ax,xx)+.06,3.18,1.23]))
  rail(a,[xx,3.18,-1.2],[xx,3.18,1.2],h=1.05,posts=.7,style='oxide-rail')
 # Glazed barrel roof full 3D original custom frame.
 xs=np.linspace(-X,X,13)
 for i in range(12):barrel_roof_band(a,xs[i],xs[i+1],0,6.15,Z,2.15,10)
 for x in [-X,X]:
  for j in range(10):
   t0=math.pi*j/10;t1=math.pi*(j+1)/10
   a.append(R('copper-frame',[x,6.15+2.15*math.sin(t0),-Z*math.cos(t0)],[x,6.15+2.15*math.sin(t1),-Z*math.cos(t1)],.055))
  for z in np.linspace(-Z,Z,9):
   h=6.15+2.15*math.sqrt(max(0,1-(z/Z)**2));
   if h>6.20:a.append(R('copper-frame',[x,6.16,z],[x,h,z],.045))
 return a

def fire_escape_sidecar():
 a=[];X=6.9;Z=2.8;H=15.5
 a.append(B('mass-cool',[-X-.24,-.34,-Z-.16],[X+.24,0,Z+.16]))
 # Original stylized masonry side-wall mass, attached open exterior service stairs,
 # visually distinct from a freestanding stair tower and solid exterior silhouette.
 for floor in range(5):
  y=3.1*floor;Y=y+3.1
  for i in range(4):
   x0=-X+i*2*X/4;x1=x0+2*X/4
   if i in [1,2]:
    window_bay(a,x0,x1,y,Y,.25,masonry='umber-masonry-shell'if(i+floor)%3 else'old-cream-brick',kind='louver')
   else:
    a.append(B('umber-masonry-shell',[x0,y,-.21],[x1,Y,.25]));a.append(B('old-cream-brick',[x0+.14,y+.36,.255],[x0+.50,Y-.19,.38]))
  a.append(B('mass-stone',[-X-.13,Y-.10,-.26],[X+.13,Y+.13,.45]))
  for x in [-X+.03,X-.03]:a.append(B('umber-masonry-shell',[x-.15,y,-Z+.05],[x+.15,Y,.23]))
  a.append(B('old-cream-brick',[-X,y,-Z+.02],[X,Y,-Z+.29]))
  a.append(B('mass-cool',[-X,Y-.11,-Z],[X,Y+.10,.22]))
 a.append(B('mass-stone',[-X-.13,H-.12,-Z-.12],[X+.13,H+.18,.45]))
 # Full landing platforms, true open rails and single-run stairs alternating direction.
 for i in range(6):
  y=i*3.1
  for x0,x1 in [(-6.39,-4.6),(4.6,6.39)]:
   a.append(B('oxide-escape-plank',[x0,y-.14,.47],[x1,y+.03,2.49]))
   for zz in np.linspace(.52,2.43,11):
    a.append(B('oxide-escape-channel',[x0,y+.03,zz-.025],[x1,y+.092,zz+.025]))
   rail(a,[x0,y+.08,2.45],[x1,y+.08,2.45],style='oxide-rail',top='oxide-rail',posts=.60)
   x=x0 if x0<0 else x1;rail(a,[x,y+.08,.54],[x,y+.08,2.45],style='oxide-rail',top='oxide-rail',posts=.65)
   for z in [.54,2.38]:a.append(R('rust-red-i-beam',[x,y-.15,z],[x,y-.90,.18+(.22 if z>1 else 0)],.06)) if y>.95 else None
  if i==5:break
  q=[];flight(q,-.77,.77,-4.64,4.64,y+.08,y+3.18,18);append_local(a,q,[0,0,1.47],90 if i%2==0 else -90)
 # Open frame, actual steel attached back braces and tall exposed verticals.
 for x in [-6.31,6.31]:
  for z in [.48,2.44]:a.append(B('oxide-escape-channel',[x-.085,0,z-.085],[x+.085,H+.12,z+.085]))
  for j in range(5):
   y=j*3.10;a.append(R('rust-red-i-beam',[x,y+.12,.48],[x,y+3.15,2.44],.065));a.append(R('dark-tie',[x,y+.12,2.44],[x,y+3.15,.48],.035))
 # Weatherhead above top landing, structural canopy kept open below.
 roof_sheet(a,4.44,6.62,.40,2.7,H+2.15,H+1.9,'aubergine-ribbed-sheet',.16)
 for x in [4.60,6.47]:
  for z in [.49,2.62]:a.append(R('oxide-rail',[x,H+.05,z],[x,H+2.02,z],.052))
 return a

SPECS=[
 ('paired-rooftop-horticultural-terrace',greenhouse,'Complete twin glazed and planted rooftop horticultural pavilions; actual glazed roof, frame, raised beds and open promenade'),
 ('stacked-industrial-air-exchange-plant',cooling_plant,'Two large tiers of original enclosed air-exchange equipment with real segmented collars, fan blades, grilles, coolant manifold and attached masonry service base'),
 ('brick-courtyard-service-enclosure',courtyard_services,'Original three-sided two-level masonry service court with true courtyard, entry arcade, upper circulation gallery, rear roof and returning walls'),
 ('two-level-barrel-glazed-circulation-atrium',circulation_atrium,'Original large glazed transit atrium with transparent barrel roof, open ground-level circulation, raised side galleries and integrated staircase flights'),
 ('masonry-attached-zigzag-fire-escape-sidecar',fire_escape_sidecar,'Original tall masonry service building with integrated outdoor alternating flight staircase, structural landing platforms and braced steel sidecar'),
]
if __name__=='__main__':
 rows=[]
 for name,fn,desc in SPECS:
  x=glb(name,desc,fn());rows.append(x);print(name,x['bytes'],x['actualInstanceTriangleCount'],x['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independent original substantial urban architectural systems; freely designed generic dimensions, authored PBR textures; no game source data, source code coordinates or IDs, no placement/route/collision/engineering claim.','distinctModelDesigns':len(rows),'models':rows,'totalBytes':sum(x['bytes']for x in rows)},indent=2)+'\n')
 (O/'sha256.txt').write_text(''.join(x['sha256']+'  models/'+x['model']+'\n'for x in rows))
