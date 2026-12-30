# Hour 6 — exact native far mesh material carriers

Review candidate, explicitly **off by default**. Current source c7cd286cee4e531283634407392ca300b0b25588; packed release SHA-256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. This is one renderer/material candidate; no new design/model/GLB, no newly installed building or window, no GPU or production certification.

## What changes

The previous gate approach resolved identities with 32 per-face, world-coordinate fragment gates and added 50,497 WGSL bytes. It was too narrow and too expensive to scale comfortably. Here current source identity is resolved at native mesh construction. On the frozen archive only, a reversible far-only style variant is tagged on exactly 1,396 already-admitted paint-80 source rows (1,380 White Wards group 4931 and 16 Hanging Houses group 5045). The admission predicate rejects all hull, indoor, near-only, nonvertical-rotated, and wrong-owner entries. Exact physical row signatures include cell, native row, active post-undress owner index, group, center, half-extents, rotation, paint and original metadata. There are no source rows with paint codes 81/82 among all 339,794 admitted-or-near stock boxes. Desktop far stock has 99,892 boxes.

- Opt-in query: `?v31FarArt=yes`. Any other value, nonmatching release URL, or stock paint code 81/82 disables this pilot. No default shader changes. The patch is not applied to main.
- Alias 81/82 is encoded into the unused fourth component of the existing packed normal record on the four vertical faces only, preserving high far-end bit and xyz. Existing vertex weight, world position, paint/tint, normal xyz, index, collision and other original data remain stock. The aliases are decoded back to original paint 80 before the normal facade dispatch, then passed as an optional style tag to the far-only material. The near/shared material and near mesh retain the original stock logic. No per-vertex attribute, geometry or buffer capacity is added.
- New opaque color treatment uses 12.8 m four-storey registers and 25.6 m vertical fields; muted jade/stone for White Wards, sienna/ochre for Hanging Houses. Fade is zero below 120 m, full from 160 m onward. This is paint, not physical new recesses; no emissive additions. It protects every nonzero nominal stock window, frame, balcony, household fixture, drip/rain and gap mask, keeps stock lamp/shine path intact and remains under the original light.
- Alias semantics and array encoding must be reverified before porting to other archive versions or paint classes. This current source-signature table is ~257 KiB of raw TypeScript, 1,396 entries, loaded as an import (no claim that it is absent from the disabled bundle). Set creation is only after enabled mesh build; no additional geometry buffers. A real GPU still must compile the different far shader and measure frame cost; no claim that shader cost is zero.

## Native verification

Across desktop and phone, actual source Cells.make builds all 330 cells in stock/off, on and near modes. Each candidate changes exactly 22,336 marker bytes on 26 cells; after undoing those low bits the normal byte array matches stock exactly, and all other native buffers match outright. No changed vertex count or index count, no added bytes. 8,376 wrong-identity mutations per tier rejected. Native removal filters eliminate every target marker, leaving neighbors intact.

Actual source CityGround, FarView, Whole and Three 0.187 CPU BatchedMesh pass lifecycle proofs with a mock GPU upload queue: desktop reserve stays 78,636,792 bytes, phone 58,223,880 bytes, same complete draw spans for camera (21 desktop, 20 phone). Dirty removal clears markers after native rebuild, near admission hides far, restored data is reuploaded once and the same slot reappears. Physical source hash remains unchanged. This is a CPU lifecycle test, not GPU upload performance.

Offline Three 187 WGSL node code generation: default stock vertex and fragment hashes match exactly; original fragment 271,279 bytes, opt-in 273,254 (+1,975). Both have 79 texture sample sites and 66 derivative calls. Vertex code length remains 2,491; opt-in hash differs. No GPU shader validation, timing or live-game capture performed.

## Authored source-camera comparisons

Matched 960×600 CPU triangle depth projection uses exact native source geometry/admission (near+far), original source camera, same proxy light and nominal stock procedural window masks. This is not a game screenshot: no actual GPU shader, dynamic district dressing, worker fronts, weather, game shadows, postprocessing, dynamic actors or production acceptance. The clear scope is important.

| Source camera | Tagged far pixels | Protected | Changed opaque RGB | Full frame |
|---|---:|---:|---:|---:|
| Train Bridge (01) | 55,952 | 45,042 | 10,910 | 1.894% |
| Hanging Houses (02) | 0 | 0 | 0 | 0% |

Both have exactly equal protected and <=120 m RGB in the CPU diagnostic. Train Bridge tagged area consists of 55,706 group 4931 and 246 group 5045 first-hit pixels. White Wards is the direct positive trial. Hanging Houses is a **negative control**: its fixed lens streams the targeted walls near, so the far-only trial correctly leaves its view identical. The difference is intentionally modest after strong window-layer protection; no claim that this solves citywide gray boxes. Wider actual source cohorts, including New Tower 2700, should next be prioritized by admitted first-visible macro coverage and shape. Separately review a more prominent opaque structural fields/paint integration and native admitted source geometry changes.

## Reproduce

Node24, Three 0.187, Rapier/meshoptimizer equivalent pinned runtime, C++17, Python Pillow/NumPy; exact public pack. Set CITY2_THREE_DIR to Three package directory, CITY2_NODE_MODULES to dependencies root. These scripts use the pinned source checkout read-only. Use a disposable WORK path and copy package if regenerating its receipts.

```sh
P=/path/to/package
MAIN=/path/to/c7cd286-checkout
CITY=/path/to/878defec-city.gz
WORK=/path/to/scratch
mkdir -p "$WORK"
node --experimental-transform-types "$P/extract-carriers.mjs" "$MAIN" "$CITY" "$P"
python "$P/make-patch.py" "$MAIN" "$WORK/overlay"
git -C "$MAIN" apply --check "$P/v31-far-art.patch"
node --experimental-transform-types "$P/shader.mjs" "$MAIN" "$P/baseline-shader.json"
node --experimental-transform-types "$P/shader.mjs" "$MAIN" "$P/candidate-shader.json" "$WORK/overlay"
export CITY2_ART_OVERLAY="$WORK/overlay"
node --experimental-transform-types "$P/verify-carriers.mjs" "$MAIN" "$CITY" "$P"
node --expose-gc --experimental-transform-types "$P/verify-whole.mjs" "$MAIN" "$CITY" "$P"
g++ -O3 -std=c++17 "$P/raster-owners.cpp" -o "$WORK/raster-owners"
node --experimental-transform-types "$P/raster-owners.mjs" "$MAIN" "$CITY" "$P/route-lenses.json" "$WORK"
OPENBLAS_NUM_THREADS=1 python "$P/shade.py" "$WORK"
```

No transient raw buffers retained. Source and file receipts record exact inputs, pin and artifact hashes.
