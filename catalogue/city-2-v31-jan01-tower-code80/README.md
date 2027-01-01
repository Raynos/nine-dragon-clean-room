# White Wards 4931: coherent ceramic ward fronts, exact original city

**Main source pin:** 9354cb494088c0af2cf7a01f7832feefa5a6b6a3. **Packed public source release SHA256:** 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Fresh Jan 1 2027 from current source. Art candidates only; never a main or gameplay claim.

## Why this exists

The real round cylinder is visible in several authored district-crossing views. Its small source plaster and window cells are already populated; replacing them with a separate skyline would destroy the existing city's identity. This proposal is a **material-only** opt-in for exactly the existing code80 outward source radial faces. It deliberately does **not** edit code16 transfer-deck structures (separate root treatment), roofs, close rendering, worker apertures or lighting. No new building, no new GLB/model count. Older art already fitted parts of this same tower, so 782 source owner references are not a novel-owner count.

Two source-aligned materials were explored: A uses warm ochre transfer bands, mineral ceramic and jade spines; B uses terracotta/cast cladding. The same azimuth phase (12 radial structural bays, source center 0,-140), six-storey 19.2m transfer group, and 6.4m minor course is continuous across original native box boundaries. All existing aperture/window household diversity remains. Style A is the first **candidate** for review, not a visual quality signoff. The source paint rhythm becomes somewhat more coherent, but the already-populated tower is not transformed into a new city. Big blank existing concrete bands and cliffs need their distinct material treatments.

## Exact source and guard scope

- 782 exact whole original code80 owners with original packed radial outward front, 50,161.96 m² original vertical surface, 15,090.83 m² conservative opaque atlas support (not actual visible or installed area). Source aperture/worker data is derived entirely from the public packed city release and original public front register.
- Original geometry position, normal, index, native window coordinate/phase, source cap, inside and collision are unchanged. Excludes cut/inside/near/possible district cover/skyline source targets. Identical geometry for stock and candidate, only an additional UV mask attribute and optional shader.
- 4,915 actual packed worker guard address records, including 4,765 closed hole records. Actual worker holes/shutters and exact Hung fixture projections expanded by conservative physical margin + full atlas texel, original walked/door/balcony bays protected entirely. Nominal native phases, hole/fixture masks and optical guard are also preserved. 3,486,485 guard texels exactly zero. Independently checked 4,800 actual packed worker holes, 3,072 physical fixtures, 469 whole walked/fill bays and 7,274 nominal source openings: 3,386,534 texel-overlap tests, zero violations. Compact R8 nearest-sampled atlas; no mipmap, tile edges held, all non-target UVs map to reserved zero texel.
- Original source semantic window/rim/rail/shutter/washing/cooler/hood/pipe/balcony shade/sill bounce/wept/gap guard applies *again* in the optional native shader, before any candidate weight. No new lamps or window semantics.

## Evidence (actual source CPU geometry, simplified palette proxy, not gameplay)

![Actual current source original Train Bridge eye, matched geometry](golden-train-bridge-matched-opaque-ward.jpg)
![Actual current source original Golden Carp eye, matched geometry](zone-golden-carp-matched-opaque-ward.jpg)
![Actual current source original Tea Hill eye, matched geometry](golden-tea-hill-matched-opaque-ward.jpg)

| Actual current authored lens | Source triangles | Original target first hits | A significant ≥8/255 | B significant ≥8/255 | Protected/off-target changed |
|---|---:|---:|---:|---:|---:|
| Train Bridge | 498,214 | 97,307 | 17,135 | 17,421 | 0 |
| Golden Carp | 327,852 | 146,119 | 25,878 | 27,124 | 0 |
| Tea Hill | 456,414 | 47,548 | 6,023 | 6,078 | 0 |
| Whole City | 1,425,187 | 429 | 9 | 6 | 0 |

The native stock CPU context conservatively keeps other potential cover source pieces as occluders and excludes those owners from editable scope; no rendered-on-top invented buildings. Dynamic dressing, actual lighting, weather and player absent. Full native source renderer Vite preflight compiled successfully; actual WebGPU result remains a separate test. No gameplay integration or FPS claims.

## Reproduce

The attached implementation scripts are in reproduce/; the original candidate source patch is ward-surface.ts plus two unified optional diffs. Exact source extraction is read-only. owner-register.json.gz contains fictional game's public source owner/window/fixture rows; packed-worker-guard-addresses.json.gz the exact derived public source addresses; ward-mask-layout.json and ward-opacity-mask.r8.gz deterministic generated opaque mask. No private data, no credentials or user media. native-source-receipt.json gives current source dependency SHA256s and exact original source camera cell data hashes.

For a clean reproduction, place the scripts in a working folder, use exact checked source tar and release, adapt preview.mjs and Vite config paths to that folder (source symlink + deps); run extract-current.mjs SOURCE CITY.GZ WORK, build-atlas.py WORK, compile and run raster on each recorded original camera, then shade-current.py WORK. gpu-prep.mjs independently rebuilds exact original stock arrays; preview.mjs uses actual source Whole/Joined and an opt-in material with fixed single-sample input and source semantic-mask audit. Input compiled geometry data is regenerated locally, not bundled in public art. Native preflight reads real current source exact arrays; actual WebGPU proof still independent. See integration note below.

## Integration guard

Default off. Do not globally apply to code80 or geometry solely by proximity to the cylinder. At source native stream admission, verify exact current owner (piece, sourceNth, sourceCell, sourceHash) and outward face coordinates; only original FAR desktop/phone-eligible, non-overridden facets. Put the wardUV attribute on every slot sharing the optional source material layout, default to the reserved zero texel, and add only per-face exact atlas coordinates. Keep near/worker material original. Original shade and emissive path must be bit-exact in no-op and restored controls. Independent actual native GPU source scene and packed guard audit must approve, then actual integrated gameplay views/handoff and device memory/performance need their own test. No other source modifications required or authorized by this proposal.
