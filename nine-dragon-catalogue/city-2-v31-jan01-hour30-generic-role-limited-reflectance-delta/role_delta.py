"""Generic signed, role-limited reflectance texture deltas.
The caller supplies physical role and coverage masks. No renderer, model, data or file I/O.
"""
import math
import numpy as np


def area_resample(values, width, height):
    """Box integration of a piecewise constant texel grid, evaluated in float64."""
    x = np.asarray(values)
    if x.ndim != 3 or not np.isfinite(x).all() or min(width, height) < 1:
        raise ValueError("expected finite HxWxC values and positive output dimensions")
    h, w, _ = x.shape
    integral = np.pad(x.cumsum(0, dtype=np.float64).cumsum(1, dtype=np.float64),
                      ((1, 0), (1, 0), (0, 0)))
    xx, yy = np.meshgrid(np.linspace(0, w, width + 1), np.linspace(0, h, height + 1))
    i, j = np.floor(xx).astype(int), np.floor(yy).astype(int)
    ii, jj = np.minimum(i + 1, w), np.minimum(j + 1, h)
    f, g = (xx - i)[..., None], (yy - j)[..., None]
    samples = (integral[j, i]*(1-f)*(1-g) + integral[j, ii]*f*(1-g)
               + integral[jj, i]*(1-f)*g + integral[jj, ii]*f*g)
    return ((samples[1:, 1:] - samples[:-1, 1:] - samples[1:, :-1]
             + samples[:-1, :-1]) / ((w / width)*(h / height))).astype(np.float32)


def build_role_delta(reference, emission, coverage, opaque_no_alpha, target, levels=10):
    """Build immutable premultiplied reference/emission mips and signed RGB edit mips.

    RGB reflectance is linear and bounded [0,1]. Coverage is [0,1].
    opaque_no_alpha must already exclude mixed-alpha and non-target surfaces.
    Texels with partial coverage or nonzero emission are also excluded.
    target is a pure RGB float32 array transform. Independent mip dimensions are
    ceil(base_dimension / 2**level).
    """
    rgb = np.asarray(reference, np.float32)
    light = np.asarray(emission, np.float32)
    alpha = np.asarray(coverage, np.float32)
    admit = np.asarray(opaque_no_alpha, bool)
    if (rgb.ndim != 3 or rgb.shape[2] != 3 or light.shape != rgb.shape
        or alpha.shape != rgb.shape[:2] or admit.shape != alpha.shape or levels < 1):
        raise ValueError("RGB, emission, coverage and role-mask dimensions disagree")
    if (not all(np.isfinite(x).all() for x in (rgb, light, alpha))
        or np.any((rgb < 0) | (rgb > 1)) or np.any(light < 0)
        or np.any((alpha < 0) | (alpha > 1))):
        raise ValueError("invalid linear reflectance, nonnegative emission or coverage")
    old = rgb.copy()
    immutable_light = light.copy()
    immutable_alpha = alpha.copy()
    mask = admit & (alpha == 1) & ~np.any(light != 0, axis=2)
    requested = np.asarray(target(old.copy()), np.float32)
    if requested.shape != old.shape or not np.isfinite(requested).all():
        raise ValueError("target must return matching finite RGB")
    candidate = old.copy()
    candidate[mask] = np.clip(requested[mask], 0, 1)
    delta = np.zeros_like(old)
    delta[mask] = candidate[mask] - old[mask]
    premul = old * alpha[..., None]
    premul_light = immutable_light * immutable_alpha[..., None]
    premul_delta = delta * alpha[..., None]
    protected = premul * (~mask)[..., None]
    result = []
    H, W = alpha.shape
    worst_linear_error = 0.0
    worst_half_error = 0.0
    for level in range(levels):
        w, h = max(1, math.ceil(W / 2**level)), max(1, math.ceil(H / 2**level))
        resample = lambda a: a if level == 0 else area_resample(a, w, h)
        base = resample(np.concatenate([premul, alpha[..., None]], axis=2)).astype("<f2")
        glow = resample(np.concatenate([premul_light, alpha[..., None]], axis=2)).astype("<f2")
        role = resample(mask.astype(np.float32)[..., None])[..., 0]
        signed = resample(premul_delta)
        signed[role <= 0] = 0
        signed_half = signed.astype("<f2")
        signed_half[signed_half == 0] = np.float16(0)
        assert np.all(signed_half[role <= 0].view("<u2") == 0)
        check = resample((candidate * alpha[..., None]) * (~mask)[..., None])
        assert np.array_equal(resample(protected), check)
        ideal = resample(candidate * alpha[..., None])
        worst_linear_error = max(worst_linear_error,
                                 float(np.max(np.abs(resample(premul)+signed-ideal))))
        worst_half_error = max(worst_half_error,
                               float(np.max(np.abs(signed.astype(np.float32)-signed_half))))
        result.append(dict(reference=base, emission=glow, delta=signed_half,
                           role_fraction=role))
    assert np.array_equal(rgb, old) and np.array_equal(light, immutable_light)
    assert np.array_equal(alpha, immutable_alpha)
    return dict(mask=mask, levels=result, max_linear_error=worst_linear_error,
                max_half_quantization_error=worst_half_error)


def bilinear(values, uv):
    """Normalized center-to-center coordinates, with per-tile edge clamping."""
    a = np.asarray(values, np.float32)
    uv = np.clip(np.asarray(uv, np.float64), 0, 1)
    h, w = a.shape[:2]
    p = uv * np.array([w-1, h-1])
    lo = np.floor(p).astype(int)
    hi = np.minimum(lo+1, [w-1, h-1])
    x, y = lo.T
    X, Y = hi.T
    u, v = (p-lo).T
    return ((a[y, x]*(1-u)[:, None] + a[y, X]*u[:, None])*(1-v)[:, None]
            + (a[Y, x]*(1-u)[:, None] + a[Y, X]*u[:, None])*v[:, None]).astype(np.float32)


def sample_role_delta(levels, uv, lod, strength):
    """Trilinearly sample reference, emission, and signed edit using identical UV/LOD.
    Returns original coverage/emission unchanged. Not a GPU or native-shader guarantee.
    """
    uv = np.asarray(uv, np.float64)
    lod = np.clip(np.asarray(lod, np.float64), 0, len(levels)-1)
    low = np.floor(lod).astype(int)
    high = np.minimum(low+1, len(levels)-1)
    t = lod-low
    keys = {"reference":4, "emission":4, "delta":3, "role_fraction":1}
    first = {k:np.zeros((len(uv), n), np.float32) for k,n in keys.items()}
    second = {k:np.zeros((len(uv), n), np.float32) for k,n in keys.items()}
    for i, level in enumerate(levels):
        for indices, out in ((np.flatnonzero(low==i), first),
                             (np.flatnonzero(high==i), second)):
            if len(indices):
                for k in keys:
                    tile = level[k][..., None] if k == "role_fraction" else level[k]
                    out[k][indices] = bilinear(tile, uv[indices])
    s = {k:(first[k]*(1-t)[:, None]+second[k]*t[:, None]).astype(np.float32) for k in keys}
    strength = float(np.clip(strength, 0, 1))
    new = s["reference"].copy()
    if strength != 0:
        new[:, :3] += s["delta"]*strength
    assert np.all(s["delta"][s["role_fraction"][:,0] <= 0] == 0)
    return dict(reference=s["reference"], emission=s["emission"], edited=new,
                role_fraction=s["role_fraction"], delta=s["delta"])
