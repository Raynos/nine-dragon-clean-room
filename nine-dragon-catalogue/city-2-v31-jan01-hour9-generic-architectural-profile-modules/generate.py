"""Original parametric solid architectural profiles. No source-world input or placement metadata.
All complete local meshes have an inward-only sculpted envelope and intact original bounding planes
at corners, full end caps and all mount/walk faces. Independent source fitting belongs to the caller.
"""
from __future__ import annotations
import argparse, collections, hashlib, json, math, struct
from pathlib import Path
import numpy as np

MODELS=(
 dict(name='four-corner-fluted-compression-pier', dims=(1.4,22,1.4), grid=(20,36,20), active=(0,2), style='stone', pattern='flute', wideMounts=True),
 dict(name='laced-waist-transfer-pier', dims=(1.5,17,1.5), grid=(24,42,24), active=(0,2), style='stone', pattern='lace', wideMounts=True),
 dict(name='arched-coffer-transfer-header', dims=(7.5,2.5,2.8), grid=(36,20,16), active=(2,), style='stone', pattern='coffer'),
 dict(name='folded-steel-chord-web', dims=(12,1.2,1.2), grid=(40,18,14), active=(2,), style='steel', pattern='folded'),
 dict(name='deep-return-terrace-fascia', dims=(8.8,1.1,3.4), grid=(36,18,20), active=(2,), style='stone', pattern='terrace', wideMounts=True),
)
MATERIALS={
 'stone': [('Warm mineral concrete',(.43,.38,.31),0,.83),('Deep stone relief',(.32,.29,.25),0,.89),('Dressed bearing cap',(.57,.52,.43),0,.76)],
 'steel': [('Weathered fabricated steel',(.27,.30,.31),.65,.48),('Dark oxide web',(.18,.18,.17),.52,.66),('Compression flange',(.36,.37,.36),.72,.39)]
}
def clamp(x):return min(1,max(0,x))
def smooth(a,b,x):
 t=clamp((x-a)/(b-a));return t*t*(3-2*t)
def band(x,a,b,w=.04):return smooth(a,a+w,x)*(1-smooth(b-w,b,x))
def valley(u,c,w):return clamp(1-abs(u-c)/w)
def safe_edges(u,v,kind,wide_mounts):
 # Broad intact corner rails, and no contact with ends, base or cap. Deformation is inward only.
 if wide_mounts and kind in ('flute','lace'):
  # Long compression members can receive large bearing assemblies at each end. Reserve a broad,
  # continuous upper capital and generous base region, not just a thin terminal plane.
  return smooth(.16,.24,u)*(1-smooth(.76,.84,u))*smooth(.16,.25,v)*(1-smooth(.63,.70,v))
 if wide_mounts and kind=='terrace':
  # Structural terrace ends and their wall ties retain broad full-depth end bearing zones.
  return smooth(.30,.38,u)*(1-smooth(.62,.70,u))*smooth(.075,.15,v)*(1-smooth(.85,.925,v))
 return smooth(.16,.24,u)*(1-smooth(.76,.84,u))*smooth(.075,.15,v)*(1-smooth(.85,.925,v))
def displacement(kind,u,v,wide_mounts=False):
 g=safe_edges(u,v,kind,wide_mounts)
 if kind=='flute':
  # Three long tapered recess troughs; uninterrupted solid corner rails and center fins.
  taper=.72+.28*math.sin(math.pi*clamp((v-.1)/.8))
  ribs=max(valley(u,.31,.13),valley(u,.50,.11),valley(u,.69,.13))
  return min(.16,g*(.025+.135*ribs*taper))
 if kind=='lace':
  # Large alternating diagonal compression fields separated by a solid folded ridge.
  # The longitudinal fold reverses at each of three structural segments, not a decorative thin line.
  z=clamp((v-.12)/.76)*3;seg=min(2,int(z));f=z-seg
  center=.28+.44*(f if seg%2==0 else 1-f)
  field=max(valley(u,center,.24),.40*valley(u,1-center,.16))
  joints=.72+.28*smooth(.02,.18,min(f,1-f))
  return min(.16,g*(.026+.134*field*joints))
 if kind=='coffer':
  # Three generous blind arched coffers within a massive solid lintel. Never cut through.
  arm=0
  for c in (.29,.5,.71):
   x=abs((u-c)/.105);top=.61+.17*math.sqrt(max(0,1-min(x,1)**2))
   q=(1-smooth(.62,1.0,x))*smooth(.17,.27,v)*(1-smooth(top-.09,top,v))
   arm=max(arm,q)
  return min(.16,g*.155*arm)
 if kind=='folded':
  # Closed fabricated steel chord with broad alternating trapezoid recesses and continuous flanges.
  t=(u-.12)/.76*4;k=min(3,max(0,math.floor(t)));x=clamp(t-k)
  s=(v-.20)/.60;diag=clamp(.22+.54*(s if k%2==0 else 1-s))
  web=band(v,.18,.82,.13)*smooth(.08,.24,x)*(1-smooth(.76,.92,x))
  profile=.40+.60*(1-valley(x,diag,.15))
  return min(.16,g*.152*web*profile)
 if kind=='terrace':
  # Inward-cut full-width shadow returns and massive fascia fields between structural piers.
  shadow=max(band(v,.20,.40,.07),.85*band(v,.60,.79,.07))
  panel=max(valley(u,.32,.15),valley(u,.55,.13),valley(u,.72,.14))
  return min(.16,g*(.095*shadow+.06*panel*band(v,.27,.72,.10)))
 raise ValueError(kind)

