from pathlib import Path
import json,struct,math,subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFont
root=Path('nd2-jan01-root/piers');temp=Path('/tmp/nd2-concrete-root/pier-models');temp.mkdir(exist_ok=True)
dt=np.dtype([('pos','<f4',(3,3)),('rgb','<f4',(3,)),('nrm','<f4',(3,)),('id','<i4'),('kind','<i4'),('tag','<i4')])
rec=json.load(open(root/'source-model-receipt.json'))
W,H=960,600;CW,CH=320,346
board=Image.new('RGB',(CW*4,CH*3+78),(17,27,36));d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24);s=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
d.text((15,12),'GOLDEN MASKS · 12 COMPLETE EXISTING CONCRETE PIER MODELS',font=font,fill=(232,241,248));d.text((15,44),'Source-fitted actual GLB geometry · isolated model renders, per-model framing · original near/collision untouched',font=s,fill=(175,195,208))
for i,m in enumerate(rec['models']):
 b=(root/m['model']).read_bytes();jl=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+jl]);raw=b[28+jl:]
 def acc(k):
  a=j['accessors'][k];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5125:'<u4',5126:'<f4'}[a['componentType']]);C={'SCALAR':1,'VEC3':3}[a['type']];return np.frombuffer(raw,dtype=dt,count=a['count']*C,offset=v.get('byteOffset',0)).reshape(-1,C)
 pos=acc(0);nrm=acc(1);ix=acc(2).reshape(-1,3);tri=pos[ix];lo=pos.min(0);hi=pos.max(0);c=(lo+hi)/2;r=max(hi-lo);eye=c+np.array([.65,.17,1.0])*r*2.0
 ar=np.zeros(len(ix),dtype=dt);ar['pos']=tri;ar['nrm']=nrm[ix[:,0]];ar['rgb']=np.array(j['materials'][0]['pbrMetallicRoughness']['baseColorFactor'][:3])*255;ar['id']=i;ar['kind']=16
 p=temp/f'model-{i:02d}';p.with_suffix('.bin').write_bytes(struct.pack('<7fI',*eye,*c,32,len(ar))+ar.tobytes());subprocess.run(['/tmp/nd2-concrete-root/pier-raster',str(p.with_suffix('.bin')),str(p)],check=True,stdout=subprocess.DEVNULL)
 a=np.fromfile(str(p)+'-stock.rgb',np.uint8).reshape(H,W,3);fg=np.fromfile(str(p)+'-depth.f32','<f4').reshape(H,W)>0
 if not fg.any():continue
 # isolate rendered geometry; no image manipulation of scene, plain studio backdrop.
 ys,xs=np.where(fg);y0,y1=max(0,ys.min()-20),min(H,ys.max()+20);x0,x1=max(0,xs.min()-20),min(W,xs.max()+20)
 a[~fg]=[29,44,54];im=Image.fromarray(a[y0:y1,x0:x1]);im.thumbnail((CW-20,CH-65));x=(i%4)*CW;y=(i//4)*CH+78;board.paste(im,(x+(CW-im.width)//2,y+3));d.text((x+13,y+CH-50),m['design'].replace('-',' ')[:39],font=s,fill=(232,241,248));d.text((x+13,y+CH-28),f'owner {m["sourcePiece"]} · {hi[1]-lo[1]:.1f}m high · {m["triangleCount"]} tris',font=s,fill=(175,195,208))
board.save(root/'review/model-families.jpg',quality=91)
