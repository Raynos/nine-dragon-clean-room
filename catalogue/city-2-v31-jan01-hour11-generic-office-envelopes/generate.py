"""Standalone architectural curtain-wall envelope designs from independent generic art proportions.
No source city data, coordinates, assets, scene identities or runtime dependencies."""
import json,struct,math,pathlib,hashlib
import numpy as np
OUT=pathlib.Path(__file__).parent/'models'
MATS={
 'blue-teal glass':([.035,.13,.18],.28,.28),
 'jade-reflection glass':([.045,.18,.18],.26,.24),
 'slate glass':([.055,.105,.155],.34,.31),
 'warm amber glass':([.18,.097,.035],.30,.28),
 'deep steel mullion':([.105,.16,.18],.48,.65),
 'dressed bronze':([.39,.17,.071],.53,.60),
 'oxidised copper':([.065,.245,.22],.58,.52),
 'warm limestone':([.49,.43,.31],.81,.03),
 'mineral ceramic':([.26,.36,.27],.56,.07),
 'sandstone trim':([.64,.53,.36],.68,.08),
 'weathered roof':([.21,.26,.25],.90,.07),
 'dark structural concrete':([.16,.175,.17],.85,.03)}
M=list(MATS)
def smooth(a,b,x):
 t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
def axis_values(n,parts):
 v=[]
 for i in range(n):
  for f in parts:
   v.append((float((i+f)/n),i,float(f)))
 v.append((1.,n-1,1.))
 return v
