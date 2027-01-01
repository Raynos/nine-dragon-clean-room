#!/usr/bin/env python3
"""Original group212 concrete pier structural architecture: 12 complete, source-fitted FAR candidates.
Render-only inward profiles; original cap planes and source collision/near layout unchanged."""
import gzip,json,csv,base64,struct,hashlib,pathlib,collections,math
import numpy as np
root=pathlib.Path('nd2-jan01-root/piers');p=pathlib.Path('/tmp/nd2-concrete-root/masks/golden-masks.json.gz')
data=json.load(gzip.open(p)); ledger=json.load(gzip.open('/tmp/nd2-resume-audit/current/expanded-ledger/current-native-ledger.json.gz'))['rows']
by=collections.defaultdict(list)
for q in ledger:by[str(q['piece']),q['cell']].append(q)
rank=json.load(open('/tmp/nd2-resume-audit/current/fresh-12/golden-masks-rank.json'))
hist={(str(q['piece']),q['cell'],q['row']):q['wallPixels'] for q in rank['rows'] if q['group']=='212' and q['paint']==16}
# Only whole source pieces explicitly in novice current material queue and visible original source face.
scope=json.load(open('nd2-jan01-root/concrete/masks-source-mask-receipt.json'))[0]['owners']
front=set()
with gzip.open('/tmp/nd2-resume-audit/current/register/face-register.csv.gz','rt') as f:
 for q in csv.DictReader(f):
  if q['source_piece']:front.add(q['source_piece'])
src={}
for q in data['rows']:
 for o in q['owners']:
  if o['piece'] is not None:src[str(o['piece']),q['id']]=q,o
def arr(s,t):return np.frombuffer(base64.b64decode(s),dtype=t)
def rot(q):
 if not q:return np.eye(3)
 x,y,z,w=[q[k] for k in ['x','y','z','w']]
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
candidates=[]
for a in scope:
 k=str(a['piece']),a['cell']; rec=by[k]
 if len(rec)!=1 or k[0] in front:continue
 q=rec[0];h=q['half'];r=q['rot']
 if q['paint']['as']!=16 or h[1]<2 or h[1]<max(h[0],h[2])*1.15 or (r and (abs(r['x'])>1e-6 or abs(r['z'])>1e-6)):continue
 x,o=src[k];stock=x['stock'];pos=arr(stock['pos'],'<f4').reshape(-1,3)[o['nativeVertexOffset']:o['nativeVertexOffset']+24]+np.array(stock['at'])
 R=rot(r);center=np.array(q['center']);local=(pos-center)@R;lo=local.min(0);hi=local.max(0)
 if np.any(np.minimum(np.abs(local-lo),np.abs(local-hi))>5e-4):continue
 if max(np.abs((hi-lo)/2-np.array(h)))>.015:continue
 pix=hist.get((k[0],k[1],q['row']),0)
 if pix<10:continue
 candidates.append((pix,k,q,lo,hi,R,center))
