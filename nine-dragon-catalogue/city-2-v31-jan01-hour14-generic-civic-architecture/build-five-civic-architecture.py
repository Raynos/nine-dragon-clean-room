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

MATS.update({
 'granite-pale-stone':((.57,.56,.50),.91,0,'concrete'),
 'granite-rose-stone':((.51,.40,.34),.91,0,'concrete'),
 'warm-sandstone-steps':((.66,.56,.39),.92,0,'concrete'),
 'deep-painted-red-lacquer':((.39,.12,.075),.76,.10,'wood'),
 'old-green-lacquer':((.18,.34,.25),.77,.09,'wood'),
 'deep-indigo-glazed-roof':((.19,.29,.31),.74,.10,'tile'),
 'deep-moss-glazed-roof':((.28,.37,.27),.76,.07,'tile'),
 'faded-maroon-masonry':((.48,.26,.19),.92,0,'brick'),
 'warm-ochre-terracotta':((.59,.39,.20),.90,.02,'tile'),
 'weathered-cream-ornament':((.71,.61,.44),.88,.0,'concrete'),
 'bronze-patina-ornament':((.35,.38,.22),.74,.53,'brass'),
 'aged-umber-hardwood':((.30,.20,.11),.85,.02,'wood'),
 'dark-window-tinted-glaze':((.16,.29,.28),.38,.22,'iron'),
 'foliage-jade-green':((.22,.43,.22),.93,0,'concrete'),
 'foliage-copper-green':((.42,.49,.18),.93,0,'concrete'),
})
def ornamental_column():
 m=Mesh();m.tube_profile([(-.5,.35),(-.48,.5),(-.43,.5),(-.41,.41),(-.34,.32),(.30,.31),(.34,.36),(.39,.44),(.43,.5),(.48,.5),(.5,.34)],12,math.pi/12);return m
def carved_bracket():
 m=Mesh();m.prism([(-.5,-.46),(.50,-.46),(.50,-.26),(.27,-.23),(.16,.0),(-.04,.10),(-.14,.42),(-.35,.50),(-.49,.25)],'z');return m
def stepped_baluster():
 m=Mesh();m.tube_profile([(-.5,.40),(-.45,.50),(-.38,.50),(-.30,.33),(-.16,.21),(.00,.32),(.10,.23),(.28,.29),(.38,.51),(.45,.51),(.5,.35)],8);return m
def crown_block():
 m=Mesh();m.prism([(-.5,-.50),(.5,-.50),(.50,-.34),(.39,-.19),(.27,-.19),(.21,.08),(.35,.19),(.29,.32),(0,.50),(-.29,.32),(-.35,.19),(-.21,.08),(-.27,-.19),(-.39,-.19),(-.50,-.34)],'z');return m
STYLE_MESH.update({
 'stone-pale-block':(chamfered(.065),'granite-pale-stone'),
 'stone-rose-block':(chamfered(.055),'granite-rose-stone'),
 'sandstone-paver':(chamfered(.035),'warm-sandstone-steps'),
 'lacquer-pillar':(ornamental_column(),'deep-painted-red-lacquer'),
 'green-lacquer-column':(ornamental_column(),'old-green-lacquer'),
 'wood-red-beam':(chamfered(.045),'deep-painted-red-lacquer'),
 'wood-dark-beam':(chamfered(.045),'aged-umber-hardwood'),
 'deep-curved-bracket':(carved_bracket(),'deep-painted-red-lacquer'),
 'stone-curved-bracket':(carved_bracket(),'weathered-cream-ornament'),
 'indigo-ceramic-roof':(corrugated(9),'deep-indigo-glazed-roof'),
 'moss-ceramic-roof':(corrugated(8),'deep-moss-glazed-roof'),
 'maroon-town-masonry':(chamfered(.04),'faded-maroon-masonry'),
 'ochre-terracotta-plinth':(chamfered(.042),'warm-ochre-terracotta'),
 'cream-carved-mass':(chamfered(.035),'weathered-cream-ornament'),
 'stone-baluster':(stepped_baluster(),'weathered-cream-ornament'),
 'bronze-baluster':(stepped_baluster(),'bronze-patina-ornament'),
 'bronze-rosette':(crown_block(),'bronze-patina-ornament'),
 'pale-stone-rosette':(crown_block(),'weathered-cream-ornament'),
 'tinted-recess-pane':(chamfered(.03),'dark-window-tinted-glaze'),
 'jade-leaf':(leaf(),'foliage-jade-green'),
 'copper-leaf':(leaf(),'foliage-copper-green'),
 'garden-stem':(rail_profile(),'foliage-jade-green'),
 'green-roof-tile-rail':(rail_profile(),'deep-moss-glazed-roof'),
 'indigo-roof-tile-rail':(rail_profile(),'deep-indigo-glazed-roof'),
})
def stone_guard(a,p,q,*,h=.95,post=.77,style='stone-baluster'):
 p=np.array(p,float);q=np.array(q,float);L=np.linalg.norm(q-p);n=max(1,round(L/post))
 for i in range(n+1):
  t=i/n;c=p+(q-p)*t;a.append(R(style,c,c+[0,h,0],.10 if i%4 else.14))
 a.append(R('dark-tie',p+[0,h+.015,0],q+[0,h+.015,0],.045))
 a.append(R('stone-pale-block',p+[0,h+.055,0],q+[0,h+.055,0],.088))
