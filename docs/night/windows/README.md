# On the other side of the glass

Look up from the wet market, beside the neon sign. A man is seated at the table. Walk a few steps along the street and the light stays on him as the wardrobe comes into view. In the older shot, the turn of the corner produced a second man.

| Same eye and lens | [Before](https://github.com/Raynos/nine-dragon-clean-room/commit/a5b60af3) | [New room shader](https://github.com/Raynos/nine-dragon-clean-room/commit/3ff3f3a0) |
| --- | --- | --- |
| A table for two | ![The side wall reflects the man at the table](eat2-before.jpg) | ![The man stays seated and the side wall carries a rail](eat2-after.jpg) |
| Bedroom from the right | ![The same bedside lamp lights both walls](bed1-before.jpg) | ![One amber lamp and dark timber louvers](bed1-after.jpg) |
| The reverse angle | ![The bunks continue around a corner](bed2-before.jpg) | ![Parcels and folded fabric beside the bunk](bed2-after.jpg) |
| Kitchen | ![Pots appear all the way around the corner](pot2-before.jpg) | ![Shelves appear beyond the curtain](pot2-after.jpg) |

## What the camera saw

These 1440 × 900 game captures in Chrome on a Mac isolate the room changes on the same [Round 14 build](https://github.com/Raynos/nine-dragon-clean-room/commit/a5b60af3). The [seven angle pairs](angles.csv) include rain, midday and a wider street. The eye, target, field of view, hour and rain matched. Crowd positions and streamed batches can vary. GPU times are medians of 17 instrumented frames after two warm-up frames at each position. They describe these views only.

The shader intersects a viewing ray with the back, sides, floor and ceiling. The fourteen room types each select two different side walls. Furniture on a wall is still a picture. The person near the glass occupies another plane, so the close view can reveal softness at the outline. These windows do not add walkable interiors.

## Art and rendering

The [Cloudsbase photographs of old Hong Kong](https://cloudsbase.wordpress.com/2020/06/08/%E9%A6%99%E6%B8%AF-%E2%96%AA-50s60s%E5%B9%B4%E4%BB%A3-%E2%96%AA-old-hong-kong/) and the [interior photographed for the South China Morning Post](https://www.scmp.com/news/hong-kong/health-environment/article/3015725/rents-subdivided-flats-hong-kong-hit-new-high) helped guide the arrangement of storage, hanging clothes and bedding. The source photographs are absent from the game files.

* [alcoves.ktx2](../../../src/look/painted/alcoves.ktx2) contains four new side walls. The built-in image generation tool produced a square atlas from [this prompt](prompt.txt). The 1024 × 1024 mipmapped file uses ETC1S at quality 73 and effort 5. It loads 78,539 bytes initially.
* [interiors.ktx2](../../../src/look/painted/interiors.ktx2) combines the existing [rooms](../../../src/look/painted/rooms.webp) above the [shops](../../../src/look/painted/shops.webp) at their original pixel dimensions. The mipmapped file uses ETC1S at quality 77 and effort 4. It loads 207,894 bytes initially.
* The separate version failed WebGPU validation with 17 sampled textures in the full pass. With both atlases present the window material uses five textures of its own. [The regression test](../../../tests/fronts/shader.test.ts) checks that count and guards against derivative operations within conditional branches.

[Play](https://raynos.github.io/nine-dragon-clean-room/) · [All comparisons and reviews](../README.md)
