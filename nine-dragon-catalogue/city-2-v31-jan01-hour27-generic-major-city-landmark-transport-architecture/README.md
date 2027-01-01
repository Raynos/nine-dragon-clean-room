# Large transport and public landmark architecture studies

Five independently designed source-neutral complete visual models, metre-scale local glTF geometry with original embedded procedural PBR textures. These are nonfunctional art assets, not new walkable floors, functional signalling or ride machinery, or source-fitted gameplay.

| Model | Triangles | Clear geometry rays | Expected solid hits |
|---|---:|---:|---:|
| Tapered learning gallery truss | 12,868 | 90 | 0 |
| Ornate striped fairground roof | 26,792 | 33 | 80 |
| Battened sewn sail display | 15,178 | 0 | 91 |
| Triple open freight shed shell | 10,604 | 297 | 0 |
| Elevated timber signal house | 11,640 | 168 | 0 |

Total **77,082 triangles**, **5,802,904 GLB bytes**. **588 opening/clearance ray tests** and **171 expected geometric silhouette hit tests** passed independently.

All five GLBs were independently parsed for finite normalized geometry, closed edge parity, embedded original procedural PNG texture assets, and no external resources. Actual GLB import count and local bounds were independently verified. Two angles per model were rendered in CPU-only studio at 96/64 samples (ten images).

Local metres, +Y up. No collision, source glass, actual track/street route, or interactive mechanisms included. Independently fit and validate in the target scene before installation. See model-binary-proof.json for hashes, local dimensions and measurements.
