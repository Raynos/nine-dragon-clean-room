#!/usr/bin/env python3
import collections, gzip, json, pathlib, sys
import numpy as np
from PIL import Image
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
def d(team):return root/f'nd2-v31-hour3-{team}'/'publish'
def get(team,file):return json.load(gzip.open(d(team)/file,'rt')) if file.endswith('.gz') else json.load(open(d(team)/file))
out={}
# Drowned records are exact source-native front and bay cells, fitted profile within full source face
s=get('drowned','source-native.json.gz');p=get('drowned','placements.json.gz');m=get('drowned','mounted-receipt.json');r=get('drowned','fit-receipt.json')
front={(str(h['piece']),f['id']):f for h in s['targets'] for f in h['fronts']}
count=collections.Counter();parts=0
for f in p['fits']:
 n=front[(str(f['piece']),f['front'])]
 assert f['at']==n['at'] and f['turn']==n['turn'] and f['sourceSeed']==n['seed']
 bay=[b for b in n['bays'] if [b['col'],b['row']]==f['bay'] and b['seed']==f['sourceBaySeed']]
 assert bay
 for part in f['parts']:
  a,b=np.array(part['lo']),np.array(part['hi']);assert np.all(b>a) and np.all(a>=-1e-6) and np.all(b<=[n['wide']+1e-6,n['high']+1e-6,.080001])
  parts+=1
 count[f['design']]+=1
assert dict(count)==r['fitCounts'] and parts==r['partCount'] and parts*10==r['farTriangles']
out['drowned']={'designs':len(count),'mounts':len(p['fits']),'nativeFrontAndSeedMatches':len(p['fits']),'partsWithinOriginalFaceBounds':parts,'partTriangles':parts*10}
# Well exact target exclusion and source receipts
w=get('well','placements.json.gz');window=get('well','window-context.json.gz');wreceipt=get('well','fit-receipt.json')
owners={str(id) for v in window for id in v['pieceIds']}
assert len(window)==15897 and len(owners)==1061
assert not ({str(x['piece']) for x in w}&owners)
assert len(w)==938 and len({str(x['piece']) for x in w})==929
assert sum(x['farTriangles'] for x in w)==wreceipt['farTriangles'] and sum(x['nearTriangles'] for x in w)==wreceipt['nearTriangles']
assert all(x['farVolume']>0 and x['nearVolume']>0 and x['paint']['as'] in [16,18] and not x['paint'].get('pitch') for x in w)
out['well']={'designs':len({x['design'] for x in w}),'placements':len(w),'uniquePieces':len({str(x['piece']) for x in w}),'windowOwnerAddressesExcluded':len(owners),'closedViewsPreserved':len(window),'farTriangles':wreceipt['farTriangles'],'nearTriangles':wreceipt['nearTriangles']}
# Round independent per-source render triangles and envelope: native render far records as local arrays.
p=get('round','placements.json.gz');r=get('round','native-render.json.gz');opens=get('round','source-openings.json.gz');s=get('round','summary.json')
source={(x['cell'],x['row']):x for x in p['targetRows']}
openingOwner={str(x['piece']) for x in opens if x['holeCount']}
# A piece may contain opaque parts and housing faces; only stock row envelope is changed.
total=0;vertices=0;checked=0;crown=0
for x in r['render']:
 if not x.get('row'):
  crown+=len(x['index'])//3;continue
 old=source[(x['cell'],x['row'])]
 assert x['piece']==old['piece'] and x['center']==old['center'] and x['rot']==old['rot']
 pos=np.array(x['position']).reshape(-1,3);idx=np.array(x['index']).reshape(-1,3)
 assert np.isfinite(pos).all() and idx.max()<len(pos) and idx.min()>=0
 assert np.max(np.abs(pos)-np.array(old['half']))<1e-4
 n=np.linalg.norm(np.cross(pos[idx[:,1]]-pos[idx[:,0]],pos[idx[:,2]]-pos[idx[:,0]]),axis=1);assert (n>1e-10).all()
 vertices+=len(pos);total+=len(idx);checked+=1
assert checked==len(p['targetRows'])==896 and total+crown==s['farTrialTriangles']
out['round']={'designs':len(p['families']),'stockRows':checked,'uniquePieces':len({x['piece'] for x in p['targetRows']}),'strictEnvelopeVertices':vertices,'checkedStructuralTriangles':total,'crownTriangles':crown,'apertureFootprints':sum(x['holeCount'] for x in opens),'windowOwners':len(openingOwner)}
# Night Market independently compare exact proxy seed bytes and analytical mask data (not in-game proof).
x=get('night-market','proof.json.gz');m=get('night-market','worker-mask-manifest.json.gz')
seed={}
for k,f in x['faces'].items():
 a=np.array(f['stockPaint']);b=np.array(f['trialPaint']);changed=np.where(a!=b)[0]
 assert len(changed)==16 and set(changed%3)=={2} and set(b[changed])=={123}
 seed[k]={'changed':len(changed),'old':int(a[changed][0]),'new':123}