candidates.sort(key=lambda a:-a[0])
assert len(candidates)>=12,len(candidates)
# Morphology groups: use 12 intentionally distinct architectural section profiles, not random copies/recolors.
# Ring y fraction, whole-section inset, inset on panels. 16 vertex boundary, 4 segments per side.
profiles=[
('deep-capital-and-stepped-plinth',[(0,0,0),(.035,0,0),(.07,.10,.02),(.13,.10,.02),(.17,.15,.16),(.76,.15,.16),(.80,.08,.03),(.87,.08,.03),(.91,0,0),(.965,0,0),(1,0,0)]),
('twin-transfer-collars-and-channel',[(0,0,0),(.08,0,0),(.10,.07,.16),(.42,.07,.16),(.44,0,0),(.49,0,0),(.51,.07,.16),(.84,.07,.16),(.87,0,0),(.95,0,0),(1,0,0)]),
('three-storey-pilaster-and-bearing',[(0,0,0),(.08,0,0),(.11,.04,.20),(.30,.04,.20),(.32,0,0),(.35,0,0),(.38,.04,.20),(.60,.04,.20),(.62,0,0),(.65,0,0),(.68,.04,.20),(.88,.04,.20),(.91,0,0),(1,0,0)]),
('tapered-rib-and-heavy-base',[(0,0,0),(.14,0,0),(.20,.12,.07),(.57,.18,.16),(.86,.08,.05),(.90,0,0),(1,0,0)]),
('opposed-inset-piers-with-crown',[(0,0,0),(.06,.05,.02),(.12,.06,.17),(.38,.06,.17),(.41,.14,.04),(.53,.14,.04),(.56,.06,.17),(.84,.06,.17),(.89,0,0),(1,0,0)]),
('paired-bearing-plinth-and-brace',[(0,0,0),(.04,0,0),(.07,.16,.04),(.22,.16,.04),(.25,.05,.17),(.71,.05,.17),(.74,.16,.04),(.91,.16,.04),(.95,0,0),(1,0,0)]),
('repaired-lower-collar-and-wide-shaft',[(0,0,0),(.05,.10,.06),(.16,.10,.06),(.18,0,0),(.23,0,0),(.27,.04,.12),(.84,.04,.12),(.88,0,0),(1,0,0)]),
('layered-shoulder-transfer-pier',[(0,0,0),(.08,0,0),(.13,.06,.15),(.50,.06,.15),(.58,.14,.11),(.72,.14,.11),(.76,.04,.05),(.81,0,0),(.92,0,0),(1,0,0)]),
('four-cast-field-sections',[(0,0,0),(.06,.03,.12),(.22,.03,.12),(.24,0,0),(.27,.02,.14),(.47,.02,.14),(.49,0,0),(.53,.02,.14),(.71,.02,.14),(.73,0,0),(.77,.02,.12),(.93,.02,.12),(1,0,0)]),
('deep-central-panel-keystone',[(0,0,0),(.07,0,0),(.12,.04,.06),(.27,.05,.18),(.45,.10,.22),(.62,.10,.22),(.79,.04,.13),(.87,0,0),(1,0,0)]),
('short-base-tall-steel-formwork',[(0,0,0),(.03,0,0),(.07,.12,.04),(.14,.12,.04),(.18,.05,.19),(.82,.05,.19),(.87,.12,.04),(.94,.12,.04),(.97,0,0),(1,0,0)]),
('alternating-bearing-waist-and-foot',[(0,0,0),(.05,0,0),(.12,.13,.04),(.23,.13,.04),(.28,.04,.17),(.46,.04,.17),(.48,0,0),(.52,0,0),(.55,.08,.16),(.76,.08,.16),(.79,.14,.03),(.9,.14,.03),(.96,0,0),(1,0,0)])]
def ring(half,cx,cz,y,sec,pan):
 w,d=half;w*=1-sec;d*=1-sec
 # CCW as seen from above y+; x,z sequence clockwise in xz viewed in conventional 2D but top positive normal orientation set later.
 points=[]
 for s in range(4):
  for t in [-1.,-.55,0.,.55]:
   k=(1-abs(t))**.5; inset=pan*k
   if s==0:xx,zz=t*w,-d+inset*d
   elif s==1:xx,zz=w-inset*w,t*d
   elif s==2:xx,zz=-t*w,d-inset*d
   else:xx,zz=-w+inset*w,-t*d
   points.append([cx+xx,y,cz+zz])
 return points
def mesh(lo,hi,profile):
 cx,cz=(lo[0]+hi[0])/2,(lo[2]+hi[2])/2;half=((hi[0]-lo[0])/2,(hi[2]-lo[2])/2)
 verts=np.array([v for t,sec,pan in profile for v in ring(half,cx,cz,lo[1]+(hi[1]-lo[1])*t,sec,pan)],np.float32)
 faces=[];L=len(profile);N=16
 for j in range(L-1):
  for i in range(N):
   a=j*N+i;b=j*N+(i+1)%N;c=(j+1)*N+(i+1)%N;d=(j+1)*N+i
   faces.extend([[a,d,c],[a,c,b]])
 # exact planar rectangular top and bottom with center fan
 bottom=len(verts);top=bottom+1
 verts=np.vstack([verts,[cx,lo[1],cz],[cx,hi[1],cz]]).astype(np.float32)
 for i in range(N):
  faces.extend([[bottom,i,(i+1)%N],[top,(L-1)*N+(i+1)%N,(L-1)*N+i]])
 faces=np.array(faces,np.uint32);tri=verts[faces]
 volume=float(np.einsum('ij,ij->i',tri[:,0],np.cross(tri[:,1],tri[:,2])).sum()/6)
 if volume<0:faces=faces[:,::-1].copy();volume=-volume
 edges=collections.Counter(tuple(sorted((int(face[i]),int(face[(i+1)%3])))) for face in faces for i in range(3))
 assert all(v==2 for v in edges.values()) and volume>0
 assert np.max(abs(verts.min(0)-lo))<1e-5 and np.max(abs(verts.max(0)-hi))<1e-5
 tri=verts[faces];area=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)/2;assert area.min()>1e-9
 assert np.isclose(area[-32::2].sum(),(hi[0]-lo[0])*(hi[2]-lo[2]),rtol=1e-5)
 assert np.isclose(area[-31::2].sum(),(hi[0]-lo[0])*(hi[2]-lo[2]),rtol=1e-5)
 normals=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);normals/=np.linalg.norm(normals,axis=1)[:,None]
 return verts,faces,tri,normals,volume
