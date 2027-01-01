# Contiguous mineral retaining material

Independent, dependency-free CPU reference for richer mineral albedo on existing large, blank retaining surfaces. Uses broad mineral and wet/dry tint, irregular courses, sparse support rhythm, weather and occupied-neighbor edge protection. The reference returns linear reflectance only; it does not alter geometry, normals, emissive, lighting, fog, exposure, depth, collision, route, or add openings. No particular game, scene, source file, asset, position or binding is provided.

`mineralRetaining(sample, options)` accepts:

- `original`: existing RGB linear reflectance [0,1].
- `position`: caller-local xyz in meters, and `along`: meters along dominant face.
- `distance` and `footprint`: meters from eye and estimated projected meters per pixel, respectively.
- `elevationDryness`, `runoff`, `runoffDetail`: normalized continuous caller material fields;
- `macro`, `detail`: four normalized caller-provided continuous noise channels each.
- `role`: caller must independently prove existing retaining face, steep and far (`existingRetaining`, `steep`, `far` true) and no occupancy, moss, openings, fixtures or emission (`occupied`, `moss`, `opening`, `fixture`, `emission` false). When any required role field is unknown, missing or is not an explicit boolean, the function also fails closed with an exact material no-op. Do not infer a retaining wall solely from slope or color.
- `occupiedNeighbors`: exact caller-proven booleans for left/right/below/above adjacent occupied bays. Continuous local coordinates must align with the real bays. False for confirmed neighboring blank cells, not unknown cells. All four neighbors must be supplied as explicit booleans; unknown, missing, non-boolean or malformed neighbors fail closed with an exact no-op.

Generic suggested defaults in `defaults`: `bayWidth=12m`, `tierHeight=8m`, `courseHeight=16m`, `pierPeriod=36m`, `fadeStart=160m`, `fadeEnd=250m`, `strength=.98`. Choose physically appropriate source-independent inputs and tune for the actual scene; these are not measured project dimensions. Keep original stock substructure and existing macro geometry, apertures, housing edges, vegetation, roofs, walkways, collision and all near surfaces. Do not globally brighten or apply as image-space grading. All effect must be evaluated at existing physical surface and before original lighting, with stable footprint filtering.

Output `{reflectance,ratio,amount,eligible}`. `reflectance` is bounded RGB linear reflectance; `ratio` is proposed per-channel factor and `amount` is the guarded smooth fade. The material is optional and separate from atmosphere. Validate true native original stock, source ownership, protected masks, exact no-op/repeat/restore and display/collision parity before using any caller adapter. No game/native integration or installed asset is represented here.

Run `node test-mineral-retaining.mjs` (Node built-ins only). Synthetic deterministic sample suite checks protected-role and unknown-role/neighbor no-ops, fade/no-op, shared blank boundary continuity, occupied edge hold, exact replay and bounded results. `validation.json` is the recorded CPU synthetic test, not a visual source/native proof.