# Local normalized profile. Building surfaces remain inside their original generic envelope.
def design_depth(style,face,bay,row,u,v,tier):
 # Every boundary of each actual generic original floor frame strip remains at the exterior envelope.
 fside=smooth(0,.09,u)*smooth(0,.09,1-u)
 # Separate geometric recessed opaque horizontal floor bands and glazed areas, with distinct family contours.
 if v<=.1000001:
  z=math.sin(math.pi*max(0,min(1,v/.1)))**1.3
  if style=='slab':d=.14*(.72+.28*(bay%5!=0))
  elif style=='podium':d=.20*(.58+.42*(bay%3!=0))
  elif style=='stagger':d=.17*(.55+.45*((bay+row)%3!=0))
  elif style=='setback':d=.16*(.76+.24*(row%3!=0))
  else:d=.18*(.64+.36*(bay%4!=0))*(.65+.35*abs(math.sin(v*55)))
  return d*z*fside
 # Glazing and glazing jambs: fully bounded inward recess. Broad structural bays have a different physical profile.
 vgate=smooth(.10,.18,v)*smooth(1,.88,v)
 if style=='slab':d=.095 if bay%5 else .055
 elif style=='podium':d=.17 if bay%3 else .06
 elif style=='stagger':d=.13 if ((bay+row//2)%3) else .07
 elif style=='setback':d=.12 if (bay+2*tier)%4 else .058
 else:d=.08 if bay%4 else .042
 return d*fside*vgate
def pick_mat(style,face,bay,row,u,v,tier,bays):
 # Strong coherent material families rather than random window confetti.
 edge=bay in (0,bays-1)
 major=(bay%5==0) if style=='slab' else (bay%3==0) if style in ('podium','stagger') else (bay%4==0)
 if v<.10:
  if style=='slab':return 'dressed bronze' if row%5 in (0,1,2,3) else 'mineral ceramic'
  if style=='podium':return 'warm limestone' if row%3 else 'sandstone trim'
  if style=='stagger':return 'dressed bronze' if (row//2+bay//4)%3 else 'oxidised copper'
  if style=='setback':return 'sandstone trim' if row%3==0 else 'warm limestone'
  return 'dressed bronze' if row%2 else 'oxidised copper'
 if u<.09 or u>.91 or v<.18 or v>.88:
  if style=='slab':return 'oxidised copper' if major else 'deep steel mullion'
  if style=='podium':return 'warm limestone' if major or edge else 'deep steel mullion'
  if style=='stagger':return 'dressed bronze' if major or edge else 'deep steel mullion'
  if style=='setback':return 'sandstone trim' if major or edge else 'mineral ceramic'
  return 'dressed bronze' if major else 'deep steel mullion'
 if style=='slab':return 'blue-teal glass' if (bay//5+row//7)%3 else 'jade-reflection glass'
 if style=='podium':return 'slate glass' if (bay//3+row//5)%3 else 'warm amber glass'
 if style=='stagger':return 'blue-teal glass' if ((bay//3+row//3)%3) else 'warm amber glass'
 if style=='setback':return 'jade-reflection glass' if (bay//4+row//5+tier)%3 else 'blue-teal glass'
 return 'slate glass' if bay%5 else 'warm amber glass'
def body(dims,floors,style,tier=0):
 dims=np.asarray(dims,'f8');bayX=max(4,round(dims[0]/1.68));bayZ=max(4,round(dims[2]/1.68));U0=[0,.09,.91];Y0=[0,.035,.075,.1,.18,.88]
 if style=='crown':Y0=[0,.022,.045,.075,.1,.18,.88]
 xs=axis_values(bayX,U0);zs=axis_values(bayZ,U0);ys=axis_values(floors,Y0)
 pos=[];uv=[];col=[];norm=[];tri=[];mats=[];facequad=[]
 def vertex(v,u0,v0,bay,row,face):
  pos.append(v);uv.append([u0,v0])
  # Gentle broad reflected/oxidation variation continuous on each face, not emissive or random.
  f=.91+.075*math.sin(bay*.44+row*.31+face*.62)+.035*math.sin(row*.73-bay*.37)
  shade=min(1,max(.78,f));col.append([shade,shade,shade,1]);return len(pos)-1
 def add_grid(ax,sign,us,vs,ua,va,face,caps=False):
  start=len(pos);L=len(us)
  for y,ri,vf in vs:
   for x,ci,uf in us:
    v=np.zeros(3);v[ax]=sign*.5;v[ua]=x-.5;v[va]=y-.5
    if not caps and x>1e-8 and x<1-1e-8 and y>1e-8 and y<1-1e-8:
     depth=design_depth(style,face,ci,ri,uf,vf,tier)
     v[ax]-=sign*depth/dims[ax]
    vertex(v,x,y,ci,ri,face)
  n0=np.eye(3)[ax]*sign
  for j in range(len(vs)-1):
   for i in range(len(us)-1):
    a=start+j*L+i;b=a+1;c=a+L+1;dd=a+L
    xu,ci,uf=us[i];yu,ri,vf=vs[j];endU=us[i+1][2] if us[i+1][1]==ci else 1.;endV=vs[j+1][2] if vs[j+1][1]==ri else 1.
    mat='weathered roof' if caps else pick_mat(style,face,ci,ri,(uf+endU)/2,(vf+endV)/2,tier,bayX if ua==0 else bayZ)
    tidx=[]
    for t in [(a,b,c),(a,c,dd)]:
     A,B,C=[np.asarray(pos[x])for x in t]
     if np.cross(B-A,C-A)@n0<0:t=(t[0],t[2],t[1])
     tri.append(t);mats.append(M.index(mat));tidx.append(len(tri)-1)
    if not caps and not (vf>=.10 or endV>.10+1e-9):
     facequad.append((face,ci,ri,uf,endU,vf,endV,tidx))
 # Standard correct outer stock silhouette; top/bottom grid matches all side boundaries, no T-junctions.
 for a in [0,2]:
  for s in [1,-1]:add_grid(a,s,zs if a==0 else xs,ys,2 if a==0 else 0,1,a*2+(s<0))
 for sign in [1,-1]:
  # Watertight cap boundary matches all original side edges. Flat interior fan removes the dense unused cap grid.
  center=vertex(np.array([0.,sign*.5,0.]),.5,.5,0,0,2+(sign<0))
  xlist=[x[0] for x in xs];zlist=[z[0] for z in zs]
  outline=[(x,0.) for x in xlist[:-1]]+[(1.,z)for z in zlist[:-1]]+[(x,1.)for x in xlist[:0:-1]]+[(0.,z)for z in zlist[:0:-1]]
  vi=[vertex(np.array([x-.5,sign*.5,z-.5]),x,z,0,0,2+(sign<0))for x,z in outline]
  for i,a in enumerate(vi):
   b=vi[(i+1)%len(vi)];t=(center,a,b);A,B,C=[np.asarray(pos[k])for k in t]
   if (np.cross(B-A,C-A)[1])*sign<0:t=(center,b,a)
   tri.append(t);mats.append(M.index('weathered roof'))
 p=np.asarray(pos,'f4');I=np.asarray(tri,'u2') if len(pos)<65535 else np.asarray(tri,'u4')
 xyz=p*dims
 cr=np.cross(xyz[I[:,1]]-xyz[I[:,0]],xyz[I[:,2]]-xyz[I[:,0]])
 # normals must be local: undo eventual node scale (normal inverse transpose at runtime).
 crLocal=cr*dims
 nn=np.zeros_like(p,dtype='f8')
 for k in range(3):np.add.at(nn,I[:,k],crLocal)
 nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-15)
 return dict(p=p,normal=nn.astype('f4'),uv=np.asarray(uv,'f4'),color=np.uint8(np.asarray(col)*255+.5),idx=I,mat=np.asarray(mats),dims=dims.tolist(),style=style,tier=tier)
def asset(style):
 if style=='slab':return [body((24.,82.,10.),22,'slab')]
 if style=='podium':return [body((24.,36.,26.),10,'podium')]
 if style=='stagger':return [body((21.,32.,18.),9,'stagger')]
 if style=='setback':return [body(x,f,'setback',i)for i,(x,f)in enumerate([((25.,33.,25.),9),((22.5,30.,22.5),8),((20.,27.,20.),8),((17.,19.,17.),5)])]
 if style=='crown':return [body((24.,17.,10.),5,'crown')]
 raise ValueError(style)
def glb(name,bodies):
 out=bytearray();access=[];views=[];nodes=[];meshes=[];triCount=0
 materials=[{'name':k,'pbrMetallicRoughness':{'baseColorFactor':[*MATS[k][0],1.], 'metallicFactor':MATS[k][2],'roughnessFactor':MATS[k][1]}}for k in M]
 def acc(a,t,c,target,normal=False):
  while len(out)%4:out.append(0)
  off=len(out);a=np.ascontiguousarray(a);out.extend(a.tobytes());views.append(dict(buffer=0,byteOffset=off,byteLength=a.nbytes,target=target));x=dict(bufferView=len(views)-1,byteOffset=0,componentType=c,count=a.size if t=='SCALAR'else len(a),type=t)
  if normal:x['normalized']=True
  if t=='VEC3'and c==5126 and target==34962:x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
  access.append(x);return len(access)-1
 y=0.
 for idx,b in enumerate(bodies):
  p=acc(b['p'],'VEC3',5126,34962);n=acc(b['normal'],'VEC3',5126,34962);u=acc(np.uint16(np.clip(b['uv'],0,1)*65535+.5),'VEC2',5123,34962,True);c=acc(b['color'],'VEC4',5121,34962,True)
  prim=[]
  for m in sorted(set(b['mat'])):
   a=b['idx'][b['mat']==m];i=acc(a,'SCALAR',5123 if a.dtype.itemsize==2 else 5125,34963)
   prim.append(dict(attributes=dict(POSITION=p,NORMAL=n,TEXCOORD_0=u,COLOR_0=c),indices=i,mode=4,material=int(m)));triCount+=len(a)
  meshes.append(dict(primitives=prim));h=b['dims'][1];nodes.append(dict(name=f'Envelope tier {idx+1}',mesh=idx,scale=b['dims'],translation=[0,y+h/2,0]));y+=h
 d=dict(asset=dict(version='2.0',generator='Generic curtain-wall envelope studio'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,materials=materials,buffers=[dict(byteLength=len(out))],bufferViews=views,accessors=access)
 s=json.dumps(d,separators=(',',':')).encode();s+=b' '*((-len(s))%4);out.extend(b'\0'*((-len(out))%4));raw=struct.pack('<4sII',b'glTF',2,12+8+len(s)+8+len(out))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(out),b'BIN\0')+out
 p=OUT/(name+'.glb');p.write_bytes(raw);return dict(file=p.name,bodies=len(bodies),indexedTriangles=triCount,standardGLBBytes=len(raw),fileSHA256=hashlib.sha256(raw).hexdigest())
def main():
 OUT.mkdir(exist_ok=True)
 rows=[glb(n,asset(s))for n,s in [('ribbed-tall-slab-envelope','slab'),('recessed-arcade-office-podium','podium'),('staggered-office-tier-envelope','stagger'),('four-tier-setback-office-tower','setback'),('deep-band-office-crown','crown')]]
 total=sum(x['standardGLBBytes']for x in rows);assert total<4200000
 (OUT/'model-inventory.json').write_text(json.dumps(dict(scope='Five generic standalone architectural envelope models, distinct profile and mass geometries; no source placements, integrated scene or gameplay claim',canonicalDesigns=5,standardGLBs=5,indexedTriangles=sum(x['indexedTriangles']for x in rows),standardGLBBytes=total,models=rows),indent=2)+'\n')
 print(json.dumps(rows,indent=2))
if __name__=='__main__':main()
