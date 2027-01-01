"""Export actual fitted source model representatives. Native local Y-up position mesh, explicit hard normals."""
import gzip, json, math, pathlib, struct, sys, hashlib
import numpy as np
from collections import Counter
src,out=map(pathlib.Path,sys.argv[1:3]);root=out
d=json.load(gzip.open(src));q=json.load(gzip.open(out/'candidate-placements.json.gz'));mt=out/'models';mt.mkdir(exist_ok=True)
def stockrgb(r):
 n=d['palette'][r['paint']['tint']]
 return tuple(.075+(.65*((n>>k)&255)/255)**2 for k in (16,8,0))
def mat_rgb(r,design,m):
 b=stockrgb(r)
 if design.startswith('04'):return [(.21,.19,.158),(.079,.13,.125),(.31,.29,.22),(.24,.36,.32)][m]
 if design.startswith('05'):return [(.26,.16,.095),(.085,.14,.136),(.21,.34,.30),(.38,.29,.18)][m]
 if m==0:return b
 if m==1:return tuple(min(.72,x*1.21+.04) for x in b)
 if m==2:return (.095,.16,.145)
 return (.24,.235,.20) if design.startswith('02') else (.24,.15,.08)
def make(path,p):
 v=np.array(p['vertices']);t=p['indices'];m=p['materials'];r=p['source'];design=p['design'];prims=[];mats=[];acc=[];bv=[];buf=bytearray()
 def append(arr,typ,comp,component,shape,range=None):
  a=np.asarray(arr,dtype=typ);off=len(buf);b=a.tobytes();buf.extend(b);buf.extend(b'\0'*((-len(buf))%4))
  vi=len(bv);bv.append({'buffer':0,'byteOffset':off,'byteLength':len(b),'target':34962 if shape!='SCALAR' else 34963})
  a={'bufferView':vi,'type':shape,'componentType':comp,'count':len(arr)}
  if range:a['min'],a['max']=range
  idx=len(acc);acc.append(a);return idx
 for mat in sorted(set(m)):
  ps=[];ns=[]
  for ix,mi in zip(t,m):
   if mat!=mi:continue
   a,b,c=v[ix];n=np.cross(b-a,c-a);L=np.linalg.norm(n);assert L>1e-8;n/=L;ps.extend([a,b,c]);ns.extend([n,n,n])
  ps=np.array(ps);p0=append(ps,'<f4',5126,4,'VEC3',(ps.min(axis=0).tolist(),ps.max(axis=0).tolist()))
  n0=append(ns,'<f4',5126,4,'VEC3')
  ix=append(list(range(len(ps))),'<u2',5123,2,'SCALAR',([0],[len(ps)-1]));m0=len(mats)
  color=mat_rgb(r,design,mat);mats.append({'name':f'{design}-{mat}','pbrMetallicRoughness':{'baseColorFactor':[*color,1],'roughnessFactor':.87 if mat!=2 else .73,'metallicFactor':.04 if mat!=2 else .18},'extras':{'scope':'offline material proxy'}})
  prims.append({'attributes':{'POSITION':p0,'NORMAL':n0},'indices':ix,'mode':4,'material':m0})
 J={'asset':{'version':'2.0','generator':'Station Road North source-native art candidate'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':design}],'meshes':[{'primitives':prims,'name':q['models'][design]}],'materials':mats,'bufferViews':bv,'accessors':acc,'buffers':[{'byteLength':len(buf)}]}
 jb=json.dumps(J,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4)
 blob=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(buf))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(buf),b'BIN\x00')+buf
 path.write_bytes(blob);rb=path.read_bytes();assert struct.unpack_from('<4sII',rb)==(b'glTF',2,len(rb))
 return {'path':path.name,'triangles':len(t),'bytes':len(rb),'bounds':[v.min(axis=0).tolist(),v.max(axis=0).tolist()],'sha256':hashlib.sha256(rb).hexdigest(),'sourceRow':r['row'],'sourcePiece':r['piece'],'sourceCell':r['cell'],'sourceCenter':r['center'],'sourceHalf':r['half'],'mode':p['mode'],'front':p.get('front'),'rect':p.get('rect')}
all=q['structural']+q['overlays'];reps=[]
for design,name in q['models'].items():
 # Most visually substantial existing sample, representative only.
 p=max([p for p in all if p['design']==design],key=lambda p:math.prod(p['source']['half']) if p['mode']=='within-stock-envelope' else (p['rect'][2]-p['rect'][0])*(p['rect'][3]-p['rect'][1]))
 rec=make(mt/(design+'-far.glb'),p);reps.append(rec)
(out/'glb-receipt.json').write_text(json.dumps(reps,indent=2)+'\n')
print('validated binary representatives',len(reps), 'triangles',sum(r['triangles'] for r in reps))