def broad_flight(a,x0,x1,z0,z1,y0,y1,n,*,material='sandstone-paver',railstyle='stone-baluster'):
 d=(z1-z0)/n;rise=(y1-y0)/n
 for i in range(n):
  t=z0+i*d;h=y0+(i+1)*rise;lo=min(t,t+d);hi=max(t,t+d)
  # Thick continuous masonry mass and individual visible cut-stone nosing.
  a.append(B(material,[x0,h-.20,lo],[x1,h,hi]));z=t+(.045 if d>0 else -.045)
  a.append(B('stone-pale-block',[x0+.025,h-.035,z-.045],[x1-.025,h+.022,z+.045]))
  # side dark retaining stringers continuous beneath stairs.
 for x in [x0+.07,x1-.07]:
  a.append(R('stone-rose-block',[x,y0-.17,z0],[x,y1-.17,z1],.13));stone_guard(a,[x,y0,z0],[x,y1,z1],h=.88,post=.70,style=railstyle)
def planter(a,x,z,y,w,l,seed=0):
 a.append(B('mass-ochre',[x-w/2,y,z-l/2],[x+w/2,y+.42,z+l/2]));a.append(B('planter-soil',[x-w/2+.11,y+.43,z-l/2+.11],[x+w/2-.11,y+.48,z+l/2-.11]))
 for i in range(max(3,round(w/.45))):
  for j in range(max(1,round(l/.47))):
   X=x-w*.35+(.7*w*i/max(2,round(w/.45)-1));Z=z-l*.3+.6*l*(j+.5)/max(1,round(l/.47));r=.22+.06*((i+j+seed)%3);y0=y+.60+.08*((3*i+j+seed)%4)
   T=rotY([X,y0,Z],i*37+j*18+seed);t=math.radians(13+((i+j)%3)*10);Q=np.array([[1,0,0],[0,math.cos(t),-math.sin(t)],[0,math.sin(t),math.cos(t)]])
   T[:3,:3]=T[:3,:3]@Q@np.diag([r*2,.06,r*1.5]);a.append(('jade-leaf'if(i+j)%2 else'copper-leaf',T))
def pedestal(a,x,z,y,h=2.45):
 a.append(B('stone-rose-block',[x-.54,y,z-.54],[x+.54,y+.32,z+.54]))
 a.append(B('cream-carved-mass',[x-.37,y+.32,z-.37],[x+.37,y+h-.47,z+.37]))
 a.append(B('stone-rose-block',[x-.49,y+h-.47,z-.49],[x+.49,y+h-.25,z+.49]))
 a.append(B('cream-carved-mass',[x-.57,y+h-.25,z-.57],[x+.57,y+h,z+.57]))
 for angle in [0,90,180,270]:
  T=transform([x,y+h*.58,z],angle,(.42,.72,.16));T[:3,3]+=T[:3,2]*2.6;a.append(('bronze-rosette',T))
