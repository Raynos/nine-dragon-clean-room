"""Original standalone city architectural volume systems; local generic dimensions.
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

def roof_plant():
 a=[];X=7.4;Z=4.5
 a.append(B('mass-cool',[-X,-.35,-Z],[X,0,Z]));a.append(B('mass-ochre',[-X-.14,-.44,-Z-.14],[X+.14,-.18,Z+.14]));
 # Enclosed pump house, site-neutral, actual three-dimensional corner returns.
 x0,x1=-6.7,1.2;z0,z1=-3.7,.25;H=3.15
 for z in [z0,z1]:
  for i in range(4):
   a0=x0+(x1-x0)*i/4;a1=x0+(x1-x0)*(i+1)/4
   if z==z1 and i==1:
    a.append(B('cream-lime-shell',[a0,2.45,z-.45],[a1,H,z]));a.append(B('mass-ochre',[a0,0,z-.45],[a0+.30,2.45,z]));a.append(B('mass-ochre',[a1-.30,0,z-.45],[a1,2.45,z]));a.append(B('recess-dark-return',[a0+.3,0,z-.41],[a1-.30,2.45,z-.36]))
   else:window_bay(a,a0,a1,0,H,z,masonry='cream-lime-shell',kind='grille'if i%2 else'louver')
 for x in [x0,x1]:
  side=[];window_bay(side,z0,z1,0,H,0,masonry='cream-lime-shell',kind='louver');append_local(a,side,[x,0,0],90)
 a.append(B('mass-stone',[x0-.25,H-.1,z0-.2],[x1+.25,H+.22,z1+.2]));tile_bands(a,x0,x1,.15,.85,z1+.015,'teal-ceramic-panel',3)
 # Actual two elevated water vessels and braced pipework deck; varied height,
 # nested tank hoops and rounded shoulders break distant silhouette.
 for cx,cz,base,r,h,kind in [(-4.6,-1.8,3.65,1.35,4.2,'teal-band-tank'),(-.15,-1.8,4.15,1.2,3.65,'oxide-band-tank'),(4.65,-1.3,1.0,1.40,4.8,'teal-band-tank')]:
  footing_bottom=3.36 if cx<0 else 0.;footing_top=base-.25
  if footing_top>footing_bottom+.015:
   a.append(B('mass-cool',[cx-r*.78,footing_bottom,cz-r*.78],[cx+r*.78,footing_top+.025,cz+r*.78]))
   for xx in [cx-r*.58,cx+r*.58]:
    a.append(B('dark-steel-i-beam',[xx-.12,footing_bottom,cz-r*.75],[xx+.12,footing_top+.025,cz+r*.75]))
  a.append(B('mass-ochre',[cx-r-.16,base-.25,cz-r-.15],[cx+r+.16,base,cz+r+.15]));
  a.append(R(kind,[cx,base,cz],[cx,base+h,cz],r));a.append(R('galvanized-exhaust-drum',[cx,base+h-.05,cz],[cx,base+h+.35,cz],.38));
  for s in [-1,1]:
   a.append(B('dark-steel-i-beam',[cx-r-.12,base-.43,cz+s*r*.68-.14],[cx+r+.12,base-.26,cz+s*r*.68+.14]));
  # substantial exposed manifold rising beside each tank and terminating
  # at its own pipe fittings; closed components, no functional pressure system.
  a.append(R('pipe-collar',[cx+r+.10,base+.1,cz],[cx+r+.10,base+h-.4,cz],.10));a.append(R('pipe-collar',[cx+r+.10,base+h-.40,cz],[cx+r-.18,base+h-.10,cz],.10));
  for yy in np.arange(base+.3,base+h,1.05):a.append(R('pipe-collar',[cx+r+.10,yy-.04,cz],[cx+r+.10,yy+.04,cz],.135))
 # Raise the exposed rooftop pair on a walkable technical platform and brace its overhang.
 a.append(B('dark-steel-i-beam',[-6.3,3.24,-3.3],[1.6,3.52,-2.9]));a.append(B('dark-steel-i-beam',[-6.3,3.24,-.62],[1.6,3.52,-.28]));a.append(B('paving-tread',[-6.3,3.52,-3.25],[1.6,3.68,-.30]));
 for x in [-6.22,1.54]:rail(a,[x,3.68,-3.2],[x,3.68,-.34],style='green-steel-post',top='brass-handrail')
 rail(a,[-6.22,3.68,-.34],[1.54,3.68,-.34]);rail(a,[-6.22,3.68,-3.2],[1.54,3.68,-3.2]);
 # Service access on front half of the roof with layered main pipes.
 for x in [-X+.2,X-.2]:rail(a,[x,0,-Z+.2],[x,0,Z-.2]);rail(a,[-X+.2,0,Z-.2],[X-.2,0,Z-.2]);
 for y,r in [(.37,.105),(.69,.075)]:a.append(R('pipe-collar',[-6.6,y,2.8],[6.5,y,2.8],r));
 for x in np.linspace(-5.5,6.,7):a.append(B('stiffener-plate',[x-.2,.01,2.6],[x+.2,.32,3.0]));a.append(R('pipe-collar',[x,.30,2.8],[x,.48,2.8],.13));
 # fixed utility access ladder, original neutral model, not gameplay navigation.
 for x in [-2.35,-1.65]:a.append(R('oxide-rail',[x,.08,.52],[x,4.1,.52],.03));
 for y in np.arange(.2,3.93,.27):a.append(R('dark-tie',[-2.35,y,.52],[-1.65,y,.52],.028))
 return a

def exterior_arcade():
 a=[];L=17.8;D=5.8;H=13.15;N=6;w=L/N;xmin=-L/2;front=D/2
 a.append(B('mass-cool',[xmin-.18,-.36,-D/2-.14],[-xmin+.18,0,front+.16]));
 # deeply recessed ground floor arcade with genuine open arch voids over
 # the pedestrian base and a far return wall 5.8m behind it.
 for k in range(N+1):
  x=xmin+k*w;a.append(B('mass-stone',[x-.22,0,front-.42],[x+.22,2.45,front+.20]));a.append(B('mass-ochre',[x-.31,0,front-.50],[x+.31,.45,front+.28]));a.append(B('granite-sill',[x-.27,2.31,front-.49],[x+.27,2.52,front+.28]));
 for i in range(N):
  x=xmin+w*(i+.5);arch(a,x,2.43,front-.12,r=1.35,thick=.55);a.append(B('umber-masonry-shell',[x-w*.5+.24,3.68,front-.45],[x+w*.5-.24,4.13,front+.12]));
  # behind the true arch: deep 3D interior wall, not a foreground mask.
  window_bay(a,x-w*.5+.26,x+w*.5-.26,.05,3.55,-D/2+.15,masonry='umber-masonry-shell',kind='grille'if i%3 else'louver')
 a.append(B('mass-stone',[xmin-.2,4.05,front-.67],[-xmin+.2,4.46,front+.55]));a.append(B('teal-ceramic-panel',[xmin-.10,4.17,front+.56],[-xmin+.10,4.35,front+.62]));
 # Three upper storey elevations, distinct split window bays, structural
 # warm plaster behind the stone surround, rather than generic uniform cubes.
 y0=4.46
 for j in range(3):
  y=y0+j*2.85;Y=y+2.85
  for i in range(N):
   x=xmin+i*w;X=x+w;style='cream-lime-shell'if (i+j)%4 else'umber-masonry-shell';window_bay(a,x+.15,X-.15,y,Y,front,masonry=style,kind='louver'if (i+j)%3 else'grille');
   # recessed architectural brick pilasters and lintel between bays
   a.append(B('umber-masonry-shell',[x-.06,y,front-.035],[x+.09,Y,front+.13]));
  a.append(B('mass-ochre',[xmin-.10,Y-.12,front-.48],[-xmin+.10,Y+.05,front+.27]));
 # returns make a genuine 3D volume at both sides, not a façade billboard.
 for x in [xmin,-xmin]:
  q=[]
  for s in range(2):
   z=-D/2+s*D/2;Z=z+D/2;window_bay(q,z,Z,0,4.13,0,masonry='umber-masonry-shell',kind='grille')
   for j in range(3):window_bay(q,z,Z,4.46+j*2.85,4.46+(j+1)*2.85,0,masonry='cream-lime-shell',kind='louver')
  append_local(a,q,[x,0,0],90 if x>0 else -90)
 # far side masonry encloses upper floors; the ground arcade remains deep.
 a.append(B('umber-masonry-shell',[xmin,4.15,-D/2-.15],[-xmin,H,-D/2+.23]));
 for j in range(3):a.append(B('mass-cool',[xmin,4.12+j*2.85,-D/2],[-xmin,4.43+j*2.85,front-.11]));
 a.append(B('mass-stone',[xmin-.22,H-.15,-D/2-.24],[-xmin+.22,H+.19,front+.25]));
 a.append(B('mass-ochre',[xmin-.24,H+.18,front-.22],[-xmin+.24,H+.66,front+.16]));
 for x in [xmin,-xmin]:a.append(B('mass-ochre',[x-.18,H+.18,-D/2-.18],[x+.18,H+.66,front+.14]));
 return a

def industrial_vent_block():
 a=[];W=13.6;D=6.8;Ht=12.0;front=D/2;N=4;L=3.4
 a.append(B('mass-stone',[-W/2-.18,-.32,-D/2-.18],[W/2+.18,0,D/2+.18]));
 for y in [0,4.,8.,Ht]:a.append(B('mass-cool',[-W/2-.12,y-.24,-D/2],[W/2+.12,y+.03,D/2+.24]));
 for x in np.linspace(-W/2,W/2,N+1):a.append(B('mass-ochre',[x-.17,0,front-.25],[x+.17,Ht+.02,front+.23]));
 for i in range(N):
  x=-W/2+i*L;X=x+L
  for j in range(3):
   y=j*4;style='umber-masonry-shell'if (i+j)%4==0 else'cream-lime-shell';window_bay(a,x+.17,X-.17,y,y+4,front,masonry=style,kind='louver',vertical=(i+j)%3==0);tile_bands(a,x+.2,X-.2,y+.10,y+.66,front+.015,'teal-ceramic-panel'if j%2 else'cream-tile-panel',2)
 # Side returns with wider blind masonry and narrower operating vents.
 for sx in [-W/2,W/2]:
  q=[]
  for z0,z1 in [(-D/2,-.4),(-.4,D/2)]:
   for j in range(3):window_bay(q,z0,z1,j*4,(j+1)*4,0,masonry='umber-masonry-shell'if j%2 else'cream-lime-shell')
  append_local(a,q,[sx,0,0],90 if sx>0 else -90)
 a.append(B('umber-masonry-shell',[-W/2,0,-D/2-.12],[W/2,Ht,-D/2+.32]));
 # Tall external ventilation flues crossing repeated facade storeys, chunky
 # geometry rather than a printed texture on an opaque wall.
 for x in [-4.7,4.7]:
  a.append(R('sage-industrial-exhaust-drum',[x,.40,front+.58],[x,Ht-1.,front+.58],.30));
  for y in [1.3,3.6,6.0,8.35,10.7]:a.append(R('galvanized-exhaust-drum',[x,y-.07,front+.58],[x,y+.07,front+.58],.36));
  a.append(R('sage-industrial-exhaust-drum',[x,Ht-1.1,front+.58],[x,Ht+.5,front-.42],.28));
  a.append(R('galvanized-exhaust-drum',[x,Ht+.43,front-.39],[x,Ht+.90,front-.39],.33))
 # Rooftop stepped duct housings with scene-neutral weathered panels.
 for x in [-4.8,-.2,4.4]:
  a.append(B('mass-cool',[x-1.2,Ht+.01,-1.8],[x+1.2,Ht+.35,.5]));a.append(B('cream-lime-shell',[x-1.12,Ht+.35,-1.62],[x+1.12,Ht+2.04,.46]));
  louver(a,x-.92,x+.92,Ht+.57,Ht+1.73,.48,'bluefold-louver',6);a.append(B('mass-ochre',[x-1.23,Ht+2.04,-1.73],[x+1.23,Ht+2.22,.58]));
 for x in [-W/2,W/2]:a.append(B('mass-ochre',[x-.10,Ht,-D/2],[x+.10,Ht+.55,D/2]));
 a.append(B('mass-ochre',[-W/2,Ht,-D/2-.12],[W/2,Ht+.55,-D/2+.12]));return a

def market_roof_hall():
 a=[];W=22.;D=13.2;L=4.;top=4.5
 a.append(B('paving-tread',[-W/2-.28,-.15,-D/2-.28],[W/2+.28,0,D/2+.28]));
 # Three broad roof spans and two visible monitor clerestories: full roof
 # silhouette designed as a large open market shelter, not a small canopy.
 for x in np.linspace(-W/2+.25,W/2-.25,7):
  for z in [-D/2+.17,0,D/2-.17]:
   a.append(B('mass-cool',[x-.29,-.10,z-.22],[x+.29,.8,z+.22]));a.append(B('green-steel-channel',[x-.115,.8,z-.115],[x+.115,top+.06,z+.115]));
   a.append(B('mass-ochre',[x-.30,.49,z-.23],[x+.30,.71,z+.23]));
  for z0,z1 in [(-D/2+.17,0),(0,D/2-.17)]:
   for yy in [top-.42,top-.04]:a.append(R('dark-tie',[x,yy,z0],[x,yy,z1],.08));
   n=6
   for k in range(n):
    z=z0+(z1-z0)*k/n;Z=z0+(z1-z0)*(k+1)/n;a.append(R('oxide-rail',[x,top-(.40 if k%2 else .04),z],[x,top-(.04 if k%2 else .40),Z],.04))
 for z in [-D/2+.16,0,D/2-.16]:a.append(B('rust-red-i-beam',[-W/2,top-.25,z-.12],[W/2,top+.06,z+.12]));
 # Two pitched bays, middle monitor is 1 m taller. Separate original
 # corrugated plates, overlapping eaves, gabled crowns and end flashings.
 spans=[(-D/2-0.28,-D/4,4.72,6.05),(-D/4,0,6.05,4.72),(0,D/4,4.72,6.70),(D/4,D/2+.28,6.70,4.72)]
 for spanidx,(z0,z1,y0,y1)in enumerate(spans):
  for i in range(16):
   x0=-W/2-.34+(W+.68)*i/16;x1=-W/2-.34+(W+.68)*(i+1)/16+.023;k='aubergine-ribbed-sheet'if spanidx in (0,3) and i%5!=0 else'galvanized-ribbed-sheet';roof_sheet(a,x0,x1,z0,z1,y0,y1,k,.10)
  a.append(B('rust-red-i-beam',[-W/2-.35,y0-.18,z0-.13],[W/2+.35,y0-.01,z0+.13]));
 for z,y in [(-D/4,6.05),(D/4,6.70)]:a.append(R('pipe-collar',[-W/2-.4,y+.015,z],[W/2+.4,y+.015,z],.09));
 # Side gabled form tied into posts and beams. Perforated infill leaves
 # generous open service entrances; no empty roof plane painted on walls.
 for x in [-W/2-.03,W/2+.03]:
  for z0,z1,y0,y1 in spans:
   a.append(R('rust-red-i-beam',[x,y0,z0],[x,y1,z1],.115));a.append(R('dark-tie',[x,top,z0],[x,y0,z0],.06));
 for x in np.linspace(-W/2+.25,W/2-.25,7):
  for z in [-D/4,D/4]:
   y=6.05 if z<0 else 6.70;a.append(R('dark-steel-i-beam',[x,top,z],[x,y-.12,z],.09));
 # Raised masonry perimeter low walls except two generous mid-side mouths.
 for z in [-D/2+.08,D/2-.08]:
  for x0,x1 in [(-W/2+.12,-4.1),(4.1,W/2-.12)]:
   a.append(B('mass-stone',[x0,0,z-.12],[x1,.62,z+.12]));a.append(B('teal-ceramic-panel',[x0,.07,z+.13],[x1,.49,z+.20]));a.append(B('granite-sill',[x0-.09,.62,z-.16],[x1+.09,.73,z+.16]))
 return a

def service_annex():
 a=[];X=4.9;Z=3.8;H=12.7
 a.append(B('mass-cool',[-X-.24,-.35,-Z-.18],[X+.24,0,Z+.18]));
 # Three volumes set back at different heights. Shell assembly contains
 # actual returns and roof slabs plus recessed apertures. Artist-neutral
 # service building silhouette, not source dwelling wall or placement.
 for i,(hx,hz,y,Y,xoff,zoff)in enumerate([(4.9,3.8,0,3.55,0,0),(4.4,3.45,3.55,7.25,-.32,-.18),(3.5,2.90,7.25,10.62,-.66,-.35)]):
  x0,x1=xoff-hx,xoff+hx;z0,z1=zoff-hz,zoff+hz
  for k in range(4):
   a0=x0+(x1-x0)*k/4;a1=x0+(x1-x0)*(k+1)/4
   # front service doors/louvered plant openings and narrow upper light.
   if i==0 and k==1:
    a.append(B('umber-masonry-shell',[a0,2.6,z1-.48],[a1,Y,z1]));a.append(B('mass-ochre',[a0,0,z1-.45],[a0+.39,2.6,z1]));a.append(B('mass-ochre',[a1-.39,0,z1-.45],[a1,2.6,z1]));a.append(B('recess-dark-return',[a0+.39,0,z1-.43],[a1-.39,2.6,z1-.36]))
   else:window_bay(a,a0,a1,y,Y,z1,masonry='umber-masonry-shell'if(k+i)%3==0 else'cream-lime-shell',kind='louver'if k%2 else'grille',vertical=i==2)
  for sx in [x0,x1]:
   q=[]
   for zA,zB in [(z0,(z0+z1)*.5),((z0+z1)*.5,z1)]:window_bay(q,zA,zB,y,Y,0,masonry='cream-lime-shell'if i%2 else'umber-masonry-shell',kind='louver')
   append_local(a,q,[sx,0,0],90 if sx==x1 else -90)
  a.append(B('umber-masonry-shell',[x0,y,z0-.13],[x1,Y,z0+.28]));
  a.append(B('mass-stone',[x0-.17,Y-.15,z0-.18],[x1+.17,Y+.17,z1+.18]));
  tile_bands(a,x0+.09,x1-.10,y+.08,y+.71,z1+.012,'teal-ceramic-panel'if i%2==0 else'cream-tile-panel',3)
  # Side utility maintenance ledges on setbacks and existing-style rails.
  if i<2:rail(a,[x0+.12,Y+.17,z1+.05],[x1-.12,Y+.17,z1+.05],style='oxide-rail',top='brass-handrail')
 # Upper plant enclosure and deep high-volume fins on one side.
 a.append(B('mass-cool',[-3.9,10.62,-2.85],[1.9,10.93,2.2]));
 a.append(B('umber-masonry-shell',[-3.7,10.93,-2.70],[1.7,12.50,-2.32]));a.append(B('cream-lime-shell',[-3.7,10.93,-2.70],[-3.32,12.5,2.06]));a.append(B('cream-lime-shell',[1.32,10.93,-2.70],[1.7,12.5,2.06]));louver(a,-3.46,1.47,11.0,12.42,2.02,'bluefold-louver',7);a.append(B('mass-stone',[-3.95,12.5,-2.90],[1.98,12.72,2.29]));
 # Full-height external twin painted pipe banks with distinct leaning
 # weathered utility colonnette, robust silhouette accent.
 for x in [3.64,4.13]:
  a.append(R('sage-industrial-exhaust-drum',[x,.35,2.93],[x,10.5,2.93],.17));a.append(R('sage-industrial-exhaust-drum',[x,10.5,2.93],[x-1.1,11.6,1.7],.17));
  for y in np.arange(.9,10.3,1.5):a.append(R('galvanized-exhaust-drum',[x,y-.06,2.93],[x,y+.06,2.93],.205))
 # Original modular service equipment base and relief strip, not separate
 # small prop families. Fixed surface details add distant color hierarchy.
 for hx,hz,y,Y,xoff,zoff in [(4.9,3.8,0,3.55,0,0),(4.4,3.45,3.55,7.25,-.32,-.18),(3.5,2.90,7.25,10.62,-.66,-.35)]:
  rear=zoff-hz
  for x in [xoff-hx+.58,xoff+hx-.58]:
   a.append(B('mass-ochre',[x-.20,y+.60,rear-.22],[x+.20,min(Y-.27,y+2.50),rear+.06]))
 return a

SPECS=[
 ('multi-tier-rooftop-water-service-plant',roof_plant,'Complete roof plant: three metal tanks, enclosed pump building, braced deck and integrated manifold'),
 ('deep-exterior-corner-return-arcade',exterior_arcade,'Full masonry volume with true open ground-floor arcade, shaped stone arch blocks, recessed upper window layers, floorplates and 3D returns'),
 ('three-storey-industrial-ventilation-block',industrial_vent_block,'Complete vent masonry building volume with large recessed louver banks, two exterior exhaust drums, varied color bands and rooftop plant housings'),
 ('multispan-covered-market-roof-hall',market_roof_hall,'Large open market hall with full actual corrugated gabled roof spans, lattice beam skeleton, masonry perimeter and open access mouths'),
 ('stacked-building-service-annex-volume',service_annex,'Full three stepped service volumes with original layered shell, ceramic bands, recessed openings, rooftop utility enclosure and vertical pipe banks')]
if __name__=='__main__':
 rows=[]
 for name,fn,desc in SPECS:
  x=glb(name,desc,fn());rows.append(x);print(name,x['bytes'],x['actualInstanceTriangleCount'],x['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five new independent original full 3D city architectural volumes; generic local dimensions, original PBR, no source game data, source code/coordinates/IDs, or actual city placement claim.','distinctModelDesigns':len(rows),'models':rows,'totalBytes':sum(x['bytes']for x in rows)},indent=2)+'\n')
 (O/'sha256.txt').write_text(''.join(x['sha256']+'  models/'+x['model']+'\n'for x in rows))
