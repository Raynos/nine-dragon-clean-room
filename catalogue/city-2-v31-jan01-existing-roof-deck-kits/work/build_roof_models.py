"""Distinct source-fitted render-only mid roof architecture. All 10 canonical source row local envelopes verified.
Use current exact source near + stock AABB only; preserve original source collision/roof rows, near renderer and walk tops.
No claim of gameplay, draw integration, or arbitrary row fits."""
import numpy as np,json, pathlib,hashlib,struct,math,collections
from scipy.spatial import ConvexHull
src=pathlib.Path(__file__).resolve().parents[1]/'model-source';out=pathlib.Path(__file__).resolve().parents[1]/'models';out.mkdir(exist_ok=True)
S=json.load(open(src/'source.json'))
def C(h):return np.array([(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],float)
def tone(c,x):return np.clip(np.array(c)*x,0,1)
concrete=C(0x918a7b);cast=C(0xafaa94);dark=C(0x564d42);wood=C(0x77553b);wood2=C(0x9d744a);zinc=C(0x819397);iron=C(0x435455);rust=C(0x92503b);red=C(0x9b4232);jade=C(0x427c67);dirt=C(0x514836);leaf=C(0x54783a);leaf2=C(0x719346);leaf3=C(0x376246);glass=C(0x7996a1);black=C(0x24343a);ochre=C(0xbd944b);white=C(0xe2d6b5);brick=C(0xa46e4b)
TIN=[C(x) for x in [0x9a4a38,0x4f8a78,0x49709a,0xb08a48,0x8a8f8c,0x6f7f58]]
CLOTH=[C(x) for x in [0xc23b28,0x2f8a6d,0x3a63ad,0xe0b040,0xd8d2c2]]
WALL=[C(x) for x in [0xd2a45c,0x7fb59a,0xc98274,0x86a5c8,0xd9cba4,0xb0563f]]
class Build:
 def __init__(self,name):self.name=name;self.v=[];self.f=[];self.colors=[];self.parts=[]
 def part(self,v,f,c):
  v=np.asarray(v,float);f=np.asarray(f,int);i=len(self.v); self.v.extend(v.tolist());self.f.extend((f+i).tolist());self.colors.extend([np.asarray(c).tolist()]*len(f));self.parts.append({'vertices':len(v),'triangles':len(f)})
  assert np.isfinite(v).all(); ed=collections.Counter(tuple(sorted((int(x),int(y)))) for a,b,d in f for x,y in [(a,b),(b,d),(d,a)])
  assert set(ed.values())=={2},(self.name,'not closed component',set(ed.values()))
  area=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=-1);assert np.min(area)>1e-8,(self.name,'degenerate')
 def poly(self,vertices,c):
  q=np.asarray(vertices,float);h=ConvexHull(q);f=h.simplices.copy();m=q.mean(0)
  for i,(a,b,d) in enumerate(f):
   if np.dot(np.cross(q[b]-q[a],q[d]-q[a]),q[a]-m)<0:f[i,1],f[i,2]=f[i,2],f[i,1]
  self.part(q,f,c)
 def box(self,lo,hi,c,bev=0):
  lo=np.asarray(lo,float);hi=np.asarray(hi,float);assert np.all(hi>lo)
  b=min(bev,*((hi-lo)*.2))
  if b<=0:
   v=[[x,y,z]for z in [lo[2],hi[2]]for y in [lo[1],hi[1]]for x in [lo[0],hi[0]]];self.poly(v,c);return
  vs=[]
  for dim in range(3):
   for side in [0,1]:
    for a in [0,1]:
     for d in [0,1]:
      q=np.array(lo if side==0 else hi);q[dim]=lo[dim] if side==0 else hi[dim];dims=[x for x in range(3) if x!=dim]
      q[dims[0]]=lo[dims[0]]+b if a==0 else hi[dims[0]]-b;q[dims[1]]=lo[dims[1]]+b if d==0 else hi[dims[1]]-b;vs.append(q)
  self.poly(vs,c)
 def prism(self,bottom,top,c):self.poly(list(bottom)+list(top),c)
 def hipped(self,hx,hz,y0,h,ratio,c):
  bot=[(x,y0,z)for x in [-hx,hx]for z in [-hz,hz]]
  top=[(x,y0+h,z)for x in [-hx*ratio,hx*ratio]for z in [-hz*ratio,hz*ratio]]
  self.prism(bot,top,c)
 def slope(self,hx,hz,y,thick,tilt,c):
  def Y(z):return y+tilt*z
  self.prism([(x,Y(z)-thick/2,z)for x in [-hx,hx]for z in [-hz,hz]],[(x,Y(z)+thick/2,z)for x in [-hx,hx]for z in [-hz,hz]],c)
 def tube(self,a,b,r,c,sides=8):
  a,b=np.array(a,float),np.array(b,float);v=b-a;v=v/np.linalg.norm(v);k=np.array([0.,1,0]) if abs(v[1])<.9 else np.array([1.,0,0]);i=np.cross(v,k);i=i/np.linalg.norm(i);j=np.cross(v,i)
  vv=[t+r*(i*np.cos(2*np.pi*s/sides)+j*np.sin(2*np.pi*s/sides)) for t in [a,b]for s in range(sides)];self.poly(vv,c)
 def ellipsoid(self,at,r,c):
  x,y,z=at;rx,ry,rz=r
  v=[(x,y-ry,z),(x,y+ry,z)]
  for lat in [-.58,0,.58]:
   for k in range(8):
    a=2*np.pi*k/8;rad=math.sqrt(1-lat*lat);v.append((x+rx*rad*np.cos(a),y+ry*lat,z+rz*rad*np.sin(a)))
  self.poly(v,c)
 def fabric(self,x0,x1,z0,z1,y,thick,c,arch=.07):
  # 6 closed strip segments with coherent shallow sag, no unsupported paper-thin sheet.
  for k in range(6):
   a=x0+(x1-x0)*k/6;b=x0+(x1-x0)*(k+1)/6
   Y=lambda x:y-arch*np.sin((x-x0)/(x1-x0)*np.pi)
   self.prism([(a,Y(a)-thick,z0),(b,Y(b)-thick,z0),(b,Y(b)-thick,z1),(a,Y(a)-thick,z1)],[(a,Y(a),z0),(b,Y(b),z0),(b,Y(b),z1),(a,Y(a),z1)],c)
 def data(self):return np.asarray(self.v),np.asarray(self.f),np.asarray(self.colors)
