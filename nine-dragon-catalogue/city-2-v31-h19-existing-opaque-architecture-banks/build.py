"""Source-bound H17 opaque architectural systems, exact current native source OBBs; not collision geometry."""
import sys,json,gzip,pathlib,math,collections,hashlib,struct
import numpy as np
P=pathlib.Path(sys.argv[1]); W=pathlib.Path(sys.argv[2]); REG=pathlib.Path(sys.argv[3]); ART=pathlib.Path(sys.argv[4]); W.mkdir(exist_ok=True,parents=True)
D=json.load(gzip.open(P/'source-native.json.gz'))
def matrix(p):
 q=p.get('nativeRot')
 if q is not None:
    x,y,z,w=[q[k] for k in ('x','y','z','w')]
    assert abs(x*x+y*y+z*z+w*w-1)<1e-5
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 return np.eye(3)
def srgb(n):return np.array([((n>>k)&255)/255 for k in [16,8,0]],float)**2.2
def matcolors(p):
 base=srgb(D['palette'][p['look']['tint']])
 return [base,base*.83+np.array([.014,.012,.010]),base*.94+np.array([.025,.021,.018]),base*.62+np.array([.014,.016,.017]),base*.88+np.array([.020,.022,.020])]
# Export GLBs by primitive, no redundant material variants.
def export(path,p,V,T,M,mat):
 gl={'asset':{'version':'2.0','generator':'Nine Dragon source-bound major spans, square piers and service cores H19'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ctype,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(r);return i
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];Q=tri.reshape(-1,3)
  a=acc(Q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(Q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':(['deck steel','web steel','splice/flange','underframe','counterbrace'] if p['look']['surface'] in (3,22) else ['cast cap','sealed masonry core','edge band','underside rib','bearing detail'])[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62 if p['look']['surface'] in (3,22) else .90,'metallicFactor':.62 if p['look']['surface'] in (3,22) else .04}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()

# Fourteen distinct topologically connected opaque perimeter shells. Preserve top
# and bottom planes exactly; vertical relief always cuts inward, never extends
# beyond the original source owner, and no new holes or windows are introduced.
FAMILY=[('01-long-truss-diagonal-compression-web', 'Existing 49m structural span; closed alternating diagonal fields framed by continuous top/bottom chords'), ('02-long-box-girder-flanged-web-rhythm', 'Existing 44–58m slender structural members; deep alternating longitudinal closed splice bays and continuous chord'), ('03-short-truss-triangular-bearing', 'Existing 14m short span; compact repeating oblique compression-bearing pockets with a restrained soffit'), ('04-wide-transfer-span-twin-girder', 'Existing 28m by 5m structural transfer; twin inward longitudinal soffit channels and broad cross-bearing webs'), ('05-narrow-coupled-span-staggered-web', 'Existing 26–28m narrow structural spans; offset double web and framed connection collars'), ('06-tall-square-pier-outer-compression-collars', 'Existing tall narrow square piers; deep vertical panels divided by three continuous compression collar bands'), ('07-medium-square-pier-interlocking-flanges', 'Existing medium square piers; opposed recessed fields interrupted by staggered load flanges'), ('08-broad-square-pier-capital-plinth', 'Existing broader square piers; broad stepped plinth and upper bearing capital with vertical compression panels'), ('09-tin-transfer-crossed-underframe', 'Existing group5 transfer element; closed lap edges and alternating cross-member soffit channels'), ('10-tall-rectangular-core-stacked-compression-bays', 'Existing 23m rectangular structural core; six distinct compression storey fields with interrupted bands'), ('11-square-podium-buttress-bearing', 'Existing 9m square podium; rectilinear inset buttress panels and solid upper bearing rim'), ('12-long-transfer-closed-fascia-cassette', 'Existing 14.8m horizontal support cassette; continuous inset fascia and repeating lower channels'), ('13-tin-service-base-folded-rim', 'Existing 6m tin service support; offset trapezoid panel joints and continuous inset top/base ribs'), ('14-service-shell-structural-paneled-band', 'Existing 14m broad opaque service shell; broad paired inset wall fields, continuous upper/lower bearing band'), ('15-service-base-transfer-rib-coffers', 'Existing 15m base transfer; shallow stepped side bands and two-axis underside coffers'), ('16-opaque-housing-level-rectilinear-bay', 'Existing opaque apartment levels; broad closed rectangular mechanical service bays alternating compression ribs'), ('17-shallow-service-podium-closed-crossframe', 'Existing shallow broad existing structural platform; paired perimeter grooves, intersecting closed lower channels'), ('18-six-bay-slender-column-pier', 'Existing identical narrow 14m piers; long restrained vertical fields and repeated alternating upper/lower flanges'), ('19-large-rectangular-tower-core-chamfered-web', 'Existing 18m rectangular tower core; broad double rib inset fields, staged upper compression capital')]
def family(p):
    g=p['g'];W,H,D=p['size']
    if g=='6829':return 0
    if g in ('6845','6839','6836'):return 1
    if g=='4895':return 2
    if g=='282':return 3
    if g in ('2620','2621'):return 4
    if g=='5':
        if H<5:return 8
        if H>20:return 5
        if W<5:return 6
        return 7
    if g=='2619':return 9 if H>10 else 10
    if g=='632':return 11
    if g=='2777':return 12
    if g=='2754':return 13 if H>2.5 else 14
    if g=='2668':return 15
    if g in ('2778','2594','2151'):return 16
    if g=='2614':return 17
    if g=='2544':return 18
    raise ValueError(p)
def design(p,f):
    x,y,z=np.array(p['size'])/2
    corner=0.;skew=0.
    if f==0:
        bands=[(-1, 0, 0), (-0.88, 0, 0), (-0.75, 0.25, 1), (-0.58, 0.95, 1), (-0.26, 0.85, 2), (-0.02, 0.42, 1), (0.22, 1, 1), (0.55, 0.72, 2), (0.74, 0.22, 1), (0.89, 0, 0), (1, 0, 0)];depth=0.47;pitch=6.2;pattern=[(0, 0), (0.11, 0), (0.25, 0.9), (0.46, 1), (0.6, 0.12), (0.78, 0.85), (0.95, 0)];lift=0.25;mode='pair';skew=0.68;corner=0
    elif f==1:
        bands=[(-1, 0, 0), (-0.92, 0, 0), (-0.8, 0.3, 1), (-0.62, 0.8, 1), (-0.18, 0.8, 2), (-0.08, 0.18, 1), (0.09, 0.18, 1), (0.31, 1, 2), (0.63, 1, 1), (0.82, 0.2, 1), (0.92, 0, 0), (1, 0, 0)];depth=0.3;pitch=8.2;pattern=[(0, 0), (0.12, 0), (0.2, 0.65), (0.42, 1), (0.51, 0.2), (0.75, 0.8), (0.89, 0)];lift=0.18;mode='longitudinal';skew=0.18;corner=0
    elif f==2:
        bands=[(-1, 0, 0), (-0.87, 0, 0), (-0.65, 0.84, 1), (-0.39, 1, 1), (-0.14, 0.25, 2), (0.14, 0.6, 1), (0.4, 1, 1), (0.62, 0.4, 2), (0.86, 0, 0), (1, 0, 0)];depth=0.2;pitch=3.15;pattern=[(0, 0), (0.12, 0), (0.28, 1), (0.5, 0.25), (0.66, 0.9), (0.86, 0)];lift=0.14;mode='double';skew=0.3;corner=0
    elif f==3:
        bands=[(-1, 0, 0), (-0.91, 0, 0), (-0.72, 0.86, 1), (-0.46, 0.86, 1), (-0.3, 0.3, 2), (-0.12, 0.64, 1), (0.31, 0.64, 1), (0.55, 1, 2), (0.72, 0.3, 1), (0.9, 0, 0), (1, 0, 0)];depth=0.43;pitch=4.75;pattern=[(0, 0), (0.09, 0), (0.21, 1), (0.35, 1), (0.53, 0.16), (0.67, 0.16), (0.83, 1), (0.94, 0)];lift=0.4;mode='double';skew=0.17;corner=0
    elif f==4:
        bands=[(-1, 0, 0), (-0.87, 0, 0), (-0.72, 0.2, 1), (-0.51, 1, 1), (-0.24, 0.8, 2), (0, 0.18, 1), (0.2, 0.92, 1), (0.47, 0.63, 2), (0.7, 0.25, 1), (0.86, 0, 0), (1, 0, 0)];depth=0.27;pitch=3.85;pattern=[(0, 0), (0.1, 0), (0.22, 0.88), (0.42, 1), (0.56, 0.2), (0.7, 0.85), (0.85, 0.6), (0.96, 0)];lift=0.22;mode='angular';skew=0.4;corner=0
    elif f==5:
        bands=[(-1, 0, 0), (-0.97, 0, 0), (-0.91, 0.3, 1), (-0.83, 0.3, 1), (-0.77, 0, 0), (-0.68, 1, 1), (-0.32, 1, 1), (-0.26, 0.2, 2), (-0.13, 0, 0), (-0.05, 0.87, 1), (0.29, 0.87, 2), (0.36, 0.2, 1), (0.49, 0, 0), (0.58, 1, 2), (0.82, 1, 1), (0.88, 0.3, 1), (0.96, 0, 0), (1, 0, 0)];depth=0.23;pitch=1.9;pattern=[(0, 0), (0.1, 0), (0.21, 0.8), (0.38, 1), (0.55, 0.2), (0.71, 1), (0.9, 0)];lift=0;mode='flat';skew=0;corner=0.1
    elif f==6:
        bands=[(-1, 0, 0), (-0.94, 0, 0), (-0.83, 0.8, 1), (-0.7, 0.8, 1), (-0.57, 0.16, 2), (-0.41, 1, 1), (-0.12, 1, 1), (0.03, 0.25, 2), (0.16, 0.25, 1), (0.28, 0.84, 1), (0.58, 0.84, 2), (0.7, 0, 0), (0.81, 0.5, 1), (0.91, 0.5, 2), (0.98, 0, 0), (1, 0, 0)];depth=0.3;pitch=2.3;pattern=[(0, 0), (0.09, 0), (0.18, 1), (0.31, 1), (0.46, 0.18), (0.61, 0.72), (0.74, 1), (0.92, 0)];lift=0;mode='flat';skew=0;corner=0.14
    elif f==7:
        bands=[(-1, 0, 0), (-0.96, 0, 0), (-0.91, 0.45, 1), (-0.85, 0.45, 1), (-0.77, 0, 0), (-0.66, 0.65, 1), (-0.54, 0.65, 1), (-0.41, 1, 2), (0.19, 1, 1), (0.32, 0.55, 1), (0.47, 0.55, 2), (0.62, 0, 0), (0.73, 0.78, 1), (0.84, 0.78, 2), (0.9, 0.25, 1), (0.97, 0, 0), (1, 0, 0)];depth=0.36;pitch=2.6;pattern=[(0, 0), (0.13, 0), (0.24, 1), (0.4, 1), (0.51, 0.35), (0.65, 0.35), (0.82, 0.8), (0.94, 0)];lift=0;mode='flat';skew=0;corner=0.19
    elif f==8:
        bands=[(-1, 0, 0), (-0.88, 0, 0), (-0.73, 0.95, 1), (-0.46, 0.95, 1), (-0.27, 0.22, 2), (-0.06, 0.75, 1), (0.21, 0.75, 1), (0.48, 0.15, 2), (0.68, 0.72, 1), (0.85, 0, 0), (1, 0, 0)];depth=0.23;pitch=3.1;pattern=[(0, 0), (0.11, 0), (0.2, 0.9), (0.31, 1), (0.43, 0.16), (0.58, 0.15), (0.72, 0.86), (0.9, 0)];lift=0.28;mode='grid';skew=0;corner=0
    elif f==9:
        bands=[(-1, 0, 0), (-0.95, 0, 0), (-0.89, 0.4, 1), (-0.82, 0, 0), (-0.78, 0, 0), (-0.71, 0.82, 1), (-0.51, 0.82, 1), (-0.46, 0, 0), (-0.4, 0, 0), (-0.33, 1, 1), (-0.09, 1, 2), (-0.04, 0.21, 1), (0.03, 0, 0), (0.1, 0.9, 2), (0.29, 0.9, 1), (0.35, 0, 0), (0.42, 0, 0), (0.49, 1, 1), (0.68, 1, 1), (0.73, 0, 0), (0.83, 0, 0), (0.9, 0.55, 1), (0.97, 0, 0), (1, 0, 0)];depth=0.31;pitch=2.4;pattern=[(0, 0), (0.08, 0), (0.22, 1), (0.39, 1), (0.47, 0.24), (0.58, 0.24), (0.77, 1), (0.9, 0)];lift=0;mode='flat';skew=0;corner=0.12
    elif f==10:
        bands=[(-1, 0, 0), (-0.93, 0, 0), (-0.82, 0.5, 1), (-0.68, 0.5, 1), (-0.52, 0.15, 2), (-0.35, 0.86, 1), (0.21, 0.86, 1), (0.35, 0.28, 2), (0.5, 1, 1), (0.7, 1, 1), (0.85, 0, 0), (1, 0, 0)];depth=0.38;pitch=3.7;pattern=[(0, 0), (0.09, 0), (0.17, 0.74), (0.32, 1), (0.47, 0.2), (0.6, 0.2), (0.72, 1), (0.89, 0)];lift=0;mode='flat';skew=0;corner=0.22
    elif f==11:
        bands=[(-1, 0, 0), (-0.9, 0, 0), (-0.73, 0.42, 1), (-0.54, 0.9, 1), (-0.29, 0.9, 2), (-0.13, 0.22, 1), (0.18, 0.64, 1), (0.47, 0.64, 2), (0.62, 0.25, 1), (0.86, 0, 0), (1, 0, 0)];depth=0.24;pitch=3.25;pattern=[(0, 0), (0.1, 0), (0.24, 1), (0.41, 1), (0.52, 0.12), (0.68, 0.7), (0.84, 1), (0.94, 0)];lift=0.3;mode='longitudinal';skew=0;corner=0
    elif f==12:
        bands=[(-1, 0, 0), (-0.94, 0, 0), (-0.8, 0.96, 1), (-0.61, 0.96, 1), (-0.48, 0.25, 2), (-0.29, 0.8, 1), (0.16, 0.8, 1), (0.31, 0.4, 2), (0.44, 1, 1), (0.67, 1, 1), (0.82, 0.18, 2), (0.95, 0, 0), (1, 0, 0)];depth=0.17;pitch=2.8;pattern=[(0, 0), (0.09, 0), (0.19, 0.9), (0.37, 1), (0.53, 0.14), (0.66, 0.8), (0.8, 0.7), (0.92, 0)];lift=0;mode='flat';skew=0;corner=0.12
    elif f==13:
        bands=[(-1, 0, 0), (-0.95, 0, 0), (-0.83, 0.44, 1), (-0.68, 0.44, 1), (-0.53, 0.15, 2), (-0.36, 1, 1), (0.02, 1, 1), (0.14, 0.4, 2), (0.28, 0.4, 1), (0.43, 0.88, 1), (0.64, 0.88, 2), (0.79, 0.2, 1), (0.94, 0, 0), (1, 0, 0)];depth=0.31;pitch=3.0;pattern=[(0, 0), (0.12, 0), (0.22, 1), (0.39, 1), (0.47, 0.15), (0.56, 0.15), (0.69, 0.8), (0.86, 1), (0.93, 0)];lift=0;mode='flat';skew=0;corner=0.17
    elif f==14:
        bands=[(-1, 0, 0), (-0.9, 0, 0), (-0.76, 0.45, 1), (-0.6, 0.9, 1), (-0.3, 0.9, 2), (-0.12, 0.2, 1), (0.14, 0.72, 1), (0.39, 0.72, 2), (0.53, 0.28, 1), (0.72, 0.84, 1), (0.9, 0, 0), (1, 0, 0)];depth=0.28;pitch=4.1;pattern=[(0, 0), (0.1, 0), (0.21, 0.8), (0.38, 1), (0.48, 0.2), (0.62, 0.2), (0.76, 1), (0.93, 0)];lift=0.32;mode='grid';skew=0;corner=0
    elif f==15:
        bands=[(-1, 0, 0), (-0.95, 0, 0), (-0.84, 0.6, 1), (-0.68, 0.6, 1), (-0.58, 0.18, 2), (-0.39, 0.9, 1), (-0.06, 0.9, 1), (0.09, 0.25, 2), (0.22, 0.25, 1), (0.32, 1, 1), (0.65, 1, 2), (0.81, 0.18, 1), (0.94, 0, 0), (1, 0, 0)];depth=0.25;pitch=3.4;pattern=[(0, 0), (0.09, 0), (0.19, 0.86), (0.35, 1), (0.45, 0.25), (0.54, 0.25), (0.69, 1), (0.82, 0.86), (0.94, 0)];lift=0;mode='flat';skew=0;corner=0.11
    elif f==16:
        bands=[(-1, 0, 0), (-0.93, 0, 0), (-0.82, 0.95, 1), (-0.62, 0.95, 1), (-0.48, 0.18, 2), (-0.3, 0.18, 1), (-0.08, 0.8, 1), (0.37, 0.8, 2), (0.52, 0.23, 1), (0.69, 0.88, 1), (0.86, 0, 0), (1, 0, 0)];depth=0.27;pitch=3.6;pattern=[(0, 0), (0.11, 0), (0.25, 0.8), (0.43, 1), (0.51, 0.1), (0.59, 0.1), (0.74, 1), (0.84, 0.8), (0.95, 0)];lift=0.34;mode='pair';skew=0;corner=0
    elif f==17:
        bands=[(-1, 0, 0), (-0.95, 0, 0), (-0.86, 0.7, 1), (-0.74, 0.7, 1), (-0.63, 0, 0), (-0.53, 0.95, 1), (-0.26, 0.95, 1), (-0.17, 0, 0), (-0.05, 0, 0), (0.07, 0.75, 1), (0.31, 0.75, 2), (0.43, 0, 0), (0.56, 0.96, 1), (0.78, 0.96, 2), (0.89, 0.24, 1), (0.97, 0, 0), (1, 0, 0)];depth=0.17;pitch=1.8;pattern=[(0, 0), (0.09, 0), (0.19, 0.85), (0.4, 1), (0.57, 0.1), (0.69, 0.8), (0.87, 0)];lift=0;mode='flat';skew=0;corner=0.09
    elif f==18:
        bands=[(-1, 0, 0), (-0.96, 0, 0), (-0.87, 0.4, 1), (-0.75, 0.4, 1), (-0.66, 0, 0), (-0.56, 0.86, 1), (-0.28, 0.86, 1), (-0.19, 0.25, 2), (-0.09, 0.25, 1), (0.03, 1, 1), (0.32, 1, 2), (0.46, 0.25, 1), (0.59, 0.25, 1), (0.72, 0.75, 2), (0.85, 0.75, 1), (0.94, 0, 0), (1, 0, 0)];depth=0.36;pitch=2.45;pattern=[(0, 0), (0.08, 0), (0.18, 0.88), (0.28, 1), (0.42, 0.08), (0.58, 0.08), (0.69, 1), (0.82, 0.88), (0.93, 0)];lift=0;mode='flat';skew=0;corner=0.18
    else: raise ValueError(f)
    depth=min(depth,x*.42,z*.42)
    lift=min(lift,2*y*.58)
    def axis(half):
        # mirrored coordinates on opposite faces, matching the exact
        # bottom grid to the perimeter edge segmentation, no T-junction.
        L=2*half;margin=min(.35,L*.07);count=max(1,round((L-2*margin)/pitch));span=(L-2*margin)/count
        Q=[(-half,0.)]
        for i in range(count):
            for t,k in pattern:Q.append((-half+margin+(i+t)*span,k))
        Q.extend([(half-margin,0.),(half,0.)])
        assert all(Q[i+1][0]>Q[i][0] for i in range(len(Q)-1))
        return Q
    X,Z=axis(x),axis(z)
    spec=[]
    # All four ordered faces align with exact lower/upper footprint.
    # During intermediate height bands alone, corners chamfer inward and
    # long closed girder bays rake tangent to their visible side.
    for v,k in X[:-1]:spec.append((np.array([v,-z]),np.array([0,1]),k,np.array([1,0])))
    for v,k in Z[:-1]:spec.append((np.array([x,v]),np.array([-1,0]),k,np.array([0,1])))
    for v,k in X[::-1][:-1]:spec.append((np.array([v,z]),np.array([0,-1]),k,np.array([-1,0])))
    for v,k in Z[::-1][:-1]:spec.append((np.array([-x,v]),np.array([1,0]),k,np.array([0,-1])))
    R=[];V=[];T=[];M=[]
    for h,s,m in bands:
        ring=[]
        for a,n,k,u in spec:
            gap=min(v[0]-w[0] for w,v in zip(X[:-1],X[1:])) if u[0] else min(v[0]-w[0] for w,v in zip(Z[:-1],Z[1:]))
            rake=min(skew,gap*.38)
            qv=a+n*depth*k*s+u*rake*k*h*s
            if abs(abs(a[0])-x)<1e-9 and abs(abs(a[1])-z)<1e-9:
                qv=qv-np.sign(a)*min(corner,min(x,z)*.10)*s
            ring.append([qv[0],h*y,qv[1]])
        R.append(np.asarray(ring))
    def tri(a,b,c,m):
        area=np.linalg.norm(np.cross(b-a,c-a))
        assert area>1e-10,(p['id'],a,b,c)
        i=len(V);V.extend([a,b,c]);T.append([i,i+1,i+2]);M.append(m)
    N=len(spec)
    for l in range(len(R)-1):
        a,b=R[l:l+2];col=bands[l][2]
        for i in range(N):
            j=(i+1)%N
            k=max(spec[i][2],spec[j][2]);m=col if k>.05 else (2 if abs(bands[l][0])<.85 else col)
            tri(a[i],b[i],a[j],m);tri(a[j],b[i],b[j],m)
    # Genuine underside heightfield bounded inside stock envelope, with
    # all boundary points y=-halfheight. The three-dimensional ribs and
    # recessed patches are part of single closed connected mesh.
    B=np.zeros((len(X),len(Z),3))
    def factor(i,j,kx,kz):
        if i in (0,len(X)-1) or j in (0,len(Z)-1):return 0.
        if mode=='grid':return min(kx,kz)
        if mode=='double':return min(kx,1-abs(2*kz-1)*.65)
        if mode=='transverse':return kx*(.75+.25*kz)
        if mode=='longitudinal':return kz*(.70+.30*kx)
        if mode=='pair':return min(kx,1-abs(2*kz-1)*.70)
        if mode=='angular':return min(kx,kz)*(.6+.4*(i%2))
        return 0.
    for i,(xx,kx) in enumerate(X):
        for j,(zz,kz) in enumerate(Z):
            B[i,j]=[xx,-y+lift*factor(i,j,kx,kz),zz]
    if lift>0:
        for i in range(len(X)-1):
            for j in range(len(Z)-1):
                a,b,c,d=B[i,j],B[i+1,j],B[i+1,j+1],B[i,j+1]
                m=3 if np.mean([a[1],b[1],c[1],d[1]])>-y+lift*.3 else 2
                tri(a,b,c,m);tri(a,c,d,m)
    else:
        for i in range(N):
            tri(np.array([0,-y,0]),R[0][i],R[0][(i+1)%N],0)
    for i in range(N):
        tri(np.array([0,y,0]),R[-1][(i+1)%N],R[-1][i],0)
    return np.asarray(V),np.asarray(T),np.asarray(M),[{} for b in bands]
# Whole-owner gate: actual native hidden sibling exists for two selected
# fragments; hold both entire stable owners and all four current rows.
count=collections.Counter(r['piece'] for r in D['rows'])
exactBy={r['piece']:r for r in D['rows'] if count[r['piece']]==1}
ownerFamily={p['id']:family({**p,'size':[2*t for t in exactBy[p['id']]['half']]}) for p in D['group'] if count[p['id']]==1 and all(r['priorHashMatch'] and r['far'] and r['phone'] and not r['inside'] and not r['hull'] and not r['was'] and not r['near'] and r['since'] is None and r['squeezeMax']==0 and not r['skyline'] for r in D['rows'] if r['piece']==p['id'])}
FAMILIES=[(name,'+'.join(sorted({p['g'] for p in D['group'] if ownerFamily.get(p['id'])==i})),[p['id'] for p in D['group'] if ownerFamily.get(p['id'])==i],desc) for i,(name,desc) in enumerate(FAMILY)]
selected=[r for r in D['rows'] if r['piece'] in ownerFamily];held=[r for r in D['rows'] if r['piece'] not in ownerFamily]
assert all(r['piece'] not in ownerFamily for r in held), 'whole stable owners held if any split fragment'
assert all(r['priorHashMatch'] and r['far'] and r['phone'] and not r['inside'] and not r['hull'] and not r['was'] and not r['near'] and r['since'] is None and r['squeezeMax']==0 and not r['skyline'] for r in selected)
# Worker register guard: search exact actual worker owners and confirm no closed
# worker views share any chosen stable ID; full front guard separately checked.
viewhits={};register_files={}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
    register_files[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
    for c in json.load(gzip.open(f)):
        for row in c['rows']:
            for o in row['o']:
                if str(o[1]) in ownerFamily:viewhits[str(o[1])]=viewhits.get(str(o[1]),0)+1
assert len(register_files)==22 and not viewhits,viewhits
assert any(len(v[2]) for v in FAMILIES)
models=[];fits=[];allV=[];allT=[];allC=[];allTags=[];stockV=[];stockT=[];stockC=[];stockTags=[];vo=so=0

def dedup(V,T,M,mem):
    # Coincident oriented tris arise at intersecting member joints; retain only
    # the first same-winding triangle. Not a solid union/collision hull.
    S=set();keep=[]
    for i,t in enumerate(V[T]):
        q=[tuple(x) for x in np.round(t,6)]
        k=min(tuple(q[z:]+q[:z]) for z in range(3))
        if k not in S:S.add(k);keep.append(i)
    if len(keep)==len(T):return V,T,M,mem
    q=V[T[keep]].reshape(-1,3);return q,np.arange(len(q)).reshape(-1,3),M[keep],mem
for p in sorted([p for p in D['group'] if p['id'] in ownerFamily],key=lambda p:(ownerFamily[p['id']], FAMILIES[ownerFamily[p['id']]][2].index(p['id']))):
    f=ownerFamily[p['id']];name,group,ids,desc=FAMILIES[f]
    # All selected stable owners emit one whole native source box. A few
    # slab pieces have a deliberate stock 1 cm top raise during native build;
    # exact emitted source OBB takes precedence over authored raw dimensions.
    rows=[r for r in selected if r['piece']==p['id']];assert len(rows)==1
    exact=rows[0]
    p={**p,'authoredSize':p['size'],'authoredCenter':p['c'],'size':[2*t for t in exact['half']],'c':exact['center'],'nativeRot':exact['rot']}
    half=np.array(p['size'])/2
    V,T,M,mem=design(p,f); mat=matcolors(p)
    if False:
        # Opaque visual shell variants use native owner color; material values
        # differ as masonry, fascia, and shadow (not recolor model variants).
        mat=[mat[0],mat[1],np.clip(mat[0]*.92+np.array([.055,.043,.029]),0,1),mat[3],mat[4]]
    path=P/(name+'.glb')
    if not any(m['id']==name for m in models):
        sha=export(path,p,V,T,M,mat)
        norm=np.round(V/half,6).astype('<f4')
        models.append(dict(id=name,file=path.name,description=desc,group=group,piece=p['id'],sourceOwners=ids,sha256=sha,normalizedGeometrySHA256=hashlib.sha256(norm.tobytes()).hexdigest(),candidateTriangles=len(T),half=half.tolist(),shellBands=len(mem)))
    q=matrix(p);c=np.asarray(p['c'])
    for r in [r for r in selected if r['piece']==p['id']]:
        h=np.array(r['half']);rel=(np.array(r['center'])-c)@q;lo=rel-h;hi=rel+h
        assert np.all(lo>=-half-.00002) and np.all(hi<=half+.00002),(p['id'],lo,hi,half)
        assert np.max(np.abs(lo+half))<.0001 and np.max(np.abs(hi-half))<.0001, (p['id'],lo,hi,half)
        a,b,m=V,T,M;world=(a@q.T+c).astype('<f4')
        loc=(world-c)@q
        over=float(np.max(np.maximum(lo-loc,loc-hi)));assert over<.0001
        stock=np.array(r['nativeMesh']['pos']).reshape(24,3).astype('<f4');stockidx=np.array(r['nativeMesh']['idx']).reshape(-1,3)
        actual=(stock-c)@q; actual_over=float(np.max(np.maximum(lo-actual,actual-hi)))
        assert actual_over<.0001,actual_over
        # True upper plane of the original solid owner; interior cell cut at y
        # is NOT a separate roof. Do not count generated interior cross section
        # as an exact original roof.
        realTop=bool(abs(hi[1]-half[1])<.00002)
        toparea=sum(np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))*.5 for t in world[b] if np.all(abs(t[:,1]-(r['center'][1]+h[1]))<.0001))
        if realTop:
            stocktop=stock[abs(stock[:,1]-(r['center'][1]+h[1]))<.0001];candtop=world[abs(world[:,1]-(r['center'][1]+h[1]))<.0001]
            assert len(candtop)>0
            topcorner=max(min(np.linalg.norm(s-candtop,axis=1)) for s in stocktop);assert topcorner<.0001,topcorner
            assert abs(toparea-4*h[0]*h[2])<.009,(p['id'],r['cell'],toparea,4*h[0]*h[2])
        else:topcorner=None
        colors=np.asarray([np.r_[mat[k],1] for k in m for _ in range(3)])
        prior=r['prior']
        fit=dict(design=name,group=p['g'],piece=p['id'],pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],stockTriangles=len(stockidx),candidateTriangles=len(b),candidateVertices=len(world),priorSourceRayHits=(prior['clearFAR'] if prior else 0),priorExactRankRow=bool(prior),previousRow=(prior['row'] if prior else None),previousPieceIndex=(prior['pieceIndex'] if prior else None),sourceEnvelopeMaxOverrunM=over,stockEnvelopeMaxOverrunM=actual_over,sourceTopPreserved=realTop,maxTopCornerErrorM=(float(topcorner) if topcorner is not None else None),sourceTopAreaM2=(float(toparea) if realTop else 0),stockTopAreaM2=(float(4*h[0]*h[2]) if realTop else 0),shellBands=len(mem),clipLocalMin=lo.tolist(),clipLocalMax=hi.tolist(),guardByLens=r['guardByLens'])
        fits.append(fit);allV.append(world);allT.append(b+vo);allC.append(colors);allTags.extend([f+1]*len(b));vo+=len(world)
        stockV.append(stock);stockT.append(stockidx+so);stockC.append(np.tile(np.r_[srgb(D['palette'][p['look']['tint']]),1],(len(stock),1)));stockTags.extend([f+1]*len(stockidx));so+=len(stock)
def save(name,V,C,I,tags):
    np.asarray(np.concatenate(V),dtype='<f4').tofile(W/(name+'-pos.bin'));np.asarray(np.concatenate(C),dtype='<f4').tofile(W/(name+'-rgba.bin'));np.asarray(np.concatenate(I),dtype='<u4').tofile(W/(name+'-idx.bin'));np.asarray(tags,dtype='u1').tofile(W/(name+'-tags.bin'))
save('stock-target',stockV,stockC,stockT,stockTags);save('candidate',allV,allC,allT,allTags)
def wr(n,x): (P/n).write_text(json.dumps(x,indent=2)+'\n')
def gz(n,x): (P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0))
wr('representatives.json',models);gz('placements.json.gz',fits)
gz('candidate-scene.json.gz',dict(scope='source-matched original owners only; render-only FAR candidates, not installed',positions=np.concatenate(allV).ravel().tolist(),indices=np.concatenate(allT).ravel().tolist(),linearColors=np.concatenate(allC).ravel().tolist(),triangleFamily=allTags))
gz('held-native-rows.json.gz',held)
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=sorted({r['group'] for r in fits}),selectedNativeRows=len(selected),targetUniqueSourcePieces=len(ownerFamily),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=register_files,registeredClosedViews=0,priorRankedSourceRows=sum(r['priorExactRankRow'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits if r['maxTopCornerErrorM'] is not None),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No changes to stock near/collision or roof/top. Dynamic whole-owner gate for near/card cover required. All worker-conditional rows excluded. Horizontal-only existing opaque decks admitted with unchanged original upper plane and perimeter. Sculpted soffit interior is visual-only, not a change to near/collision; exact stock top and bottom perimeter preserved. These are optional FAR art GLBs; no runtime stitching or gameplay tested.',memberOverlapNote='Single watertight perimeter-banded opaque render shell with inward-only geometric soffit relief and original upper/lower boundary; no collision update.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
