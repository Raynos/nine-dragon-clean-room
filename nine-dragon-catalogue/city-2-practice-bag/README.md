# Stitched practice bag

An opt-in native art pass for the existing timing exercise, tested for Dragon Gate / **Before breakfast**. The bag replaces the stock mesh with a softer leather profile, sewn reinforcement bands, side piping and inset brass strap eyes. This is one reusable mesh treatment, not ten new assets. The flag `practiceBag=stitched` reaches the ten existing users of the shared `boxes` interaction; stock is unchanged without it. See the [interactive prop placement audit](../city-2-interactive-props/) for the other placements. The Dragon Gate mount is local `(0.35, 2.1, -0.55)`, world `(-21.4, 255.4, 141.35)`, yaw π/2; no room or placement changes.

| Check | Result |
|---|---|
| Geometry | 714 → 1,802 triangles across the three interaction parts. Hook and timing ring buffers match stock. Only the moving bag mesh changes. Bounds differ by less than 1 mm per side. |
| Input and motion | All 549 ticks of the eight-hit script match (sound, text, transform, visibility). All 200 frames of the intentionally indiscriminate press script match sound, count, and result text. |
| Ring | 8,688 sampled rays per variant against other practice-bag parts across desktop, phone landscape and phone portrait: no occlusion. Smallest sampled screen-edge margin 142.3 CSS px. Does not include room objects or HUD. |
| Default | Default and unrecognized flag match stock geometry and behavior. |

`compare.webp` is a matched **isolated model render** with the authored desktop lens and exported mesh normals. It is not an in-game capture or proof of live integration. This does not address the cross-district views.

## Reproduce on the pinned baseline

From the game root at `049726043ac62e634b1e81867733ae8253763554`, set `CITY2_THREE_DIR` to the directory containing Three.js 0.187 and set `pack` to the absolute path of this package. Use a disposable worktree. Node 24 is used for the native TypeScript harness. `check.mjs` accepts the third positional argument `stock` to regenerate the baseline before applying the patch.

```sh
git apply --check "$pack/practice-bag-stitched.patch"
git apply "$pack/practice-bag-stitched.patch"
node --experimental-transform-types "$pack/check.mjs" "$PWD" "$pack"
node --experimental-transform-types "$pack/fit.mjs" "$PWD" /tmp/bag-stock.json ''
node --experimental-transform-types "$pack/fit.mjs" "$PWD" /tmp/bag-stitched.json
cmp /tmp/bag-stock.json /tmp/bag-stitched.json
git apply -R "$pack/practice-bag-stitched.patch"
```

For live review: compare the same return beat on Dragon Gate desktop and phone, then check the other gyms for room clearance before promoting the common variant. Leave default off pending those checks.
