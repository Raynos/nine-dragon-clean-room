# Nine Dragon City 2 — First Station Wheels Hall, industrial art kit

Five **distinct, existing-location model systems** for the cathedral-scale wheel hall under First Station. They are native `Shape` model geometry in a reversible source patch, not five GLB files or speculative standalone buildings. One cohesive kit spans all 23 existing uses (three giant wheels, six pumps, twelve piers, a 30.5 m main deck and a 28.4 m upper gantry). No collision, interaction, route, saved state, lights or animation logic is changed. The combined native triangle count increases from 25,530 to 52,614; live renderer/device performance is **not** certified.

| Model system | Visual intervention | Native uses |
| --- | --- | ---: |
| 31.8 m water wheel rim and hub | Segmented load-bearing-looking annular web cheeks, selective seam/fastener bosses and stepped axial hub collars, on existing wheel rim and bucket silhouette | 3 |
| Green industrial pump motor | Radial cooling fins, machined flange steps, casting bolts, brass name plate and pipe collars, on the existing pump assembly | 6 |
| Pier jacket | Full-height cast formwork relief ribs, shallow board joints and central iron angle faces, contained within original existing collar profile | 12 |
| Main walkway / girders | Existing solid-banded support beams replaced by rolled I-section channels with stiffener plates; painted edge runners terminate before every rotating-arm gap | 1 long assembly |
| Upper gantry underframe | Matched 28.4 m long triangulated underframe and longitudinal channels, entirely below the existing grated deck and above the wheel sweep | 1 long assembly |

Source grounding: `src/districts/first-station-wheels/nave.ts`, the actual `WALK`, `PUMPS` and `GANTRY` constants in `where.ts`, and `PLACE` (180° Y then translation `[-64.05,7.2,-75]`). The catalogue records exact local and city mount centers, not replacement coordinates for a new map. The source is the pinned game commit `049726043ac62e634b1e81867733ae8253763554`. The exact `nave.ts`, neighboring placement/motion/render interfaces, Shape and Set4 implementations and scan set data have byte-identical hashes on public main at `04354e3fa60338ec7eea738f8dc48cedbb977d62` (see `source-sha256.txt`). The scan decoder itself changed on main; its scan layer table and geometry interface did not. A source-known concrete-boards scan already used elsewhere in the game is the only additional material layer in this hall. Runtime material residency/render validation remains to be checked.

## Verification

`verification.json` compares the original and candidate **native generated geometry**, in addition to the source diff. Each of ten movers plus the static hall retains exactly the same axis-aligned bounds (within native binary float precision); the original wheel/pump geometry and indices are an identical prefix before additions. Added wheel outer-radius garnish is inside the existing ±0.62 m slot width. The back door mesh is unchanged. All 25 collision solid records, 28 native light occluders, 24 lamp records, 30 sampled mover matrices and nine sampled combat-arm transforms match. The shared arm mesh, its masking material, slot, rails, gameplay rules and wheel timing are not edited. Underframe bottom stays at or above 19.25 m, above the original maximum wheel sweep ~18.90 m. This is an art-only geometry candidate, not a claim of live pixel fidelity, collision simulation or performance.

## Native-model previews (not gameplay)

Matched CPU Cycles pictures render the actual stock and candidate `still()` and `moving()` Shape buffers, native arm meshes, pump transforms, handwheels and water plane, in the existing hall placement and motion pose. Same camera, lighting and scan-mean/procedural-noise material approximation per comparison; original scan textures and gameplay fog, masks, shader detail, characters and adjacent supper hall are **not** included. Source location lights plus constant inspection fill. Inspection cameras are not claimed to be reachable player camera positions. The 64-sample 1100×688 renders receive the same small-radius edge-preserving noise filter before composition; no geometry, scene content or overlays beyond the labels are synthesized or painted. No concept images or fabricated in-game screenshots.

## Reproduce without changing the shared checkout

From an isolated script location or disposable checkout of the pinned source, set `pack` to the package's absolute path, `game` to the pinned repository root and `CITY2_THREE_DIR` to installed Three.js package .187. Use the same native source file as the patch's base. No need to edit the tracked source for the geometry preview:

```sh
work=$(mktemp -d)
patch -s -o "$work/nave.ts" "$game/src/districts/first-station-wheels/nave.ts" "$pack/first-station-industrial.patch"
node --experimental-transform-types "$pack/inspect.mjs" "$game" "$work/stock"
CITY2_NAVE_CANDIDATE="$work/nave.ts" node --experimental-transform-types "$pack/inspect.mjs" "$game" "$work/candidate"
python "$pack/compare.py" "$work" "$work/verification.json"
blender -b -t 4 --python "$pack/render.py" -- "$work" stock wheel final
blender -b -t 4 --python "$pack/render.py" -- "$work" candidate wheel final
python "$pack/compose.py" "$work" "$work"
```

Apply `first-station-industrial.patch` only in a disposable game integration branch for testing. Do not promote automatically. Test the actual gameplay combat cameras and low device tier; assess the window masks/other-city rendering and whether the extra concrete scan is resident, then decide which of the five visual systems to retain. No changes have been made to main.
