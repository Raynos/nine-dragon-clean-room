"""Reproducible source-independent lower geometry cost variants of the five canonical standalone GLBs.
No model count increase. Same original generic node transforms, materials and scene roles;
simplified analytic profiles for view distance, not exact native or collision parity.
"""
import pathlib,importlib.util,math,json,hashlib,numpy as np
D=pathlib.Path(__file__).resolve().parent;ROOT=D.parent/'generic-architecture';spec=importlib.util.spec_from_file_location('canonical',ROOT/'build-five-public-industry-systems.py');c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
c.O=D;c.M=D/'models';c.M.mkdir(exist_ok=True)
M=c.Mesh
def rail_low():
 m=M();m.tube_profile([(-.5,.43),(-.48,.50),(.48,.50),(.5,.43)],10);return m
def corr_low(old,ribs=8):
 # Same corrugation envelope/material and all edge extents; approximate
 # intermediate rib curve with four sample segments per period.
 p=np.asarray(old.p);ymin,ymax=p[:,1].min(),p[:,1].max();oldTopMin=ymin+.31
 m=M();xx=np.linspace(-.5,.5,ribs*4+1);top=oldTopMin+(ymax-oldTopMin)*(.5+.5*np.cos(2*np.pi*ribs*(xx+.5)))**2;bottom=top-.31
 for j in range(len(xx)-1):
  a,b=xx[j:j+2];y0,y1=top[j:j+2];z0,z1=bottom[j:j+2];u0,u1=a+.5,b+.5
  m.face([(a,y0,-.5),(a,y0,.5),(b,y1,.5),(b,y1,-.5)],[(u0,0),(u0,1),(u1,1),(u1,0)]);m.face([(a,z0,-.5),(b,z1,-.5),(b,z1,.5),(a,z0,.5)],[(u0,0),(u1,0),(u1,1),(u0,1)]);m.face([(a,z0,-.5),(a,y0,-.5),(b,y1,-.5),(b,z1,-.5)]);m.face([(a,z0,.5),(b,z1,.5),(b,y1,.5),(a,y0,.5)])
 m.face([(-.5,bottom[0],-.5),(-.5,bottom[0],.5),(-.5,top[0],.5),(-.5,top[0],-.5)]);m.face([(.5,bottom[-1],-.5),(.5,top[-1],-.5),(.5,top[-1],.5),(.5,bottom[-1],.5)]);m.components=1;return m
def radial_low(outer,inner,span):
 A=math.radians(span)/2;T=np.linspace(-A,A,9)
 pts=[(math.sin(t)*outer,math.cos(t)*outer) for t in T]+[(math.sin(t)*inner,math.cos(t)*inner)for t in T[::-1]]
 m=M();m.prism(pts,'y');return m
c.radial_section=radial_low
for k in ['green-steel-post','oxide-rail','brass-handrail','dark-tie','civic-blue-rail']:
 old,mat=c.STYLE_MESH[k];new=rail_low();assert np.allclose(np.asarray(old.p).min(0),np.asarray(new.p).min(0))and np.allclose(np.asarray(old.p).max(0),np.asarray(new.p).max(0));c.STYLE_MESH[k]=(new,mat)
for k in ['galvanized-ribbed-sheet','aubergine-ribbed-sheet','slate-corrugated-roof']:
 old,mat=c.STYLE_MESH[k];new=corr_low(old);assert np.allclose(np.asarray(old.p).min(0),np.asarray(new.p).min(0))and np.allclose(np.asarray(old.p).max(0),np.asarray(new.p).max(0));c.STYLE_MESH[k]=(new,mat)
source=json.loads((ROOT/'generic-model-manifest.json').read_text());S={r['model']:r for r in source['models']};rows=[]
for name,desc,fn in c.MODELS:
 orig=S[name+'.glb'];q=c.glb(name+'-lod1',desc+' LOD1 variant (same authored generic design).',fn());assert orig['closedComponents']==q['closedComponents'] and orig['styleCounts']==q['styleCounts']
 q['canonicalModel']=orig['model'];q['canonicalSHA256']=orig['sha256'];q['canonicalActualTriangles']=orig['actualInstanceTriangleCount'];q['actualTriangleReductionPercent']=100*(1-q['actualInstanceTriangleCount']/orig['actualInstanceTriangleCount']);q['localAABBMaxCoordinateDeltaM']=float(np.max(abs(np.asarray(q['bounds'])-np.asarray(orig['bounds']))))
 assert q['actualTriangleReductionPercent']>8 and q['localAABBMaxCoordinateDeltaM']<.02, q
 rows.append(q);print(name,q['actualInstanceTriangleCount'],q['actualTriangleReductionPercent'],q['localAABBMaxCoordinateDeltaM'],flush=True)
meta={"scope":"Five standalone source-independent lower-detail variants, not new designs. Canonical exact component count, original node transforms and materials conserved; analytic rail profile rings, corrugated samples and radial sector curvature simplified. No collision/native/gameplay equivalence or performance claim.","modelCount":5,"additionalDistinctDesigns":0,"models":rows}
(D/'generic-model-manifest.json').write_text(json.dumps(meta,indent=2)+"\n")
(D/'sha256.txt').write_text('\n'.join(x['sha256']+'  models/'+x['model']for x in rows)+'\n')
