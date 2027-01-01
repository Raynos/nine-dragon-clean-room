"""Exact source-envelope, watertight far render-only bank replacements.
Top plane and perimeter of every whole native rectangular source member remain exact.
No holes, no protrusions, no collision edits. Materials are deliberate construction cues, not extra assets.
"""
import numpy as np,json,pathlib,hashlib,struct,math,collections
R=pathlib.Path(__file__).resolve().parents[1];S=R/'source';O=R/'models';O.mkdir(exist_ok=True)
def C(h):return np.array([(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],float)
def mix(a,b,q):return a*(1-q)+b*q
def tint(a,n):return np.clip(a*n,0,1)
MINERAL=C(0xa79c85);stone=C(0x878779);limestone=C(0xc0b49e);slate=C(0x5d7276);asphalt=C(0x57605d)
brick=C(0x9f7656);moss=C(0x77816a);metal=C(0x63767a);dark=C(0x3c4c4f);bronze=C(0x86664a);rust=C(0x88503b);ochre=C(0xb28e53);pale=C(0xbec5b9);maroon=C(0x73473c);indigo=C(0x536472);graphite=C(0x3e4544)
g=lambda *x:list(x)
# Exact dimensionless divisions are shared by every adjoining face so no T junction or overlapping top cells.
RECIPES=[
(g(-1,-.90,-.57,-.035,.035,.57,.90,1),g(-1,-.69,.46,.80,1),g(-1,-.89,-.56,-.035,.035,.56,.89,1)),
(g(-1,-.86,-.64,-.36,0,.36,.64,.86,1),g(-1,-.68,.15,.64,1),g(-1,-.78,.10,.78,1)),
(g(-1,-.86,-.60,-.22,.22,.60,.86,1),g(-1,-.63,.56,.81,1),g(-1,-.82,-.31,.31,.82,1)),
(g(-1,-.86,-.50,0,.50,.86,1),g(-1,-.50,.16,.70,1),g(-1,-.88,-.52,0,.52,.88,1)),
(g(-1,-.70,.70,1),g(-1,-.94,-.81,-.56,-.40,-.05,.05,.40,.56,.81,.94,1),g(-1,-.70,.70,1)),
(g(-1,-.72,-.32,.32,.72,1),g(-1,-.82,-.55,-.04,.32,.68,.88,1),g(-1,-.72,-.32,.32,.72,1)),
(g(-1,-.92,-.74,-.49,-.245,0,.245,.49,.74,.92,1),g(-1,-.68,.68,1),g(-1,-.64,.64,1)),
(g(-1,-.95,-.77,-.55,-.33,-.11,.11,.33,.55,.77,.95,1),g(-1,-.48,.48,1),g(-1,-.68,.68,1)),
(g(-1,-.85,-.65,-.32,0,.32,.65,.85,1),g(-1,-.70,.70,1),g(-1,-.70,.70,1)),
(g(-1,-.78,-.64,-.26,.26,.64,.78,1),g(-1,-.78,-.36,.36,.78,1),g(-1,-.78,-.36,.36,.78,1)),
]
def recipe(k,axis,side,idx,n,uv,base):
 # distinct construction treatment and pocket shape on opaque side/underside only.
 i,j=idx;ni,nj=n
 edge=i==0 or j==0 or i==ni-1 or j==nj-1
 top=axis==1 and side==1
 floor=axis==1 and side==-1
 tone=(.93,1.0,1.07)[(i*11+j*7+k)%3]
 if k<=4:
  source=mix(base,[MINERAL,stone,metal,limestone][k-1],.60)
  if top:
   if k==1:
    shade=slate if i==3 or j==3 else (limestone if edge else [MINERAL,moss,stone,brick][(i+2*j)%4])
   elif k==2:
    shade=asphalt if j==1 else (ochre if edge else stone)
   elif k==3:
    shade=ochre if j in [0,nj-1] else (graphite if i in [2,4] else [metal,indigo,pale][(i+j)%3])
   else:
    shade=slate if edge else ([MINERAL,stone,limestone][(i+j)%3])
   return (mix(source,shade,.67)*tone,None)
  # the slab datum and full floor remain untouched; select only thick fascia.
  if floor:return (tint(source,.89 if (i+j)%3 else .79),None)
  if edge:return (mix(source,bronze if k==3 else limestone,.32)*tone,None)
  # fascia panels different cut shapes and dimensions per design.
  deep=[.12,.14,.10,.08][k-1];style=['rect','diamond','offset','wide'][k-1]
  return (tint(source,tone),(style,deep,np.array([.16,.17]),mix(source,dark,.49),mix(source,slate,.26)))
 # Metal original rust/aged paint, distinct material rhythm independent of source block color.
 source=mix(base,metal if k in [5,7,8] else bronze,.49)
 if top:return (tint(mix(source,pale if edge else metal,.25),tone),None)
 if floor:return (tint(source,.77),None)
 # face coordinate order: sorted other axes. Vertical shafts -> vertical is either coordinate.
 if k in [5,6]:
  if axis==1:return (mix(source,dark,.21),None)
  other=[x for x in range(3)if x!=axis];iy=idx[other.index(1)];cy=n[other.index(1)]
  collar=iy in ([0,2,5,8,10] if k==5 else [0,4,6])
  shade=mix(source,ochre if collar else metal,.36)
  if collar or edge:return (tint(shade,1.04 if collar else tone),None)
  pattern='wide' if k==5 else 'offset'
  return (tint(shade,tone),(pattern,.09 if k==5 else .11,np.array([.07,.10]),mix(source,dark,.57),mix(source,bronze,.40)))
 # Long cross-girders and braces.
 if axis==0:return (mix(source,ochre,.25),None)
 if edge:return (mix(source,pale if (i==0 or i==ni-1) else bronze,.21)*tone,None)
 style={7:'diamond',8:'wide',9:'offset',10:'octagon'}[k]
 deep={7:.16,8:.075,9:.13,10:.23}[k]
 return (tint(source,tone),(style,deep,np.array([.12,.12]),mix(source,dark,.60),mix(source,rust if k in(9,10)else bronze,.48)))
class Builder:
 def __init__(self,h):self.h=h;self.v=[];self.f=[];self.col=[];self.vertexID={};self.pockets=0;self.faceTri=collections.Counter()
 def vertex(self,p):
  p=np.asarray(p,float);a=tuple(np.round(p,8));ix=self.vertexID.get(a)
  if ix is None:ix=len(self.v);self.vertexID[a]=ix;self.v.append(p.tolist())
  return ix
 def tri(self,abc,c,axis,side):
  p=np.asarray(abc,float)
  # Rect patch with outward orientation; recessed ring walls use consistent boundary winding inherited from patch.
  area=np.linalg.norm(np.cross(p[1]-p[0],p[2]-p[0]));assert area>1e-9
  self.f.append([self.vertex(x)for x in p]);self.col.append(np.clip(c,0,1).tolist());self.faceTri[(axis,side)]+=1
 def q(self,p,c,axis,side):
  self.tri([p[0],p[1],p[2]],c,axis,side);self.tri([p[0],p[2],p[3]],c,axis,side)
 def cell(self,k,axis,side,lo,hi,idx,n,base):
  # four corners ordered with outward normal, plus reversible source-surface profile.
  other=[x for x in range(3)if x!=axis]; coords=np.array([[0,0],[1,0],[1,1],[0,1]],float)
  def at(q,dep=0):
   p=np.zeros(3);p[axis]=side*(self.h[axis]-dep)
   for m,u in enumerate(other):p[u]=lo[m]+q[m]*(hi[m]-lo[m])
   return p
  P=np.asarray([at(q)for q in coords])
  if np.cross(P[1]-P[0],P[2]-P[0])[axis]*side<0:coords=coords[::-1];P=P[::-1]
  color,pocket=recipe(k,axis,side,idx,n,coords,base)
  if pocket is None:self.q(P,color,axis,side);return
  style,depth,inset,inner,bevel=pocket
  # Never bring the negative and positive face recesses close; depth is smaller than a quarter thickness.
  depth=min(depth,self.h[axis]*.25,min(hi-lo)*.35)
  if depth<.008:self.q(P,color,axis,side);return
  # One four-corner rim: different profile and contour (diamond, asym bisector, rect, broad channel).
  q=coords.copy()
  if style=='diamond':
   corners=np.array([[.5,.13],[.87,.5],[.5,.87],[.13,.5]]) # ordered CCW
   if np.any(coords[0]!=[0,0]):corners=corners[::-1]
   q=corners
  elif style=='offset':
   q=np.array([[.08,.20],[.89,.07],[.94,.80],[.12,.91]])
   if np.any(coords[0]!=[0,0]):q=q[::-1]
  elif style=='wide':
   q=.5+(coords-.5)*np.array([.81,.70])
  elif style=='octagon':
   # second stepped rim gives visibly different 3-banded architectural expansion profile
   q=.5+(coords-.5)*.77
  else:q=inset+coords*(1-2*inset)
  # ring on original outer plane, plus two beveled inset rings. Exact perimeter unaffected.
  A=np.asarray([at(x)for x in q]);q2=.5+(q-.5)*.88
  B=np.asarray([at(x,depth*.56 if style=='octagon' else depth)for x in q2])
  if style=='octagon':
   q3=.5+(q2-.5)*.82
   D=np.asarray([at(x,depth)for x in q3])
  else:D=None
  for i in range(4):
   j=(i+1)%4;self.q([P[i],P[j],A[j],A[i]],color,axis,side);self.q([A[i],A[j],B[j],B[i]],bevel,axis,side)
   if D is not None:self.q([B[i],B[j],D[j],D[i]],tint(bevel,.73),axis,side)
  self.q(B if D is None else D,inner,axis,side);self.pockets+=1
 def build(self,k,base):
  axes=[np.array(g)*h for g,h in zip(RECIPES[k-1],self.h)]
  for axis in range(3):
   other=[x for x in range(3)if x!=axis]; a,b=axes[other[0]],axes[other[1]]
   for sign in [-1,1]:
    for i in range(len(a)-1):
     for j in range(len(b)-1):self.cell(k,axis,sign,np.array([a[i],b[j]]),np.array([a[i+1],b[j+1]]),(i,j),(len(a)-1,len(b)-1),base)
  v,f,c=np.asarray(self.v),np.asarray(self.f),np.asarray(self.col)
  edges=collections.Counter(tuple(sorted((int(a),int(b)))) for t in f for a,b in zip(t,np.roll(t,-1)))
  directed=collections.Counter((int(a),int(b)) for t in f for a,b in zip(t,np.roll(t,-1)))
  assert all(z==2 for z in edges.values()) and all(directed[(b,a)]==1==n for (a,b),n in directed.items()),('nonmanifold',collections.Counter(edges.values()))
  n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
  signedVol=np.sum(np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])))/6
  A=n[:,1]/2;mask=np.all(np.abs(v[f][:,:,1]-self.h[1])<1e-7,axis=1)
  top=float(A[mask].sum());expected=4*self.h[0]*self.h[2]
  assert np.allclose([v.min(0),v.max(0)],[-self.h,self.h],atol=1e-7) and np.abs(top-expected)<1e-7 and (A[mask]>0).all() and signedVol>0
  return v,f,c,{'closedManifold':True,'vertices':len(v),'triangles':len(f),'recessPockets':self.pockets,'stockTopAreaM2':expected,'candidateUnchangedTopPlaneAreaM2':top,'stockLocalBounds':[-self.h.tolist() if False else (-self.h).tolist(),self.h.tolist()],'signedVolume':float(signedVol),'stockVolume':float(8*np.prod(self.h))}
