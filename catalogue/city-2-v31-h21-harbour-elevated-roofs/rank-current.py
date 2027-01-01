"""Exact current static native source face transform + radial painter CPU coverage approximation.
Compare selected/part masks to actual H20 WebGPU diagnostic masks; no gameplay/actual GPU ownership claim.
Omit dynamics and terminal parts with nontrivial hoist; report approximate material ownership only.
"""
import gzip,json,sys,subprocess,os,pathlib,csv,collections,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
p,H,W,exe=pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]),pathlib.Path(sys.argv[3]),sys.argv[4]
tiers=json.load(gzip.open(H/'current-native-stock-register.json.gz'));cfg=json.load(open(H/'source-selection-receipt.json'));WIDTH,HEIGHT=960,600
def bottom(r):return r['center'][1]-r['size'][1]*.5
def cat(r,selected):
 if r['index'] in selected:return 'H20_graded'
 if r['part']==-.25:return 'held_retail_podium'
 if r['pier']<-1:return 'held_seawall'
 if r['velocity']!=0 or r['part']>0 or r['part']<-1.5:return 'held_terminal_ferry'
 if abs(r['part']+.75)<.025:return 'ungraded_hip_crown'
 if r['part']==-1 and bottom(r)>=.5:
  return 'ungraded_raised_tower_mass' if min(r['size'][0],r['size'][2])>=10 and r['size'][1]>=10 else 'held_small_aerial'
 if r['part']==0 and bottom(r)>=.5:return 'ungraded_plant_room'
 if r['part'] in (0,-1) and bottom(r)<.01 and r['size'][1]<10:return 'ungraded_low_shed'
 return 'held_other'
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(n,b=False):return ImageFont.truetype(B if b else F,n)
summary={};ranked=[]
for tier,t in zip(['desktop','phone'],tiers):
 rows=t['rows'];sel=set(cfg[tier]['selectedIndices']);cats=[cat(r,sel)for r in rows]
 # Static current source city parts have exact source vertex deformation at tide=0.
 # Include stable terminal parts >= -8.5 for geometric occlusion, omit actual hoists and dynamic ferries.
 subset=[r for r in rows if r['velocity']==0 and r['part']<=0 and r['part']>=-8.5]
 base=np.asarray(t['basePositions']).reshape(24,3);bn=np.asarray(t['baseNormals'],float).reshape(24,3);I=np.asarray(t['indices'],dtype=np.uint32);assert len(I)==18
 topfaces=[i for i in range(6) if np.all(bn[i*4:(i+1)*4,1]>.5)];assert topfaces==[2]
 results=[]
 for lens in ['above','south','cross']:
  shot=next(q for q in cfg[tier]['cameras'] if q['id']==lens);eye=np.asarray(shot['eye']);P=[];N=[];idx=[];owners=[]
  for r in subset:
   c,s=r['turn'];hip=.39 if abs(r['part']+.75)<.025 else 0;size=np.asarray(r['size']);loc=base*size
   loc[:,[0,2]]*= (1-(base[:,1]+.5)*hip*2)[:,None]
   zEye=np.dot(eye[[0,2]]-np.asarray(r['center'])[[0,2]],[-s,c]);sign=1-2*(zEye>=0)*np.abs(bn[:,2])
   xEye=np.dot(eye[[0,2]]-np.asarray(r['center'])[[0,2]],[c,s]);flank=1-2*abs(float(xEye>=0)-r['returnSide'])*np.abs(bn[:,0]);flip=sign*flank
   loc[:,0]*=flip;loc[:,2]*=flip
   xx=loc[:,0]*c-loc[:,2]*s;zz=loc[:,0]*s+loc[:,2]*c;xyz=np.column_stack([xx,loc[:,1],zz])+r['center']
   norm=bn.copy();norm[:,0]*=flip;norm[:,2]*=flip;norm[:,1]+=np.abs(bn[:,[0,2]])@size[[0,2]]*hip/max(.01,size[1]);norm/=np.linalg.norm(norm,axis=1)[:,None];norm=np.column_stack([norm[:,0]*c-norm[:,2]*s,norm[:,1],norm[:,0]*s+norm[:,2]*c])
   P.append(xyz);N.append(np.column_stack([np.round(norm*127),np.ones(24)]).astype('i1'))
   J=I if r['returnSide']==0 else np.asarray([v for v in I if abs(bn[v,0])>.5],dtype=np.uint32)
   idx.append(J+(len(P)-1)*24);owners.append(r['index']+1)
  P=np.asarray(P,dtype='<f4').reshape(-1,3);N=np.asarray(N,dtype='i1').reshape(-1,4);idx=np.concatenate(idx).astype('<u4');owners=np.asarray(owners,dtype='<u4')
  inp=W/'bank-input.bin';out=W/'bank-output.bin'
  with inp.open('wb')as h:
   for a in [np.asarray([len(P),len(idx),0,len(owners)],dtype='<u4'),P,N,np.zeros_like(P,dtype='u1'),idx,owners]:h.write(a.tobytes())
  env=dict(os.environ,PAINTER='1');ss=subprocess.run([exe,str(inp),str(out),str(WIDTH),str(HEIGHT),*map(str,shot['eye']),*map(str,shot['target']),str(shot['fov'])],check=True,capture_output=True,env=env)
  pix=np.fromfile(out,dtype=np.float32).reshape(HEIGHT,WIDTH,13);ids=pix[:,:,11].round().astype('int32');face=pix[:,:,12].round().astype('uint8');visible=ids>0
  # Actual source GPU masks from H20 current source, exact same source camera.
  rawLens='cross-day' if lens=='cross' else lens
  actual=np.asarray(Image.open(H/tier/(rawLens+'-mask.png')).convert('RGB')).max(2)>128
  rmask=np.asarray(Image.open(H/tier/(rawLens+'-roof-mask.png')).convert('RGB')).max(2)>128
  graded=np.isin(ids,[i+1 for i in sel]);roofs=face==2
  def parity(a,b):return {'cpuPixels':int(a.sum()),'actualGPUPixels':int(b.sum()),'intersection':int((a&b).sum()),'union':int((a|b).sum()),'IoU':round(float((a&b).sum()/max(1,(a|b).sum())),6)}
  cc=collections.Counter(ids[visible]);by=collections.defaultdict(lambda:{'pixels':0,'visibleParts':0,'roofPixels':0,'wallPixels':0})
  for own,n in cc.items():
   r=rows[own-1];c=cats[own-1];m=ids==own;rp=int((m&roofs).sum());by[c]['pixels']+=int(n);by[c]['visibleParts']+=1;by[c]['roofPixels']+=rp;by[c]['wallPixels']+=int(n)-rp
   yy,xx=np.where(m);ranked.append({'tier':tier,'lens':lens,'sourceIndex':own-1,'class':c,'pixels':int(n),'roofPixels':rp,'wallPixels':int(n)-rp,'screenWidth':int(xx.max()-xx.min()+1),'screenHeight':int(yy.max()-yy.min()+1),'center':json.dumps(r['center']),'size':json.dumps(r['size']),'seed':r['seed'],'part':r['part'],'returnSide':r['returnSide'],'pier':r['pier']})
  rr={'lens':lens,'originalRows':len(rows),'includedStaticApproximationRows':len(subset),'allApproxBankPixels':int(visible.sum()),'visibleApproxParts':len(cc),'selectedMaskParity':parity(graded,actual),'selectedRoofMaskParity':parity(graded&roofs,rmask),'byClass':dict(by),'raster':ss.stdout.decode().strip()}
  if lens=='cross':
   PM=np.asarray(Image.open(H/tier/'cross-day-podium-mask.png').convert('RGB')).max(2)>128;FM=np.asarray(Image.open(H/tier/'cross-day-upper-flats-mask.png').convert('RGB')).max(2)>128
   rr['podiumMaskParity']=parity(np.isin(ids,[r['index']+1 for r in rows if r['part']==-.25]),PM);rr['upperFlatsMaskParity']=parity(np.isin(ids,[r['index']+1 for r in rows if r['part']==-.625]),FM)
  results.append(rr);np.savez_compressed(p/f'{tier}-{lens}-cpu-owner-map.npz',ids=ids,face=face)
  # Actual current source stock with approximate diagnostic RGB class overlay.
  stock=np.asarray(Image.open(H/tier/(rawLens+'-stock.png')).convert('RGB'));overlay=stock.astype(float).copy()
  colours={'ungraded_raised_tower_mass':[233,164,71],'ungraded_hip_crown':[244,100,119],'ungraded_plant_room':[80,220,166],'ungraded_low_shed':[123,143,235]}
  for k,col in colours.items():
   m=np.isin(ids,[i+1 for i,c in enumerate(cats) if c==k]);overlay[m]=overlay[m]*.28+np.asarray(col)*.72
  board=Image.new('RGB',(1008,720),'#14212a');d=ImageDraw.Draw(board);d.text((24,13),f'H21 CPU SOURCE COVERAGE | {tier.upper()} {lens.upper()}',font=f(25,True),fill='#e5edf1')
  d.text((24,44),'Approximate owner projection on actual H20 stock; NOT a new GPU capture',font=f(17),fill='#afc1c8');board.paste(Image.fromarray(overlay.astype('uint8')),(24,73))
  x=24
  for k,col in colours.items():
   d.rectangle((x,687,x+14,701),fill=tuple(col));label={'ungraded_raised_tower_mass':'raised towers','ungraded_hip_crown':'hip crowns','ungraded_plant_room':'plant rooms','ungraded_low_shed':'low sheds'}[k]
   d.text((x+20,684),f'{label} {by[k]["pixels"]:,}px',font=f(15),fill='#e5edf1');x+=242
  board.save(p/f'{tier}-{lens}-rank-diagnostic.jpg',quality=88)
 summary[tier]={'sourceRows':len(rows),'sourceClassCounts':dict(collections.Counter(cats)),'views':results}
(p/'rank-receipt.json').write_text(json.dumps({'scope':'Exact source current static native geometry transform/face selection, painter projection CPU approximation excludes dynamic ferries and hoist parts; original H20 actual GPU selected/roof/part masks compared to quantify approximation. CPU source owner ranking only, no new rendered GPU proof.','sourcePin':cfg['desktop']['sourcePin'],'tiers':summary},indent=2)+'\n')
with open(p/'ranked-current-source-owners.csv','w')as h:
 wr=csv.DictWriter(h,fieldnames=list(ranked[0]));wr.writeheader();wr.writerows(ranked)
print(json.dumps({k:[{'lens':v['lens'],'IoU':v['selectedMaskParity']['IoU'],'byClass':v['byClass']}for v in x['views']]for k,x in summary.items()},indent=2))
