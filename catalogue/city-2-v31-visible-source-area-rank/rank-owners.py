import numpy as np,json,gzip,csv,sys
from collections import defaultdict
from pathlib import Path
from PIL import Image, ImageDraw,ImageFont
S=Path(sys.argv[1]);O=Path(sys.argv[2]);O.mkdir(exist_ok=True,parents=True);d=json.loads((S/'lens-manifest.json').read_text())
groups=defaultdict(lambda:defaultdict(int));grprows=defaultdict(set);grppieces=defaultdict(set);grptypes=defaultdict(set);records=[]
for s in d['result']:
 name=s['id'];file=name.replace('/','-');data=np.fromfile(S/(file+'.bin'),dtype=np.float32).reshape(s['H'],s['W'],13);own=json.load(gzip.open(S/(file+'-owners.json.gz')))
 ids=data[:,:,11].round().astype(int);kind=data[:,:,6].round().astype(int);distance=np.linalg.norm(data[:,:,:3]-np.asarray(s['eye']),axis=2)
 off=np.abs(data[:,:,4])<.2;valid=(kind>=0)&(ids>0)&(distance>=90)&off
 # Actual first-visible area, all stock source types, including structural paint,
 # no invented object. Exclude small pieces by actual broad face area >=30 m².
 eligible=np.zeros(len(own),bool);mapping=np.zeros(len(own),int);keymap={}; local=[]
 for i,row in enumerate(own):
  if i==0:continue
  cell,source,piece,group,t,owner,pas,tint,x,y,z,hx,hy,hz,inside,hull,near=row
  if inside or 4*hy*max(hx,hz)<30 or hy<1.5:continue
  # A catch-all or no group isn't one architectural building; keep each native
  # source row separately (stable owner if available) and never call a new block.
  if group and group!='0':key=f'group:{group}'
  elif piece is not None:key=f'piece:{piece}'
  else:key=f'cell:{cell}/row:{source}/owner:{owner}'
  eligible[i]=True
  if key not in keymap:keymap[key]=len(keymap)+1
  mapping[i]=keymap[key]
 valid &= eligible[ids]
 pixels,counts=np.unique(ids[valid],return_counts=True);inverse={v:k for k,v in keymap.items()}
 for i,count in zip(pixels,counts):
  row=own[i];cell,source,piece,group,t,owner,pas,tint,x,y,z,hx,hy,hz,inside,hull,near=row
  key=inverse[mapping[i]];groups[key][name]+=int(count)
  grprows[key].add((cell,source,piece,t,pas))
  if piece:grppieces[key].add(piece)
  grptypes[key].add((pas,t))
 records.append(dict(name=name,data=data,ids=ids,mapping=mapping,eligible=valid,inverse=inverse,groups=keymap,owners=own))
rank=sorted(groups,key=lambda k:(-sum(groups[k].values()),k))
out=[]
for k in rank:
 out.append(dict(key=k,totalPixels=sum(groups[k].values()),byLens=dict(groups[k]),rows=list(sorted(grprows[k],key=str)),pieces=list(sorted(grppieces[k])),types=list(sorted(grptypes[k],key=str))))
(O/'ranked-source-area.json').write_text(json.dumps({'source':d['nativeInfo'],'scope':'960x600 first-visible native stock geometry, original source cameras, non-horizontal, >=90m camera distance, >=30m² broad face and >=3m tall. Excludes land and small props, covers/district dynamic material unmodeled. Not live screen coverage. All owner keys from active piece after undress. No geometry/material changed.','lenses':d['result'],'sourceHashes':d['sourceHashes'],'ranked':out},indent=2)+'\n')
with (O/'top100-source-pixel-area.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['rank','key','sourcePixels','sourceRows','pieces','types','perLens'])
 for i,r in enumerate(out[:100],1):w.writerow([i,r['key'],r['totalPixels'],len(r['rows']),len(r['pieces']),json.dumps(r['types'],separators=(',',':')),json.dumps(r['byLens'],separators=(',',':'))])
for r in out[:20]: print(r['key'],r['totalPixels'],r['byLens'],r['types'],r['pieces'][:8])
# Highlight rank on exact source pixel mask, without adding any concept/geometry.
h,w=records[0]['data'].shape[:2];font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15);big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
colors=np.asarray([[255,169,50],[255,74,88],[62,185,224],[152,212,88],[197,133,245],[242,210,120],[86,210,189],[212,122,82],[91,115,242],[231,129,166]],np.uint8)
sheet=Image.new('RGB',(w,h*len(records)+64+40*len(records)),(20,27,36));dr=ImageDraw.Draw(sheet);dr.text((15,14),'Current city: high-impact distant fields by actual first-hit area',font=big,fill=(240,229,211))
for j,r in enumerate(records):
 a=r['data'];n=a[:,:,3:6];kind=a[:,:,6];base=(80+75*np.maximum(0,n@np.asarray([.6,.65,.35]))).astype(np.uint8);rgb=np.repeat(base[:,:,None],3,axis=2);rgb[kind<0]=[54,80,111]
 mp=r['mapping'][r['ids']];sel=r['eligible'];y0=64+j*(h+40)
 for i,k in enumerate(rank[:10]):
  e=(mp==r['groups'].get(k,-1))&sel
  if not e.any():continue
  rgb[e]=colors[i];yy,xx=np.where(e)
 sheet.paste(Image.fromarray(rgb),(0,y0+40));dr.text((15,y0+7),r['name']+' • actual source geometry, >=90m distance • ranked groups #1–10',font=font,fill=(244,231,198))
 for i,k in enumerate(rank[:10]):
  e=(mp==r['groups'].get(k,-1))&sel
  if not e.any():continue
  yy,xx=np.where(e);z=np.argmin((yy-np.median(yy))**2+(xx-np.median(xx))**2);at=(min(w-170,int(xx[z])),int(yy[z])+y0+40);dr.text(at,f'{i+1}: {k}',font=font,stroke_width=2,stroke_fill=(0,0,0),fill=tuple(colors[i]))
sheet.save(O/'first-visible-source-area.jpg',quality=88)