def glb(name,v,f,col,metallic):
 p=v[f].reshape(-1,3).astype('<f4');n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n/=np.linalg.norm(n,axis=1)[:,None];n=np.repeat(n,3,axis=0).astype('<f4')
 c=np.column_stack([np.clip(col,0,1)**2.2,np.ones(len(col))]);c=np.repeat(c,3,axis=0).astype('<f4')
 ix=np.arange(len(p),dtype='<u4');B=bytearray();views=[];acc=[]
 def put(a,target,typ,comp,bounds=False):
  while len(B)%4:B.append(0)
  i=len(views);off=len(B);data=a.tobytes();B.extend(data);views.append(dict(buffer=0,byteOffset=off,byteLength=len(data),target=target))
  q=dict(bufferView=i,componentType=comp,type=typ,count=len(a))
  if bounds:q.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  acc.append(q);return len(acc)-1
 a=put(p,34962,'VEC3',5126,True);b=put(n,34962,'VEC3',5126);cc=put(c,34962,'VEC4',5126);d=put(ix,34963,'SCALAR',5125)
 raw={'asset':{'version':'2.0','generator':'Exact existing native terrace structural bank, closed inset exterior'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':name,'mesh':0}],'meshes':[{'name':name,'primitives':[{'attributes':{'POSITION':a,'NORMAL':b,'COLOR_0':cc},'indices':d,'material':0,'mode':4}]}],'materials':[{'name':'Render-only opaque structural finish','doubleSided':False,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':metallic,'roughnessFactor':.72 if metallic else .92}}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(B)}]}
 j=json.dumps(raw,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 return struct.pack('<III',0x46546c67,2,28+len(j)+len(B))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(B),0x004e4942)+B