def monumental_plaza():
 a=[];W=10.;Z=8.9;central=3.4
 a.append(B('mass-cool',[-W-.20,-.44,-Z-.16],[W+.20,0,Z+.16]))
 # Hillside plaza is a complete stepped 3D support mass, not one stair decal.
 for i,(z0,z1,y,Y) in enumerate([(8.65,3.95,0,2.12),(2.78,-1.92,2.12,4.24),(-3.10,-7.80,4.24,6.36)]):
  # Terrace wings retain the full rise while leaving a generous true stair opening.
  lo=min(z0,z1);hi=max(z0,z1)
  for x0,x1 in [(-W,-central),(central,W)]:
   a.append(B('mass-stone',[x0,0,lo],[x1,Y-.16,hi]))
   a.append(B('stone-rose-block',[x0-.03,Y-.20,lo-.05],[x1+.03,Y,hi+.05]))
   for xx in np.linspace(x0+.40,x1-.40,6):
    a.append(B('stone-pale-block',[xx-.10,y,hi-.05],[xx+.10,Y-.21,hi+.08]))
   if i>0:
    for zz in [lo+.37,hi-.37]:
     a.append(B('stone-rose-block',[x0,y+.20,zz-.08],[x1,y+.36,zz+.08]))
   for x in [x0+.22,x1-.22]:stone_guard(a,[x,Y,lo+.14],[x,Y,hi-.14],h=.82,post=.74)
   # Landscaped raised terraces integrated in broad stepped silhouette.
   planter(a,(x0+x1)/2,(lo+hi)/2,Y,abs(x1-x0)-1.25,2.1,seed=i+2)
  broad_flight(a,-central,central,z0,z1,y,Y,14)
  if y>0:a.append(B('mass-stone',[-central+.05,0,lo],[central-.05,y,hi]))
  # Solid stair foundation profile, wedge mass under each stepped run, not a floating flight.
  q=[];m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.5,.5)],'z')
  k='plaza-solid-wedge';STYLE_MESH[k]=(m,'warm-weathered-concrete')
  # XY triangle is oriented in YZ via rotation around Y; X axis thickness covers route.
  ang=90;T=rotY([0,(y+Y)/2,(lo+hi)/2],ang);T[:3,:3]=T[:3,:3]@np.diag([hi-lo,Y-y,central*2-.18]);a.append((k,T))
  # Flat landings remain directly joined.
  e=z1;g=e-1.17 if i<2 else -Z
  a.append(B('mass-ochre',[-W,0,min(e,g)],[W,Y,max(e,g)]))
  for x in [-W+.20,W-.20]:stone_guard(a,[x,Y,min(e,g)+.07],[x,Y,max(e,g)-.07],h=.82)
 # Broad foreground plaza and crowning upper public portal composition.
 for x in [-5.7,5.7]:
  pedestal(a,x,8.48,0,2.2);pedestal(a,x,-8.30,6.36,2.75)
 for x in [-3.9,3.9]:
  a.append(B('stone-rose-block',[x-.60,6.36,-8.45],[x+.60,6.75,-7.40]))
  a.append(R('lacquer-pillar',[x,6.75,-7.92],[x,9.18,-7.92],.38))
  a.append(B('cream-carved-mass',[x-.54,9.15,-8.5],[x+.54,9.55,-7.34]))
 a.append(B('wood-red-beam',[-4.65,9.46,-8.53],[4.65,9.95,-7.30]))
 a.append(B('stone-rose-block',[-4.95,9.88,-8.69],[4.95,10.08,-7.13]))
 for x in np.linspace(-4.6,4.6,12):a.append(B('bronze-rosette',[x-.19,9.98,-7.34],[x+.19,10.26,-7.18]))
 return a

