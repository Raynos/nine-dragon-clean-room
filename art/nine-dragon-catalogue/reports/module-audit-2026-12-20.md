# Read-only prototype GLB resource audit

Sample 139 GLB files from independent apartment, market, station, street-clutter, garden, tailor, shelters, bicycles, entrances and signage exports at multiple tiers. **Sampled files include different LODs/variants and some full assembly duplicates; not an exact unique asset library count or shipped device memory.**

- All 139 parse/embedded-image boundary checks succeeded.
- 49.05 MB encoded GLBs in this sample; 15.02 MB of embedded image bytes.
- Potential exact cross-file repeated encoded image bytes: **10.63 MB** (about 21.7% of all encoded GLB bytes in this mixed sample), 74 repeated image hashes. Eliminating redundant embedding in a selected production set may save transfer/disk; actual savings depend on chosen LODs, shared asset policy and runtime cache. Do not infer GPU VRAM or FPS directly.
- Keep current standalone GLBs self-contained for the integration team. For integration, prefer a shared texture repository/hash cache or controlled external glTF images with pinned provenance. Do not rewrite source or delete assets merely because duplicates exist.

Run "python audit_glbs.py ROOT [ROOT ...] --out audit.json". This reads GLB containers, reports unique-mesh triangle counts and material primitives, and hashes exact embedded image byte ranges. Those are not necessarily submitted triangle/draw counts in loaded instances. No code edits to native game.
