"""Independent generic material-only revision. CLI: original.glb candidate.glb receipt.json."""
import sys,json,struct,hashlib,io,copy
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
OLD='3a802075d648e951352053dd0aaf34f7e991d282267e688a2caf9599681a3f1a'
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p):
 b=Path(p).read_bytes(); n=struct.unpack_from('<I',b,12)[0]; return b,json.loads(b[20:20+n]),b[28+n:]
def read(g,raw,i):
 a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
 return np.frombuffer(raw,dtype=dt,count=a['count']*c,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
def png(a):
 p=io.BytesIO();Image.fromarray(np.clip(np.rint(a),0,255).astype('u1'),'RGB').save(p,format='PNG',compress_level=7);return p.getvalue()
def noise(r,w,h,sx,sy):
 a=gaussian_filter(r.normal(size=(h,w)),(sy,sx),mode='reflect'); return (a-a.mean())/(a.std()+1e-8)
def design(seed,tone,style):
 W,H=288,208; y,x=np.mgrid[0:H,0:W];x=x/(W-1);y=y/(H-1);r=np.random.default_rng(seed)
 # Irregular broadly scaled plaster tone and one coherent lower splash/repair horizon.
 macro=noise(r,W,H,22,24);mid=noise(r,W,H,7,8);micro=noise(r,W,H,1,1);fine=r.normal(size=(H,W));edge=noise(r,W,H,14,3)
 top=np.exp(-y/(.09+r.uniform(.02,.08)))*(.35+.28*np.clip(macro,-1,1));left=np.exp(-x/.08)*(.30+.15*mid);right=np.exp(-(1-x)/.065)*(.24+.10*macro)
 floor=np.clip((y-(.72+.047*edge))/.25,0,1)
 # Old uneven rain runoff: wider stains at two irregular outlets; not window-like.
 run=np.zeros_like(x)
 for j in range(3):
  xx=r.uniform(.08,.95); width=r.uniform(.025,.095); length=r.uniform(.38,1.0)
  run+=np.exp(-((x-xx-.018*np.sin(y*9+j))/(width*(1-.35*y)))**2)*np.clip((length-y)/length,0,1)*(.42+.16*macro)
 mod=1+macro*.055+mid*.027+micro*.014+fine*.008-top*.22-left*.15-right*.16-floor*.20-run*.17
 color=np.asarray(tone,dtype=float)[None,None,:]*mod[:,:,None]
 # Handmade irregular repair margins, mineral base shows through and joins broad sections.
 def patch(x0,x1,y0,y1,rough,paint,opacity):
  d=np.minimum(np.minimum(x-x0,x1-x),np.minimum(y-y0,y1-y))
  m=np.clip((d+.012*macro+.009*mid)/rough+.5,0,1)*opacity
  nonlocal color
  layer=np.asarray(paint)[None,None,:]*(1+macro[:,:,None]*.04+mid[:,:,None]*.025+micro[:,:,None]*.012)
  color=color*(1-m[:,:,None])+layer*m[:,:,None]
 if style%3==0:
  patch(.09,.63,.46,.82,.019,np.asarray(tone)*[.82,.91,.96],.90)
  patch(.71,1.05,.61,.96,.022,np.asarray(tone)*[.76,.78,.74],.90)
 elif style%3==1:
  patch(-.02,.35,.16,.54,.021,np.asarray(tone)*[1.09,1.08,1.00],.92)
  patch(.50,.94,.68,1.04,.016,np.asarray(tone)*[.78,.80,.69],.95)
 else:
  patch(.42,1.03,.15,.46,.018,np.asarray(tone)*[.78,.87,.88],.89)
  patch(.10,.56,.72,1.04,.017,np.asarray(tone)*[.88,.85,.74],.91)
 # Exposed small spall areas cluster in existing damp lower zone and under eave runoff; never an aperture.
 spall=np.clip((macro*.57+mid*.5+floor*.7+run*.6-1.03)*2.6,0,.76)
 mineral=np.asarray([105,92,76])*(1+mid[:,:,None]*.045)
 color=color*(1-spall[:,:,None])+mineral*spall[:,:,None]
 # Restrained micro surface relief, physically normal only, broad color work above never fake depth.
 hei=.10*mid+.035*micro+.010*fine+.018*spall; gy,gx=np.gradient(hei);normal=np.stack([-gx*.68,-gy*.68,np.ones_like(x)],2);normal/=np.linalg.norm(normal,axis=2,keepdims=True)
 return png(color),png((normal*.5+.5)*255)
def xyzkey(p,n):return sha(p.astype('<f4').tobytes()+n.astype('<f4').tobytes())
def pack(g,buf):
 buf.extend(b'\0'*((-len(buf))%4));g['buffers'][0]['byteLength']=len(buf);j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 return struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf
def main():
 original,candidate,receipt=sys.argv[1:4];b,g,raw=load(original);assert sha(b)==OLD
 old=copy.deepcopy(g);buf=bytearray(raw);new=[]
 def view(data,target=None):
  buf.extend(b'\0'*((-len(buf))%4));v={'buffer':0,'byteOffset':len(buf),'byteLength':len(data)};buf.extend(data)
  if target:v['target']=target
  g['bufferViews'].append(v);return len(g['bufferViews'])-1
 def acc(a,typ,c,target=34962,bounds=False):
  v={'bufferView':view(a.tobytes(),target),'componentType':c,'count':len(a),'type':typ}
  if bounds:v.update(min=a.min(0).astype(float).tolist(),max=a.max(0).astype(float).tolist())
  g['accessors'].append(v);return len(g['accessors'])-1
 def image(raw):
  g['images'].append({'bufferView':view(raw),'mimeType':'image/png'});g['textures'].append({'source':len(g['images'])-1,'sampler':0});return len(g['textures'])-1
 targets=[]
 accepted={'ochre-damp-render','jade-mineral','salmon-wash'}
 tones=[(181,127,80),(115,146,117),(180,116,99),(163,126,76),(104,137,123),(132,154,139),(171,138,89),(190,125,110),(148,113,77),(91,132,116)]
 for p in g['meshes'][0]['primitives']:
  ma=old['materials'][p['material']]; name=ma['name']
  if name not in accepted: continue
  a=p['attributes'];idx=read(old,raw,p['indices']).reshape(-1,3);P=read(old,raw,a['POSITION'])[idx];N=read(old,raw,a['NORMAL'])[idx]
  mask=(np.abs(np.abs(P[:,:,2])-5.73).max(1)<1e-5)&(np.abs(N[:,:,2]).min(1)>.999)&(np.sign(P[:,:,2])==np.sign(N[:,:,2])).all(1)
  assert mask.sum() in (4,8);rest=idx[~mask].ravel().copy();p['indices']=acc(rest,'SCALAR',old['accessors'][p['indices']]['componentType'],34963)
  for sign in (-1,1):
   for bay in range(5):
    l=-9.8+bay*3.92;r=l+3.92
    chosen=mask&(np.sign(P.mean(1)[:,2])==sign)&(P[:,:,0].min(1)>l)&(P[:,:,0].max(1)<r)
    if not chosen.any():continue
    assert chosen.sum()==2
    t=bay+(5 if sign>0 else 0);pos=P[chosen];norm=N[chosen];flat=pos.reshape(-1,3);lo=flat.min(0);hi=flat.max(0)
    uv=np.column_stack(((flat[:,0]-lo[0])/(hi[0]-lo[0]),(hi[1]-flat[:,1])/(hi[1]-lo[1]))).astype('<f4')
    if sign<0:uv[:,0]=1-uv[:,0]
    im,nm=design(70090+t,tones[t],t);ti=image(im);nti=image(nm);assert nti==ti+1
    mat=copy.deepcopy(ma);mat['name']=f'opaque-aged-workshop-rear-bay-{t+1:02d}';mat['pbrMetallicRoughness']['baseColorTexture']['index']=ti;mat['normalTexture']['index']=nti;mat['normalTexture']['scale']=.60
    g['materials'].append(mat);p1={'attributes':{'POSITION':acc(flat.astype('<f4'),'VEC3',5126,bounds=True),'NORMAL':acc(norm.reshape(-1,3).astype('<f4'),'VEC3',5126),'TEXCOORD_0':acc(uv,'VEC2',5126)},'indices':acc(np.arange(6,dtype='<u2'),'SCALAR',5123,34963),'material':len(g['materials'])-1,'mode':4};new.append(p1)
    targets.append(dict(localBay=t+1,originalMaterial=name,material=mat['name'],triangleKeys=[xyzkey(p,n)for p,n in zip(pos,norm)],localBoundsM=[lo.tolist(),hi.tolist()],generatedAlbedoSHA256=sha(im),generatedNormalSHA256=sha(nm)))
 assert len(targets)==10
 g['meshes'][0]['primitives'].extend(new);use=pack(g,buf);Path(candidate).write_bytes(use);Path(receipt).write_text(json.dumps(dict(scope='Original generic exact binary opaque rear facing material only. No gameplay or source fit.',originalSHA256=sha(b),candidateSHA256=sha(use),newDistinctDesignFamilies=0,optionalSameFamilyRevision=1,targetTriangles=20,independentOpaquePanelTexturePairs=10,targetAreaM2=sum((a['localBoundsM'][1][0]-a['localBoundsM'][0][0])*(a['localBoundsM'][1][1]-a['localBoundsM'][0][1])for a in targets),targets=targets),indent=2)+'\n')
if __name__=='__main__':main()
