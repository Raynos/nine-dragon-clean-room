from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,pathlib
p=pathlib.Path(__file__).parent
files=['stock-native-shader.png','stock-repeat-native-shader.png','candidate-native-shader.png']
a,b,c=[np.array(Image.open(p/x).convert('RGB')) for x in files]
assert a.shape==b.shape==c.shape and np.array_equal(a,b)
diff=np.abs(a.astype(int)-c.astype(int));mask=np.any(diff,axis=-1);yx=np.argwhere(mask);lo=yx.min(0);hi=yx.max(0)
receipt={'width':a.shape[1],'height':a.shape[0],'stockRepeatRGBDiffPixels':int(np.any(a!=b,axis=-1).sum()),'candidateAnyRGBDiffPixels':int(mask.sum()),'candidateRGB8DiffPixels':int((diff.max(-1)>=8).sum()),'diffBoundingRectXYXY':[int(lo[1]),int(lo[0]),int(hi[1]+1),int(hi[0]+1)],'scope':'Actual native source shader core and software WebGPU real browser pixels; same 4 existing native cells, same simplified lighting/camera, no full game district/art layers. Pixel bounding rect not independently rasterized owner mask.'}
(p/'pixel-validation.json').write_text(json.dumps(receipt,indent=2)+'\n')
W,H=1480,1010;I=Image.new('RGB',(W,H),'#111921');D=ImageDraw.Draw(I)
def font(sz,bold=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf',sz)
D.text((26,18),'NINE DRAGON CITY 2  •  ACTUAL SOURCE CITY SHADER',font=font(32,True),fill='#f4e8d6')
D.text((26,62),'Pinned 31efbef  |  SwiftShader WebGPU  |  4 exact stock native FAR cells, same source eye re-aimed',font=font(20),fill='#b7d3dd')
D.text((26,94),'Actual cityWalls material core + simplified lighting; omitted unrelated city and gameplay. NOT a game screenshot.',font=font(20),fill='#edca93')
for k,arr in enumerate([a,c]):
 x=26+k*732;D.text((x,137),['01  STOCK NATIVE MESH','02  PACKED NATIVE METAL CANDIDATE'][k],font=font(23,True),fill='#f1f1ec')
 im=Image.fromarray(arr);I.paste(im.resize((700,438),Image.Resampling.NEAREST),(x,178))
 # crop on actual capture pixels; no artistic alteration or sharpening.
 box=(int(lo[1])-15,int(lo[0])-15,int(hi[1])+16,int(hi[0])+16);crop=im.crop(box);crop.thumbnail((700,250),Image.Resampling.NEAREST);crop=crop.resize((700,int(crop.height*700/crop.width)),Image.Resampling.NEAREST)
 I.paste(crop,(x,655));D.text((x,622),'Matched bridge detail • enlarged actual rendering',font=font(19),fill='#b7d3dd')
D.text((26,950),f"Stock repeat: 0 changed pixels  •  Candidate: {receipt['candidateAnyRGBDiffPixels']:,} RGB changed, {receipt['candidateRGB8DiffPixels']:,} ≥8/255",font=font(20,True),fill='#f0e7d7')
D.text((26,980),'Not integrated into the live game; actual shader subset software rendering, not hardware performance.',font=font(17),fill='#edca93')
I.save(p/'actual-city-shader-bridge-matched.jpg',quality=94)
print(receipt)
