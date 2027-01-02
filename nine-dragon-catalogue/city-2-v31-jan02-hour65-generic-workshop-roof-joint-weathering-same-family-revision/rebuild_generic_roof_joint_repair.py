"""Exact existing independent generic H60 binary repair, adjacent roof slabs only.
CLI input.glb plan.json candidate.glb receipt.json. No installed city source."""
import sys,json,struct,hashlib,io,copy,collections
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
ORIGINAL='3de7caa119814347236a6a10152d73ae2f069ec81e4da74963619e4c89731b57'
sha=lambda b:hashlib.sha256(b).hexdigest()
key=lambda x:sha(np.where(x==0,0,x).astype('<f4').tobytes())
def load(p):
 b=Path(p).read_bytes();n=struct.unpack_from('<I',b,12)[0];return b,json.loads(b[20:20+n]),b[28+n:]
def read(g,raw,i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
 return np.frombuffer(raw,dtype=dt,count=a['count']*c,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
def png(a):
 b=io.BytesIO();Image.fromarray(np.clip(np.rint(a),0,255).astype('u1'),'RGB').save(b,format='PNG',compress_level=7);return b.getvalue()
def noise(r,h,w,sy,sx):
 a=gaussian_filter(r.normal(size=(h,w)),(sy,sx),mode='reflect');return (a-a.mean())/(a.std()+1e-8)
def panel_texture(q):
 W,H=192,160;yy,xx=np.mgrid[0:H,0:W];x=xx/(W-1);y=yy/(H-1)
 i=q['bay']-1;b=q['bank'];sg=q['sign'];seed=88730+i+(0 if b=='lower' else 10)+(0 if sg<0 else 5)
 r=np.random.default_rng(seed);ma=noise(r,H,W,14,19);mi=noise(r,H,W,5,6);fine=noise(r,H,W,1,1)
 # Hand-authored broad zinc weathering and panel replacements with restrained chromatic variation.
 if q['originalMaterial']=='roof-zinc-teal':
  tone=np.array([(83,117,112),(75,104,105),(100,127,119),(84,115,111),(71,105,102)][i],float)
 elif q['originalMaterial']=='roof-corrugated-oxide':
  tone=np.array([(143,80,50),(122,73,46),(136,83,56),(111,69,46),(141,82,49)][i],float)
 else:
  tone=np.array([(139,140,125),(119,126,121),(146,146,132),(126,133,124),(144,143,129)][i],float)
 shade=1+.058*ma+.032*mi+.014*fine+(r.normal(size=(H,W))*.006)
 # Sheet wear/rain flows run downhill; high eaves cleaner and low eave darkened.
 storm=np.zeros_like(x)
 for j in range(7):
  x0=r.uniform(.02,.98);wid=r.uniform(.018,.060);run=r.uniform(.22,.92)
  storm+=np.exp(-((x-x0-.006*np.sin(y*8+j))/(wid*(1-.25*y)))**2)*np.clip((y+run-.45),0,.8)*.16
 eave=np.clip((y-.80)/.2,0,1);edge=np.exp(-x/.035)+np.exp(-(1-x)/.035)
 shade-=storm+.10*eave+.04*edge
 color=tone[None,None,:]*shade[:,:,None]
 # Uneven oxidation preferentially follows water paths and old patch boundaries.
 rust=np.clip((.67*ma+.36*mi+eave*.68+storm*2-.80)*.54,0,.74)
 if q['originalMaterial']=='roof-corrugated-oxide': patina=np.array([95,67,46])
 elif q['originalMaterial']=='roof-weathered-zinc':patina=np.array([116,89,67])
 else:patina=np.array([111,77,55])
 color=color*(1-rust[:,:,None])+patina[None,None,:]*(1+.06*mi[:,:,None])*rust[:,:,None]
 # One repaired region on selected independent sheets, broad low-contrast readable from far.
 if i in (1,3):
  d=np.minimum.reduce((x-.10,.85-x,y-.18,.60-y));mask=np.clip((d+.008*mi)/.018+.5,0,1)*.44
  replacement=tone*[1.13,1.11,1.09]
  color=color*(1-mask[:,:,None])+replacement[None,None,:]*(1+.026*ma[:,:,None])*mask[:,:,None]
 ht=.045*mi+.025*fine+.020*rust;gy,gx=np.gradient(ht);n=np.stack([-gx*.5,-gy*.5,np.ones_like(x)],2);n/=np.linalg.norm(n,axis=2,keepdims=True)
 return png(color),png((n*.5+.5)*255)
def pack(g,buf):
 buf.extend(b'\0'*((-len(buf))%4));g['buffers'][0]['byteLength']=len(buf);j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 return struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf
def fullkey(p,n,u,m):return sha(p.astype('<f4').tobytes()+n.astype('<f4').tobytes()+u.astype('<f4').tobytes()+m.encode())
def main():
 original,planfile,destination,receipt=sys.argv[1:];old,g,raw=load(original);assert sha(old)==ORIGINAL;plan=json.load(open(planfile));rows=plan['components'];assert len(rows)==20
 ref=copy.deepcopy(g);buf=bytearray(raw);new=[];parts=collections.defaultdict(list);records=collections.defaultdict(list)
 bykey={k:q for q in rows for k in q['triangles']};topkeys={k:q for q in rows for k in q['topTriangles']};assert len(bykey)==240 and len(topkeys)==40
 def view(data,target=None):
  buf.extend(b'\0'*((-len(buf))%4));a={'buffer':0,'byteOffset':len(buf),'byteLength':len(data)};buf.extend(data)
  if target:a['target']=target
  g['bufferViews'].append(a);return len(g['bufferViews'])-1
 def acc(a,typ,c,target=34962,bounds=False):
  v={'bufferView':view(a.tobytes(),target),'componentType':c,'count':len(a),'type':typ}
  if bounds:v.update(min=a.min(0).astype(float).tolist(),max=a.max(0).astype(float).tolist())
  g['accessors'].append(v);return len(g['accessors'])-1
 def image(raw):
  g['images'].append({'bufferView':view(raw),'mimeType':'image/png'});g['textures'].append({'source':len(g['images'])-1,'sampler':0});return len(g['textures'])-1
 for q in sorted(rows,key=lambda q:q['localPanelName']):
  ma=copy.deepcopy(next(m for m in ref['materials']if m['name']==q['originalMaterial']));ma['name']='repaired-weathered-roof-sheet-'+q['localPanelName'];a,n=panel_texture(q);x=image(a);y=image(n);assert y==x+1;ma['pbrMetallicRoughness']['baseColorTexture']['index']=x;ma['normalTexture']['index']=y;ma['normalTexture']['scale']=.60;g['materials'].append(ma);q['newMaterial']=ma['name'];q['newMaterialId']=len(g['materials'])-1;q['albedoSHA256']=sha(a);q['normalSHA256']=sha(n)
 for p in g['meshes'][0]['primitives']:
  ma=ref['materials'][p['material']]['name'];a=p['attributes'];idx=read(ref,raw,p['indices']).reshape(-1,3);P=read(ref,raw,a['POSITION'])[idx];N=read(ref,raw,a['NORMAL'])[idx];U=read(ref,raw,a['TEXCOORD_0'])[idx]
  keys=[key(t)for t in P];mask=np.array([k in bykey for k in keys])
  if not mask.any():continue
  rest=idx[~mask].ravel().copy();assert len(rest);p['indices']=acc(rest,'SCALAR',ref['accessors'][p['indices']]['componentType'],34963)
  for j in np.flatnonzero(mask):
   k=keys[j];q=bykey[k];assert ma==q['originalMaterial'];pos=P[j].copy();norm=N[j].copy();uv=U[j].copy();oldkey=fullkey(pos,norm,uv,ma)
   pos[:,0]=np.clip(pos[:,0],q['repairedXMin'],q['repairedXMax']);axis=np.argmax(abs(norm[0]));texture_id=p['material'];newname=ma
   # Both upper pitched slabs originally cross the ridge beneath their top apex. Miter the bottom at z=0 while keeping the original underside plane.
   if q['bank']=='upper':
    miter=(q['sign']*pos[:,2])< -1e-6;pos[miter,1]=(pos[miter,1].astype(float)+(-.68/2.36*q['sign'])*(0-pos[miter,2].astype(float))).astype('<f4');pos[miter,2]=0
    if miter.any():
     c=np.cross(pos[1]-pos[0],pos[2]-pos[0]);c/=np.linalg.norm(c)
     if (norm@c<.99998).any():norm=np.repeat(c[None,:],3,axis=0).astype('<f4')
   if k in topkeys:
    lo,hi=q['originalBoundsLocalM'];zmin=0 if q['bank']=='upper' else min(abs(lo[2]),abs(hi[2]));uv=np.column_stack(((pos[:,0]-q['repairedXMin'])/(q['repairedXMax']-q['repairedXMin']),((abs(pos[:,2])-zmin)/(max(abs(lo[2]),abs(hi[2]))-zmin)))).clip(0,1).astype('<f4')
    texture_id=q['newMaterialId'];newname=q['newMaterial']
   else:
    ix={0:(2,1),1:(0,2),2:(0,1)}[axis];assert np.max(abs(uv-P[j][:,ix]/1.05))<1e-6
    for channel,cidx in enumerate(ix):
     change=pos[:,cidx]!=P[j,:,cidx];uv[change,channel]=pos[change,cidx]/1.05
   c=np.cross(pos[1]-pos[0],pos[2]-pos[0]);assert np.linalg.norm(c)>1e-9 and (norm@(c/np.linalg.norm(c))>.99998).all()
   parts[texture_id].append((pos,norm,uv));records[q['localPanelName']].append(dict(oldPositionKey=k,newPositionKey=key(pos),oldFullKey=oldkey,newFullKey=fullkey(pos,norm,uv,newname),roofTop=k in topkeys))
 assert sum(map(len,parts.values()))==240
 for mid,tri in sorted(parts.items()):
  pos=np.concatenate([x[0]for x in tri]).astype('<f4');norm=np.concatenate([x[1]for x in tri]).astype('<f4');uv=np.concatenate([x[2]for x in tri]).astype('<f4');idx=np.arange(len(pos),dtype='<u2')
  new.append(dict(attributes={'POSITION':acc(pos,'VEC3',5126,bounds=True),'NORMAL':acc(norm,'VEC3',5126),'TEXCOORD_0':acc(uv,'VEC2',5126)},indices=acc(idx,'SCALAR',5123,34963),material=mid,mode=4))
 g['meshes'][0]['primitives'].extend(new);b=pack(g,buf);Path(destination).write_bytes(b)
 for q in rows:q['triangleReceipts']=records[q['localPanelName']];assert len(q['triangleReceipts'])==12
 Path(receipt).write_text(json.dumps(dict(scope='Existing independently modeled local H60 generic model. 20 original roof slabs trim adjacent overlaps only and recolor top sheet faces. No source fit or gameplay.',originalH60SHA256=sha(old),candidateSHA256=sha(b),targetComponentCount=20,targetTriangles=240,topNewMaterialTriangles=40,upperRidgeMiter='Trim original crossing bottom edge to z0 on both existing slopes; same underside planes, opposite vertical ridge contact faces, top apex unchanged.',components=rows,localGuards=plan['localGuards']),indent=2)+'\n')
if __name__=='__main__':main()
