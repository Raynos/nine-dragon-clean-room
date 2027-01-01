# Existing four tall housing shells and original transfer bases — far art candidate

Pinned main `1b237f686e71caf396917d14fcdac81e65257424`; packed native city `878defec` SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. No production renderer change or installed game assets. Candidate targets the existing city source only.

![Four original native group-only A/B inspections](03-four-existing-native-shells.jpg)

![Actual archived source dive view](01-four-towers-dive-9000ms-native-lens.jpg)

![Actual archived source wide view](01-four-towers-wide-2000ms-native-lens.jpg)

## Source identification and actual geometry

All eight exact source rows/IDs reconciled against current pin, including four actual homes and four actual associated concrete foundation pieces. Prior actual eight-lens rank data rejoined 5/5 exact exposed row identities with no unmatched/ambiguous joins (prior group clear FAR samples 4,697/4,110/3,766/3,017 respectively; not a current render count). Explicit source identity nonduplication review across 53 prior V3.1 candidate manifests and 10,775 reference records: no overlap for these group or stable IDs.

These four groups represent existing rotated housing shells. Every candidate boundary is compared to the **actual full native Cells.make cell-local stock mesh bytes**, not merely individual OBB. Verified original local plane endpoints in rotated source frame, no synthetic joining, exact original corners. 32 true vertical faces. No new structures or exterior outlines, no new window identity, roof, top, near, collision, game world layout or traversal alterations.

Worker guards from original owner center and current CityFronts/Passages: all 4 original phase owners and 16 fronts, 922 raw and clipped bays, 728 hole regions, 714 existing closed aperture identities, 705 hung fixtures and 21 walk bays. Actual + nominal aperture, fixture, pipe/balcony/bounce and walking union preserved.

| Physical profile | Exact existing group and original owner | Mapped faces | Retained relief faces | Recess pockets | Relief area |
|---|---|---:|---:|---:|---:|
| Cast-spandrel diamond shoulder coffer | 2643 / 21881, actual height 38.2 m | 4 | 4 | 36 | 224.92 m² |
| Tall stepped pilaster cassette | 2674 / 22480, actual height 55.6 m | 4 | 3 | 27 | 179.08 m² |
| Angled ashlar web and faceted inset | 2692 / 22516, actual height 33.5 m | 4 | 4 | 24 | 159.49 m² |
| Recessed four-point reed return | 2682 / 22496, actual height 38.2 m | 4 | 4 | 36 | 136.05 m² |
| Common actual transfer base fascia, broad stepped deck relief | 21880, 22479, 22515, 22495 | 16 | 16 | 16 | 243.91 m² |
| **5 distinct GLBs** | **8 current original pieces** | **32** | **31** | **139** | **943.452 m²** |

2,206.983 m² opaque material treatment (overlap with relief, do not sum). 4,658 final outward triangles vs original64 (+4,594). 42,313 independent continuous pocket/guard rectangle comparisons, 3,762 inward triangles, 256 original corner comparisons, 233,064 exact protected texel samples, valid GLB headers/indices/unit normals/source pose/texture; 5 distinct normalized geometry and binary fingerprints (also no geometry fingerprint duplication with earlier hour9 group1966 batch). One group2674 face12 was screen-sensitive in the initial isolated guard test, held globally to exact original plane, leaving protected opaque material allowed. Both actual context views retested with same global hold; all final screens passed.

## Actual camera context and source-only model inspection

Same-camera FrontSide CPU projection of current native source; historical recorded flight eye, target and roll for two full-context views. These are not live game screenshots. Four additional single-native-group isolated matched A/B views use exact archived eyes, reaimed and zoomed at the original existing source groups, deliberately removing unrelated context. Combined photo shows all four real groups and shared foundations; no invented skyline.

| Lens | Stock target visible pixels | RGB changed ≥8/255 | Geometry first-hit changes | Protected exact RGB |
|---|---:|---:|---:|---:|
| archived dive 8982.6ms FOV52 | 6,407 | 1,608 | 877 | 4,429 |
| archived wide 2037.1ms FOV52 | 5,139 | 949 | 282 | 4,167 |
| 2643 source group isolated | 66,196 | 21,122 | 11,932 | 42,017 |
| 2674 source group isolated | 60,687 | 13,100 | 5,096 | 47,023 |
| 2692 source group isolated | 94,275 | 19,795 | 12,477 | 68,071 |
| 2682 source group isolated | 68,986 | 19,283 | 7,921 | 48,965 |

All five physical profiles demonstrate actual geometry changes in the isolated evidence, all four housing profiles in actual archived context collectively. Foundation reliefs largely occluded in those two full-context poses. Stock source masks and all source lamp/worker guard samples exact, zero unexpected RGB change outside source owner union. Live GPU renderer, original dynamic dressing, terrain shaders, LOD transition and real game look remain unverified.

## Strict admission

Current stock FAR+phone and exact near CellStream, possible open-card cover within conservative130m, skyline and stock cut/inside/hull/near/since guard across the **entire stable source owner**. One affected fragment means whole original piece held. The eight existing owners qualify the two archived context views; camera frustum limits candidates. Current authored source West Market admission holds both group2643 pieces 21880/21881 for near and possible west-market cover; Hanging Village holds group2692's 22515/22516 for native near; Station Road all eight eligible. Source-only admission evidence, not mounted. Candidate array appended strictly only admitted IDs, never near cell modification.

## Reproduce

Use exact source pin/check-out, packed release and installed current Three/Node 24 transform-types, Python NumPy/SciPy/Pillow and C++17. Run from an empty scratch top directory with `publish` and `work` folders.

```sh
export CITY2_THREE_DIR=/path/to/three
export CITY2_NODE_MODULES=/path/to/node_modules
Q=publish/group2643-2674-2692-2682-source-queue.json.gz
node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work "$Q" publish/archive-trace-lenses.json faces
node --experimental-transform-types publish/worker-guards.mjs MAIN_PIN CITY.GZ publish "$Q"
python publish/build.py publish work UNUSED
python publish/retriangulate.py publish work
c++ -O3 -std=c++17 publish/raster-in-place.cpp -o work/raster
echo '[12]' > work/global-holds.json
bash publish/run-source-tests.sh MAIN_PIN CITY.GZ
python publish/finalize.py publish work work/global-holds.json
python publish/validate.py publish work
python publish/compose-inspection.py publish work
node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work "$Q" publish/authored-source-route-lenses.json admission zone/west-market
```

Only use candidates via opt-in actual FAR owner mapping after checking current source version. Preserve original plane normal and source continuous fractional coordinates for material phase, aperture, fixture and household identity; use new geometric normals for physical lighting. Never substitute rounded new vertex uint8 coordinates. No live GPU performance or visual signoff.
