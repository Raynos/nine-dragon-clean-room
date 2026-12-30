"""Existing stock oppositeBank shader static lot CPU projection, no gameplay or shade claim.
Exact source 8-triangle box index, 24 corners, hip and visible end flip. Dynamic terminal
and ferry parts omitted. Both true nearest and source radial draw order are measured.
"""
import gzip,json,sys,subprocess,os,pathlib,collections,csv
import numpy as np
from PIL import Image,ImageDraw
p=pathlib.Path(sys.argv[1]);lenses=json.loads(pathlib.Path(sys.argv[2]).read_text());exe=sys.argv[3]
tiers=json.load(gzip.open(p/'existing-opposite-bank-instanced-source.json.gz')); W,H=960,600
stats=[]; ranked=[]; work=pathlib.Path('/tmp/h16-recorded')
for tier in tiers:
 rows=tier['rows'];base=np.asarray(tier['basePositions']).reshape(24,3);bn=np.asarray(tier['baseNormals'],dtype=float).reshape(24,3);I=np.asarray(tier['indices'],dtype=np.uint32)
 subset=[x for x in rows if x['velocity']==0 and (x['part'] in (0,-1) or abs(x['part']+.75)<.025)]
 for shot in lenses:
  if shot['id'] not in ('silver/above','silver/south'):continue
  eye=np.asarray(shot['eye']);P=[];N=[];idx=[];owners=[]
  for r in subset:
   c,s=r['turn'];hip=.39 if abs(r['part']+.75)<.025 else 0
   size=np.asarray(r['size']);loc=base*size
   loc[:,[0,2]]*= (1-(base[:,1]+.5)*hip*2)[:,None]
   zEye=np.dot(eye[[0,2]]-np.asarray(r['center'])[[0,2]],[-s,c]);flip=(1-2*(zEye>=0)*np.abs(bn[:,2]))
   loc[:,0]*=flip;loc[:,2]*=flip
   xx=loc[:,0]*c-loc[:,2]*s;zz=loc[:,0]*s+loc[:,2]*c;xyz=np.column_stack([xx,loc[:,1],zz])+r['center']
   norm=bn.copy();norm[:,0]*=flip;norm[:,2]*=flip;norm[:,1]+=np.abs(bn[:,[0,2]])@size[[0,2]]*hip/max(.01,size[1]);norm/=np.linalg.norm(norm,axis=1)[:,None];norm=np.column_stack([norm[:,0]*c-norm[:,2]*s,norm[:,1],norm[:,0]*s+norm[:,2]*c])
   P.append(xyz);N.append(np.column_stack([np.round(norm*127),np.ones(24)*1]).astype('i1'));idx.append(I+(len(P)-1)*24);owners.append(r['index']+1)
  P=np.asarray(P,dtype='<f4').reshape(-1,3);N=np.asarray(N,dtype='i1').reshape(-1,4);idx=np.asarray(idx,dtype='<u4').ravel();owners=np.asarray(owners,dtype='<u4')
  f=work/'bank-input.bin'
  with f.open('wb') as h:
   for a in [np.asarray([len(P),len(idx),0,len(owners)],dtype='<u4'),P,N,np.zeros_like(P,dtype='u1'),idx,owners]:h.write(a.tobytes())
  modes={}
  for mode in ['nearest','painter']:
   b=work/'bank-output.bin';env=dict(os.environ)
   if mode=='painter':env['PAINTER']='1'
   s=subprocess.run([exe,str(f),str(b),str(W),str(H),*map(str,shot['eye']),*map(str,shot['target']),str(shot['fov'])],check=True,capture_output=True,env=env)
   a=np.fromfile(b,dtype=np.float32).reshape(H,W,13); ids=a[:,:,11].round().astype(int);modes[mode]=ids
   visible=ids>0;count=collections.Counter(ids[visible]);columns=[]
   for own,n in count.most_common():
    r=rows[own-1];h=float(r['size'][1]);isbuilding=r['pier']>=-1 and r['center'][1]-h*.5<.01 and h>=10
    if isbuilding:
     mask=ids==own;ys,xs=np.nonzero(mask)
     columns.append(dict(shot=shot['id'],phone=tier['phone'],mode=mode,id=int(own-1),pixels=int(n),screenSpanX=int(xs.max()-xs.min()+1),screenSpanY=int(ys.max()-ys.min()+1),height=h,center=r['center'],size=r['size'],seed=r['seed'],turn=r['turn']))
   ranked.extend(columns)
   stats.append(dict(shot=shot['id'],phone=tier['phone'],mode=mode,staticParts=len(subset),raster=s.stdout.decode().strip(),allPartPixels=int(visible.sum()),uniqueParts=len(count),groundBuildingPixels=sum(x['pixels'] for x in columns),visibleGroundLots=len(columns),top10=columns[:10]))
   if mode=='painter':
    rgb=np.full((H,W,3),(32,44,56),np.uint8)
    for ow,_ in count.items():
     q=rows[ow-1];# diagnostic only; no source final shading
     colour=np.array([96,118,132])+int(q['seed']*19);rgb[ids==ow]=np.clip(colour,0,255)
    for i,x in enumerate(columns[:10]):rgb[ids==x['id']+1]=[240,170-i*5,70+i*9]
    im=Image.fromarray(rgb);d=ImageDraw.Draw(im);d.rectangle((0,0,W,40),fill=(15,20,26));d.text((10,7),f"{shot['id']} | {'phone' if tier['phone'] else 'desktop'} | stock opposite bank CPU owner coverage; gold = top10 lots",fill='white');d.text((10,23),'Diagnostic only (omits live foreground/terrain, terminals/ferries and material), not gameplay',fill=(195,210,225))
    im.save(p/(shot['id'].replace('/','-')+('-phone' if tier['phone'] else '-desktop')+'-coverage.jpg'),quality=89)
  stats.append(dict(shot=shot['id'],phone=tier['phone'],painterNearestOwnerDifferences=int(np.count_nonzero(modes['nearest']!=modes['painter']))))
  f.unlink(missing_ok=True);b.unlink(missing_ok=True)
(p/'coverage-receipt.json').write_text(json.dumps({'scope':'Exact recorded source camera rays and current native static actual oppositeBank geometry: CPU raster of opaque stock 8-triangle far-plane painter approximation and physical nearest comparison; excludes foreground/terrain and dynamic terminal/ferry. Not gameplay or general admission, no candidate yet.', 'stats':stats},indent=2))
with (p/'ranked-visible-lots.csv').open('w') as f:
 w=csv.DictWriter(f,fieldnames=list(ranked[0]));w.writeheader();w.writerows(ranked)
print([(x.get('shot'),x.get('phone'),x.get('mode'),x.get('groundBuildingPixels'),x.get('visibleGroundLots'),x.get('painterNearestOwnerDifferences')) for x in stats])
