"""Independent conservative on-screen existing owner containment, from actual native packed stock + candidate geometry.
Not a full first-hit test: hidden geometry enlarges possible support. MSAA/filter edges allow two pixels."""
import pathlib,sys,gzip,json,base64,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import binary_dilation
P=pathlib.Path(sys.argv[1]);W,H=960,600
d=json.load(gzip.open(P/'whole-preview-data.json.gz'));s=json.load(gzip.open(P/'housing-gpu-selected.json.gz'))
decode=lambda x,dt:np.frombuffer(base64.b64decode(x),dt)
tris=[];owners=[]
for row in s['cells']:
 old=row['stock'];new=row['replacement'];at=np.array(row['at'],dtype='<f4');p=np.array(old['pos'],dtype='<f4').reshape(-1,3)+at;i=np.array(old['idx'],dtype=np.int64).reshape(-1,3)
 q=decode(new['pos'],'<f4').reshape(-1,3)+at;j=decode(new['idx'],'<u4').reshape(-1,3)
 tris.extend(p[i]); tris.extend(q[j]);owners.append(str(row['piece']))
tris=np.asarray(tris,dtype=float)
def clip(poly,plane,near=True):
 out=[]
 for a,b in zip(poly,np.roll(poly,-1,axis=0)):
  x=(a[2]>=plane) if near else (a[2]<=plane);y=(b[2]>=plane) if near else (b[2]<=plane)
  if x:out.append(a)
  if x!=y:out.append(a+(b-a)*((plane-a[2])/(b[2]-a[2])))
 return np.array(out)
rows=[]
for k,c in enumerate(d['cameras']):
 a=P/f'{k}-phase-stock.png';b=P/f'{k}-phase-candidate.png'
 if not a.exists() or not b.exists():continue
 eye=np.array(c['eye'],float);look=np.array(c['target'],float);f=look-eye;f/=np.linalg.norm(f)
 rt=np.cross(f,c.get("up",[0.,1.,0]));rt/=np.linalg.norm(rt);up=np.cross(rt,f)
 cs=(tris-eye)@np.column_stack((rt,up,f));focus=H*.5/np.tan(np.radians(c['fov']/2))
 img=Image.new('1',(W,H));draw=ImageDraw.Draw(img);count=0
 for v in cs:
  near=c.get("near",.1)
  if v[:,2].max()<near or v[:,2].min()>2400:continue
  if v[:,2].min()<near:v=clip(v,near)
  if len(v)<3:continue
  if v[:,2].max()>2400:v=clip(v,2400,False)
  if len(v)<3:continue
  xy=v[:,:2]/v[:,2,None]*focus;xy[:,0]+=W/2;xy[:,1]=H/2-xy[:,1]
  if (xy[:,0].max()<-2 or xy[:,0].min()>W+2 or xy[:,1].max()<-2 or xy[:,1].min()>H+2):continue
  draw.polygon([tuple(p) for p in np.clip(np.round(xy),-1e6,1e6)],fill=1);count+=1
 m=np.array(img,dtype=bool);support=binary_dilation(m,iterations=2)
 stock=np.asarray(Image.open(a).convert('RGB')).astype('i2');cand=np.asarray(Image.open(b).convert('RGB')).astype('i2');delta=np.abs(stock-cand).max(2);out=delta[~support]
 case={'lens':k,'camera':c['scope'],'admittedExactPhysicalOwners':len(owners),'stockAndCandidateNativeTriangles':len(tris),'projectedTriangles':count,'possibleOwnerScreenUnion':int(m.sum()),'dilatedPossibleOwnerScreenUnion':int(support.sum()),'candidateVsStockSignificantChangedPixels':int((delta>=8).sum()),'significantChangedOutsideOwnerScreenUnion':int((out>=8).sum()),'allChangedOutsideOwnerScreenUnion':int((out>0).sum()),'maxOutsideChannelDelta':int(out.max(initial=0))}
 rows.append(case)
(P/'owner-screen-mask-receipt.json').write_text(json.dumps({'scope':'Independent conservative actual source owner projection mask for original and replacement native stock/world Float32 triangles with exact authored or same-eye reaim lens and 2-pixel dilation. Hidden triangles enlarge support; not full first-hit or window pixel guarantee. Candidate-vs-stock spatial containment; source phase and exact apertures are independently validated.', 'rows':rows},indent=2)+'\n')
print(json.dumps(rows,indent=2))