def public_terrace():
 a=[];X=10.5;Z=5.7
 a.append(B('mass-cool',[-X-.18,-.35,-Z-.19],[X+.18,0,Z+.19]))
 # Three increasingly shorter offset public decks, fully open colonnade under
 # each level, clear vertical silhouette and original distinct deep terraces.
 for i,(x0,x1,z0,z1,y,Y)in enumerate([(-10.5,10.5,-5.7,5.7,0,3.65),(-9.35,9.35,-5.1,2.75,3.65,7.30),(-7.35,7.35,-4.55,.25,7.30,10.95)]):
  for x in np.linspace(x0+.56,x1-.56,6):
   for z in [z0+.28,z1-.28]:
    a.append(B('stone-rose-block',[x-.39,y,z-.38],[x+.39,y+.22,z+.38]))
    a.append(R('green-lacquer-column'if i==2 else'lacquer-pillar',[x,y+.22,z],[x,Y-.40,z],.30))
    a.append(B('cream-carved-mass',[x-.43,Y-.55,z-.43],[x+.43,Y-.30,z+.43]))
    for angle in [0,180]:
     T=transform([x,Y-.68,z],angle,(.72,.78,.44));a.append(('stone-curved-bracket',T))
  a.append(B('mass-stone',[x0-.16,Y-.29,z0-.17],[x1+.16,Y+.05,z1+.17]))
  a.append(B('ochre-terracotta-plinth',[x0-.13,Y-.35,z1-.05],[x1+.13,Y-.15,z1+.11]))
  # Open front or side promenade guards; deliberate gap where stair connects.
  for xx0,xx1 in [(x0+.13,-1.08),(1.08,x1-.13)]:stone_guard(a,[xx0,Y+.05,z1+.02],[xx1,Y+.05,z1+.02],h=.80,post=.80)
  for xx in [x0+.03,x1-.03]:stone_guard(a,[xx,Y+.05,z0+.17],[xx,Y+.05,z1-.12],h=.80,post=.85)
  for z in [z0+.08]:stone_guard(a,[x0+.13,Y+.05,z],[x1-.13,Y+.05,z],h=.80,post=.85)
  # Side terraces have real long shade beam strips and recessed open bays.
  for x0a,x1a in zip(np.linspace(x0+.56,x1-.56,6)[:-1],np.linspace(x0+.56,x1-.56,6)[1:]):
   arch(a,(x0a+x1a)/2,Y-1.72,z1-.28,min(1.05,(x1a-x0a)*.38),.33)
  # Actual front-side stairs connect each successive terrace via the open
  # front-center crosslanding; no flight starts beyond the lower deck.
  q=[];flight(q,-.84,.84,-3.20,3.20,y+.06,Y+.05,21)
  z=z1+1.24
  append_local(a,q,[-3.20 if i%2==0 else 3.20,0,z],90 if i%2==0 else -90)
  a.append(B('mass-stone',[-.97,Y-.18,z1-.04],[.97,Y+.05,z1+2.14]))
  for xx in [-.94,.94]:rail(a,[xx,Y+.05,z1+.04],[xx,Y+.05,z1+2.07],h=.90,posts=.75)
  # Ground approach apron reaches first flight; upper flights sit on prior deck.
  if i==0:a.append(B('mass-cool',[-6.65,-.21,Z],[1.12,0,Z+2.18]))
 # Upper terrace roof pavilion with subtly raised canopy and actual open aisle.
 roof_sheet(a,-7.70,7.70,-4.70,-2.10,14.0,15.00,'moss-ceramic-roof',.17)
 roof_sheet(a,-7.70,7.70,-2.10,.42,15.0,14.00,'moss-ceramic-roof',.17)
 for x in np.linspace(-7.1,7.1,6):
  for z in [-4.35,.10]:a.append(R('green-lacquer-column',[x,11.0,z],[x,13.85,z],.22))
  for z0,z1,h,H in [(-4.35,-2.1,13.85,14.86),(-2.1,.10,14.86,13.85)]:a.append(R('wood-dark-beam',[x,h,z0],[x,H,z1],.11))
 for z,y in [(-4.62,14.05),(-2.10,15.04),(.36,14.05)]:a.append(R('green-roof-tile-rail',[-7.73,y,z],[7.73,y,z],.12))
 return a

