# Four Towers: verify the distant wall hands off cleanly

Follow-up to the [opt-in ballroom façade test](../city-2-ballroom-far-courses). This verifies whether the stock cover removes the fallback when the district is shown, and whether Three generates the intended shader. Neither check is an in-game screenshot.

## Existing geometry and cover

Native CityGround/FarView loaded the 878defec release. From the V3 Canyon eye, the lower west ballroom wall (part 259702, cell 6,5,2) is present at the lower stone-band height (Y348). The existing Four Towers cover removes it on desktop and phone. Removing the cover restores byte-identical cell buffers. Independently toggling near-cell residency suppresses its far draw and restores it when released. The packed source record is unchanged.

| Tier | Coarse triangles, uncovered | With district cover | Restored |
| --- | ---: | ---: | ---: |
| Desktop | 11,951 | 11,627 | 11,951 |
| Phone | 6,611 | 6,299 | 6,611 |

These totals are the whole cell, not the façade's triangle count or triangles added by the art. The removal is from the stock cover, not a new change. The supplied release has no baked visibility table. This does not assemble the dressed district render scene, painter stack, navigation, or shader rasterization.

## Shader

Three 0.187 generated WGSL for unpatched stock, patched default, an invalid option and explicit ballroomFar=courses. Unpatched and patched default match; invalid matches default. The selected option changes the fragment program; its vertex program matches after normalizing generated constant identifiers. The fragment text contains 79 texture-sampling call sites in each case. It grows from 271,277 to 274,595 bytes and adds four derivative call sites. This is not a measure of per-pixel work, runtime cost, GPU acceptance or appearance.

**Still needs a real matched shot:** desktop Canyon, Cube, and a slow approach to the existing tower with residency recorded. Look for shimmer and a snap at the cover switch; phone needs its own image and performance pass. Do not default-enable the patch on these receipts.

## Reproduce

Use Node 24+, Three 0.187, the pinned game checkout (049726043ac62e634b1e81867733ae8253763554) and the verified 878defec compressed release. Set CITY2_THREE_DIR to the Three install. Run from this directory:

    node --experimental-transform-types handoff.mjs /path/to/game /path/to/city.gz cover.json
    node --experimental-transform-types shader.mjs /path/to/game baseline.json unpatched
    # Apply ../city-2-ballroom-far-courses/ballroom-far-courses.patch to the disposable checkout.
    node --experimental-transform-types shader.mjs /path/to/game wgsl.json

Code generation uses the real Three node builder with baseline feature/binding shims. No device or framebuffer is initialized. Nothing here changes the game, gallery or existing assets.
