"""Five original modular period transport/market structures.
Standalone generic canonical dimensions, original procedural textures and meshes.
No game source, source positions, source identifiers, or external asset bytes."""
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

def corrugated(ribs=9):
 # Closed section extrusion along slope, smooth pressed metal crown with
 # shallow valleys and rolled crests. All displacement inside unit thickness.
 # Generate two edge profiles with planar, manifold end-cap triangulation.
 m=Mesh();x=np.linspace(-.5,.5,ribs*8+1);top=.07+.43*(.5+.5*np.cos(2*np.pi*ribs*(x+.5)))**2;bottom=top-.37
 # Make sheet cross-section; triangulate each top-bottom band individually
 # instead of fan a non-convex polygon. Every edge has exactly two faces.
 for j in range(len(x)-1):
  a,b=x[j:j+2];y0,y1=top[j:j+2];z0,z1=bottom[j:j+2];u0,u1=a+.5,b+.5
  m.face([(a,y0,-.5),(a,y0,.5),(b,y1,.5),(b,y1,-.5)],[(u0,0),(u0,1),(u1,1),(u1,0)])
  m.face([(a,z0,-.5),(b,z1,-.5),(b,z1,.5),(a,z0,.5)],[(u0,0),(u1,0),(u1,1),(u0,1)])
  m.face([(a,z0,-.5),(a,y0,-.5),(b,y1,-.5),(b,z1,-.5)],[(u0,0),(u0,1),(u1,1),(u1,0)])
  m.face([(a,z0,.5),(b,z1,.5),(b,y1,.5),(a,y0,.5)],[(u0,0),(u1,0),(u1,1),(u0,1)])
 m.face([(-.5,bottom[0],-.5),(-.5,bottom[0],.5),(-.5,top[0],.5),(-.5,top[0],-.5)])
 m.face([(.5,bottom[-1],-.5),(.5,top[-1],-.5),(.5,top[-1],.5),(.5,bottom[-1],.5)])
 m.components=1;return m

def chamfered(amt=.1,axis='y'):
 b=.5;a=b-amt;q=[(-a,-b),(a,-b),(b,-a),(b,a),(a,b),(-a,b),(-b,a),(-b,-a)]
 m=Mesh();m.prism(q,axis);return m
def rod(kind):
 m=Mesh()
 if kind=='timber':m.tube_profile([(-.5,.46),(-.465,.49),(-.43,.45),(-.35,.44),(.38,.44),(.44,.49),(.5,.46)],8,math.pi/8)
 else:m.tube_profile([(-.5,.43),(-.48,.48),(-.43,.5),(-.40,.37),(.40,.37),(.43,.50),(.48,.48),(.50,.43)],12)
 return m
def rolled_fascia():
 # Extruded decorative pressed fascia with a broad, recessed channel,
 # deep returns and rolled corners. Section lies within unit footprint.
 m=Mesh();m.prism([(-.5,-.4),(-.42,-.5),(-.3,-.5),(-.25,-.22),(.25,-.22),(.30,-.5),(.42,-.5),(.5,-.4),(.5,.35),(.4,.5),(-.4,.5),(-.5,.35)],'y');return m
