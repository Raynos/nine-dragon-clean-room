# Supplement: actual source-route geometric visibility

Current main f6f01b61. The three lenses are taken directly from the current hour-4 native SpringCamera scout (authored source marks and holds, camera settles in local stock source collision). Eye, target, FOV, avatar feet, and local stock collision provenance are preserved in `route-lenses.json`.

For each strict segment, sample at most its four largest front-facing projected triangle centroids in the source lens. Trace against actual native coarse Cells near/far meshes, including the exact emitted strict triangle arrays. Skyline and potentially active district covers are conservatively held; no cover holds involved this subset here. To count a positive ray, the first hit must be the same strict source cell and **exact segment face-index range** within the appended geometry, within 0.05m of the tested target. This is coarse geometric first-hit evidence, not a pixel/frame visibility measurement. Not actual native shader, dressed scenes, game renderer, or GPU.

| Lens | Positive strict segments | Positive centroid rays / tested | Occluded strict segments | Out-of-frame/no front triangle |
|---|---:|---:|---:|---:|
| Hanging Village | 38 | 132/712 | 140 | 0 |
| Mill Roofs | 10 | 30/192 | 39 | 129 |
| Golden Mills | 22 | 69/328 | 60 | 96 |

None of these strict segments are near-cell or conservatively covered in these lenses. The important finding is that actual source route geometry intersects strict restored pieces, not that all nominal segments are visible or that the style has been remastered.

To rerun, place this folder beside the base strict package's `publish` folder (the scripts use `../publish/hooks.mjs`, `../publish/native.mjs`). Use the same exact release, dependency versions and environment in its README:

```sh
node --experimental-transform-types route-visibility.mjs /current/main /release/city.gz route-lenses.json route-visibility.json
node --experimental-transform-types extract-route-render.mjs /current/main /release/city.gz route-lenses.json /existing/writable/render-dir zone/hanging-village
```

For the optional geometry preview, copy the prior strict render extraction's `restoration-mounts.json.gz` into the render directory. That provides the identical stock New Tower CPU mask projection for both preview arms; other façade masks, dressing, sky, live materials, draw distance, animation, and native shader are not reproduced. Run `blender -b -t 4 --python render-route.py -- /existing/writable/render-dir` and `python compose-route.py /existing/writable/render-dir .` (Pillow). The manifest records the exact source lens and geometry counts: 146 frustum cells, 1,673,790 original vertices and 795,366 original triangles; 7,000 candidate vertices and 2,970 candidate triangles. Camera is unchanged; no scene remaster claimed.

## Visual conclusion

The source-route image is intentionally a technical before/after, not a polished image for aesthetic sign-off. In the exact Hanging Village lens the lower annulus improvement is blocked by the existing foreground; the visible strict pieces add only thin ledge/cornice strips and limited facade depth high on the tower. The 38 positive target segments do **not** imply a substantial image-level improvement. Keep the trial opt-in. The larger conditional façade restoration and native far shader/scene composition still require validation.
