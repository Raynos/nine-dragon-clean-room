"""Cross-section simple loop check on the actual decoded model binary geometry."""
import json,pathlib,sys,struct,collections,math,numpy as np
P=pathlib.Path(sys.argv[1]);summary=[];profiles={x['name']:x['profile'] for x in json.load(open(P/'model-selection.json'))['families']};lifts=[0,0,0,0,.75,0,0,0,.58,.44,0,0,0,.48,.33,.32,.11,.10,.12,.19,.16,.18,.14,.12,.26,.14,.11]
for r in json.load(open(P/'representatives.json')):
 raw=(P/r['file']).read_bytes();jlen=struct.unpack('<I',raw[12:16])[0];g=json.loads(raw[20:20+jlen]);B=raw[28+jlen:]
 def get(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];N=1 if a['type']=='SCALAR' else 3
  return np.frombuffer(B,{5126:'<f4',5125:'<u4'}[a['componentType']],a['count']*N,v['byteOffset']+a.get('byteOffset',0)).reshape(-1,N)
 T=np.concatenate([get(q['attributes']['POSITION'])[get(q['indices']).reshape(-1,3)] for q in g['meshes'][0]['primitives']]).astype(float)
 yy=sorted(np.unique(np.round(T[:,:,1].ravel(),6)))
 # Non-soffit models sliced across all actual side bands. For the three
 # sculpted planar grid slabs, prove side loops above the entire raised
 # underside; the lower region is a single continuous triangular grid.
 yhalf=float(r['half'][1]);lift=lifts[profiles[r['id']]];limit=-yhalf+min(lift,2*yhalf*.58)+1e-5
 levels=[(a+b)/2 for a,b in zip(yy[:-1],yy[1:]) if b-a>1e-6 and (a+b)/2>limit]
 checks=[]
 for y in levels:
  seg=[]
  for t in T:
   if t[:,1].min()>=y or t[:,1].max()<=y:continue
   pts=[]
   for a,b in zip(t,np.roll(t,-1,axis=0)):
    if (a[1]-y)*(b[1]-y)<0:
     v=a+(b-a)*(y-a[1])/(b[1]-a[1]);pts.append(tuple(np.round(v[[0,2]],6)))
   assert len(pts)==2
   if pts[0]!=pts[1]:seg.append(tuple(pts))
  G=collections.defaultdict(set)
  for a,b in seg:G[a].add(b);G[b].add(a)
  assert len(G)>3 and all(len(v)==2 for v in G.values()),(r['file'],y,'slice loop degree')
  start=next(iter(G));loop=[start];last=None;current=start
  while True:
   nxt=next(v for v in G[current] if v!=last)
   if nxt==start:break
   assert nxt not in loop
   loop.append(nxt);last,current=current,nxt
  assert len(loop)==len(G),(r['file'],y,limit,'not one simple closed perimeter loop')
  v=np.asarray(loop);w=np.roll(v,-1,axis=0);N=len(v)
  def cross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
  # For every pair of nonadjacent edges, verify no proper crossings or
  # collinear interior overlap using 2D oriented tests and bounding boxes.
  i,j=np.triu_indices(N,1);ok=(j!=i+1)&~((i==0)&(j==N-1));i,j=i[ok],j[ok]
  a,b,c,d=v[i],w[i],v[j],w[j]
  o1,o2=cross(b-a,c-a),cross(b-a,d-a);o3,o4=cross(d-c,a-c),cross(d-c,b-c)
  proper=(o1*o2<-1e-10)&(o3*o4<-1e-10)
  overlap=np.all(np.minimum(np.maximum(a,b),np.maximum(c,d))-np.maximum(np.minimum(a,b),np.minimum(c,d))>=-1e-6,axis=1)
  collinear=(abs(o1)<1e-8)&(abs(o2)<1e-8)&(abs(o3)<1e-8)&(abs(o4)<1e-8)&overlap
  assert not proper.any() and not collinear.any(),(r['file'],y,'crossing or overlapping section boundary')
  checks.append({'sliceHeightM':y,'perimeterVertices':N,'crossingEdges':0,'closedLoop':True})
 summary.append({'model':r['file'],'testedSections':len(checks),'sections':checks})
(P/'cross-section-validation.json').write_text(json.dumps({'models':len(summary),'totalCrossSections':sum(x['testedSections'] for x in summary),'scope':'Independent actual binary GLB simple one-loop cross-section topology, every side band of flat-bottom models and above entire inward lower grid on soffit models. Not a full arbitrary mesh self-intersection or collision certificate.', 'passes':summary},indent=2)+'\n')
print('cross-sections',sum(x['testedSections'] for x in summary))
