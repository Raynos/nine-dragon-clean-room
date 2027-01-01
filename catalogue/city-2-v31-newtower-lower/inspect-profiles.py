"""Matched orthographic source/candidate local face review. Real fitted OBB face geometry;
same source-derived mask texels and lamp proxy. Software raster, not gameplay."""
from pathlib import Path
import sys,json,gzip,numpy as np
from PIL import Image,ImageDraw,ImageFont
P=Path(sys.argv[1]);W=Path(sys.argv[2]);rows=json.load(gzip.open(P/'placements.json.gz'));reps=json.load(open(P/'representatives.json'))
title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',31);label=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);body=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
def render(rec,arm):
 C=np.array(rec['corners']);N=np.array(rec['normal']);A=C[1]-C[0];B=C[3]-C[0];L=np.linalg.norm(A);H=np.linalg.norm(B);A/=L;B/=H
 if arm=='stock':
  V=C;F=np.array([[0,1,2],[0,2,3]]);U=np.array([[0,0],[1,0],[1,1],[0,1]])
  if np.dot(np.cross(V[1]-V[0],V[2]-V[0]),N)<0:F=F[:,::-1]
 else:V=np.array(rec['vertices']);F=np.array(rec['triangles']);U=np.array(rec['uv'])
 # Put source local face in a right-handed frame, x along source paint coord; z is outward.
 Q=V-C[0];Q=np.column_stack([Q@A-L*.5, -(Q@B)+H*.5,Q@N])
 eye=np.array([.43,.20,.88]);eye/=np.linalg.norm(eye);right=np.cross(np.array([0,1,0]),eye);right/=np.linalg.norm(right);up=np.cross(eye,right)
 WW,HH=390,390;scale=min((WW-40)/max(L*.94,1),(HH-40)/H)
 # Same projection unchanged by new mesh extents; common light and background.
 xp=WW/2+Q@right*scale;yp=HH/2-Q@up*scale;zp=Q@eye
 dep=np.full((HH,WW),-100.,np.float32)
 bg=np.ones((HH,WW,3),np.float32)*np.array([.021,.029,.044]);rgb=bg.copy()
 D=np.load(W/f"face-{rec['id']:03}.npz");T=D[arm];lamp=D['lamp'];NY,NX=T.shape[:2];sun=np.array([-.7,.55,.45]);sun/=np.linalg.norm(sun)
 for f in F:
  a,b,c=f;xs=xp[f];ys=yp[f]
  x0=max(0,int(np.floor(xs.min())));x1=min(WW,int(np.ceil(xs.max()))+1);y0=max(0,int(np.floor(ys.min())));y1=min(HH,int(np.ceil(ys.max()))+1)
  if x0>=x1 or y0>=y1:continue
  yy,xx=np.mgrid[y0:y1,x0:x1];xx=xx+.5;yy=yy+.5
  den=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
  if abs(den)<1e-8:continue
  wa=((ys[1]-ys[2])*(xx-xs[2])+(xs[2]-xs[1])*(yy-ys[2]))/den;wb=((ys[2]-ys[0])*(xx-xs[2])+(xs[0]-xs[2])*(yy-ys[2]))/den;wc=1-wa-wb
  z=wa*zp[a]+wb*zp[b]+wc*zp[c];db=dep[y0:y1,x0:x1];mask=(wa>=-1e-7)&(wb>=-1e-7)&(wc>=-1e-7)&(z>db)
  if not mask.any():continue
  u=wa[mask]*U[a,0]+wb[mask]*U[b,0]+wc[mask]*U[c,0];v=wa[mask]*U[a,1]+wb[mask]*U[b,1]+wc[mask]*U[c,1];ix=np.clip((u*NX).astype(int),0,NX-1);iy=np.clip((v*NY).astype(int),0,NY-1)
  n=np.cross(Q[b]-Q[a],Q[c]-Q[a]);n/=np.linalg.norm(n);n*=1 if n[2]>=0 else -1
  sh=.40+.82*max(0,np.dot(n,sun));shade=T[iy,ix]*sh+lamp[iy,ix]*.75
  db[mask]=z[mask];rgb[y0:y1,x0:x1][mask]=shade
 return Image.fromarray(np.rint(np.clip(rgb,0,1)**(1/2.2)*255).astype(np.uint8),'RGB')
canvas=Image.new('RGB',(1680,1440),'#111a28');d=ImageDraw.Draw(canvas)
d.text((22,18),'NEW TOWER / FIVE LOWER RING ARCHITECTURAL PROFILES',font=title,fill='#f1dfb4')
d.text((24,62),'Matched native source face vs candidate relief · same real dimensions & aperture guards · model QA, NOT gameplay',font=label,fill='#c6d4df')
for i,r in enumerate(reps):
 a=next(q for q in rows if q['source']==r['source'] and q['design']==r['design']);x=20+(i%2)*831;y=110+(i//2)*428
 d.text((x,y),r['design'].replace('-',' ').upper()+f"  /  owner {r['source']['piece']}",font=label,fill='#e6d3a8')
 for j,arm in enumerate(['stock','trial']):
  canvas.paste(render(a,arm),(x+395*j,y+29));d.text((x+395*j+12,y+41),['STOCK','INWARD RELIEF'][j],font=body,fill='#dae5f1')
 d.text((x+10,y+397),f"{len(a['pockets'])} safe pockets · depth {a['maxInwardDepth']:.2f}m · {r['triangles']} indexed triangles",font=body,fill='#e5d8bd')
fit=json.load(open(P/'fit-receipt.json'));stats=[f"{fit['uniqueSourcePieces']} exact lower ring blocks",f"{sum(x['changedFaces'] for x in fit['designs'].values())} fitted relief faces",f"{sum(x['pockets'] for x in fit['designs'].values())} disjoint guarded pockets",f"{fit['matchedOuterClosedAddresses']:,} exact outward closed view addresses", "Original per-address window lighting preserved."]
for i,s in enumerate(stats):d.text((862,1005+i*53),s,font=title if i<3 else label,fill='#e8d7ab')
d.text((24,1411),'Source-native geometry, no game collision or installed renderer change. CPU inspection texture/light proxy.',font=body,fill='#b2c7d9')
canvas.save(P/'02-newtower-lower-profiles.jpg',quality=93,optimize=True)
