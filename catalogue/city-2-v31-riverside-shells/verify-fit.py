"""Independent re-read of exact row geometry and conservative far-neighbour fit receipts."""
import gzip,json,math,pathlib,sys
p=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
load=lambda n:json.loads(gzip.decompress((p/n).read_bytes()))
rows=load('rows.json.gz')['rows'];native=load('native-exact.json.gz')['native'];pl=json.loads((p/'placements.json').read_text())
assert pl['source']=='1ff66fe307719e5b73676a0d892389c37bbbfe28';targets={r['row']:r for r in pl['placements']};assert len(targets)==50
assert len(native)==100;assert len({(x['row'],x['tier']) for x in native})==100
# Numerical independent fit check (local envelope) and aperture clearance plus independent OBB SAT in xz.
intersections=0;checked=0;holes=0;max_extra=0
for n in native:
 r=targets[n['row']];pos=n['attrs']['position']['array'];ix=n['index'];assert all(math.isfinite(v) for v in pos)
 assert len(ix)%3==0 and all(isinstance(x,int) and 0<=x<len(pos)/3 for x in ix)
 for j in range(3):
  err=max(-r['half'][j]-min(pos[j::3]),max(pos[j::3])-r['half'][j],0);max_extra=max(max_extra,err)
  assert err<=(.076 if r.get('mode')=='overlay' and j==2 else .00002),(r['row'],err,j)
 assert n['receipt']['zeroArea']==0

def axes(r):
 q=r['rot']; c=1-2*q['y']**2; s=2*q['y']*q['w']; return ((c,-s),(s,c))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
for r in targets.values():
 if r.get('mode')!='overlay':continue
 qa=axes(r); x,y,z=r['center']; h=r['half']
 for tr in r['faceTrim']:
  a,b,c,e=tr['rect'];sign=tr['sign'];assert -h[0]-.00002<=a<c<=h[0]+.00002 and -h[1]-.00002<=b<e<=h[1]+.00002
  for w in r['holes']:
   if w['sign']!=sign:continue
   l,d,rr,t=w['rect'];assert not (min(c,rr+.035)>max(a,l-.035) and min(e,t+.035)>max(b,d-.035)),(r['row'],tr,w);holes+=1
  cx=(a+c)/2;cz=sign*(h[2]+.0435);cc=(x+qa[0][0]*cx+qa[1][0]*cz,y+(b+e)/2,z+qa[0][1]*cx+qa[1][1]*cz);ah=((c-a)/2,.0315);ay=(e-b)/2
  for o in rows:
   if not o['far'] or (o['row']==r['row'] and o['cell']==r['cell'] and all(abs(v-w)<1e-6 for v,w in zip(o['center'],r['center']))):continue
   if ay+o['half'][1]-abs(cc[1]-o['center'][1])<.003:continue
   oa=axes(o);d=(o['center'][0]-cc[0],o['center'][2]-cc[2]);checked+=1
   if all(ah[0]*abs(dot(qa[0],axis))+ah[1]*abs(dot(qa[1],axis))+o['half'][0]*abs(dot(oa[0],axis))+o['half'][2]*abs(dot(oa[1],axis))-abs(dot(d,axis))>=.003 for axis in (*qa,*oa)):intersections+=1
assert intersections==0
reviewed=sum(len(r.get('holes',[])) for r in targets.values())
near_trim=sum(any(t['sign']==h['sign'] and min(t['rect'][2],h['rect'][2]+.22)>max(t['rect'][0],h['rect'][0]-.22) and min(t['rect'][3],h['rect'][3]+.22)>max(t['rect'][1],h['rect'][1]-.22) for t in r.get('faceTrim',[])) for r in targets.values() for h in r.get('holes',[]))
print(json.dumps({'currentNativeRowFragments':len(targets),'nativeMeshOutputs':len(native),'modelFamilies':len(pl['counts']),'replacementRows':sum(r.get('mode')!='overlay' for r in targets.values()),'overlayRows':sum(r.get('mode')=='overlay' for r in targets.values()),'discardedForWindowClearance':sum(r.get('trimSkipped',0) for r in targets.values()),'discardedForNeighbourOBB':sum(r.get('trimBlockedByNeighbor',0) for r in targets.values()),'sourceOpeningFootprintsReviewed':reviewed,'sourceOpeningFootprintsWithin22cmOfAcceptedTrim':near_trim,'acceptedTrimRects':sum(len(r.get('faceTrim',[])) for r in targets.values()),'windowClearanceTests':holes,'farNeighbourOBBTests':checked,'farNeighbourPositiveIntersections':intersections,'maxRenderOnlyOutreachM':max_extra,'scope':'Conservative OBB tests against the extracted current local packed far geometry; not live character collision, lighting, or visibility testing.'},indent=2))
