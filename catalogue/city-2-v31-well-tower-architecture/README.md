# City 2 · Tower Lift and The Well / original group 445
**Five distinct, source-fitted architectural models, 938 surviving native structural rows** (929 unique original piece addresses). These are opt-in visual replacement proposals for the already-built lower/middle tower ring, not new towers, new windows, or integrated gameplay.

![Matched source geometry inspection](01-well-tower-lift-comparison.jpg)

## Exact source and scope

Source main `6918843a7f12cf77fc128d400de2a045e9885719`, original packed release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. The extraction executes native `builtCity → undress → hollows → cutRooms → Cells` and current `showsFar` (desktop and phone), with the actual terrain. Source blob IDs in `source-receipt.json` identify the current dependencies and all 289 source cuts. Context is packed boxes and actual land between the tower's lower ring and upper cover, bounded to x/z approximately −65/+70m and y60–184m with intersecting source rows retained. Exact context includes 16,841 native scene rows, 2,734 of group 445, and 9,321 source terrain triangles. This does not reconstruct the separately dressed upper Well, ride, room meshes, or moving cage.

Historical register 1ff66fe identifies 312 original housing blocks, 15,897 closed private window/balcony views in group 445 (2,349 source faces with views, 1,061 unique owning pieces including plain-window boxes). Current source front worker files, cut archive and district cards are unchanged at this pin (front blob df3b6a8fbfb0a56bdd1ccdddf0155b511fb3aa98 and cut blob 953aff2e5f49911502e6531cf8982d096f8c654a match the register pin); `window-context.json.gz` carries the complete existing owner addresses/seed/local aperture world positions. It is a closed-window register, not an apartment count. **None of these window owners is remeshed**. All stock window geometry and identities remain untouched by the proposed casing. Actual live tier/visibility unverified. Fresh root nine-camera coarse trace gives only nine weighted first hits for group 445, mostly blind-back; Flight seven raw, Cube four discounted, Canyon one. Internal lift-route inspection is chosen to inspect these surfaces; no wider screen coverage is claimed.

The structural sources are the concentric ring streets around the existing tower, including beam spans, high supporting uprights, large blank belt blocks, radial webs and walkable terrace plates. This pass upgrades opaque existing structural surfaces around the housing, not the private panes; the root packed-far housing identity pilot is separate. The model camera approximates a stationary inspection eye on the authored lift's middle route at `FOOT/KNEE = (-4.2, 105, 7.1)` plus eye height, not a captured in-game view. `src/districts/tower-lift/where.ts` defines the existing lift route and `src/districts/the-well/where.ts` defines the adjoining concentric ring. No changes to the route, playable apertures or layout.

## Five designs and fit evidence

| Design | Existing source geometry | Valid placements | Far candidate triangles |
|---|---|---:|---:|
| Well 01 deep-channel pier | Tall concrete columns, including 44m stock supports; recessed longitudinal panel and moulded end collars | 66 | 2,904 |
| Well 02 gallery beam | Wide horizontal 6–7m spans; layered continuous opaque fascia and drip channel | 320 | 8,960 |
| Well 03 closed spandrel | Nearly 10×5m blank belt solids; tapered precast panel reveal | 90 | 2,520 |
| Well 04 radial brace | Existing opaque support webs up to 5.7m long; canted recessed web with flange | 284 | 7,952 |
| Well 05 terrace slab | Existing broad ring walk plates, many 9.2×0.8×13.7m; recessed edge fascia and intact top | 178 | 7,832 |
| **Total** | **938 source-native placements** | **938** | **30,168** |

The same 938 stock boxes equal 11,256 triangles; candidate far geometry adds **18,912** triangles total, distributed among existing cells, near variant totals 49,080. Across eight source cells, the maximum added far triangle count is 2,800; see `cell-cost-receipt.json`. These are triangle counts, not draws or measured GPU cost. Five systems have 10 representative GLB examples, far and near form per family, all independently imported with native Three GLTFLoader; the complete per-row dimensions/rotations/identity and mesh construction provide the actual mount instructions. 10 GLBs are not 10 unique model designs. Count of rendered rows is not a unique asset count.

**Conservative replacement:** only exact current group 445 opaque `paint.as=16` or slab `as=18` rows that pass both desktop and phone far visibility predicates, no pitch, no `was` cut fragment, no inside marker, no hull, upright yaw, and no original private-window owner. No outward projection: every replacement vertex stays within the original native oriented solid envelope. Closed recessed panels are not fake apertures or open trusses. Both near/far native local meshes checked over 1,876 exact instances: every triangle finite and positive area, valid indices, all edges exactly two-manifold with opposite winding, positive signed volume, all six stock AABB bounds retained, untouched top with exact original two-triangle support surface/corners. With strict subset-envelope geometry there is no new occupied visual volume outside stock; this is not a full live collision certification, and no physical solid is changed. The original physics, terrain, cut/cover/demolition logic, existing interaction paths and room fronts must remain authoritative. All stock window owner addresses are excluded; no fit is inferred for held rows. 

## Integration guard
Use as **off-by-default candidate** on current stock row identity / owner / piece / cell / centre / half / yaw / paint equality. If source moves or a row gains a cut, hull, changes material or disappears, do not mount. Do not add overlapping new meshes on top of stock geometry: replace only the corresponding visual stock box in its actual far cell batching, preserving physical `BoxCol` and top plane. Build and reserve measured per-cell candidate geometry/vertex counts before testing updated FarView replacement; never let enlarged output silently overrun old whole-mesh allocation. Current FarView keeps previous city visible until replacement is filled, but demolition must still remove immediately; preserve that semantics. Match game desktop/phone capture and near/far transition before promoting anything. A CPU offline render only does not prove renderer integration, all windows/tiers match, new route safety, shader parity, or PS5 quality.

## Files and reproduction
- `native-stock.json.gz`: exact packed-current row context and source data, filtered actual location bounds; terrain triangles and palette.
- `source-receipt.json`: pinned source hash, extraction dependency Git blobs, cut and context counts.
- `placements.json.gz`: individual source-native row addresses and fit dimensions, per-tier triangles and signed volume.
- `window-context.json.gz`: group’s existing closed-view source identity, location and dimensions (static proxy; unchanged).
- `build.py`: five independent parameterised whole-solid geometries and geometric validation, GLB native representatives. `fit-receipt.json` / `representatives.json` / `loader-receipt.json`: authoritative counts, exact exemplar source rows, unique file hashes and actual Three GLTFLoader import.
- `render.py`: matched fixed-camera/offline source geometry (stock native boxes and proposed casing) with consistent static native window-address proxy layers and proxy materials/light. 3,975 packed-native scene rows, all 938 fitted targets, and 12,661 native closed-view records entered the render scene (not visible pixel counts). See `render-receipt.json`. No actual game renderer, cage, people, other dressed district assets, or frame timing. 

```sh
export CITY2_THREE_DIR=/absolute/path/to/three
export CITY2_TARGET=6918843a7f12cf77fc128d400de2a045e9885719
node --experimental-transform-types extract.mjs /path/to/current-main /path/to/city.gz work/native-stock.json.gz publish/source-receipt.json
python build.py work/native-stock.json.gz publish /path/to/current-housing-register
node validate-loader.mjs publish
blender -b --factory-startup -t 4 -P render.py -- work publish /path/to/current-housing-register 900
python compose.py work publish
```
