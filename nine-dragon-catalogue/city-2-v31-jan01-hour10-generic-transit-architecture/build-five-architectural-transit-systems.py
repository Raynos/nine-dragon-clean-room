"""Original generic transport and dam architecture assemblies.
No game data or source placements. Models are modular standard dimensions.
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
 rng=np.random.default_rng(seed);S=128;y,x=np.mgrid[0:S,0:S]/S
 n=rng.normal(0,.018,(S,S));wide=.6*np.sin(2*np.pi*(2*x+ .4*np.sin(2*np.pi*y)))+.4*np.cos(2*np.pi*(3*y+.12*np.sin(2*np.pi*x)))
 if style=='stone':
  coarse=np.cos(2*np.pi*(12*x+.17*np.sin(2*np.pi*5*y)))*np.sin(2*np.pi*(15*y+.24*np.cos(2*np.pi*x)))
  run=np.maximum(0,np.sin(2*np.pi*(5*x+.3*np.sin(2*np.pi*y)))-.65)*(.35+.65*y)
  aggregate=np.clip((coarse+n*6-.16)*.42,0,.5);h=.035*wide+.025*aggregate+.008*coarse-.035*run+n*.5
  gain=.93+.07*wide-.18*run-.14*aggregate+n
 elif style=='granite':
  coarse=np.sin(2*np.pi*29*x)*np.cos(2*np.pi*27*y);h=.014*coarse+.011*wide+n;gain=.94+.035*wide+.055*coarse+n
 else:
  corrode=np.maximum(0,.5+.6*wide+n*5-.7);fines=np.sin(2*np.pi*(37*x+.1*np.cos(2*np.pi*y)))
  h=.03*corrode+.009*fines+n*.4;gain=.92+.08*wide-.21*corrode+.035*fines+n
 col=np.clip(np.asarray(base)[None,None,:]*gain[...,None],0,1)
 dy,dx=np.gradient(h);norm=np.stack([-4*dx,-4*dy,np.ones_like(dx)],-1);norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
 def png(a):
  q=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(q,'PNG',optimize=True);return q.getvalue()
 return png(col),png(.5+.5*norm)

def stepped_rod(rings=3, radial=12, thin=False):
 m=Mesh();p=[(-.5,.43),(-.494,.5),(-.483,.5),(-.475,.43)]
 for k in range(rings):
  y=-.38+.76*(k+1)/(rings+1);p.extend([(y-.011,.43),(y-.006,.50),(y+.006,.5),(y+.011,.43)])
 p.extend([(.475,.43),(.483,.5),(.494,.5),(.5,.43)]);m.tube_profile(p,radial,math.pi/radial);return m

def fluted_chord():
 # Closed cruciform iron-section, sturdy at its four stiffening lobes.
 r=[.5,.43,.37,.43]*4;m=Mesh();m.prism([(a*math.cos(2*math.pi*k/16),a*math.sin(2*math.pi*k/16))for k,a in enumerate(r)],'y');return m

def iron_spool():
 # Single solid wheel, recessed spokes/readable rim with axial seat.
 m=Mesh();m.tube_profile([(-.5,.29),(-.46,.46),(-.35,.5),(-.22,.5),(-.13,.39),(.13,.39),(.22,.5),(.35,.5),(.46,.46),(.5,.29)],24);return m

def stone_panel():
 # Relieved continuous cast-stone panel on a horizontal axis; bevelled
 # coursed belt and shallow pilaster-key troughs. No attached protrusions.
 profile=[(-.41,-.5),(.41,-.5),(.48,-.39),(.48,-.24),(.40,-.17),(.40,.03),(.48,.09),(.48,.33),(.5,.38),(.44,.5),(-.44,.5),(-.5,.38),(-.48,.33),(-.48,.09),(-.4,.03),(-.4,-.17),(-.48,-.24),(-.48,-.39)]
 m=Mesh();m.prism(profile,'y');return m

def stone_pier():
 # Octagonal baluster-like masonry pillar with inset corners and bands.
 m=Mesh();m.tube_profile([(-.5,.5),(-.43,.5),(-.38,.42),(-.20,.42),(-.17,.47),(-.12,.47),(-.09,.41),(.33,.41),(.4,.47),(.48,.50),(.50,.46)],8,math.pi/8);return m

MATS={
 'oxblood-iron':((.39,.14,.09),.76,.45,'iron'),
 'aged-olive-iron':((.24,.31,.26),.77,.54,'iron'),
 'dark-ferrous-chord':((.25,.18,.15),.73,.57,'iron'),
 'old-limestone-aggregate':((.58,.52,.43),.93,0,'stone'),
 'dark-sandstone-granite':((.50,.46,.40),.88,0,'granite'),
 'burnished-black-wheel':((.23,.25,.22),.67,.64,'iron'),
 'antique-burgundy-iron':((.37,.14,.13),.75,.47,'iron'),
 'stained-bridge-iron':((.31,.22,.17),.76,.58,'iron')
}
STYLE_MESH={
 'braced-mast-column':(stepped_rod(8,12),'oxblood-iron'),
 'mast-stone-footing':(chamfered(.15),'dark-sandstone-granite'),
 'mast-tension-tie':(stepped_rod(1,8),'aged-olive-iron'),
 'lattice-boom':(fluted_chord(),'dark-ferrous-chord'),
 'lattice-diagonal':(stepped_rod(0,8),'antique-burgundy-iron'),
 'coursed-stone-panel':(stone_panel(),'old-limestone-aggregate'),
 'granite-water-table':(chamfered(.07),'dark-sandstone-granite'),
 'granite-coping':(chamfered(.12),'dark-sandstone-granite'),
 'weathered-pier':(stone_pier(),'old-limestone-aggregate'),
 'pier-head-coping':(chamfered(.16),'dark-sandstone-granite'),
 'riveted-gantry-post':(chamfered(.14),'oxblood-iron'),
 'gantry-cantilever-chord':(stone_panel(),'oxblood-iron'),
 'gantry-angle-stay':(stepped_rod(1,10),'aged-olive-iron'),
 'traction-sheave-wheel':(iron_spool(),'burnished-black-wheel'),
 'inclined-truss-chord':(fluted_chord(),'stained-bridge-iron'),
 'inclined-truss-lace':(stepped_rod(0,8),'antique-burgundy-iron'),
 'inclined-cross-tie':(stepped_rod(1,8),'aged-olive-iron'),
 'inclined-footing':(chamfered(.12),'stained-bridge-iron'),
}
def box(k,a,b):return k,box_matrix(a,b,'long')
def rod(k,a,b,r):return k,rod_matrix(a,b,r)
def tower():
 a=[rod('braced-mast-column',[0,0,0],[0,61,0],.125),box('mast-stone-footing',[-.28,0,-.28],[.28,.34,.28])]
 for y in [9,21,33,45]:a.append(rod('mast-tension-tie',[0,y,0],[5.2,y-1.2,0],.05))
 return a
def lattice():
 a=[];L=12;H=1.;n=10
 for z in [-1.5,1.5]:
  for y in [0,-H]:a.append(rod('lattice-boom',[0,y,z],[L,y,z],.06))
  for i in range(n):a.append(rod('lattice-diagonal',[i*L/n,-H if i%2==0 else 0,z],[(i+1)*L/n,0 if i%2==0 else -H,z],.026))
 return a
def parapet():
 L=7;a=[box('coursed-stone-panel',[0,-.6,-.34],[L,1.02,0]),box('granite-water-table',[0,0,0],[L,.16,.07]),box('granite-coping',[0,1.02,-.40],[L,1.14,.06]),box('weathered-pier',[-.24,-.6,-.43],[.24,1.22,.1]),box('pier-head-coping',[-.30,1.22,-.48],[.30,1.34,.15])];return a
def gantry():
 a=[];d=2.05;top=4.3;out=3.3
 for z in [-d,d]:
  a.append(box('riveted-gantry-post',[-.16,0,z-.16],[.16,top+.2,z+.16]));a.append(box('gantry-cantilever-chord',[-out,top-.1,z-.13],[.16,top+.16,z+.13]));a.append(rod('gantry-angle-stay',[0,2.6,z],[-2,top-.1,z],.07))
 a.append(box('gantry-cantilever-chord',[-out-.16,top-.12,-d-.3],[-out+.16,top+.18,d+.3]));a.append(rod('traction-sheave-wheel',[-out-.10,top-.5,0],[-out+.1,top-.5,0],.36));return a
def incline():
 a=[];z0=1.3;L=12;H=4.4;rise=lambda x:min(H,max(0,(x-1)/8*H));pts=[0,1,9,12]
 for z in [-z0,z0]:
  for y in [-.42,-.02]:
   for i,j in zip(pts[:-1],pts[1:]):a.append(rod('inclined-truss-chord',[i,rise(i)+y,z],[j,rise(j)+y,z],.055))
  for i in range(18):
   x=.3+i*.62;X=x+.62;a.append(rod('inclined-truss-lace',[x,rise(x)+(-.42 if i%2==0 else -.02),z],[X,rise(X)+(-.02 if i%2==0 else -.42),z],.022))
 for x in [2.1,4.6,7.1,9.6]:a.append(rod('inclined-cross-tie',[x,rise(x)-.42,-z0],[x,rise(x)-.42,z0],.04))
 for z in [-.9,.9]:a.append(rod('inclined-truss-chord',[5.4,rise(5.4)-.42,z],[8,-1.1,0],.06))
 a.append(box('inclined-footing',[7.6,-1.4,-.4],[8.4,-.8,.4]));return a
SPECS=[('braced-spiral-stair-support-mast',tower,'Full high-rise suspended stair support and layered stone footing'),('double-warren-lattice-bridge-girder',lattice,'Modular twin iron lattice with recessed rod profiles'),('cast-stone-granite-parapet-section',parapet,'Weathered course relief and separate granite capping with joint pier'),('counterbraced-cantilever-lift-gantry',gantry,'Complete stationary lift gantry and collared traction wheel'),('inclined-gorge-bridge-truss',incline,'Twin rising lattice chords, cross ties, original-style support struts')]
if __name__=='__main__':
 rows=[]
 for name,fn,desc in SPECS:
  a=glb(name,desc,fn());rows.append(a);print(name,a['bytes'],a['actualInstanceTriangleCount'])
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five new original generic standard-dimension complete architectural systems; no game data/placement. Embedded original procedural PBR maps.','distinctModelDesigns':len(rows),'models':rows,'totalBytes':sum(a['bytes']for a in rows)},indent=2)+'\n')
 (O/'sha256.txt').write_text(''.join(a['sha256']+'  models/'+a['model']+'\n'for a in rows))