def texture(seed,base,style):
 rng=np.random.default_rng(seed);S=144;y,x=np.mgrid[0:S,0:S]/S;noise=rng.normal(0,.028,(S,S));waves=np.sin(2*np.pi*(3*x+.57*np.sin(2*np.pi*y))) * .5+np.sin(2*np.pi*(4*y+.19*np.sin(2*np.pi*x)))*.5
 if style=='wood':
  grain=np.sin(2*np.pi*(28*x+1.8*np.sin(2*np.pi*(y+0.17*np.sin(x*7)))))+.35*np.sin(2*np.pi*(57*x+.7*np.sin(8*y)))
  h=.045*grain+.018*waves+noise*.35;gain=.90+.08*waves+.04*grain+noise
 elif style=='roof':
  speck=np.clip((waves+noise*2-.24)*.6,0,1);grain=.4*np.sin(2*np.pi*(33*y+.2*np.sin(x*12)))+.23*np.sin(2*np.pi*41*x)
  h=.02*grain+.04*speck+noise*.6;gain=.94+.06*waves-.21*speck+.035*grain+noise
 else:
  chip=np.clip((waves+.7*noise-.24)*.9,0,1);grain=np.sin(2*np.pi*(22*y+.2*np.sin(x*12)))
  h=.022*grain+.06*chip+noise*.5;gain=.91+.07*waves-.12*chip+noise
 col=np.clip(np.asarray(base)[None,None,:]*gain[...,None],0,1)
 dy,dx=np.gradient(h);n=np.stack([-3*dx,-3*dy,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 def png(a):
  f=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(f,'PNG',optimize=True);return f.getvalue()
 return png(col),png(.5+.5*n)
MATS={
 'oxide-green-iron':((.27,.34,.31),.77,.55,'iron'),
 'slate-galvanized':((.42,.49,.48),.79,.44,'roof'),
 'red-enameled-iron':((.43,.22,.14),.77,.48,'iron'),
 'weathered-fascia':((.31,.34,.34),.75,.58,'iron'),
 'aged-dark-timber':((.37,.26,.18),.88,0,'wood'),
 'silver-weathered-zinc':((.57,.56,.50),.84,.38,'roof'),
 'charred-timber':((.29,.21,.15),.9,0,'wood'),
 'riveted-iron':((.27,.29,.28),.76,.58,'iron'),
 'brown-oxide-zinc':((.42,.37,.28),.86,.29,'roof')
}
STYLE_MESH={
 'iron-beam':(chamfered(.10), 'oxide-green-iron'),
 'slate-sheet':(corrugated(9),'slate-galvanized'),
 'iron-tie':(rod('iron'),'oxide-green-iron'),
 'scalloped-lacquer-tab':(chamfered(.17),'red-enameled-iron'),
 'pressed-iron-fascia':(rolled_fascia(),'weathered-fascia'),
 'wood-beam':(chamfered(.13),'aged-dark-timber'),
 'zinc-sheet':(corrugated(7),'silver-weathered-zinc'),
 'old-zinc-sheet':(corrugated(8),'brown-oxide-zinc'),
 'dark-iron-post':(rod('iron'),'riveted-iron'),
 'hewn-timber':(rod('timber'),'charred-timber')
}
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
def generic_slope_sheet(xa,xb,znear,zfar,ynear,yfar,thick,style):
 u=np.array([1.,0.,0.]);dv=np.array([0.,yfar-ynear,zfar-znear]);p=[(xa+xb)/2,(ynear+yfar)/2,(znear+zfar)/2]
 return style,sheet_matrix(p,u,dv,xb-xa,np.linalg.norm(dv),thick,.01)
def nodes_station_suspended():
 a=[];W=7.3;O=3.2
 for i in range(7):
  x=-W+2*W*i/6;a.append(('iron-beam',box_matrix([x-.055,-.13,0],[x+.055,.05,O],'long')))
  a.append(('iron-tie',rod_matrix([x,0,O*.86],[x,2.9,.3],.021)))
  a.append(('iron-tie',rod_matrix([x,-.06,O*.6],[x,-.46,O*.32],.033)))
  a.append(('iron-tie',rod_matrix([x,-.46,O*.32],[x,-1.18,.3],.033)))
 for k in range(15):
  x=-W+2*W*k/15;X=-W+2*W*(k+1)/15;a.append(generic_slope_sheet(x,X,0,O,.3,.07,.018,'slate-sheet'))
 a.append(('pressed-iron-fascia',box_matrix([-W-.04,-.16,O-.032],[W+.04,.24,O+.05],'long')))
 for i in range(46):
  x=-W+2*W*(i+.5)/46;h=.28 if i%2 else .19
  a.append(('scalloped-lacquer-tab',box_matrix([x-W/46+.014,-.16-h,O],[x+W/46-.014,-.16,O+.025])))
 return a
def nodes_station_upper():
 a=[];W=7.3;O=2.25
 for k in range(15):
  x=-W+2*W*k/15;X=-W+2*W*(k+1)/15;a.append(generic_slope_sheet(x,X,0,O,.43,0,.022,'slate-sheet'))
 a.append(('pressed-iron-fascia',box_matrix([-W,-.14,O-.02],[W,.06,O+.05],'long')))
 for i in range(6):
  x=-W+.3+(2*W-.6)*i/5;a.append(('iron-tie',rod_matrix([x,0,O-.1],[x,-1.05,.3],.027)))
 return a
def nodes_market():
 a=[];W=5.6;L=2.25
 for x in (-W/2+.11,W/2-.14):a.append(('wood-beam',box_matrix([x-.05,0,-.05],[x+.05,2.2,.05],'long')))
 a.append(('wood-beam',box_matrix([-W/2,2.09,-.05],[W/2,2.2,.05],'long')))
 for k in range(7):
  x=-W/2+W*k/7;X=-W/2+W*(k+1)/7
  a.append(generic_slope_sheet(x,X,-.34,L-.34,2.20,2.58,.018,'zinc-sheet'if k%3!=2 else 'old-zinc-sheet'))
 return a
def nodes_bridge():
 a=[];SIDE=2.35;E=3.03;RIDGE=3.75;L=9;OPEN=2.18
 for sg in (-1,1):
  x=sg*SIDE
  for z in (-OPEN,OPEN):a.append(('dark-iron-post',rod_matrix([x,0,z],[x,E,z],.043)))
  for k in [1,2,3,5,6,7]:
   z=-L+2*L*k/8;a.append(('dark-iron-post',rod_matrix([x,0,z],[x,E,z],.043)));a.append(('dark-iron-post',rod_matrix([x,E,z],[0,RIDGE,z],.027)))
  slots=[0,1,3,8,10,11]if sg<0 else [0,1,2,3,8,9,10,11]
  for k in slots:
   z=-6.9+k*1.15;z1=z+1.16;p=[sg*(SIDE+.30)/2,(E+RIDGE)/2,(z+z1)/2];u=np.array([0.,0.,1. if sg>0 else -1.]);v=np.array([-sg*(SIDE+.30),RIDGE-E,0.]);v=NORM(v)
   if np.cross(v,u)[1]<0:u=-u
   a.append(('zinc-sheet'if k%4 else 'old-zinc-sheet',sheet_matrix(p,u,v,z1-z,math.hypot(SIDE+.30,RIDGE-E),.012,.012)))
 return a
def nodes_gantry():
 a=[]
 for x in (-3.2,3.2):
  for sg in (-1,1):a.append(('hewn-timber',rod_matrix([x,0,sg*2.35],[x,5.60,-sg*.16],.073)))
  a.append(('hewn-timber',rod_matrix([x,3.6,-.86],[x,3.6,.86],.047)))
 a.append(('hewn-timber',rod_matrix([-4.25,5.29,0],[4.25,5.29,0],.087)))
 return a
SPECS=[
 ('suspended-riveted-station-canopy',nodes_station_suspended,'Suspended forecourt canopy with closed pressed roof sheets, tie supports, lacquered narrow fascia tabs and corrosion-controlled iron.'),
 ('upper-cantilever-rain-hood',nodes_station_upper,'Upper-storey separate shallow cantilever weather hood with corrugated closed panels and downward support braces.'),
 ('timber-post-market-lean-to',nodes_market,'Two-post timber market shade with old overlapping pressed tin roof and preserved open aisle.'),
 ('gabled-open-crossing-bridge-canopy',nodes_bridge,'Period open-sided covered crossing with intentionally open center, missing roof panels and closed steel frame details.'),
 ('hewn-timber-slipway-ridge-gantry',nodes_gantry,'Open timber lifting gantry with two splayed structural bents, bracing and continuous ridge member.')
]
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
if __name__=='__main__':
 allrows=[]
 for n,fn,d in SPECS:
  a=glb(n,d,fn());allrows.append(a);print(n,a['bytes'],a['actualInstanceTriangleCount'],a['closedComponents'])
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five source-independent original architectural designs; standard local assembly and entirely generated embedded PBR texture detail; no external or game source data.','distinctModelDesigns':5,'models':allrows,'totalBytes':sum(a['bytes']for a in allrows)},indent=2)+'\n')