def unit(v):
 v=np.asarray(v,np.float64);n=float(np.linalg.norm(v));assert n>1e-12
 return v/n

def build_model(spec):
 dims=np.asarray(spec['dims'],np.float64);steps=spec['grid'];groups=[[] for _ in range(3)];triangles=[];protected_area=collections.Counter();face_triangles=collections.Counter();active_depths=[]
 for axis in range(3):
  other=[a for a in range(3) if a!=axis];ua,va=other
  for sign in (-1,1):
   outward=np.zeros(3);outward[axis]=sign;is_active=axis in spec['active'];
   # For long horizontal pieces, u0=X (the long dimension), v0=Y (height).
   # For vertical piers choose the remaining horizontal dimension as u, Y as v.
   if spec['pattern'] in ('flute','lace') and is_active:ua,va=([a for a in other if a!=1][0],1)
   else:ua,va=other
   agrid=np.linspace(0,1,steps[ua]+1);bgrid=np.linspace(0,1,steps[va]+1);vertices=[];uvs=[];dep=[]
   for v in bgrid:
    for u in agrid:
     p=np.zeros(3);p[axis]=sign*.5*dims[axis];p[ua]=(u-.5)*dims[ua];p[va]=(v-.5)*dims[va]
     d=displacement(spec['pattern'],float(u),float(v),spec.get('wideMounts',False))if is_active else 0.;p[axis]-=sign*d*dims[axis];vertices.append(p);uvs.append((u,v));dep.append(d)
   stride=len(agrid)
   for j in range(len(bgrid)-1):
    for i in range(stride-1):
     a=j*stride+i;b=a+1;c=a+stride+1;dd=a+stride
     for ids in ((a,b,c),(a,c,dd)):
      ids=list(ids);p=np.array([vertices[k]for k in ids]);n=np.cross(p[1]-p[0],p[2]-p[0])
      if np.dot(n,outward)<0:ids[1],ids[2]=ids[2],ids[1];p=np.array([vertices[k]for k in ids]);n=np.cross(p[1]-p[0],p[2]-p[0])
      area=float(np.linalg.norm(n))*.5;assert area>1e-12 and np.dot(n,outward)>0;normal=unit(n);depth=float(np.mean([dep[k]for k in ids]));
      material=2 if not is_active else 1 if depth>.075 else 0
      groups[material].append((p,np.array([normal]*3),np.array([uvs[k]for k in ids])));triangles.append(p);face_triangles[(axis,sign)]+=1
      if not is_active:protected_area[(axis,sign)]+=area
      else:active_depths.append(depth)
 tris=np.asarray(triangles,np.float64);assert np.max(abs(tris),axis=(0,1)).shape==(3,)
 assert np.all(tris>=-dims/2-1e-9)and np.all(tris<=dims/2+1e-9)
 assert np.max(abs(tris.min(axis=(0,1))+dims/2))<1e-9 and np.max(abs(tris.max(axis=(0,1))-dims/2))<1e-9
 # Edge incidence after quantizing the actual exported float32 positions, not merely generator topology.
 E=collections.Counter();V=set();vol=0.
 def key(x):return tuple(np.round(np.asarray(x,dtype=np.float32).astype(np.float64),6))
 for tri in tris:
  k=[key(p)for p in tri];V.update(k);assert len(set(k))==3
  for a,b in [(k[0],k[1]),(k[1],k[2]),(k[2],k[0])]:E[tuple(sorted((a,b)))]+=1
  vol+=float(np.dot(tri[0],np.cross(tri[1],tri[2]))/6)
 assert all(n==2 for n in E.values()),collections.Counter(E.values());assert len(V)-len(E)+len(tris)==2
 stock=float(np.prod(dims));assert 0<vol<stock and max(active_depths)>.055
 for (a,_),x in protected_area.items():assert abs(x-np.prod(np.delete(dims,a)))<1e-7
 # Full generic corner rails remain exactly on original bounding planes. Protected faces are complete planar covers.
 proof={'name':spec['name'],'canonicalGenericDimensionsM':spec['dims'],'triangles':len(tris),'weldedVertices':len(V),'watertightClosedSphereTopology':True,'allFacesOutward':True,'originalGenericBoundingEnvelopeExact':True,'inwardOnlyDeformation':True,'protectedCompletePlanes':len(protected_area),'protectedPlaneAreaExact':True,'relativeVolumeRetained':vol/stock,'maxRelativeFaceDepth':max(active_depths),'style':spec['style'],'actualWorldFit':False}
 return groups,proof

