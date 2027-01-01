# H18 full-tier existing opposite-bank material remaster (source-native review)

**Not a skyline-building package, not a model-count claim, not a gameplay capture.** This optional material treatment covers the existing source-native opposite-bank backdrop only; it does not change the playable city's housing inventory, windows, or room geometry. No new GLBs, triangles, buildings, source placements or gameplay installation. Original stock source continues as default. Candidate is a separate twin only for matched QA; a production integration would select one bank material, not draw both. No performance claim.

Latest checked source pin: `deeb975c680333613f30cfe6c0f2aa09d0b401b5`. Current branch materially changed from H17: **18 original dependencies unchanged, harbour.ts changed** (new source frontage positioning and existing street traffic/road shading). Rebased only the optional macro/roof candidate patch onto the exact new original harbour shader. The original current stock CPU register was regenerated twice independently (mirror and current root checkout); both compressed byte streams match. Exact recorded camera CSV unchanged. Phone source part count changed; do not reuse H17 ordinal or lot IDs.

## Tier counts

| | Desktop source tier | Phone source tier |
|--|--:|--:|
| Current total native instance parts | 7,104 | 3,937 |
| Independently selected eligible original ground-static lot heuristic | 4,702 | 2,654 |
| H17 prior two-view exact selection | 320 | 207 |
| Stock / candidate triangles | 56,832 each | 31,496 each |
| Added optional selector attribute | 28,416 bytes | 15,748 bytes |
| New models or GLBs | 0 | 0 |

These are two separately generated source tiers; do not sum as distinct physical buildings. Exact eligibility from each current native register: stationary source instance (velocity=0), original part <= 0, pier >= -1, bottom < 0.01 m, height >= 10 m. Source classification is a heuristic, not playable address/semantic census. Raised roof components, docks, vessels and all ineligible parts remain stock. Instance order, source seed/location/size/rotation, original index, normal and source attributes are verified against both independent current stock extraction and original-vs-candidate actual GPU buffers.

## Material changes

Large grouped floor bands, broad podium and crown reflectance, source bay cheeks and inset shading, original glass/window/terminal/ferry emissions untouched. H17 derivative-aware local roof stripe/hash footprint filter reduces subpixel stochastic contrast without altering geometry. H18 adds broader low-frequency coherent roof wear and original-roof service-band/parapet finish, preserving resolvable broad roof hierarchy rather than a roof-wide constant. Macro reflection has controlled faint night weight; original luminous windows are untouched. The exact stock new source street/traffic/dome/terrain paths remain current; candidate only modulates selected existing façade and roof surface. Desktop source and independent phone source only with explicit opt-in. Stock source pass remains separate and exact at zero strength.

## Current capture scope

Actual native software WebGPU source opposite-bank draw + original current mountains, harbour water/roads/traffic and sky dome. The original source darkGrade curve is applied with a fixed controlled grade/exposure (night disclosed). Exact source paint/follow tints interpolate source time and wet tint; no cloud geometry, stars/moon, lightning, playable foreground, player animation, weather particles, dynamic exposure, full gameplay or hardware benchmark. Original ferry/tide/traffic time parked at zero for matched deterministic views.

Two original dry daylight source eyes above 14:00 and south 12:00, above +0.004 rad yaw motion control, south 22:00 fixed night control, above 1.25 wet-tint control. Additional **new original westward source cross camera** (from silver/views.csv thirteenth): 14:00 dry daylight control at that original eye and exact original 18:30 / rain 0.85 at the same eye. This tests directional scalability beyond the two H17 camera selection masks. All stock/candidate output is compared at the same camera/time/grade. Phone uses same 960x600 capture harness with original independently generated phone geometry tier, not actual mobile hardware.

See `combined-validation.json` for all native GPU mask and pixel statistics. Diagnostic masks come from source instanced draw with identical geometry; roof mask is original top normal only. Any off-mask change must be at most one immediate pixel adjacency and one RGB LSB (post-grade neighbor); all larger or farther off-target changes reject. The motion test projects matched pure yaw rays into the second actual frame; see `motion-reproject.json` for scoped roof interior residual measurement, not a whole-game temporal guarantee.

Original code review: `combined-only.diff` / `harbour-combined.ts` / current source pin. Exact all-tier source records: `current-stock-source.json.gz`, `source-selection-receipt.json`, two independent source extraction receipts and dependencies. Build/reproduce: exact current source commit, source mirror rebuild script plus pinned Three/Vite modules; `preview.mjs`, `capture.mjs`, `verify-and-compose.py`, `motion-reproject.py`. Candidate is not installed in game or pushed. Treat material quality and roof flatness as review candidates, not solved citywide fidelity.

## H18 final proof

110 actual 960×600 WebGPU frames (55 desktop, 55 phone), all 14 condition/tier stock-noop-candidate repeat-restore pixel-bit-exact. Source geometry index/normal and all five original native instanced GPU bank attributes readback matched byte-for-byte (398,448 desktop bytes and 221,096 phone bytes). Independent source registers also exact. No ≥8 RGB off-mask or any difference beyond one-pixel dilation in any tested ablation/condition; maximum immediate neighbor 1/255 only. Day sample significant changes ≥8 RGB: above/south/cross-day desktop 88,175/85,277/80,461; phone 82,114/73,892/79,262. Night/dusk changes largely ≤7 RGB, original emissions visually intact; do not market strong nighttime transformation. Wet tint significant day changes 48,457 desktop / 38,625 phone.

The actual matched pure-yaw original roof interior reprojected residual improves from 6.61 to 1.29 mean luma (80.5% reduction, 21,901 roof pixels, median 3.94 px shift) on desktop; from 6.64 to 1.22 (81.6% reduction, 27,485 pixels, median 4.07 px shift) on phone. This local source subset motion residual includes material treatment, not full-game frame-time/temporal-AA proof.

Primary reviewed photos: matched-desktop-cross-day.jpg (new previously untested westward source eye), matched-desktop-above.jpg, matched-desktop-south.jpg, matched-desktop-above-wet.jpg, matched-phone-above.jpg. Night/dusk photos are optional conservative control evidence. Subset lacks actual playable foreground and dynamic clouds. All labels are matched stock/candidate, not concept artwork.