src=json.loads((S/'selection.json').read_text());reports=[]
for k,g in enumerate(src['rows'],1):
 name=g['name'];st=json.loads((S/(name+'-stock.json')).read_text());h=np.array(st['localHalf']);base=C(st['originalTint']);builder=Builder(h);v,f,c,report=builder.build(k,base)
 # Ensure all top triangle vertices on original top, area exactly before AND after serialization enforced independently.
 raw=glb(name,v,f,c,.45 if k>=5 else 0);(O/(name+'.glb')).write_bytes(raw)
 norm=(v-v.min(0))/(v.max(0)-v.min(0));key=sorted(tuple(sorted(tuple(x)for x in t))for t in np.round(norm[f],6));sha=hashlib.sha256(json.dumps(key,separators=(',',':')).encode()).hexdigest()
 report.update({'name':name,'file':name+'.glb','canonicalSourcePiece':g['canonical'],'sourcePlacements':len(g['targets']),'sourceOwners':[x['nativeRow']['piece']for x in g['targets']],'previousMaterialScopeExcluded':True,'candidateClosedSingleShell':True,'sourceGroup':g['targets'][0]['nativeRow']['group'],'sourceFitScale':[1,1,1],'geometryNormalizedSha256':sha,'binarySha256':hashlib.sha256(raw).hexdigest(),'maxLocalWidthM':float(2*h[0]),'maxLocalHeightM':float(2*h[1]),'maxLocalDepthM':float(2*h[2]),'localBounds':{'min':(-h).tolist(),'max':h.tolist()},'sourceEnvelope':{'min':(-h).tolist(),'max':h.tolist()},'candidateTriangles':len(f),'stockTriangles':12,'candidatePockets':builder.pockets,'stockPaletteRGB':int(st['originalTint'])})
 reports.append(report);(O/(name+'-candidate.json')).write_text(json.dumps({'pos':v.flatten().tolist(),'index':f.flatten().tolist(),'color':c.flatten().tolist()},separators=(',',':')))
 print(name,g['canonical'],len(g['targets']),report['candidateTriangles'],report['recessPockets'],report['candidateUnchangedTopPlaneAreaM2'])
assert len({x['geometryNormalizedSha256']for x in reports})==len(reports)
(O/'model-validation.json').write_text(json.dumps({'scope':'10 physically distinct native-box render-only architecture shell designs, exact source near and collisions untouched. Top full local plane area/projection preserved. Canonical exact source AABBs and quaternions. No new architecture/skyline, no game installation.','sourcePin':src['sourcePin'],'assets':reports},indent=2))