def hanging_garden_frame():
 a=[];X=7.9;Z=6.5;H=15.
 a.append(B('mass-cool',[-X-.17,-.37,-Z-.15],[X+.17,0,Z+.15]))
 # Structural supports define a large open courtyard void, distinct from an
 # enclosed atrium or greenhouse. Alternating suspended garden terraces and
 # walkways leave both long ends visibly open; no blanket solid facade.
 for x in [-X+.25,X-.25]:
  for z in [-Z+.30,0,Z-.30]:
   a.append(B('stone-rose-block',[x-.49,0,z-.49],[x+.49,13.92,z+.49]))
   for y in np.linspace(.4,13.1,6):
    a.append(B('cream-carved-mass',[x-.58,y,z-.58],[x+.58,y+.23,z+.58]))
 for i,y in enumerate([3.5,7.0,10.5,14.0]):
  # Asymmetric projecting decks on opposite sides, open center from above.
  a.append(B('mass-ochre',[-X-.10,y-.23,-Z+.12],[-3.92+(i%2)*.80,y+.06,Z-.12]))
  a.append(B('mass-ochre',[3.92-(1-i%2)*.8,y-.23,-Z+.12],[X+.10,y+.06,Z-.12]))
  for x in [-X+.05,X-.05]:
   rail(a,[x,y+.06,-Z+.17],[x,y+.06,Z-.17],h=.92,style='oxide-rail',top='brass-handrail',posts=1.22)
  for x in [-3.92+(i%2)*.8,3.92-(1-i%2)*.8]:
   rail(a,[x,y+.06,-Z+.17],[x,y+.06,Z-.17],h=.92,style='oxide-rail',top='brass-handrail',posts=1.13)
  # Alternate elevated transverse footbridges as strong skyline layers, central open void.
  z=-3.65 if i%2==0 else 3.65
  a.append(B('mass-stone',[-4.20,y-.17,z-1.0],[4.20,y+.06,z+1.0]))
  for zz in [z-.96,z+.96]:rail(a,[-4.20,y+.06,zz],[4.20,y+.06,zz],h=.92,style='oxide-rail',top='brass-handrail',posts=1.12)
  for x in [-5.85,5.85]:
   for z0 in [-4.45,-.20,4.05]:
    planter(a,x,z0,y+.06,2.5,1.45,seed=i)
    # Taller broad crown plant groups add a cohesive visible green band at
    # cross-district distance. Every crown is rooted in the actual bed.
    for j,xx in enumerate([x-.68,x,x+.68]):
     hh=.88+.16*((i+j)%3)
     a.append(R('garden-stem',[xx,y+.48,z0],[xx,y+hh+.50,z0],.028))
     for k in range(6):
      t=2*math.pi*k/6;rr=.26+.06*((j+k)%3);Zleaf=z0+math.sin(t)*rr;X0=xx+math.cos(t)*rr
      T=rotY([X0,y+hh+.39+.10*(k%2),Zleaf],math.degrees(t)+i*13)
      v=math.radians(20+10*(k%3));Q=np.array([[1,0,0],[0,math.cos(v),-math.sin(v)],[0,math.sin(v),math.cos(v)]])
      T[:3,:3]=T[:3,:3]@Q@np.diag([.72,.075,.46]);a.append(('jade-leaf'if(k+j)%3 else'copper-leaf',T))
    # Real attached hanging vines dangle over selected outer planter edges.
    outside=x+(.83 if x>0 else-.83)
    for j in range(3):
     zz=z0-.47+j*.45
     a.append(R('garden-stem',[outside,y+.44,zz],[outside,y-1.12,zz],.018))
     for k in range(4):
      h0=y+.20-k*.36;T=rotY([outside+(.07 if x>0 else-.07),h0,zz],38+k*61)
      vv=math.radians(69);Q=np.array([[1,0,0],[0,math.cos(vv),-math.sin(vv)],[0,math.sin(vv),math.cos(vv)]])
      T[:3,:3]=T[:3,:3]@Q@np.diag([.47,.065,.42]);a.append(('jade-leaf'if k%2 else'copper-leaf',T))
    for xx in np.linspace(x-1.0,x+1.0,5):
     # Hanging foliage comes from each planter edge, no floating masses.
     T=rotY([xx,y-.17,z0-.58],i*15+xx*20);t=math.radians(65);Q=np.array([[1,0,0],[0,math.cos(t),-math.sin(t)],[0,math.sin(t),math.cos(t)]])
     T[:3,:3]=T[:3,:3]@Q@np.diag([.45,.075,.66]);a.append(('jade-leaf',T))
  # Steel diagonal truss validates visual suspension into main upright supports.
  for x in [-X+.25,X-.25]:
   for z in [-Z+.30,Z-.30]:
    a.append(R('rust-red-i-beam',[x,y-1.15,z],[x*.49,y-.25,z*.87],.10))
  for x in [-X+.25,X-.25]:a.append(R('oxide-rail',[x,y+.22,-Z+.20],[x,y+.22,Z-.20],.07))
 # Paired decorative roof trellises atop garden frames; central open sky.
 for x0,x1 in [(-X+.12,-3.55),(3.55,X-.12)]:
  for z in np.linspace(-Z+.15,Z-.15,7):
   for x in [x0,x1]:a.append(R('green-lacquer-column',[x,14.06,z],[x,16.72,z],.115))
   a.append(R('wood-dark-beam',[x0,16.7,z],[x1,16.7,z],.09))
  for x in np.linspace(x0,x1,6):a.append(R('wood-dark-beam',[x,16.72,-Z+.15],[x,16.72,Z-.15],.06))
  roof_sheet(a,x0-.06,x1+.06,-Z-.04,-Z+2.3,16.76,17.00,'moss-ceramic-roof',.10)
  roof_sheet(a,x0-.06,x1+.06,Z-2.3,Z+.04,17.00,16.76,'moss-ceramic-roof',.10)
 return a

