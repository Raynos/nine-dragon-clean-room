# V3.1 first-visible distant source surface priority

A supplemental code-grounded queue, not a model count, additional housing, shader change, or live image. Current source pinned b0ec1b3684f5fe68a23bcb1af2be871777c82794, release SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c.

The actual source is much too dense to rank purely by facade square metres or a sparse 36×22 coarse probe. This CPU geometric raster traces closest depth on every pixel of three unchanged authored source camera views (960×600 each), using emitted current source near/far stock Cells triangles with exact source IDs after undress. For the ranked list, keep only first-visible non-horizontal surfaces with camera distance >=90 m, an actual broad face of at least 30 m², and structural height at least 3 m. All paint types included. This avoids ranking a tiny decorative prop first and includes the actual visible broad wood, metal, concrete and existing apartment surfaces. Group 0 and unmapped groups are split by stable piece/row rather than counted as one imaginary building.

The three lenses produce 84 ranked source owner keys (not an invented 100 to fill the file limit); the first ten are shown below. This is a complementary diagnostic to the current source coarse visibility scout: stock triangle visibility, not complete live district replacement dressing, weather, character or production screen coverage. Selected groups are not guaranteed every row is visible; explicit first-visible source row/cell/stable piece lists and per-lens counts in the JSON are the candidate inputs. Target designs must preserve existing geometry ownership, housing identities, cuts, egress and collider layout. This rank does not reclassify structural window paint as apartments.

| Rank | Existing group | Actual counted pixels | Source lens |
|---:|---|---:|---|
| 1 | 2670 | 13,810 | Station Road |
| 2 | 5045 | 11,131 | Hanging Houses |
| 3 | 104 | 10,919 | Bridges |
| 4 | 124 | 8,199 | Bridges |
| 5 | 100 | 5,063 | Bridges |
| 6 | 2668 | 4,113 | Station Road |
| 7 | 5048 | 4,013 | Bridges |
| 8 | 2648 | 3,288 | Hanging Houses |
| 9 | 2155 | 3,205 | Hanging Houses |
| 10 | 2669 | 2,816 | Station Road |

Groups 2670, 104, 124, 2648 already received candidate macro-architecture work this hour; prioritize **5045** (more than three times the distant visible coverage of 2648), **100**, **2668**, **5048**, 2155 wood/paper wall, 2669, 5047, and 107/103 metal structural fields (paint38). The stock source area and ranking are lens-specific; do not extrapolate all districts blindly. This is not a replacement for the existing city-wide asset catalogue or top-100 commission list.

## Reproduce

Use a disposable workspace with exact MAIN and CITY paths, Node24, Three 187, Python NumPy/Pillow and C++17. CITY2_THREE_DIR and CITY2_NODE_MODULES point to installed local package directories, same as the source scout.

    P=/path/to/package
    WORK=/path/to/writable/work
    mkdir -p "$WORK"
    g++ -O3 -std=c++17 "$P/raster-owners.cpp" -o "$WORK/raster-owners"
    node --experimental-transform-types "$P/raster-owners.mjs" "$MAIN" "$CITY" "$P/route-lenses.json" "$WORK"
    OPENBLAS_NUM_THREADS=1 python "$P/rank-owners.py" "$WORK" "$P"

Native triangle context, source keys and camera fields are generated from the pinned source. Raw depth/geometry intermediates omitted to save storage, no new game assets or commits. The annotated monochrome graphic is a diagnostic not a gameplay photo; highlights are existing native source geometry only.
