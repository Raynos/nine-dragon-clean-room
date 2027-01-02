"""Generic independent low circular masonry work-vat design in local metres.
Surface panels use inward masonry relief and fixed boundary edges. No world anchors."""
from geometry_material_base import *
for q in [
 ('fired_clay_red',[.47,.31,.23],'shotcrete',.84,0),('fired_clay_ochre',[.50,.34,.25],'ceramic',.80,0),
 ('fired_clay_umbral',[.43,.29,.21],'shotcrete',.85,0),('worn_mineral_joint',[.34,.27,.21],'limestone',.95,0),
 ('dark_damp_masonry_foot',[.36,.25,.19],'shotcrete',.91,0),('deep_glazed_inner',[.29,.34,.29],'ceramic',.76,0),
 ('oiled_dark_timber',[.32,.22,.14],'wood',.79,0),('oiled_honey_timber',[.48,.33,.20],'wood',.67,0),
 ('aged_bronze_fastener',[.49,.34,.16],'iron',.63,.71)
]:material(*q)
R=1.35;MID=1.39;H=.95;LOW=.475;TOP=.83;U=np.array([0,.018,.055,.945,.982,1.]);V=np.array([0,.045,.13,.276,.30,.324,.526,.65,.674,.83,.94,1.])
# Single authored closed-edge masonry panel on each of 24 sides, two original profile segments.
def panel(m,a,b,c,d,seg,j,center,checks=None):
 a,b,c,d=map(lambda q:np.asarray(q,np.float64),(a,b,c,d));center=np.asarray(center,np.float64);N=norm(np.cross(d-a,c-a));radial=(a+b+c+d)/4-center
 if np.dot(N,radial)<0:N=-N
 assert np.dot(N,radial)>0 and abs(np.dot(b-a,N))<5e-5
 verts=[];refs=[];maxDepth=0
 for vi,v in enumerate(V):
  for ui,u in enumerate(U):
   ref=(a*(1-v)+b*v)*(1-u)+(c*(1-v)+d*v)*u;depth=0.
   if ui not in(0,len(U)-1) and vi not in(0,len(V)-1):
    # staggered dark mineral mortar courses; smooth fired masonry stays inside original envelope.
    depth=.002 + (.008 if ui in [1,4] else 0)+(.010 if vi in [4,8] else 0)
    depth*=.94+.04*(j%3)
   if (seg==0 and vi<=3) or (seg==1 and vi>=len(V)-2):depth=0
   h=ref-center;h[1]=0;h=norm(h);pos=ref-h*depth
   if ui in(0,len(U)-1)and vi in(0,len(V)-1):pos={(0,0):a,(len(U)-1,0):c,(0,len(V)-1):b,(len(U)-1,len(V)-1):d}[(ui,vi)].copy()
   assert abs(pos[1]-ref[1])<1e-9 and np.dot(pos-ref,N)<=1e-8;assert np.linalg.norm((pos-ref)[[0,2]])<=.035
   if ui in(0,len(U)-1)or vi in(0,len(V)-1):assert np.linalg.norm(pos-ref)<1e-7
   if checks is not None:checks.append(float(np.linalg.norm(pos-ref)))
   maxDepth=max(maxDepth,float(np.linalg.norm(pos-ref)));verts.append(pos);refs.append(ref)
 vp=np.array(verts);rv=np.array(refs);assert np.max(np.abs((rv-a)@N))<5e-5
 for vi in range(len(V)-1):
  for ui in range(len(U)-1):
   ids=[vi*len(U)+ui,(vi+1)*len(U)+ui,vi*len(U)+ui+1,(vi+1)*len(U)+ui+1]
   if seg==0 and vi<=2:mat='dark_damp_masonry_foot'
   elif vi in [3,7] or ui in [0,4]:mat='worn_mineral_joint'
   else:mat=['fired_clay_red','fired_clay_ochre','fired_clay_umbral'][(j*7+seg*2+vi//4)%3]
   if seg==0 and vi==0:
    if ui!=0:continue
    ts=[[0,len(U)+k,len(U)+k+1]for k in range(len(U)-1)]+[[0,2*len(U)-1,len(U)-1]]
   elif seg==1 and vi==len(V)-2:
    if ui!=0:continue
    lo=vi*len(U);hi=(vi+1)*len(U);ts=[[hi,lo+k+1,lo+k]for k in range(len(U)-1)]+[[hi,hi+len(U)-1,lo+len(U)-1]]
   else:ts=[[ids[0],ids[3],ids[2]],[ids[0],ids[1],ids[3]]]
   for tri in ts:
    pp=vp[tri];uv=np.array([(U[i%len(U)]*1.20,V[i//len(U)]*.95)for i in tri],float)
    m.tri(mat,*pp,guide=N,uv=uv)
 return maxDepth
def regular_ring(r,y,n=24):
 return np.array([[r*math.cos(i*math.tau/n),y,r*math.sin(i*math.tau/n)]for i in range(n)])
def generic_vat():
 m=Mesh(colored=False);rings=[regular_ring(R,0),regular_ring(MID,LOW),regular_ring(R,TOP)];center=np.zeros(3)
 for seg in range(2):
  for j in range(24):
   k=(j+1)%24;panel(m,rings[seg][j],rings[seg+1][j],rings[seg][k],rings[seg+1][k],seg,j,center)
 # Exact closed base and thick timber collar; optional empty interior, not a source-specific liquid.
 for j in range(24):
  k=(j+1)%24;m.tri('dark_damp_masonry_foot',[0,0,0],rings[0][j],rings[0][k],[0,-1,0])
 rr=[rings[-1],regular_ring(1.42,.85),regular_ring(1.42,.95),regular_ring(1.19,.95),regular_ring(1.17,.79)]
 for i,(a,b) in enumerate(zip(rr,rr[1:])):
  for j in range(24):
   k=(j+1)%24;q=(a[j]+a[k]+b[j]+b[k])/4;r=norm([q[0],0,q[2]])
   guide=r if i<2 else ([0,1,0] if i==2 else -r)
   m.quad('oiled_honey_timber'if i==2 else 'oiled_dark_timber',a[j],a[k],b[k],b[j],guide)
 for j in range(24):
  k=(j+1)%24;m.tri('deep_glazed_inner',[0,.79,0],rr[-1][j],rr[-1][k],[0,1,0])
 # Small recessed bronze pin heads on the upper timber collar, separate closed details, no source glass/liquid.
 for j in range(12):
  a=(j+.5)*math.tau/12;x,z=1.31*math.cos(a),1.31*math.sin(a);m.rod('aged_bronze_fastener',[x,.947,z],[x,.95,z],.024,10)
 return m
