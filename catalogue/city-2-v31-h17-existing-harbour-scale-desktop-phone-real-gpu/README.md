# H17 scalable combined opposite-bank material test (private review)

No new buildings, no new models/GLBs, no game installation. Separate from both frozen H17 initial 20-lot macro material and independent roof-local derivative motion proofs; no mutation of those packages. Latest source checked for this run: a7446165c723cb9a5cded870b59fd444ade27dc5; all 19 relevant original harbour/terrain/dome/light/grade source data/module blobs and exact recorded source camera CSV identical to initial 7b8b3ea; check fresh H17 pin again before use. Pinned repository clean.

## Real source scale

This expands the macro + roof footprints to the whole **exact existing desktop ground-lot union visible in the two earlier H16 archived source camera audits**: 320 distinct native desktop IDs (206 above, 114 south). Independently rejoin the source **phone tier** visible existing union: 207 distinct native phone indices (134 above, 73 south). Do not sum these counts as unique buildings; tiers may share physical lots, and indices are verified separately against independently generated native source stock geometry. Ground static source parts only, no raised roof components, docks, vessels, geometry or source seed/location/order altered.

Retain all 7,104 desktop stock instanced parts ×8 triangles (56,832) and all 3,934 phone stock parts ×8 triangles (31,472). Desktop actual stock/candidate original GPU geometry/index/normal/5 source instanced bank bytes exact 398,448; phone exact 220,928 bytes. All original stock arrays also checked against independently extracted H16 native per-tier source records. One additional selector attribute costs 28,416 desktop bytes or 15,736 phone bytes. Single existing source bank draw geometry, no second pass or mesh added for the filter, no added triangles. Phone candidate explicitly opt-in, only with independently rejoined phone selection; default phone and desktop remain stock. No actual mobile hardware/performance claim; phone geometry tier tested in same 960×600 software-WebGPU capture harness. Do not apply selected indices to new source without checking exact attribute identity.

## Actual rendering proof

Combine H17 earlier broad façade/roof macro finish and independent local roof footprint filter in one existing bank material code path. Two independent uniforms allow stock, macro-only, roof-only and combined. Existing floor/windows, source lighting/emission/glass/pigment identities and material layout remain; roof local filtering removes unresolved 2.1m stripe/4m hash noise toward original source means. Macro color/rim/architectural grouping retained. Visually, viewed roofs are smoother and far facades gain readable large grouping; at very far distances this deliberately removes high-frequency stochastic roof noise and the roof can look flatter. Additional broad roof texture/material hierarchy could improve variety in future; do not claim quality completion or fixed general shimmer from static scale tests. The earlier separate 20-lot roof motion test is the evidence of local temporal variance reduction, not these static captures.

40 true 960×600 software-WebGPU source captures: 20 desktop and 20 phone. Exact archived source above 14:00 and south noon cameras, dry time inputs, original stock native mountains (122,882 desktop or 35,678 phone terrain triangles), harbour water and sky dome, fixed exact source darkGrade excerpt. No gameplay, playable camera/foreground, moving weather/clouds, dynamic eye/grain/glow, frame-time/hardware-level certification. Both independent stock repeat, zero-strength no-op (against original stock), combined repeat, and restored stock pixel-bit-exact in all four views. Earlier initial desktop diagnostic branch pre-final captured 18 images; all four normal outputs per source camera hash/pixel-match revised diagnostic branch which also emits exact roof masks. This is an independent exact target GPU mask from original native draw order, not a bounding box.

| Tier / exact source view | Actual whole-lot target pixels | Macro-only >=8 | Roof-only >=8 | Combined changed RGB / >=8 |
| --- | ---: | ---: | ---: | ---: |
| Desktop above | 164,325 | 79,703 | 16,827 | 163,720 / 87,865 |
| Desktop south | 171,043 | 82,170 | 7,819 | 170,520 / 85,574 |
| Phone above | 159,750 | 73,069 | 19,424 | 159,149 / 81,521 |
| Phone south | 175,483 | 71,885 | 6,236 | 174,709 / 74,468 |

The actual native GPU **roof-only** mask pixel areas are 37,658 /17,042 desktop and 40,598 /14,302 phone. Roof-only vs stock and combined vs macro-only respect this exact mask; all contextual off-mask differences across all five ablations and both tiers are at most four immediate neighboring pixels of 1/255 per comparison. No difference beyond a one-pixel dilation and no ≥8 off-mask. Macro-only vs stock, combined vs stock, combined vs roof-only also validated against whole-lot masks. No material leaks into other walls/raised components/docks/ships. Stock gameplay never touched.

Best actual native labeled photos:
- matched-desktop-above.jpg and matched-desktop-south.jpg
- matched-desktop-ablation.jpg (four actual matched crop modes, evaluates macro separately from roof filtration)
- matched-phone-above.jpg and matched-phone-south.jpg

All raw final frames, exact independently rejoined lot/color/source receipts, native GPU geometry proof, mask/ablation verification and original stock source diff included. Reproduction: use H16 existing-opposite-bank source register + ranked CSV and frozen earlier H17 macro package as inputs. rebuild-selection.py revalidates source identities for latest main; build-combined.py merges only optional roof derivative arm into isolated frozen macro candidate. Original harbour.ts remains untouched. Use verified game Three source mirror, copy exact grade snippet, Vite/capture.mjs harness; phone query with ND2_QUERY='&phone=1'. verify-and-compose.py requires exact stock/no-op/repeats/restore geometry and pixel checks; when initial raw duplicate captures are not present, it compares against preserved initial raw hashes. Do not duplicate previous H17 art count: this extends material coverage, not distinct GLB designs, whole playable housing blocks or new skyline.
