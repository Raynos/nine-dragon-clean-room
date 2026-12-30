# H19 current-source opposite-bank production-review material trial

**Current source pin:** 76438c94347052e73e1384f053cf29a1f3a42646 (fresh fetched main at H19 kickoff). H18 is a separate frozen proof on deeb975c; previous H19 CPU-only preflight a18eb080 also separate. This pin has actual new upstream source lighting and facing-wall source geometry, so we re-extract/rebase rather than relabel an earlier screenshot. Optional existing-city backdrop material only; no new buildings, GLBs, gameplay integration, main changes or performance claim. Not the full playable city's housing inventory. Source tier counts are not summed as distinct physical buildings.

## Current source changes preserved

Relative to H18, upstream original harbour/Day/HarbourLight now use shared waterfront(phone) arrays and current original pavement(lots,phone,coast) baked texture for street shadows, amber/cold spill, ground-lighting and updated traffic. Latest current source also independently selects facing X/Z walls and duplicates special hipped roof/ferry bow return faces through original new iReturn native attribute. 17/21 dependencies from the a18 preflight unchanged, 4 changed (harbour.ts/ferry.ts/kowloon/streets.ts/terminal.ts). Source camera CSV unchanged. Current original source terrain, harbour, shore, street/pavement, texture, current native original index, existing facing-wall vertex/normal path, original emissions and return-face source behavior are all preserved. Before/after is current stock vs candidate on exactly the same upstream source.

| Current source tier | Desktop | Phone |
|---|---:|---:|
| Original authoritative source lot rows before fleet | 6,894 | 3,727 |
| Primary original physical native parts, identity/order exact vs H18 | 7,104 | 3,937 |
| Upstream new return-face instance rows | 58 | 58 |
| Current total native source parts, stock/candidate identical | 7,162 | 3,995 |
| Eligible original ground-static primary lots, independently rejoined | 4,702 | 2,654 |
| Original native source index per instance (current 6 triangles) | 18 | 18 |
| Submitted current source triangles stock/candidate each | 42,972 | 23,970 |
| New authored buildings / GLBs | 0 | 0 |

Note upstream return instances collapse unused faces per original vertex code; submitted triangle counts are source index × instance counts, not an efficiency/hardware claim. Upstream geometry changed from H18. All original primary physical row identities/order and east/west attributes were independently rejoined exactly, but current source instance ordinals are different after return-face insertions; never reuse old ordinals. Current index and new original iReturn attribute are proved exact original stock vs candidate. No return face qualifies for macro selection; raised roof components, docks and moving vessels are held. Exact current source register, selected source rows and CPU checks are included.

## Real actual WebGPU blocker and safe correction

The prior-a18 draft browser initially rejected the full precise double-JSON waterfront hash across Node vs Chromium. The actual native typed source attribute register was already exact; instead of silently waiving, H19 independently generates the current original waterfront and pavement twice in the same browser, proves browser stock lot hash identity, and compares actual browser original pavement every byte against current CPU raw source map fixtures, not a substituted texture. Browser precise full-precision JSON hash differs across JS engines; original native typed attributes and every pavement byte match CPU exactly. Both modes use the same original browser-generated array/texture, unmutated.

An actual WebGPU validation rejected the naive prior added iMacro consumed vertex buffer: current upstream iReturn uses the eighth source vertex binding, and the prior candidate would request a ninth, over this device's max of eight. The blank no-op candidate was discarded; the failure receipt and one stock/blank example are archived under blockers as invalid evidence, never as progress. H19 final material shader uses existing source at/plot/turn attributes to derive the full current ground-static predicate directly; the selector list is validated exactly against all eligible original current source primary rows before building the material, and the CPU-only iMacro audit attribute is not consumed as another shader vertex buffer. This is full-tier opt-in, not arbitrary partial selection. No source attribute packing/shifting and no upstream shader/vertex mutation. Default candidate has zero selector, stock separate unchanged.

H18 macro floor groups, podium/crown/bay finish and derivative-aware roof hash/stripe filter remain, including broad roof weathering and roof hierarchy; current source original geometry, glass/window/terminal/ferry emissions, ground pavement/traffic untouched. No new material texture replacing the source ground map. Shader candidate is separate optional twin for QA; eventual integration would select one bank material, not draw both.

## Current context and visual evidence

