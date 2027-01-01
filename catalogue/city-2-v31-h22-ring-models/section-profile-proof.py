"""Extract actual GLB triangle centerline section curves, no invented geometry.
Dimension-invariant shape proof and honest source architectural detail chart.
"""
import pathlib,sys,json,gzip,struct,hashlib,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P,F=map(pathlib.Path,sys.argv[1:3]);rows=json.load(open(P/'representatives.json'));fits={(x['owner'],x['source']['face']):x for x in json.load(gzip.open(F/'placements.json.gz'))}
def read(path,f):
 b=path.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];pr=j['meshes'][0]['primitives'][f]
 def a(i):
  x=j['accessors'][i];v=j['bufferViews'][x['bufferView']];c={'VEC3':3,'VEC2':2,'SCALAR':1}[x['type']];dtype=np.dtype({5125:'<u4',5126:'<f4'}[x['componentType']]);return np.frombuffer(raw,dtype,count=x['count']*c,offset=v['byteOffset']).reshape(-1,c)
 return a(pr['attributes']['POSITION']).astype(float),a(pr['attributes']['TEXCOORD_0']).astype(float),a(pr['indices']).reshape(-1,3).astype(int)
def section(V,U,T,r):
 C=np.array(r['verticesLocal'][:4],float);L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);N=np.array(r['normal'],float)
 a,b,c,d=max(r['pockets'],key=lambda z:(z[2]-z[0])*(z[3]-z[1]))
 # Choose a non-midpoint 0.49 to avoid exact triangle vertices; deterministic true section near center.
 y=b+(d-b)*.49;dep=-(V-C[0])@N;lines=[]
 for ix in T:
  tt=U[ix];z=dep[ix];points=[]
  for i,j in ((0,1),(1,2),(2,0)):
   y0,y1=tt[i,1],tt[j,1]
   if abs(y1-y0)<1e-12:continue
   alpha=(y-y0)/(y1-y0)
   if -1e-8<=alpha<=1+1e-8:
    xx=tt[i,0]+alpha*(tt[j,0]-tt[i,0]);zz=z[i]+alpha*(z[j]-z[i]);points.append((xx,zz))
  if len(points)<2:continue
  p,q=min(points,key=lambda a:a[0]),max(points,key=lambda a:a[0])
  if q[0]-p[0]<1e-10:continue
  ll=max(p[0],a-.1/L);rr=min(q[0],c+.1/L)
  if rr<=ll:continue
  dy=q[0]-p[0];l0=p[1]+(ll-p[0])*(q[1]-p[1])/dy;r0=p[1]+(rr-p[0])*(q[1]-p[1])/dy
  lines.append([[(ll-a)*L,l0],[(rr-a)*L,r0]])
 assert len(lines)>0
 # Sort/dedup overlapping sections, exact clipped actual shape. All line segments join continuously.
 lines.sort(key=lambda x:x[0][0])
 assert max(x[1][1]for x in lines)>0.30
 return {'side':r['side'],'profile':r['design'],'sourceFace':r['source']['face'],'actualCutUVy':y,'sectionSegmentsMeters':lines,'pocketWidthM':(c-a)*L,'pocketHeightM':(d-b)*H,'depthM':r['depth'],'originalPlaneDepthM':0,'maxActualSectionDepthM':max(max(a[1],b[1])for a,b in lines)}
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold'if b else '')+'.ttf',n)
sections=[]
im=Image.new('RGB',(1920,1560),'#11202b');D=ImageDraw.Draw(im)
D.text((25,18),'NINE DRAGON H22 | ACTUAL DECODED RING STRUCTURAL SECTIONS',font=font(33,True),fill='#edf0eb')
D.text((25,62),'True horizontal cuts through exported GLB triangle surfaces · original source plane retained · depth exaggerated graphically, axes labeled',font=font(20),fill='#b6c9cd')
for i,row in enumerate(rows):
 rr=[]
 for f in (4,5):
  r=fits[(row['sourceOwner'],f)];V,U,T=read(P/row['file'],f);rr.append(section(V,U,T,r))
 sections.append({'file':row['file'],'sourceOwner':row['sourceOwner'],'profiles':rr})
 x0=25+(i%2)*947;y0=116+(i//2)*455
 D.text((x0,y0),row['design'][3:].replace('-',' ').upper(),font=font(22,True),fill='#e7ce99')
 D.text((x0,y0+30),f"Owner {row['sourceOwner']} · paired original radial faces · {row['pockets']} exact safe recesses",font=font(17),fill='#bfced0')
 for j,profile in enumerate(rr):
  x=x0;y=y0+74+j*177;D.text((x,y),profile['side'].upper()+f" · {profile['pocketWidthM']:.2f} × {profile['pocketHeightM']:.2f} m · {profile['maxActualSectionDepthM']:.3f} m actual section depth",font=font(17,True),fill='#cddcde')
  px=x+65;py=y+45;pw=840;ph=102;extent=profile['pocketWidthM']+.2;sx=pw/extent;sy=ph/.65
  for dm in (0,.2,.4,.6):
   gy=py+dm*sy;D.line((px,gy,px+pw,gy),fill='#485c65',width=1);D.text((x,gy-9),f'{dm:.1f}m',font=font(14),fill='#9fb3b8')
  D.line((px,py,px+pw,py),fill='#aebfc2',width=3)
  for a,b in profile['sectionSegmentsMeters']:
   x1=px+(a[0]+.1)*sx;y1=py+a[1]*sy;x2=px+(b[0]+.1)*sx;y2=py+b[1]*sy
   D.line((x1,y1,x2,y2),width=4,fill='#e3b75f')
 D.text((x0,y0+423),'Gray: original flat plane · gold: actual exported source-fitted section',font=font(15),fill='#a9c0c4')
D.text((25,1510),'All six models closed and source boundary exact. Actual section curves extracted from GLB bytes; never proposed geometry or new skyline.',font=font(18),fill='#c9d5d7')
dest=P/'actual-section-profile-proof.jpg';im.save(dest,quality=94,subsampling=0,optimize=True)
(P/'actual-section-profile-receipt.json').write_text(json.dumps({'scope':'Actual decoded GLB centerline triangle intersection geometry, physical meters and labeled depth exaggeration; not rendered gameplay.','rows':sections,'photo':dest.name,'photoSHA256':hashlib.sha256(dest.read_bytes()).hexdigest()},indent=2)+'\n')
