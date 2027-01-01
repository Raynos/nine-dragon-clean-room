import json,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=Path(__file__).parent
r=json.load(open(p/'shader-capture-receipt.json'));assert r['status']=='rendered',r.get('error')
labels=['stock-a','stock-b','noop-a','noop-b','candidate-a','candidate-b','audit-a','audit-b','restored-a']
a={k:np.array(Image.open(p/(k+'.png')).convert('RGB')) for k in labels}
assert all(v.shape==(800,1280,3) for v in a.values())
p0=a['stock-a']
def delta(u,v):return np.max(np.abs(u.astype(np.int16)-v.astype(np.int16)),axis=-1)
checks={}
for k in ['stock-b','noop-a','noop-b','restored-a']:
 d=delta(a[k],p0);checks[k]={'changed':int((d>0).sum()),'max':int(d.max()),'linearExact':r[k]['linear']['sha256']==r['stock-a']['linear']['sha256']}
for name,x,y in [('candidateRepeat','candidate-a','candidate-b'),('auditRepeat','audit-a','audit-b')]:
 d=delta(a[x],a[y]);checks[name]={'changed':int((d>0).sum()),'max':int(d.max()),'linearExact':r[x]['linear']['sha256']==r[y]['linear']['sha256']}
ar=a['audit-a'].astype(np.int16);green=(ar[:,:,1]>ar[:,:,0]+50)&(ar[:,:,1]>ar[:,:,2]+50)&(ar[:,:,1]>150)
red=(ar[:,:,0]>ar[:,:,1]+50)&(ar[:,:,0]>ar[:,:,2]+50)&(ar[:,:,0]>150)
d=delta(a['candidate-a'],p0);drift={'changed':int((d>0).sum()),'significant':int((d>=8).sum()),'peak':int(d.max()),'admittedGreen':int(green.sum()),'taggedProtectedRed':int(red.sum()),'offGreen':int(((d>0)&~green).sum()),'offGreenSignificant':int(((d>=8)&~green).sum()),'protectedRed':int(((d>0)&red).sum())}
print(checks,drift,flush=True)
strict=all(x['changed']==0 and x['linearExact'] for x in checks.values()) and drift['offGreen']==0 and drift['protectedRed']==0 and drift['changed']>0
proof={'status':'PASS strict native shader proof' if strict else 'HOLD strict guard/no-op/repeat failure','checks':checks,'drift':drift,'source_pin':r['state']['pin'],'gpuInitial':r['state']['gpuInitial'],'atlas':r['state']['atlas'],'scope':r['state']['scope']}
(p/'strict-native-proof.json').write_text(json.dumps(proof,indent=2))

f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';fb='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';font=ImageFont.truetype(f,25);large=ImageFont.truetype(fb,38);small=ImageFont.truetype(f,20)
out=Image.new('RGB',(2112,1270),(15,23,33));D=ImageDraw.Draw(out)
D.text((25,18),'ORIGINAL GOLDEN CARP TOWER / FAR OPAQUE WARD · '+('PASS' if strict else 'HOLD'),font=large,fill=(233,220,187));D.text((25,64),'Actual code80 native WebGPU cityWalls · same current authored camera · geometry and aperture guard unchanged',font=small,fill=(211,229,241));D.text((25,94),'Simplified native subset lighting, not live gameplay. Stock / candidate exact native source, no new skyline or towers.',font=small,fill=(215,176,116))
S=(d>=8).cumsum(0).cumsum(1);S=np.pad(S,((1,0),(1,0)));cw,ch=320,260;z=S[ch:,cw:]-S[:-ch,cw:]-S[ch:,:-cw]+S[:-ch,:-cw];t,l=np.unravel_index(np.argmax(z),z.shape);rr=l+cw;bb=t+ch
for i,k in enumerate(['stock-a','candidate-a']):
 x=22+i*1056;D.text((x,128),('01 ORIGINAL SOURCE','02 JADE / OCHRE TRANSFER BELTS')[i],font=font,fill=(226,235,237))
 im=Image.fromarray(a[k]);out.paste(im.resize((1020,637),Image.Resampling.LANCZOS),(x,160));D.rectangle((x+l*1020/1280,160+t*637/800,x+rr*1020/1280,160+bb*637/800),outline=(220,182,90),width=2)
 D.text((x,817),'MATCHED SOURCE PIXEL CROP · no re-aim',font=small,fill=(220,231,235));out.paste(im.crop((l,t,rr,bb)).resize((480,390),Image.Resampling.NEAREST),(x,855))
D.text((1570,865),f"{drift['significant']:,} pixels Δ ≥ 8",font=font,fill=(218,231,235));D.text((1570,900),f"{drift['offGreen']} off-admission pixels",font=font,fill=(218,231,235));D.text((1570,935),f"{drift['protectedRed']} protected pixels moved",font=font,fill=(218,231,235));D.text((1570,970),('Exact readbacks + repeat / restore' if strict else 'Do not integrate: guard / repeat drift'),font=small,fill=((102,220,164) if strict else (243,148,106)));out.save(p/'golden-carp-actual-native-webgpu.jpg',quality=92,optimize=True)