Actual native WebGPU source opposite-bank draw plus current original mountain terrain, harbour/pavement/water/traffic and sky dome, fixed exact original darkGrade curve. Original source time/wet tint interpolation from exact recorded source eyes; tide/traffic time parked at zero for deterministic matched capture; no playable foreground, clouds/stars/moon/weather particles, dynamic exposure, full gameplay, actual phone hardware or performance claim. Current original pavement bytes are deterministic desktop 1024² RGBA4,194,304 bytes (SHA e5f0088b…), phone 704² RGBA1,982,464 bytes (SHA d10cce94…), both exact to CPU map and independently generated browser original source map.

Views: original above 14:00 and south noon daylight; pure yaw above +0.004rad; south 22:00 fixed night control; above 1.25 wet control; original recorded westward cross source eye dry 14:00 control and its original 18:30 wet 0.85. Identical source camera/time/grade for each stock/candidate pair. Original current stock vs H18 previous stock also compared separately: any difference due upstream is not claimed as H19 candidate effect. H19 current material proof is current stock comparison only. Native selector mask and top-roof mask are source geometry diagnostics. Off-target differences outside one-pixel mask dilation or exceeding one RGB LSB reject. Roof yaw residual is scoped matched source roof interior pixel reprojection, not general full-game temporal-AA.

Review combined-validation.json, motion-reproject.json, upstream-stock-delta.json, exact current-cpu-parity-receipt.json, source-selection-receipt.json, current source verification and source combined-only.diff. Rebuild read-only mirror with exact repo commit (rebuild-mirror.py), pinned compatible Three/Vite modules, CPU source proof with original H18 register, then build and capture; no source writes or branch changes. verify-and-compose.py checks actual current original GPU source buffers, same current original pavement bytes, exact per-tier current selector, zero-strength no-op, stock/candidate repeats/restored and diagnostic masks. Candidate is review material not integrated gameplay.

## Final verified H19 current-source result

110 actual 960×600 WebGPU frames (55 desktop, 55 independently generated phone source geometry). All 14 condition/tier stock/noop/candidate-repeat/restored comparisons pixel-bit exact; existing source original stock-repeat also exact in the two daylight ablation scenarios per tier. All nine original native GPU attribute buffers readback matched byte-for-byte (430,332 desktop bytes, 240,312 phone bytes) including new iReturn and current index. The original source browser pavement bytes independently baked twice and exactly match CPU fixture in both tiers: desktop 4,194,304 bytes, phone 1,982,464, zero byte differences. Full-precision Node/Chromium source lot JSON hashes differ, but same-browser independent source lot hash and native typed attributes exactly match. No GPU events/errors in final successful receipts. The CPU-only selector audit bytes are not consumed as a ninth shader vertex buffer.

| Current source view (≥8 RGB pixels changed, current stock vs current candidate) | Desktop | Phone |
|---|---:|---:|
| Above day | 88,175 | 82,114 |
| South noon | 85,277 | 73,892 |
| Above +0.004rad yaw | 88,087 | 81,678 |
| Cross day | 80,461 | 79,262 |
| Above wet tint | 48,457 | 38,625 |
| South night | 4 | 10 |
| Cross dusk/wet | 0 | 0 |

Night and dusk are conservative controls, not a strong nighttime change. Across all tested ablations/conditions, no difference ≥8 outside native GPU target masks; maximum immediate postgrade neighbor difference 1 RGB LSB, none farther than one pixel. The scoped actual matched roof interior reprojected mean luma residual improves from 6.61 to 1.29 (−80.5%, 21,901 roof pixels, median 3.94px shift) desktop; from 6.64 to 1.22 (−81.6%, 27,485 pixels, median 4.07px shift) phone. The effect reproduces earlier material treatment on current stock rather than a new material invention. In actual upstream-only old-vs-current stock comparison, above/south and their control views are unchanged; cross daytime upstream stock changes 3,619/3,616 RGB pixels (2,325/2,330 ≥8) and cross dusk 3,638 each (2,705/2,702 ≥8), respectively desktop/phone. These changes belong to upstream, not this optional material.

Primary matched current-source photos: matched-desktop-cross-day.jpg, matched-desktop-above.jpg, matched-desktop-south.jpg, matched-desktop-above-wet.jpg, matched-phone-above.jpg. Extra night/dusk photos are conservative control proof. All are actual current source subset captures, not full gameplay, concept imagery or new models.
