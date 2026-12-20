# Nine Dragon City independent art asset handoff

This is an **art-only** production area; the game team owns all gameplay and native integration. Sources, metric dimensions, standalone preview GLBs where compact, and original generation recipes live under `packs/`. Start at `catalogue.json` for target IDs, pack paths, districts and prototype status. A prototype record means an authored model or subcomponent associated with a target, not a unique finished AAA asset or quality approval.

## Integrator notes

- Fetch this directory at a pinned art commit. Source archives typically include reproducible Blender/Three.js generators, exact source/asset manifests, and image/LOD proof. Some include portable GLBs; others deliberately retain source instead of duplicating large model binaries. Follow the per-pack README to generate or load models. Use the common origin and metric bounds, not implied placement from preview stage.
- Preserve the base game as-is when evaluating. glTF Y-up conversion and semantic anchors are documented per pack; materials/shaders, collision/nav and actual device budgets remain integration work. These are standalone prop kits and test vignettes, not playable scenes.
- Check LODs visually before using: **noodle stall LOD2 is explicitly rejected** (see its limitations note). A successful parser is not visual or collision approval; no FPS claim.
- Original urban materials live under `packs/urban-materials`. Optional CC0 surface inputs in `packs/urban-materials-cc0` have explicit upstream sources and hashes; they are not original authored maps. The few licensed inputs are clearly differentiated from original Nine Dragon artwork.
- Keep scalable outputs, authoring source and version metadata; avoid committing all duplicated preview GLBs or renders. Review actual 1440×900 render captures via the private catalogue site.

All branch writes are fast-forward and validated against the complete previous tree and pinned baseline before ref update. Main is not modified by art production.
