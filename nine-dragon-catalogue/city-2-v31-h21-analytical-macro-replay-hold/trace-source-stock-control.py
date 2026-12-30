"""Read-only CPU ray diagnostic at observed original control pixels. Not exact native raster/MSAA sample ownership."""
import pathlib,gzip,json,base64,numpy as np
from PIL import Image
P=pathlib.Path(__file__).resolve().parent;D=P/'first-attempt-unbounded-raf-hold';d=json.load(gzip.open(P/'replay-first-174k-tri.json.gz'));decode=lambda s,t:np.frombuffer(base64.b64decode(s),dtype=t)
a=np.asarray(Image.open(D/'cold-stock.png').convert('RGB'),dtype=np.int16);b=np.asarray(Image.open(D/'stock-a.png').convert('RGB'),dtype=np.int16);delta=np.abs(a-b).max(2);ys,xs=np.where(delta)
verts=[];cell=[];local=[];ownerLabels=[]
for r in d['rows']:
 q=r['stock'];pos=decode(q['pos'],'<f4').reshape(-1,3)+np.asarray(q['at'],dtype='f4');idx=decode(q['idx'],'<u4').reshape(-1,3);verts.append(pos[idx]);cell.extend([r['id']]*len(idx));local.extend(range(len(idx)))
 owners={o['vertexOffset']:o['piece'] for o in d['admitted'] if o['cell']==r['id']}
 ownerLabels.extend([owners.get(int(min(x)//24)*24) for x in idx])
world=np.concatenate(verts).astype(float); p0=world[:,0];e1=world[:,1]-p0;e2=world[:,2]-p0; c=d['camera'];eye=np.array(c['eye'],float);f=np.array(c['target'],float)-eye;f/=np.linalg.norm(f);rt=np.cross(f,[0.,1.,0.]);rt/=np.linalg.norm(rt);up=np.cross(rt,f);vo=d['viewOffset']; focus=vo['virtualHeight']*.5/np.tan(np.radians(c['fov']/2)); tv=eye-p0;qv=np.cross(tv,e1);out=[]
for y,x in zip(ys[:20],xs[:20]):
 for dx,dy in [(0.5,0.5),(.375,.125),(.875,.375),(.125,.625),(.625,.875)]:
  xx=x+dx+vo['x'];yy=y+dy+vo['y'];direction=f+rt*((xx-vo['virtualWidth']/2)/focus)+up*((vo['virtualHeight']/2-yy)/focus);direction/=np.linalg.norm(direction)
  hv=np.cross(direction,e2);det=np.einsum('ij,ij->i',e1,hv);ok=np.abs(det)>1e-10;inv=np.where(ok,1/np.where(ok,det,1),0);u=inv*np.einsum('ij,ij->i',tv,hv);v=inv*(qv@direction);t=inv*np.einsum('ij,ij->i',e2,qv);hits=np.where(ok&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>0))[0];hits=hits[np.argsort(t[hits])][:7]
  out.append({'pixel':[int(x),int(y)],'sampleProposal':[dx,dy],'rasterDelta':int(delta[y,x]),'hits':[{'cell':cell[i],'localTriangle':local[i],'taggedOwnerIfKnown':ownerLabels[i],'depthMeters':round(float(t[i]),5),'backface':bool(det[i]<0),'baryMin':round(float(min(u[i],v[i],1-u[i]-v[i])),6)} for i in hits]})
(P/'source-stock-control-ray-analysis.json').write_text(json.dumps({'scope':'CPU candidate+all admitted native source context geometry ray intersections. Pixel center and conventional illustrative 4 sample positions; actual WebGPU sample pattern/owner visibility, depth quantization and polygonOffset not inferred. Backface retained for diagnostics only.','pixels':int((delta>0).sum()),'rays':out},indent=2));print(json.dumps(out,indent=2))