def glb(path,tri,normals,pal):
 pos=tri.reshape(-1,3).astype('<f4');nrm=np.repeat(normals,3,axis=0).astype('<f4')
 ix=np.arange(len(pos),dtype='<u4');b=pos.tobytes()+nrm.tobytes()+ix.tobytes()
 layers=[{'buffer':0,'byteOffset':0,'byteLength':pos.nbytes,'target':34962},{'buffer':0,'byteOffset':pos.nbytes,'byteLength':nrm.nbytes,'target':34962},{'buffer':0,'byteOffset':pos.nbytes+nrm.nbytes,'byteLength':ix.nbytes,'target':34963}]
 j={'asset':{'version':'2.0','generator':'Nine Dragon existing source pier candidate'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1},'indices':2,'material':0}]}],'materials':[{'pbrMetallicRoughness':{'baseColorFactor':[*(np.array(pal)/255).tolist(),1],'metallicFactor':0,'roughnessFactor':.88}}],'buffers':[{'byteLength':len(b)}],'bufferViews':layers,'accessors':[{'bufferView':0,'componentType':5126,'count':len(pos),'type':'VEC3','min':pos.min(0).tolist(),'max':pos.max(0).tolist()},{'bufferView':1,'componentType':5126,'count':len(pos),'type':'VEC3'},{'bufferView':2,'componentType':5125,'count':len(ix),'type':'SCALAR'}]}
 jt=json.dumps(j,separators=(',',':')).encode();jt+=b' '*((-len(jt))%4);b+=b'\0'*((-len(b))%4)
 z=struct.pack('<4sII',b'glTF',2,12+8+len(jt)+8+len(b))+struct.pack('<I4s',len(jt),b'JSON')+jt+struct.pack('<I4s',len(b),b'BIN\0')+b
 path.write_bytes(z);return hashlib.sha256(z).hexdigest()
# Representatives chosen from high visible exact sources while preserving morphological diversity.
used=set(); reps=[]
for idx,(name,profile) in enumerate(profiles):
 # choose highest clear source, spread tall and moderate profiles. Distinct source IDs never repeated.
 pool=[c for c in candidates if c[1][0] not in used];h_targets=[12,7,9,5,8,10,4,6,11,3.5,8.5,5.5];goal=h_targets[idx]
 pick=max(pool,key=lambda c:(c[0]/1000+max(0,1-abs(c[2]['half'][1]-goal)/max(1,goal))*.38))
 pix,k,q,lo,hi,R,c=pick;used.add(k[0]);v,f,t,n,vol=mesh(lo,hi,profile)
 tint=data['palette'][q['paint']['tint']];pal=[(tint>>16)&255,(tint>>8)&255,tint&255]
 out=root/'models'/f'{idx+1:02d}-{name}.glb';sha=glb(out,t,n,pal)
 # normalize all source dimensions; geometry family dedup irrespective of scale
 nv=(v-lo)/(hi-lo);nt=nv[f];nh=hashlib.sha256(np.round(nt,6).astype('<f4').tobytes()).hexdigest()
 reps.append({'model':str(out.relative_to(root)),'design':name,'sourcePiece':k[0],'sourceCell':k[1],'sourceRow':q['row'],'sourceNativeMeshHash':q['nativeMeshHash'],'sourceCenter':q['center'],'sourceHalf':q['half'],'sourceRotation':q['rot'],'actualLocalMin':lo.tolist(),'actualLocalMax':hi.tolist(),'triangleCount':len(f),'closedManifold':True,'exactSourceCapAreaM2':float((hi[0]-lo[0])*(hi[2]-lo[2])),'originalScreenSamples':pix,'sha256':sha,'normalizedGeometryHash':nh,'volumeM3':vol,'profile':profile,'note':'Complete optional FAR original source structural pier. All vertices inside exact original local box; both original planar caps exact, no aperture/fixture association in front register, near and collision untouched. Not installation.'})
assert len({x['normalizedGeometryHash'] for x in reps})==len(reps)
(root/'source-model-receipt.json').write_text(json.dumps({'sourcePin':data['nativeInfo']['source'],'sourceGroup':'212','sourceCamera':'golden/masks','candidateExactSourcePiersWithNoFrontRegister':len(candidates),'actualDistinctCompleteGLBs':len(reps),'totalTriangles':sum(x['triangleCount'] for x in reps),'models':reps},indent=2)+'\n')
print('actual source eligible visual whole piers',len(candidates),'complete unique GLBs',len(reps),'triangles',sum(x['triangleCount'] for x in reps))