def theater_volume():
 a=[];X=10.25;Z=5.65;H=13.0
 a.append(B('mass-cool',[-X-.22,-.40,-Z-.20],[X+.22,0,Z+.20]))
 # Deep masonry theater volume with front double-height central portal and
 # independent true recessed facade/window and balcony layers, not flat panel.
 for z in [-Z+.20]:
  for y,Y in [(0,3.30),(3.30,6.60),(6.60,9.90),(9.90,H)]:
   for i in range(6):
    x0=-X+i*2*X/6;x1=x0+2*X/6
    q=[];window_bay(q,x0,x1,y,Y,0,masonry='maroon-town-masonry',kind='grille'if i%2 else'louver');append_local(a,q,[0,0,z],180)
   a.append(B('stone-rose-block',[-X-.06,Y-.12,z-.14],[X+.06,Y+.10,z+.32]))
 for x in [-X,X]:
  for y,Y in [(0,3.30),(3.30,6.60),(6.60,9.90),(9.90,H)]:
   for i in range(3):
    z0=-Z+i*2*Z/3;z1=z0+2*Z/3;q=[];window_bay(q,z0,z1,y,Y,0,masonry='old-cream-brick'if(i==1 and y>0)else'maroon-town-masonry',kind='louver');append_local(a,q,[x,0,0],90 if x>0 else -90)
 # Stone-and-cream vertical side towers around central triple portal and balconies.
 front=Z
 for x0,x1 in [(-X,-6.40),(6.40,X)]:
  for y,Y in [(0,3.30),(3.30,6.60),(6.60,9.90),(9.90,H)]:
   window_bay(a,x0,x1,y,Y,front,masonry='maroon-town-masonry',kind='louver'if(y>0)else'grille')
  a.append(B('cream-carved-mass',[x0-.05,0,front-.28],[x0+.30,H+.12,front+.10]))
  a.append(B('cream-carved-mass',[x1-.30,0,front-.28],[x1+.05,H+.12,front+.10]))
 for x in [-6.32,-2.12,2.12,6.32]:
  a.append(B('cream-carved-mass',[x-.31,0,front-.32],[x+.31,6.50,front+.17]))
  a.append(B('stone-rose-block',[x-.44,0,front-.41],[x+.44,.55,front+.27]))
 for x in [-4.20,0,4.20]:
  arch(a,x,3.55,front,1.90,.57)
  a.append(B('recess-dark-return',[x-1.42,.40,front-.64],[x+1.42,3.6,front-.58]))
  # Visible inner tall doors; ground-level broad theater portal is deeply recessed.
  for xx in [x-.70,x+.70]:
   a.append(B('wood-dark-beam',[xx-.63,.45,front-.55],[xx+.63,3.30,front-.44]))
   a.append(B('bronze-rosette',[xx-.21,1.95,front-.432],[xx+.21,2.35,front-.395]))
  a.append(B('cream-carved-mass',[x-1.68,.25,front-.54],[x+1.68,.45,front+.15]))
 # Full central masonry rear behind striking stacked curved-front balcony bands.
 a.append(B('maroon-town-masonry',[-6.32,5.25,front-.46],[6.32,6.45,front-.02]))
 for i,(y,Y)in enumerate([(6.45,9.9),(9.9,H)]):
  for k in range(3):
   x0=-6.32+k*12.64/3;x1=x0+12.64/3
   window_bay(a,x0,x1,y,Y,front,masonry='maroon-town-masonry',kind='grille')
  # Angular bowed central platform with full depth and surrounding carved guard.
  a.append(B('stone-rose-block',[-6.51,y-.22,front-.10],[6.51,y+.10,front+1.34]))
  a.append(B('stone-rose-block',[-4.80,y-.22,front+1.34],[4.80,y+.10,front+1.86]))
  for p,q in [([-6.43,y+.10,front+.06],[-6.43,y+.10,front+1.30]),([-6.43,y+.10,front+1.30],[-4.78,y+.10,front+1.81]),([-4.78,y+.10,front+1.81],[4.78,y+.10,front+1.81]),([4.78,y+.10,front+1.81],[6.43,y+.10,front+1.30]),([6.43,y+.10,front+1.30],[6.43,y+.10,front+.06])]:stone_guard(a,p,q,h=.90,post=.60,style='bronze-baluster')
  for x in [-5.5,-3.1,0,3.1,5.5]:
   T=transform([x,y-.60,front+.45],90,(1.1,.82,.54));a.append(('stone-curved-bracket',T))
   a.append(R('stone-rose-block',[x,y-.92,front-.08],[x,y-.26,front+1.27],.11))
 # Ornate front canopy and high roof profile mark a distinct civic silhouette.
 for x in [-X+.20,X-.20]:
  a.append(B('cream-carved-mass',[x-.39,H,front-.45],[x+.39,H+1.22,front+.27]))
  a.append(R('bronze-baluster',[x,H+1.20,front-.07],[x,H+1.87,front-.07],.23))
 a.append(B('mass-stone',[-X-.23,H-.14,-Z-.22],[X+.23,H+.18,front+.33]))
 a.append(B('mass-ochre',[-7.0,H+.17,-3.95],[7.0,H+.56,4.75]))
 roof_sheet(a,-7.30,7.30,-4.12,.30,H+.54,H+2.13,'indigo-ceramic-roof',.20)
 roof_sheet(a,-7.30,7.30,.30,4.97,H+2.13,H+.54,'indigo-ceramic-roof',.20)
 a.append(R('indigo-roof-tile-rail',[-7.46,H+2.23,.30],[7.46,H+2.23,.30],.15))
 for x in [-6.0,0,6.0]:a.append(R('bronze-baluster',[x,H+2.20,.30],[x,H+2.87,.30],.20))
 return a