def glb_bytes(spec,groups):
 blob=bytearray();views=[];access=[];primitives=[];mats=[]
 def append(data,target):
  while len(blob)%4:blob.append(0)
  off=len(blob);blob.extend(data);i=len(views);views.append({'buffer':0,'byteOffset':off,'byteLength':len(data),'target':target});return i
 def accessor(array,ctype,typ,target):
  array=np.asarray(array);i=append(array.tobytes(),target);x={'bufferView':i,'componentType':ctype,'count':len(array),'type':typ};
  if typ=='VEC3':x.update(min=array.min(0).astype(float).tolist(),max=array.max(0).astype(float).tolist())
  access.append(x);return len(access)-1
 for i,(name,rgb,metal,rough) in enumerate(MATERIALS[spec['style']]):
  mats.append({'name':name,'pbrMetallicRoughness':{'baseColorFactor':[*rgb,1.0],'metallicFactor':metal,'roughnessFactor':rough},'doubleSided':False})
  g=groups[i]
  if not g:continue
  p=np.concatenate([q[0]for q in g]).astype('<f4');n=np.concatenate([q[1]for q in g]).astype('<f4');uv=np.concatenate([q[2]for q in g]).astype('<f4');idx=np.arange(len(p),dtype='<u4');pa=accessor(p,5126,'VEC3',34962);na=accessor(n,5126,'VEC3',34962);ta=accessor(uv,5126,'VEC2',34962);ia=accessor(idx,5125,'SCALAR',34963);primitives.append({'attributes':{'POSITION':pa,'NORMAL':na,'TEXCOORD_0':ta},'indices':ia,'material':i,'mode':4})
 while len(blob)%4:blob.append(0)
 d={'asset':{'version':'2.0','generator':'Generic architectural profile modeller'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':spec['name']}],'meshes':[{'name':spec['name'],'primitives':primitives}],'materials':mats,'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':access};j=json.dumps(d,separators=(',',':')).encode();j+=b' '*((-len(j))%4);length=12+8+len(j)+8+len(blob);return struct.pack('<4sII',b'glTF',2,length)+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+bytes(blob)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true',help='in-memory full geometry and glTF structural preflight; no output');ap.add_argument('--export',type=Path);ap.add_argument('--only',nargs='*',default=[]);args=ap.parse_args();assert args.check or args.export
 r=[]
 for spec in MODELS:
  if args.only and spec['name'] not in args.only:continue
  groups,proof=build_model(spec)
  if args.export:
   b=glb_bytes(spec,groups);assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));proof.update(standardGLBBytes=len(b),sha256=hashlib.sha256(b).hexdigest());args.export.mkdir(parents=True,exist_ok=True);(args.export/(spec['name']+'.glb')).write_bytes(b)
  r.append(proof);print(json.dumps(proof),flush=True)
 if args.export:(args.export/'generic-model-proof.json').write_text(json.dumps({'scope':'Independent generic complete solid architectural profiles, no source world geometry/placement/source identity metadata, no actual gameplay fit claim.','designCount':len(r),'models':r},indent=2))
if __name__=='__main__':main()
