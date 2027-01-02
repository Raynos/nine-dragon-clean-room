"""Independent local geometry, exact open door and central uncurtained window rays."""
from pathlib import Path
import json,hashlib,struct,numpy as np
from generate import room,OUT
R=Path(__file__).resolve().parent;m=room();p=OUT/(m.name+'.glb');b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);B=b[28+n:]
def arr(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];return np.frombuffer(B,t,a['count']*k,offset=v['byteOffset']+a.get('byteOffset',0)).reshape(-1,k)
allT=np.concatenate([arr(q['attributes']['POSITION'])[arr(q['indices']).reshape(-1,3)] for q in g['meshes'][0]['primitives']],axis=0).astype(float)
M=np.concatenate([np.full(len(arr(q['indices']))//3,q['material'],dtype=int)for q in g['meshes'][0]['primitives']]);names=[x['name']for x in g['materials']]
# Actual topmost-material rays through the finished woven runner, not a shape-only proxy.
A=allT[:,0][:,[0,2]];U=allT[:,1][:,[0,2]]-A;V=allT[:,2][:,[0,2]]-A;den=U[:,0]*V[:,1]-U[:,1]*V[:,0];valid=abs(den)>1e-10;A=A[valid];U=U[valid];V=V[valid];den=den[valid];ty=allT[valid,:,1];Qm=M[valid]
def rughit(x,z):
 d=np.array([x,z])-A;u=(d[:,0]*V[:,1]-d[:,1]*V[:,0])/den;v=(U[:,0]*d[:,1]-U[:,1]*d[:,0])/den;y=(1-u-v)*ty[:,0]+u*ty[:,1]+v*ty[:,2];hit=(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7)&(y>.028)&(y<.11)
 if not np.any(hit):return False
 ix=np.argmax(np.where(hit,y,-1));return names[Qm[ix]] in ('old-red-runner','old-worn-runner-border') and y[ix]>.038
Rug=[rughit(float(x),float(z))for x in np.linspace(-1.31,-.19,15)for z in np.linspace(-.10,2.13,25)]
assert all(Rug),{'rugVisibleTopHits':sum(Rug),'total':len(Rug)}
# North-wall segments intersect only surfaces in the precise depth range; local binary actual geometry independent of procedural roles.
D=np.array([0.,0.,1.]);v0=allT[:,0];e1=allT[:,1]-v0;e2=allT[:,2]-v0;H=np.cross(D,e2);det=np.einsum('ij,ij->i',e1,H);mask=abs(det)>1.e-10;v0=v0[mask];e1=e1[mask];e2=e2[mask];H=H[mask];inv=1/det[mask]
def clear(x,y):
 O=np.array([x,y,-3.225]);S=O-v0;u=inv*np.einsum('ij,ij->i',S,H);Q=np.cross(S,e1);v=inv*Q[:,2];t=inv*np.einsum('ij,ij->i',e2,Q);return not np.any((u>=0)&(v>=0)&(u+v<=1)&(t>=0)&(t<.38))
Door=[clear(float(x),float(y)) for x in np.linspace(-1.31,-.09,17) for y in np.linspace(.065,2.285,24)]
Window=[clear(float(x),float(y)) for x in np.linspace(1.69,2.51,13) for y in np.linspace(.98,2.12,13)]
assert all(Door) and all(Window),{'door':sum(Door),'window':sum(Window)}
# Negative controls: ray probes one wall and window sill must actually hit binary triangles.
Block=[not clear(x,y) for x,y in [(-1.55,1.2),(.60,1.2),(3.20,1.6),(2.1,.65),(2.1,2.5)]];assert all(Block)
parts={r:[a for a in m.parts if a[0]==r]for r in ['closed party wall with old limewashed inner surface','closed dark timber interior ceiling panel','shared family hardwood table top','made bed soft cotton covered mattress','upright bed aged sheet padded mattress','painted worn black division line','thin hanging folded window curtain panel','closed timber floor bearing underlay','rounded tubular made bed end frame']};assert all(len(parts[x])==1 for x in parts if x not in ('thin hanging folded window curtain panel','rounded tubular made bed end frame'));assert len(parts['thin hanging folded window curtain panel'])==2 and len(parts['rounded tubular made bed end frame'])==2
E=lambda pp:np.array([np.concatenate([a[1]for a in pp]).min(0),np.concatenate([a[1]for a in pp]).max(0)])
assert abs(E(parts['closed dark timber interior ceiling panel'])[0,1]-3)<1e-8
assert np.allclose(E(parts['painted worn black division line'])[:,2],[1.625,1.675]);assert abs(E(parts['shared family hardwood table top'])[1,1]-.76)<1e-8
assert E(parts['made bed soft cotton covered mattress'])[1,0]-E(parts['made bed soft cotton covered mattress'])[0,0]>1.8 and E(parts['upright bed aged sheet padded mattress'])[1,1]-E(parts['upright bed aged sheet padded mattress'])[0,1]>1.8
assert E(parts['closed timber floor bearing underlay'])[0,1]==-.15
q={'file':p.name,'actualSHA256':hashlib.sha256(b).hexdigest(),'allPassed':True,'scope':'Independent binary local wall aperture rays and reconstructed static interior role envelopes. Visual proof only; no runtime route, exact world fit, collision or gameplay.','clearDoorRays':len(Door),'clearCentralWindowRays':len(Window),'wallHitNegativeControls':sum(Block),'actualVisibleRunnerTopFirstHits':int(sum(Rug)),'interiorFloorBaseY':-.15,'interiorClearCeilingY':3.,'localRoleEnvelopes':{k:E(v).tolist()for k,v in parts.items()}}
(R/'local-room-proof.json').write_text(json.dumps(q,indent=2)+'\n');print('PASS',len(Door),'actual clear door rays,',len(Window),'actual clear central window rays and',sum(Block),'physical negative controls and',sum(Rug),'visible runner top first hits; local envelope verified')