def ceremonial_roof_arcade():
 a=[];X=12.2;Z=3.3
 a.append(B('mass-stone',[-X-.45,-.40,-Z-.65],[X+.45,0,Z+.65]));a.append(B('stone-rose-block',[-X-.23,0,-Z-.35],[X+.23,.48,Z+.35]))
 for x in np.linspace(-X+.56,X-.56,9):
  for z in [-Z+.45,Z-.45]:
   a.append(B('cream-carved-mass',[x-.44,.48,z-.44],[x+.44,.79,z+.44]))
   a.append(R('lacquer-pillar',[x,.79,z],[x,4.75,z],.32))
   a.append(B('wood-dark-beam',[x-.44,4.68,z-.44],[x+.44,4.98,z+.44]))
   for angle in [0,90,180,270]:
    T=transform([x,4.93,z],angle,(1.05,.68,.28));a.append(('deep-curved-bracket',T))
   for angle in [0,180]:
    T=transform([x,4.35,z],angle,(.40,.46,.24));a.append(('bronze-rosette',T))
 # Long roof framing, true open ceremonial walkway, two-tier weathered tile roof.
 for z in [-Z+.45,Z-.45]:
  a.append(B('wood-red-beam',[-X+.18,4.88,z-.19],[X-.18,5.25,z+.19]))
  a.append(B('cream-carved-mass',[-X+.12,5.22,z-.20],[X-.12,5.39,z+.20]))
 # Broad roof line: lower eaves rise at outer tip; steeper inner mass and
 # continuous tile ridge, actual segmented slope geometry not painted silhouette.
 profile=[(-4.18,5.72),(-3.45,5.42),(-2.55,5.54),(-1.55,6.13),(-.70,6.78),(0,7.19),(.70,6.78),(1.55,6.13),(2.55,5.54),(3.45,5.42),(4.18,5.72)]
 for i in range(12):
  xa=-X-.38+(2*X+.76)*i/12;xb=-X-.38+(2*X+.76)*(i+1)/12
  for j,((z0,y0),(z1,y1))in enumerate(zip(profile[:-1],profile[1:])):
   roof_sheet(a,xa+.008,xb-.008,z0,z1,y0,y1,'moss-ceramic-roof'if i%4!=2 else'indigo-ceramic-roof',.15)
   if i%2==0:a.append(R('wood-dark-beam',[xa,y0-.12,z0],[xa,y1-.12,z1],.075))
 for z,y in [profile[0],profile[1],profile[5],profile[-2],profile[-1]]:
  a.append(R('green-roof-tile-rail',[-X-.45,y+.07,z],[X+.45,y+.07,z],.11))
 # Raised center roof pavilion repeats swept eave shape at smaller width.
 for x in [-3.8,0,3.8]:
  for z in [-1.45,1.45]:a.append(R('green-lacquer-column',[x,6.05,z],[x,8.48,z],.15))
 prof2=[(-2.13,8.79),(-1.75,8.52),(-.9,8.88),(0,9.63),(.9,8.88),(1.75,8.52),(2.13,8.79)]
 for i in range(5):
  xa=-4.65+9.3*i/5;xb=-4.65+9.3*(i+1)/5
  for (z0,y0),(z1,y1) in zip(prof2[:-1],prof2[1:]):
   roof_sheet(a,xa,xb,z0,z1,y0,y1,'indigo-ceramic-roof',.14)
 for z,y in [prof2[0],prof2[3],prof2[-1]]:
  a.append(R('indigo-roof-tile-rail',[-4.82,y+.08,z],[4.82,y+.08,z],.14))
 for x in [-4.62,0,4.62]:
  a.append(R('bronze-baluster',[x,9.74,0],[x,10.38,0],.19))
 # Raised walkway side rails split at two broad deliberate entrances.
 for z in [-Z+.15,Z-.15]:
  for lo,hi in [(-X+.45,-4.4),(-1.2,1.2),(4.4,X-.45)]:
   stone_guard(a,[lo,.48,z],[hi,.48,z],h=.77,style='stone-baluster',post=.78)
 for x in [-X+.4,X-.4]:
  a.append(B('sandstone-paver',[x-.35,.03,-1.70],[x+.35,.24,1.70]));a.append(B('sandstone-paver',[x-.22,.24,-1.70],[x+.22,.48,1.70]))
 return a

