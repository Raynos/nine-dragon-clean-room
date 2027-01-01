# H23 existing original group0 perimeter ring: fixed2 source replay preflight

**CPU-only frozen preparation. No WebGPU was launched. No new GLBs, buildings, models, owner candidates, or push. Prior H22 Riverside/phone hardware-MSAA strict HOLD and incomplete desktop capture remain unchanged.** Source pin `854c5ef61bb0f3c9c8b8d782481c63d98c72c081` (same H20/H21/H22), immutable H22 100 complete owner candidates. The new policy is independent fixed single-sample render + deterministic linear resolve, not equivalent to hardware MSAA. Native source subset, not full gameplay.

The H22 source dependency closure of 679 original Git blobs, all 98 frozen H22 preflight files, 41 original shader mirror files, 37 compiled original source modules, and H22 exact phase/depth/parent shader patch are unchanged. Independent CPU reconstruction matches the entire frozen 960x600 source metric receipts exactly. Each crop is 560x350 of the original authored virtual960x600 source projection, selected before GPU by continuous original source physical geometry difference; raw fixed2 renders 1120x700 with the same original fov, quaternion, camera/lighting, source geometry arrays and context, with no new shader graph edits. Actual GPU target/context independent expected/readback at every mode and source CPU attribute retirement required.

| Lens | Source candidates visible in input | Original protected raw first-hit pixels (zero move) | Original off-target raw first-hit pixels (zero move) | Same-owner physical depth move | Original guard interior raw / derived | Original hole / fixture interior raw |
|---|---:|---:|---:|---:|---:|---:|
| Desktop Golden River | 12 | 85,092 | 569,946 | 9,911 | 47,199 / 10,291 | 18,445 / 1,808 |
| Desktop Riverside | 11 | 71,845 | 589,729 | 8,364 | 41,364 / 9,160 | 17,092 / 1,183 |
| Independent phone River | 12 | 85,092 | 569,946 | 9,911 | 47,199 / 10,291 | 18,445 / 1,808 |

CPU masks explicitly use original stock first-hit owners and clipped actual native worker physical hole/fixture rectangles plus original nominal guards; each physical rectangle eroded by exactly two raw pixels before GPU. Derived fixture interior contains only groups with all four source raw samples interior. The separate conservative projected original owner/depth footprint uses fixed 2px support. All fixture masks, exact raw source and projection, and independent CPU original metrics are hashed and frozen; no post-hoc sample removal. Review JPEGs are solely CPU source masks (not actual screenshots).

## Actual future strict capture

13 controls: cold original stock; three repeat original stock; optional stock no-depth/depth; two candidate no-depth; two candidate depth; restored optional stock depth; two restored original stock. Native WebGPU pipeline count must be 1, renderer samples=0, original original/optional no-op and repeated/restored complete raw RGB, native pre-tone RGBA16F, derived linear and derived RGB exact. Actual every target/context source GPU attribute byte equals independent expected array, all non-target slots/context and restored bytes exact. Candidate vs stock depth requires at least100 native raw and100 derived RGB pixels >=8, same H22 significance threshold; no any-pixel raw or derived movement off conservative original owner/depth supports, original guarded fixture raw RGB+pre-tone and derived RGB+linear exact. Any missing evidence/errors/mismatch stays HOLD. No threshold relaxation; stronger exact original/optional source no-op than H22 hardware policy. All raw captured images and same-render native half arrays archived; deterministic fixed row-major linear box mean and H22 macro exact CPU ACES/sRGB derived display independently validated by Python. Synthetic finite-array JS/Python independent byte identity is proven, not a real GPU proof.

## Ready command (ONLY after root explicitly releases exclusive GPU lane)

```bash
P=nd2-v31-hour23-ring-fixed2-preflight/review
F=nd2-v31-hour22-group0-arc-preflight/review
WORK=/tmp/nd2-h23-ring-fixed2-preflight
MAIN=/tmp/nd2-h21-main
OUT=/tmp/nd2-h23-ring-fixed2-actual-desktop-river
# Required actual future UTC deadline from root; do not use an expired example.
CHROME=/tmp/nd2-chrome-preflight/chrome-headless-shell-linux64/chrome-headless-shell \
ND2_DEADLINE_UTC_MS="$ROOT_LANE_DEADLINE_MS" \
bash "$P/run-h23-fixed-ring.sh" "$P" "$F" "$WORK" "$MAIN" "$OUT" desktop-river 2
```

Then `desktop-riverside` and `phone-river` separately with unique OUT folders if lane remains. Each run CPU verifies exact current pin, all679 source dependency paths and immutable source raw SHA before GPU. Scale1 separately prepared if necessary (not a substitute for a fixed2 claim). Unchanged H22 source inputs live in `$F/replay-inputs/<lens>/`; no need duplicate large archives. All actual outputs go `/tmp` due limited storage. Private Vite build already ready; rebuild CPU-only if needed:

```bash
python "$P/rebuild-h23-vite.py" "$P" "$F" "$WORK" "$MAIN" /tmp/nd2-stock-31ef/node_modules
```

`capture-fixed-webgpu.mjs` checkpoints each mode and respects hard lane deadline; `validate-fixed-ring.py` emits strict proof and labeled actual native/derived HOLD or PASS boards only for real available frames. If current main changed, stop and separately audit/rebase rather than stale rendering. H22 original fixed no-depth/depth source bytes remain exact. This preflight does not promote any result to full gameplay.
