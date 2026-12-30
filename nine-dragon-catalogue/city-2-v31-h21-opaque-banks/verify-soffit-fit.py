"""Independent per-placement stock lower-corner/upper-corner and inward relief evidence."""
import json,gzip,sys,pathlib,numpy as np,collections
P=pathlib.Path(sys.argv[1]);S=json.load(gzip.open(P/'candidate-scene.json.gz'));D=json.load(gzip.open(P/'source-native.json.gz'));F=json.load(gzip.open(P/'placements.json.gz'))
pmap={p['id']:p for p in D['group']};V=np.array(S['positions'],dtype=float).reshape(-1,3);I=np.array(S['indices'],dtype=int).reshape(-1,3)
profiles={x['name']:x['profile'] for x in json.load(open(P/'model-selection.json'))['families']};offset=ito=0;rows=[];by=collections.defaultdict(lambda:collections.Counter())
for r in F:
 v=V[offset:offset+r['candidateVertices']]; t=I[ito:ito+r['candidateTriangles']]-offset
 assert t.min()>=0 and t.max()<len(v)
 p=pmap[r['piece']];rot=r['rot']
 if rot is None:Q=np.eye(3)
 else:
  xx,yy,zz,ww=[rot[k] for k in ('x','y','z','w')]
  Q=np.array([[1-2*(yy*yy+zz*zz),2*(xx*yy-zz*ww),2*(xx*zz+yy*ww)],[2*(xx*yy+zz*ww),1-2*(xx*xx+zz*zz),2*(yy*zz-xx*ww)],[2*(xx*zz-yy*ww),2*(yy*zz+xx*ww),1-2*(xx*xx+yy*yy)]])
 v=(v-np.array(r['center']))@Q;half=np.array(r['half']);x,y,z=half
 assert np.max(np.abs(v)-half)<.0001
 exact=np.array([[xx,-y,zz] for xx in [-x,x] for zz in [-z,z]])
 delta=max(min(np.linalg.norm(v-e,axis=1)) for e in exact)
 assert delta<.0001,(r['piece'],delta)
 tr=v[t];stockArea=4*x*z
 same=np.all(abs(tr[:,:,1]+y)<.00005,axis=1)
 top=np.all(abs(tr[:,:,1]-y)<.00005,axis=1)
 area=np.linalg.norm(np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]),axis=1)*.5
 lo=float(area[same].sum());hi=float(area[top].sum())
 assert abs(hi-stockArea)<.01
 wall=profiles[r['design']] in (0,1,2,3,5,6,7,10,11,12);assert (abs(lo-stockArea)<.01 if wall else lo<stockArea-.01)
 volume=float(np.einsum('ij,ij->i',tr[:,0],np.cross(tr[:,1],tr[:,2])).sum()/6)
 stockVolume=8*x*y*z
 assert volume>0 and volume<=stockVolume+0.02 and volume>stockVolume*.50
 rows.append(dict(piece=r['piece'],cell=r['cell'],row=r['row'],group=r['group'],design=r['design'],sourceNativeTopAreaM2=float(stockArea),candidateExactTopAreaM2=hi,stockBottomAreaM2=float(stockArea),candidateExactOriginalSoffitPlaneAreaM2=lo,raisedOrSlopedSoffitNominalProjectedM2=float(stockArea-lo),maxBottomCornerErrorM=float(delta),sourceOriginalVolumeM3=float(stockVolume),candidateClosedVolumeM3=volume))
 agg=by[r['design']];agg['rows']+=1;agg['sourceTopM2']+=stockArea;agg['candidateTopM2']+=hi;agg['sourceBottomM2']+=stockArea;agg['candidateOriginalPlaneM2']+=lo;agg['candidateRaisedOrSlopedNominalM2']+=stockArea-lo
 offset+=len(v);ito+=len(t)
assert offset==len(V) and ito==len(I)
d={'nativeRows':len(rows),'roofTopAreaM2':sum(r['sourceNativeTopAreaM2'] for r in rows),'raisedOrSlopedSoffitNominalProjectedM2':sum(r['raisedOrSlopedSoffitNominalProjectedM2'] for r in rows),'bottomCornerMaximumErrorM':max(r['maxBottomCornerErrorM'] for r in rows),'perDesign':{k:dict(v) for k,v in by.items()},'rows':rows,'scope':'Actual source world-space candidate mesh independently transformed back to owner local frame; original lower boundary corners and full original roof plane intact. Soffit nominal area is original lower plane minus retained coplanar area, not an opening or collision change.'}
(P/'soffit-fit-validation.json').write_text(json.dumps(d,indent=2)+'\n')
print({k:v for k,v in d.items() if k not in ('perDesign','rows')})