count=np.zeros(4,int);area=np.zeros(4,int)
for f in m['fronts']:
 a=np.array(Image.open(d('night-market')/'worker_masks'/f['file']));assert a.shape==(f['height'],f['width'],4)
 occupied=a>0;assert occupied.sum(axis=2).max()<=1
 measured=occupied.sum(axis=(0,1));assert np.array_equal(measured,f['pixelAreaByChannel'])
 assert len(f['records'])==sum(f['counts'])
 count+=f['counts'];area+=measured
out['night-market']={'seedChanges':seed,'maskRecordsByChannel':count.tolist(),'maskOccupancyByChannel':area.tolist(),'overlappingChannels':0,'newGeometryTriangles':0}
# White Wards corrected fitted piece/front identities and all candidate face bounds.
p=get('white-wards','placements.json.gz');r=get('white-wards','receipt.json');s=get('white-wards','native-scene.json.gz')
assert len(p['fits'])==r['fit']==949 and len(p['held'])==1342
front={(str(q['piece']),q['front']['id']):q for q in p['faceOut']}
counts=collections.Counter()
for x in p['fits']:
 f=front[(str(x['piece']),x['front'])]
 assert x['turn']==f['front']['turn'] and x['at']==f['front']['at']
 for tier in ['near','far']:
  for part in x[tier]:
   a,b=np.array(part['lo']),np.array(part['hi']);assert np.all(b>a) and np.all(a>=-1e-5)
   assert b[0]<=f['front']['wide']+1e-5 and b[1]<=f['front']['high']+1e-5
 counts[x['design']]+=1
assert len(counts)==5
def triangle_keys(x):
 attrs={k:np.array(v['data']).reshape(-1,v['size']) for k,v in x['attrs'].items()}
 idx=np.array(x['index']).reshape(-1,3)
 return collections.Counter(tuple(tuple(float(y) for k in sorted(attrs) for y in attrs[k][i]) for i in row) for row in idx)
stock,trial=triangle_keys(s['stock']),triangle_keys(s['trial'])
assert all(trial[k]>=v for k,v in stock.items())
out['white-wards']={'designs':len(counts),'placements':len(p['fits']),'held':len(p['held']),'originalHousingPieces':len({x['piece'] for x in p['fits']}),'stockTrianglesRetainedExactly':sum(stock.values()),'trialTriangles':sum(trial.values()),'sourceFitCounts':dict(counts)}
# New Tower exact source original near-only architectural rows; verify combined
# native world mesh, per-segment source envelope and conditional counts.
m=get('new-tower','restoration-mounts.json.gz');src=get('new-tower','extraction.json.gz');mesh=get('new-tower','far-native-shape.json.gz');receipt=get('new-tower','restoration-receipt.json')
source={(x['cell'],x['row']):x for x in src['rows'] if x['row'] is not None and x['explicitNear']}
v=np.array(mesh['attrs']['position']['array'],dtype=float).reshape(-1,3)
n=np.array(mesh['attrs']['normal']['array'],dtype=float).reshape(-1,4)[:,:3]
ix=np.array(mesh['index'],dtype=np.int64).reshape(-1,3)
assert np.isfinite(v).all() and ix.min()>=0 and ix.max()<len(v)
cross=np.cross(v[ix[:,1]]-v[ix[:,0]],v[ix[:,2]]-v[ix[:,0]])
assert (np.linalg.norm(cross,axis=1)>1e-8).all() and (np.sum(cross*n[ix[:,0]],axis=1)>=-1e-6).all()
i=0;maxoutside=0;strict=collections.Counter();cond=collections.Counter()
for mount in m['selected']:
 native=source[(mount['cell'],mount['row'])]
 assert native['center']==mount['originalCenter'] and native['half']==mount['originalHalf'] and native['rot']==mount['rot'] and native['paint']==mount['paint']
 assert native['explicitNear'] and not native['far'] and not mount['actualOpeningOverlap']
 size=mount['farVertexCount']; delta=v[i:i+size]-native['center']; a=np.deg2rad(mount['turn']); c=np.cos(a);s0=np.sin(a)
 local=np.column_stack((delta[:,0]*c-delta[:,2]*s0,delta[:,1],delta[:,0]*s0+delta[:,2]*c))
 outside=float(np.max(np.abs(local)-native['half']));assert outside<1e-4;maxoutside=max(outside,maxoutside);i+=size
 if mount['strictNominalPaintClear']:assert mount['paintMaskCrossings']==0;strict[mount['id']]+=1
 else:assert mount['paintMaskCrossings']>0;cond[mount['id']]+=1
assert i==len(v) and sum(a['farTriangleCount'] for a in m['selected'])==len(ix)
assert sum(strict.values())==178 and sum(cond.values())==640 and len(m['held'])==1389
assert all(strict[k]>0 for k in receipt['counts'])
out['new-tower']={'distinctDesignsWithStrictClearMounts':len(strict),'exactOriginalRows':len({x['row'] for x in m['selected']}),'segments':len(m['selected']),'strictSegments':dict(strict),'conditionalSegments':dict(cond),'heldOriginalApertureOverlap':len(m['held']),'farWorldVertices':len(v),'farTriangles':len(ix),'maxOriginalWorldOBBOverrunM':maxoutside}
print(json.dumps(out,indent=2))
