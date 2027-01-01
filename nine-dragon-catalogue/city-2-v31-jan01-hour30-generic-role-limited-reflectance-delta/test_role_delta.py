import json
import numpy as np
from role_delta import area_resample, build_role_delta, sample_role_delta


def main():
    rng = np.random.default_rng(41319)
    rgb = rng.uniform(.03, .94, (17, 23, 3)).astype(np.float32)
    em = np.zeros_like(rgb)
    em[3:6, 7:12] = [1.2, .7, .2]
    coverage = np.ones(rgb.shape[:2], np.float32)
    coverage[:2, :] = 0
    coverage[12:14, 2:4] = .5
    role = np.ones_like(coverage, bool)
    role[:, 4:8] = False
    role[7:10, :] = False
    old = rgb.copy()
    old_em = em.copy()
    old_cov = coverage.copy()
    d = build_role_delta(rgb, em, coverage, role,
                         lambda x: x*np.array([1.12,.77,.93],np.float32)+.02, 8)
    mask = d["mask"]
    assert np.array_equal(mask, role & (coverage==1) & ~np.any(em!=0, 2))
    assert np.array_equal(rgb, old) and np.array_equal(em, old_em)
    assert np.array_equal(coverage, old_cov)
    assert d["max_linear_error"] < 2e-6 and d["max_half_quantization_error"] <= .000245
    assert (d["levels"][0]["delta"] < 0).any() and (d["levels"][0]["delta"] > 0).any()
    for p in d["levels"]:
        assert np.array_equal(p["reference"][...,3],p["emission"][...,3])
        assert np.all(p["delta"][p["role_fraction"]<=0].view("<u2")==0)
    uv = rng.random((8192, 2))
    lod = rng.uniform(0, 7, len(uv))
    # Explicit exact protected texel centers, not only stochastic coarse-mip samples.
    yy, xx = np.where(~mask)
    uv = np.concatenate([uv, np.column_stack([xx/(mask.shape[1]-1), yy/(mask.shape[0]-1)])])
    lod = np.concatenate([lod, np.zeros(len(xx))])
    a = sample_role_delta(d["levels"], uv, lod, 0)
    b = sample_role_delta(d["levels"], uv, lod, 1)
    assert np.array_equal(a["edited"],a["reference"])
    assert np.array_equal(a["reference"],b["reference"])
    assert np.array_equal(a["emission"],b["emission"])
    assert np.array_equal(a["edited"][:,3],b["edited"][:,3])
    unsupported = b["role_fraction"][:,0] <= 0
    assert unsupported.any() and np.array_equal(a["edited"][unsupported],b["edited"][unsupported])
    no_role = build_role_delta(rgb,em,coverage,np.zeros_like(role),lambda x:1-x,8)
    assert all(np.all(p["delta"].view("<u2")==0) for p in no_role["levels"])
    q=sample_role_delta(no_role["levels"],uv,lod,1)
    assert np.array_equal(q["edited"],q["reference"]) and not np.any(q["delta"])
    assert np.array_equal(area_resample(np.ones((7, 11, 3)),3,2),
                          np.ones((2,3,3),np.float32))
    z=np.arange(35,dtype=np.float32).reshape(5,7,1)
    assert abs(float(area_resample(z,1,1)[0,0,0])-float(z.mean()))<1e-6
    print(json.dumps({"status":"PASS","synthetic_base_texels":int(mask.size),
        "synthetic_admitted_texels":int(mask.sum()),"mip_levels":8,
        "sampled_uv_lod_pairs":len(uv),"zero_role_samples":int(unsupported.sum()),
        "original_reference_emission_coverage_unchanged":True,
        "signed_positive_negative":True,"zero_amount_exact":True,
        "max_float32_linear_reconstruction_error":d["max_linear_error"],
        "max_signed_half_quantization_error":d["max_half_quantization_error"]},
        indent=2))

if __name__ == "__main__":
    main()