SPECS=[
 ('monumental-three-flight-stair-plaza',monumental_plaza,'Complete massive stepped civic hill plaza with three wide real masonry stair flights, raised garden terraces, carved guard rails and crowning entry portal'),
 ('three-tier-open-arcaded-public-terrace',public_terrace,'Three progressively set-back open public decks on actual colonnades, accessible-looking central stairs and a raised roof pavilion'),
 ('four-storey-hanging-garden-court-frame',hanging_garden_frame,'Large open-void structural garden court with asymmetric layered terraces, deep live planter forms, alternating bridges and rooftop trellises'),
 ('stacked-balcony-theater-masonry-volume',theater_volume,'Complete original masonry theater volume with deep multiple entry bays, stacked bowed balcony platforms, carved guardrails, bracketing and high roof silhouette'),
 ('long-ceremonial-double-eave-roof-arcade',ceremonial_roof_arcade,'Large original ceremonial covered passage with true swept layered tile roof profile, separate ornamental columns and brackets, and open raised walkway')
]
if __name__=='__main__':
 rows=[]
 for name,fn,desc in SPECS:
  x=glb(name,desc,fn());rows.append(x);print(name,x['bytes'],x['actualInstanceTriangleCount'],x['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independent original substantial civic city architecture systems; freely designed generic local dimensions and authored PBR, no source game code, coordinates, IDs, placement or integration claim.','distinctModelDesigns':len(rows),'models':rows,'totalBytes':sum(x['bytes']for x in rows)},indent=2)+'\n')
 (O/'sha256.txt').write_text(''.join(x['sha256']+'  models/'+x['model']+'\n'for x in rows))
