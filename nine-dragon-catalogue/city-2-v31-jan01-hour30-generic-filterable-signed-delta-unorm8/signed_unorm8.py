"""Generic CPU reference for packing signed RGB deltas in filterable RGBA8 UNORM."""
import numpy as np

def pack_signed_delta_mips(delta_mips, role_fractions):
    """One shared RGB scale across all mips and regions that can filter together.
    All zero-role texels must already have exact zero signed delta.
    Alpha is reserved 255; the original reference/coverage/emission stay separate.
    """
    if not delta_mips or len(delta_mips) != len(role_fractions):
        raise ValueError("one physical role fraction per delta mip required")
    levels=[]; roles=[]; peak=np.zeros(3,np.float32)
    for delta,role in zip(delta_mips,role_fractions):
        d=np.asarray(delta,np.float32); r=np.asarray(role,np.float32)
        if d.ndim!=3 or d.shape[-1]!=3 or r.shape!=d.shape[:2] or not min(d.shape[:2]):
            raise ValueError("expected HxWxRGB delta and matching role fraction")
        if not np.isfinite(d).all() or not np.isfinite(r).all() or np.any((r<0)|(r>1)):
            raise ValueError("invalid finite delta or role fraction")
        if np.any(d[r==0]!=0): raise ValueError("protected-only source texel has delta")
        peak=np.maximum(peak,np.max(np.abs(d),axis=(0,1)))
        levels.append(d); roles.append(r)
    step=(peak/np.float32(127)).astype(np.float32)
    divisor=np.where(step>0,step,np.float32(1))
    packed=[]
    for d,r in zip(levels,roles):
        q=np.clip(np.rint(d/divisor),-127,127).astype(np.int16)
        out=np.full((*d.shape[:2],4),255,np.uint8)
        out[...,:3]=(q+128).astype(np.uint8)
        assert np.all(out[r==0,:3]==128)
        packed.append(out)
    return {"step":step,"mips":packed}

def decode_filtered_normalized_rgb(sample,step):
    """Decode after linear texture and mip filtering; no sRGB transform."""
    s=np.asarray(sample,np.float32); step=np.asarray(step,np.float32)
    if s.shape[-1]!=3 or step.shape!=(3,):raise ValueError("RGB sample/scale required")
    return ((s*np.float32(255)-np.float32(128))*step).astype(np.float32)

def decode_texels(packed,step):
    return decode_filtered_normalized_rgb(np.asarray(packed,np.uint8)[...,:3].astype(np.float32)/np.float32(255),step)

def payload_bytes(mips):
    """Uncompressed theoretical delta texture payload only, not whole-scene memory."""
    n=sum(int(x.shape[0])*int(x.shape[1]) for x in mips)
    return {"texels":n,"rgba8_bytes":n*4,"rgba16f_bytes":n*8,"saving_fraction":.5}
