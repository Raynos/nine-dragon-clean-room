"""Matched native model close-detail CPU raster using actual complete GLB bytes, same orthographic view and fixed lights."""
import sys,pathlib,json,gzip,hashlib,numpy as np
from PIL import Image,ImageDraw,ImageFont
P,W=map(pathlib.Path,sys.argv[1:3]);src=(P/'render-glb-cpu-review.py').read_text()
# Import only the original independently verified GLB parser and deterministic pixel raster code.
src=src[src.index('import json'):src.index('receipt=[]')]
src=src.replace('wh=(720,405)):', 'wh=(1000,800),center=np.zeros(3)):').replace('v=v@axes','v=(v-center)@axes')
exec(src)
rr=[r for r in reps if r['design'][:2] in ('01','02','04','06','10','12')]
font='/usr/share/fonts/truetype/dejavu/DejaVuSans';big=ImageFont.truetype(font+'-Bold.ttf',39);mid=ImageFont.truetype(font+'-Bold.ttf',27);small=ImageFont.truetype(font+'.ttf',20)
receipt=[]
for r in rr:
 f=fit[r['faceId']];normal=np.asarray(f['normal']);tangent=unit(np.cross([0,1,0],normal));direction=unit(normal+tangent*.21+np.array([0,.11,0]));C=np.asarray(f['corners']);L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);pk=max(f['pockets'],key=lambda q:(q[2]-q[0])*(q[3]-q[1]));a,b,c,d=pk
 center=C[0]+(C[1]-C[0])*(a+c)/2+(C[3]-C[0])*(b+d)/2-np.array(r['source']['center'])
 extent=[max((c-a)*L+2.5,min(L,8.0)),max((d-b)*H+2.5,min(H,6.4))]
 A,n0=render(W/('stock-'+r['file']),direction,extent,(1000,800),center=center);B,n1=render(P/r['file'],direction,extent,(1000,800),center=center)
 ar=np.array(A);br=np.array(B);dif=np.any(np.abs(ar.astype(np.int16)-br.astype(np.int16))>=8,2);assert n0>1000 and n1>1000
 Cb=Image.new('RGB',(2060,1000),(16,23,34));D=ImageDraw.Draw(Cb);title=r['design'][3:].replace('-',' ').upper()
 D.text((25,18),title,font=big,fill=(243,216,164));D.text((25,68),f"Existing source {r['source']['piece']} • exact matched original and complete fitted GLBs • local close detail, {extent[0]:.1f} × {extent[1]:.1f} m",font=small,fill=(213,225,230));D.text((25,104),'CURRENT STOCK MODEL',font=mid,fill=(220,229,233));D.text((1040,104),'PROPOSED SOURCE-FITTED MODEL',font=mid,fill=(241,212,149));Cb.paste(A,(25,139));Cb.paste(B,(1040,139));D.text((25,958),f'CPU geometry + embedded stock-color proxy • NOT GAMEPLAY • {int(dif.sum()):,} RGB samples changed ≥8/255',font=small,fill=(244,207,145))
 # Put caption on its own bottom strip rather than obscure model pixels.
 out=P/('05-detail-'+r['design']+'.jpg');Cb.save(out,quality=95,optimize=True);
 receipt.append({'file':out.name,'model':r['file'],'stockSHA256':hashlib.sha256((W/('stock-'+r['file'])).read_bytes()).hexdigest(),'candidateSHA256':r['sha256'],'sourcePiece':r['source']['piece'],'faceId':f['id'],'orthographicSourceNormalDirection':direction.tolist(),'centerRelativeToSourceOwnerM':center.tolist(),'extentM':extent,'visibleStockPixels':n0,'visibleCandidatePixels':n1,'changedRGBPixelsGE8':int(dif.sum()),'scope':'Actual complete GLB pixel raster, same zoomed source-local camera and stock proxy lights. Crop selected from largest retained opaque pocket; no generated illustration.'})
(P/'model-pocket-detail-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
