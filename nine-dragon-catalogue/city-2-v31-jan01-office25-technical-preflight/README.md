# Office towers as proper glazed architecture, FAR only — exact source CPU proof / runtime pending

Current source pinned to main 9354cb494088c0af2cf7a01f7832feefa5a6b6a3, release sha256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. No new skyline or altered city mass. This is an original existing office/curtain-wall source material experiment, not new models, placements, geometry, integrated gameplay or more inventory.

## Design

The 26 large, original source code25 native office owners (9 source groups; 104 side faces / 46,366.27m² of unchanged exterior area) retain original 1.6m pane/3.8m storey indexing. We group dark unlit glass into six-pane banks and four-storey vertical transfers, with recessed boundary columns and strong differentiated bronze/steel ambient-reflection coloration (B); mineral/celadon A is a more conservative alternative. Appearance is still diffuse source material/light proxy. No physical window, wire, additional lamp, occluder, or collision introduced. The original glazed structures and source desk-lit windows remain independently readable.

Original native source whole-owner address + phone/desktop FAR geometry, 9,377 original procedural pane occurrences (5,024 paired desk identities; 1,183 lit pane occurrences) independently reconstructed exactly. These are not physical worker residential window IDs or new modeled windows. All original source pane and desk seeds unchanged, including exact hash and original lit state. Both alternatives explicitly hold whole lit original desk pairs, original physical framing plus projected half-pixel safety margin, as well as near stream, cut rooms, active district cover risks and any native packed worker fronts. All candidate sides are tagged exact native four-corner original face IDs; source caps/tops, geometry/collision, index/norm/tone arrays remain byte exact.

The optional material patch preserves original officePane() output as the base, applies candidate only to opted-in tagged dark unlit panes, leaves original near and untagged materials alone, and never changes original desk, officeRoom or emissive calculations. Physical pane framing uses analytic projected margin; the actual native GPU shader path has **not yet been rendered or validated**. Do not integrate until a strict native shader gate passes exact stock repeats, no-op, candidate repeats, original pane/desk mask checks, day/night and restored stock. A prior related native office material arm and separate code80 trial had strict screen holds; this package is a novel source-current guarded candidate and not a claim that those holds are fixed.

## Matched CPU source evidence

Golden Carp: 327,852 exact original triangles, 54 cells incl. 5 near. 71,784 original source target first-hit pixels, 25,802 admitted unlit pane support, 10,396 original lit target pixels, 45,982 protected target samples. Strong bronze/steel B changed 24,884 pixels (15,419 RGB delta≥8, peak 72); exact off-target, protected and lit-pixel drift all **zero**.

Goodnight Bridge: 352,410 source triangles, 72 cells incl. 8 near. 55,422 original source target first-hit pixels, 26,600 admitted, 6,326 original lit target pixels, 28,822 protected target samples. B changed 25,776 (17,421 delta≥8, peak81); exact off-target, protected and lit target drift all zero.

Tea Hill and Train Bridge are real authored camera negative controls (12 and 31 significant pixels respectively). They are not included as progress photos because the current scope contributes almost no meaningfully visible glass. Golden Carp and Goodnight Bridge matched images include fixed camera, panellized comparison and same-framing source-chosen crop; offline current source geometry + CPU palette, procedural office pane and lighting proxy, not screenshots of gameplay. Same source pane/desk/lamp arrays byte-equal across A/B/stock CPU renders.

## Integration/reproduction

- office-owner-and-pane-register.json.gz: exact source whole owners, piece/cell/nth, pixel-independent field addresses, original source geometry hash, all original pane/desk pairs.
- office-native-source-receipt.json: all current selected source camera geometry banks with original SHA-256.
- office-cpu-native-render-proof.json: exact screen masks and differences for four original authored lenses.
- *-office-gpu-preflight-receipt.json: independently reconstructed exact current original geometry/owner hash and each original source pane/desk identity. New officeFace attribute only.
- office-structural-glass.ts and look.ts.optional-office.diff: source-only opt-in shader, not automatically applied to main.
- reproduce/ self-contained extraction, CPU raster and Vite preflight harness code. No unrelated user assets bundled. The public source tree and exact release must be supplied; source deps installed at its own checkout.
- Run reproduce/extract-office.mjs <sourceRoot> <release.gz> <out> with node --experimental-transform-types from Node 24. Create out/work and out/publish first. Compile g++ -O3 -std=c++17 reproduce/raster-current.cpp -o out/raster, then run each receipt camera's <out>/work/<id-with-dashes>.scene <out>/work/<id>.bin 1280 800 <eyeX> <eyeY> <eyeZ> <atX> <atY> <atZ> <fov>, then python reproduce/shade-office.py <out>.
- Run reproduce/gpu-prep-office.mjs <sourceRoot> <release.gz> <out> zone/golden-carp (or zone/goodnight-bridge) independently confirms original per-owner and native cell bytes and builds the native bank input.
- To compile browser harness, populate out/gpu with reproduce/gpu; symlink sourceRoot and sourceRoot/node_modules into out/gpu as source and node_modules; place look.candidate.ts in out root, material TS in out/publish. Build using source-root dependencies via out/gpu/node_modules/.bin/vite build --config vite.config.mjs from out/gpu. Actual runtime approval/test separate.
- This must never be called published gameplay or transferred into default runtime before native guard checks.