def stair(m,n,L):
 # Full stair-head enclosure, not a standalone door; concrete roof with a folded eave and source-facing door slab.
 c=tone(WALL[n%6],.79);m.box([-1.24,0,-1.49],[1.24,2.38,1.48],c,.035)
 m.box([-1.28,.05,-1.52],[1.28,.20,1.53],dark,.025)
 m.box([-.62,.09,1.47],[.62,2.17,1.56],wood,.025)
 m.box([-.48,.15,1.555],[.48,2.10,1.605],TIN[(n//3)%6],.012)
 for yy in [.49,1.16,1.83]:m.box([-.45,yy,1.605],[.45,yy+.075,1.64],tone(zinc,.75))
 for xx in [-.64,.64]:m.box([xx-.055,.08,1.53],[xx+.055,2.24,1.63],dark,.012)
 m.box([-.7,2.18,1.53],[.7,2.29,1.63],cast,.018);m.box([-.69,0,1.48],[.69,.14,1.94],concrete,.025)
 m.slope(1.45,1.69,2.53,.19,-.065,cast)
 for xx in [-1.44,1.44]:m.tube((xx,2.46,-1.66),(xx,2.57,1.65),.045,zinc,6)
 m.tube((-1.22,.18,1.31),(-1.22,2.48,1.31),.045,zinc,7)
def awning(m,n,L):
 c=CLOTH[n%5]
 for x in [-1.8,1.8]:
  for z in [-1.3,1.3]:
   m.box([x-.11,0,z-.11],[x+.11,.13,z+.11],concrete,.02)
   m.tube((x,.1,z),(x,2.32,z),.064,wood2,7)
 for z in [-1.3,1.3]:
  m.tube((-1.94,2.32,z),(1.94,2.32,z),.043,dark,6)
 for x in [-1.8,-.6,.6,1.8]:m.tube((x,2.34,-1.62),(x,2.34,1.62),.035,wood2,6)
 for i in range(4):
  a=-1.86+i*.93;b=a+.93;d=c if i%2==0 or n%3==0 else white
  m.fabric(a,b,-1.64,1.64,2.425,.025,d,.05)
  for z in [-1.65,1.65]:m.box([a,2.24,z-.022],[b,2.39,z+.022],tone(d,.86),.008)
 for z in [-1.3,1.3]:
  for x,s in [(-1.8,1),(1.8,-1)]:m.tube((x,1.97,z),(x+s*.31,2.31,z),.029,dark,6)
 m.box([-1.24,0,-.42],[.15,.69,.42],wood,.04)
 m.tube((1.0,0,.28),(1.0,.47,.28),.185,red,10)
def garden(m,n,L):
 # Three broad planter banks, above-roof silhouettes; coded continuous foliage, not unique plant props.
 for j,z in enumerate([-1.05,0,1.05]):
  m.box([-1.8,0,z-.34],[1.8,.38,z+.34],wood,.025)
  m.box([-1.76,.34,z-.29],[1.76,.44,z+.29],dirt,.015)
  for xx in [-1.8,-.6,.6,1.8]:
   m.box([xx-.035,.02,z-.38],[xx+.035,.43,z-.31],wood2,.01)
   m.box([xx-.035,.02,z+.31],[xx+.035,.43,z+.38],wood2,.01)
  for s,x in enumerate([-1.54,-1.08,-.62,-.14,.34,.82,1.3]):
   hy=.18+.04*((n+j+s)%4)
   m.ellipsoid((x,.43+hy*.73,z),(.28,hy,.245),[leaf,leaf2,leaf3][(n+s+j)%3])
   if (n+j)%3==1:m.tube((x,.40,z-.12),(x,.98,z-.1),.016,wood2,5)
  m.tube((-1.72,.42,z-.3),(1.72,.42,z-.3),.028,black,6)
def arbour(m,n,L):
 for x in [-1.62,1.62]:
  for z in [-1.3,1.3]:
   m.tube((x,0,z),(x,2.23,z),.075,wood2,7)
   m.box([x-.10,0,z-.1],[x+.10,.12,z+.10],concrete,.018)
 for z in [-1.3,0,1.3]:m.box([-1.92,2.19,z-.043],[1.92,2.27,z+.043],wood,.012)
 for x in [-1.5,-.75,0,.75,1.5]:m.box([x-.035,2.25,-1.62],[x+.035,2.32,1.62],wood2,.008)
 for j,z in enumerate([-1.28,-.71,-.14,.44,1.02,1.39]):
  for i,x in enumerate([-1.56,-.83,-.1,.63,1.36]):
   if (i*3+j+n)%7==0:continue
   m.ellipsoid((x,2.38+.03*((i+j)%3),z),(.43,.23,.40),[leaf,leaf2,leaf3][(i+j+n)%3])
 for j,y in enumerate([.53,.91,1.29,1.67,2.05]):m.ellipsoid((1.5,y,1.22),(.29,.30,.26),[leaf2,leaf3][j%2])
 m.box([-.62,0,-.62],[.62,.70,.62],concrete,.035);m.box([-.73,.67,-.73],[.73,.81,.73],cast,.04)
def loft(m,n,L):
 c=TIN[n%6]
 m.box([-1.02,0,-.69],[1.02,.52,.69],wood,.02)
 for xx in [-.91,.91]:
  for zz in [-.64,.64]:m.box([xx-.1,0,zz-.1],[xx+.1,1.96,zz+.1],dark,.018)
 m.box([-1.11,.58,-.78],[1.11,1.93,.78],tone(c,.76),.025)
 for x in np.linspace(-.96,.96,7):
  m.box([x-.045,.65,.78],[x+.045,1.86,.835],wood2,.008)
 m.box([-.42,.72,.82],[.42,1.70,.89],dark,.018)
 for y in [0.83,1.05,1.27,1.49]:m.box([-.38,y,.88],[.38,y+.075,.91],tone(zinc,.8),.009)
 m.slope(1.28,1.0,2.17,.12,-.12,TIN[(n//3)%6])
 for x in np.linspace(-1.14,1.14,7):m.tube((x,2.31,-.98),(x,2.07,.98),.023,tone(c,.65),5)
 m.tube((-1.23,2.06,1.02),(1.23,2.06,1.02),.045,zinc,6)
def coolers(m,n,L):
 count=2+n%2
 m.box([-1.88,.02,-.43],[1.88,.19,.43],iron,.018)
 for i in range(count):
  x=-1.25+i*1.25
  m.box([x-.47,.20,-.34],[x+.47,1.11,.34],tone(cast,1.04),.035)
  m.box([x-.41,.26,.34],[x+.41,1.02,.39],black,.02)
  m.tube((x,.65,.39),(x,.65,.45),.29,tone(iron,.8),12)
  m.tube((x,.65,.45),(x,.65,.47),.22,dark,10)
  for k in range(5):
   a=k*2*np.pi/5;xx=x+.12*np.cos(a);yy=.65+.12*np.sin(a)
   m.tube((x,.65,.473),(xx,yy,.473),.028,zinc,5)
  for yy in [.34,.50,.65,.80,.95]:m.box([x-.37,yy,.455],[x+.37,yy+.025,.49],tone(zinc,.85))
  for xx in [x-.36,x+.36]:m.box([xx-.025,.28,.455],[xx+.025,1.0,.49],zinc)
 m.tube((-1.75,.15,-.52),(1.75,.15,-.52),.052,rust,7)
def roof_light(m,n,L):
 # One coherent hipped skylight: source enclosure + pitched opaque glazed assembly and strong mullions.
 m.box([-1.28,0,-.98],[1.28,.31,.98],cast,.035)
 m.box([-1.22,.29,-.92],[1.22,.39,.92],dark,.023)
 m.hipped(1.17,.87,.38,.48,.46,glass)
 # Four bevel edge ribs run over the glass slopes and a structural ridge around its top.
 for x in [-1,1]:
  for z in [-1,1]:m.tube((x*1.17,.40,z*.87),(x*.54,.86,z*.40),.043,iron,7)
 for x in [-.355,.355]:
  for z in [-1,1]:m.tube((x,.41,z*.87),(x*.46,.86,z*.40),.032,zinc,6)
 for x in [-1,1]:m.tube((x*.54,.86,-.40),(x*.54,.86,.40),.038,iron,6)
 for z in [-1,1]:m.tube((-.54,.86,z*.40),(.54,.86,z*.40),.038,iron,6)
def pipes(m,n,L):
 L=max(3,L);h=L/2
 for x in [-h+.29,h-.29]:
  m.box([x-.16,0,-.36],[x+.16,.22,.36],concrete,.025)
  m.box([x-.13,.22,-.33],[x+.13,.35,.33],iron,.014)
 for z,r,c in [(-.14,.092,TIN[n%6]),(.18,.12,zinc)]:
  m.tube((-h,.47,z),(h,.47,z),r,c,10)
  m.tube((-h,.47,z),(-h-.14,.38,z),r,c,8)
  m.tube((h,.47,z),(h+.14,.38,z),r,c,8)
  for xx in np.linspace(-h+.14,h-.14,max(3,round(L/1.1))):m.tube((xx-.04,.47,z),(xx+.04,.47,z),r+.025,tone(iron,.88),10)
 for xx in [-h+.15,h-.15]:m.box([xx-.09,.22,-.33],[xx+.09,.29,.33],rust)
def sign(m,n,L):
 d=CLOTH[n%5]
 for x in [-1.7,1.7]:
  m.box([x-.12,0,-.31],[x+.12,.21,.07],concrete,.025)
  m.box([x-.075,.1,-.24],[x+.075,3.38,-.09],iron,.01)
  m.tube((x,.2,-1.06),(x,2.54,-.18),.05,rust,7)
 m.box([-2.41,2.41,-.15],[2.41,4.36,.26],dark,.052)
 m.box([-2.25,2.57,.26],[2.25,4.20,.32],tone(d,.92),.022)
 m.box([-2.25,2.57,-.22],[2.25,4.20,-.15],tone(d,.68),.022)
 # broad border and central painted panels, no invented game lettering
 for y in [2.62,4.15]:m.box([-2.18,y,.32],[2.18,y+.055,.38],ochre,.008)
 for x in [-2.19,2.13]:m.box([x,2.62,.32],[x+.055,4.20,.38],ochre,.008)
 for x in [-1.6,0,1.6]:m.box([x-.012,2.75,.32],[x+.012,4.05,.345],tone(d,.72))
 m.box([-2.44,2.32,-.25],[2.44,2.44,.27],iron,.018)
 for x in [-1.6,0,1.6]:m.box([x-.12,4.37,.10],[x+.12,4.52,.38],rust,.015)
def parapet(m,n,L):
 h=L/2
 m.box([-h,0,-.12],[h,.63,.12],tone(concrete,1.03),.018)
 m.box([-h,.59,-.15],[h,.745,.20],cast,.023)
 m.box([-h,.10,-.14],[h,.18,.145],dark,.01)
 # repeated oversailing coping and cast recessed panel rails, original height and boundary retained.
 count=max(2,int(round(L/.85)))
 for i in range(count):
  x0=-h+i*L/count;x1=-h+(i+1)*L/count
  m.box([x0+.075,.21,.12],[x1-.075,.56,.145],tone(concrete,.89+(.03*(i%3))),.014)
  if i>0:m.box([x0-.025,.15,-.14],[x0+.025,.62,.15],tone(cast,.83),.007)
 for i in [-1,1]:
  x=h*i;m.box([x-.035,0,-.17],[x+.035,.72,.235],tone(cast,.91),.01)
recipes={4:stair,5:awning,6:garden,7:arbour,10:loft,11:coolers,12:roof_light,15:pipes,16:sign,17:parapet}
def glb(name,v,f,col):
 # Flat face normals, complete individually closed architectural components; per-face PBR vertex color.
 p=v[f].reshape(-1,3).astype('<f4');n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n/=np.linalg.norm(n,axis=1)[:,None];n=np.repeat(n,3,axis=0).astype('<f4')
 # convert sRGB colors into linear glTF COLOR_0
 c=np.column_stack([col**2.2,np.ones(len(col))]);c=np.repeat(c,3,axis=0).astype('<f4')
 idx=np.arange(len(p),dtype='<u4');B=bytearray();views=[];acc=[]
 def accput(arr,target,comp,typ,bounds=False):
  while len(B)%4:B.append(0)
  i=len(views);off=len(B);data=arr.tobytes();B.extend(data);views.append(dict(buffer=0,byteOffset=off,byteLength=len(data),target=target))
  q=dict(bufferView=i,componentType=comp,type=typ,count=len(arr))
  if bounds:q.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
  acc.append(q);return len(acc)-1
 ap=accput(p,34962,5126,'VEC3',True);an=accput(n,34962,5126,'VEC3');ac=accput(c,34962,5126,'VEC4');ai=accput(idx,34963,5125,'SCALAR')
 j={'asset':{'version':'2.0','generator':'Nine Dragon current roof mid-bank source-fitted closed geometry'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':name,'mesh':0}],'meshes':[{'name':name,'primitives':[{'attributes':{'POSITION':ap,'NORMAL':an,'COLOR_0':ac},'indices':ai,'material':0,'mode':4}]}],'materials':[{'name':'Weathered roof infrastructure','doubleSided':False,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':.05,'roughnessFactor':.78}}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(B)}]}
 J=json.dumps(j,separators=(',',':')).encode();J+=b' '*((-len(J))%4)
 raw=struct.pack('<III',0x46546c67,2,12+8+len(J)+8+len(B))+struct.pack('<II',len(J),0x4e4f534a)+J+struct.pack('<II',len(B),0x004e4942)+B
 return raw
reports=[]
for r in S['rows']:
 k=r['kind'];n=r['row'][5];L=r['row'][6] if len(r['row'])>6 else 0;name=r['sourceStem'];m=Build(name);recipes[k](m,n,L);v,f,c=m.data()
 # Fit exact original source near/coarse local union by only shrinking if an individual candidate maximum exceeds it.
 # Never expand any dimension, move the world row, or change collision. Keep original roof datum y=0 exactly.
 lo=np.array(r['union']['min']);hi=np.array(r['union']['max']);mins=v.min(0);maxs=v.max(0);scale=np.minimum.reduce([np.ones(3),(hi-.00002)/np.maximum(maxs,1e-9),(lo+.00002)/np.minimum(mins,-1e-9)])
 # If no source below zero, keep positive vertices and datum without using denominator negative zero.
 for i in range(3):
  if mins[i]>=0:scale[i]=min(1,(hi[i]-.00002)/max(maxs[i],1e-8))
  elif maxs[i]<=0:scale[i]=min(1,(lo[i]+.00002)/min(mins[i],-1e-8))
  else:scale[i]=min(scale[i],1)
 # Y exact 0, rotate row externally. Any excessive scale means morphology mismatch and must be held.
 if mins[1]>=-1e-9:scale[1]=min(1,(hi[1]-.00002)/max(maxs[1],1e-9))
 assert min(scale)>.82,(name,scale)
 v*=scale
 assert np.all(v.min(0)>=lo-1e-5) and np.all(v.max(0)<=hi+1e-5),(name,v.min(0),v.max(0),lo,hi)
 assert len(f)<r['nearTriangles']*1.35,(name,len(f),r['nearTriangles'])
 raw=glb(name,v,f,c);(out/(name+'.glb')).write_bytes(raw)
 # Canonical normalized vertex positions/indices without color; exact distinct topology signatures.
 norm=(v-v.min(0))/np.maximum(v.max(0)-v.min(0),1e-9);tri=np.round(norm[f],6)
 # Stable canonical triangle geometry independent winding and vertex order.
 key=sorted(tuple(sorted(tuple(x)for x in t))for t in tri)
 normhash=hashlib.sha256(json.dumps(key,separators=(',',':')).encode()).hexdigest()
 reports.append({'family':r['family'],'file':name+'.glb','kind':k,'sourceRowIndex':r['rowIndex'],'sourceRow':r['row'],'candidateComponents':len(m.parts),'candidateTriangles':len(f),'stockTriangles':r['stockTriangles'],'sourceNearTriangles':r['nearTriangles'],'localBounds':{'min':v.min(0).tolist(),'max':v.max(0).tolist()},'sourceEnvelope':r['union'],'exactSourceEnvelopePass':True,'sourceFitScale':scale.tolist(),'geometryNormalizedSHA256':normhash,'binarySHA256':hashlib.sha256(raw).hexdigest(),'sourceFirstHitBestLens':r['sourceBestView'],'sourceFirstHitBestLensPixels':r['sourceStockFirstHit'],'sourceFirstHitPooledPixels':r['pooledSourceFirstHit'],'allComponentsClosed':True,'sourceStockHash':r['stockHash']})
 json.dump({'pos':v.flatten().tolist(),'index':f.flatten().tolist(),'color':c.flatten().tolist()},open(out/(name+'-candidate.json'),'w'),separators=(',',':'))
 print(name,len(f),r['nearTriangles'],len(m.parts),scale)
assert len({r['geometryNormalizedSHA256'] for r in reports})==len(reports)
json.dump({'scope':'Ten distinct independently modeled complete render-only medium-distance roof architectural structures. All canonical source row actual current FAR first-hit visibility and stock+near envelope proof; no repeated placement/variant count, no installation, no gameplay. Source row remains and collision unchanged. No arbitrary row substitutions beyond exact validated canonical tuple without separate fit/admission.','sourcePin':S['nativeInfo']['source'],'assets':reports},open(out/'model-validation.json','w'),indent=2)
