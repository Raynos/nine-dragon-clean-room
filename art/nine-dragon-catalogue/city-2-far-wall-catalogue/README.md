# Nine Dragon City 2 · existing distant façades

This is a reference inventory of the City 2 structures already mounted in the game, not a collection of new buildings or finished assets. Use it to choose a cross-district view and improve the wall that is actually there.

| Scope | Count |
| --- | ---: |
| Unique original packed rows after the broad-wall filter | 5,690 |
| Desktop far-eligible cell fragments from those rows | 5,747 |
| Original rows by fallback material | 3,692 blind backs; 1,971 homes; 27 glass |
| Coarse camera samples | 12,960 across nine authored views |
| Distinct original rows provisionally hit as coarse vertical surfaces | 490 |
| Rows shortlisted after caveats below | 461 |

## Reading the ranking

We started with native release solids, room cuts, standing rooftops and land, not the art pack. The inventory retains desktop far-eligible vertical box forms with a broad wall area of at least 60 m², height at least 4 m and width at least 5 m, in the native glass, house and blind-back shader groups. Box fragments are grouped by original source row; whole assets, meshes, unique buildings and actual pixels are not counted. A source row can give rise to multiple placed/cut fragments, sometimes at appreciably different heights. The archive keeps each fragment's cell and center. The shortlist coordinates are actual ray hits, not the origin of the first fragment. The smallest open card by box volume is a location cue for the first fragment only, not ownership.

Each authored V3 camera casts a 48 × 30 grid through native Cells with stationary desktop residency. First-hit triangles from walls are mapped back to the real packed solid. Near cells and land can occlude; transparency, moving state, district looks, painters, shader appearance and the GPU are not simulated. The score discounts Cube hits by 75%, drops samples whose matching static district cover *could* be loaded within 130 m, and excludes solids inside one of the 24 permanent Skyline covers. It does **not** trace behind the covered samples. 490 is the number of provisional first-hit rows, whereas 461 excludes 26 cover-risk-only rows and three rows that are always covered. It is a triage list, not a claim of confirmed gameplay visibility.

A useful negative control: coarse row **257300** on Goodnight Bridge scores 19 hits in the Canyon grid, but the live pipeline's always-on Skyline cover owns that spot. Repainting that discarded glass box is the wrong art task. Check the existing bridge silhouette, not an extra building.

## Start with these existing structures

1. **From Night Market to the western face**: row **256499** accounts for 43 of that view's sampled first hits. The relevant raised face is around **(−152, 249, 12)**; the first source fragment is lower and is not the capture target. It is not inside a published district cover or the always-on Skyline masks. Confirm the actual visible elevation, then trial deeper-looking, clustered openings in the existing face. No massing or footprint change.
2. **Night Market to West Market**: row **260590** (−224.882, 277.45, 115.494) is a 54.9 m tall existing wall with 15 Night Market first hits plus Terrace and Flight hits. Verify the West Market handoff; keep the near art. Trial broad vertical material changes rather than fine grills that disappear at that distance.
3. **From Canyon toward the east end of Goodnight Bridge**: rows **257185 / 257184**, cover-owned by Goodnight Bridge East when dressed, appear at four coarse samples each. Treat them as one joined façade test. These are not the always-covered central Goodnight Bridge boxes.
4. **From Terrace toward the stacked housing**: rows **263376, 263380, 263381, 263383–85** share X123.382/Z105.666 and a vertical stack. Match a real frame before assigning a district name or reshaping any block. Preserve the stack; test a single design language across its vertical sequence.

Run the same approved private-GPU capture procedure for each view before changing the game. None of this branch adds geometry to the game or changes a screenshot.

## Files and reproduction

- shortlist.csv: 461 sampled rows after the cover gates, with sampled hit coordinates, material family, and exact authored views.
- walls.json.gz: all 5,690 source rows with min-range, sampled first-hit world points/normals and camera records. Raw scores in this file are before the permanent cover exclusion.
- screen.json: permanent exclusions and ranked top 12 with receipts; view-coverage.csv summarizes the original nine grids.

Run the Node 24+ scripts with Three 0.187 against the clean game revision 049726043ac62e634b1e81867733ae8253763554 and the compressed 878defec release matching the embedded checksum. Set CITY2_THREE_DIR and invoke in order from this directory:

    node --experimental-transform-types walls.mjs /path/to/game /path/to/city.gz .
    node --experimental-transform-types shortlist.mjs /path/to/game /path/to/city.gz .

walls.mjs additionally emits an uncompressed index.csv for local sorting; it is omitted from Git to avoid duplicating the full archive.
