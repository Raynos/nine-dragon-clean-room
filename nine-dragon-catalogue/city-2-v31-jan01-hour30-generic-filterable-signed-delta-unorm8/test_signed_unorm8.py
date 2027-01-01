import json
import numpy as np
from signed_unorm8 import pack_signed_delta_mips,decode_filtered_normalized_rgb,decode_texels,payload_bytes
rng=np.random.default_rng(631)
h,w=31,47
role=np.ones((h,w),np.float32);role[:13,:19]=0;role[23:,:11]=0;role[12:16,21:25]=.25
delta=(rng.uniform(-1,1,(h,w,3))*np.array([.48,.31,.19])).astype(np.float32);delta[role==0]=0
# Discrete odd-size independent area integration using caller-provided mip grids.
def area(x,oh,ow):
    H,W=x.shape[:2]
    edges_y=np.linspace(0,H,oh+1);edges_x=np.linspace(0,W,ow+1)
    vy=np.maximum(0,np.minimum(edges_y[1:,None],np.arange(H)[None,:]+1)-np.maximum(edges_y[:-1,None],np.arange(H)[None,:]))
    vx=np.maximum(0,np.minimum(edges_x[1:,None],np.arange(W)[None,:]+1)-np.maximum(edges_x[:-1,None],np.arange(W)[None,:]))
    vy=vy/(H/oh);vx=vx/(W/ow)
    return np.einsum('yh,hwc,xw->yxc',vy,x,vx).astype(np.float32)
ds,rs=[],[]
for i in range(7):
    oh,ow=max(1,-(-h//(2**i))),max(1,-(-w//(2**i)))
    rd=area(delta,oh,ow);rr=area(role[...,None],oh,ow)[...,0];rd[rr==0]=0
    ds.append(rd);rs.append(rr)
p=pack_signed_delta_mips(ds,rs);step=p['step']
texerr=np.max([np.max(np.abs(decode_texels(q,step)-f),axis=(0,1)) for q,f in zip(p['mips'],ds)],axis=0)
assert np.all(texerr<=step*.5+2e-7)
assert all(np.all(q[m==0,:3]==128) for q,m in zip(p['mips'],rs))
def bilinear(v,xy):
    H,W=v.shape[:2]; x,y=np.clip(xy,0,1)*[W-1,H-1];i,j=int(x),int(y);I,J=min(W-1,i+1),min(H-1,j+1);u,t=x-i,y-j
    return ((1-u)*(1-t)*v[j,i]+u*(1-t)*v[j,I]+(1-u)*t*v[J,i]+u*t*v[J,I])
normalized=[q[...,:3].astype(np.float32)/np.float32(255) for q in p['mips']]
queries=list(zip(rng.random((10000,2)),rng.uniform(0,6,10000)))+[(rng.uniform(.01,.2,2),0.)for _ in range(200)]
errors=[];protected=0;mixed=0
for xy,lod in queries:
    i=int(lod);j=min(i+1,len(ds)-1);t=lod-i
    truth=(1-t)*bilinear(ds[i],xy)+t*bilinear(ds[j],xy);r=(1-t)*bilinear(rs[i],xy)+t*bilinear(rs[j],xy)
    f=((1-t)*bilinear(normalized[i],xy)+t*bilinear(normalized[j],xy)).astype(np.float32);q=decode_filtered_normalized_rgb(f,step)
    errors.append(np.abs(q-truth))
    if r==0:protected+=1;assert np.all(q==0)
    if 0<r<1:mixed+=1
err=np.array(errors);assert np.all(err.max(0)<=step*.5+5e-7)
bad=ds[0].copy();bad[0,0,0]=.01
try:pack_signed_delta_mips([bad],[rs[0]]);raise AssertionError("bad protected delta accepted")
except ValueError:pass
assert np.array_equal(decode_filtered_normalized_rgb(np.full(3,np.float32(128)/np.float32(255)),step),np.zeros(3,np.float32))
print(json.dumps({'status':'PASS_SYNTHETIC_CPU_ONLY','mip_levels':len(ds),'synthetic_base_texels':h*w,'filtered_uv_lod_samples':len(queries),'mixed_role_samples':mixed,'protected_only_samples_zero_exact':protected,'same_channel_step_for_all_mips':step.tolist(),'max_texel_error_by_channel':texerr.tolist(),'max_trilinear_error_by_channel':err.max(0).tolist(),'p95_trilinear_error_by_channel':np.quantile(err,.95,axis=0).tolist(),'bound_half_quantization_step':(step*.5).tolist(),'protected_nonzero_input_rejected':True,'theoretical_uncompressed_delta_storage':payload_bytes(p['mips']),'native_GPU_or_game_integration':False},indent=2))
