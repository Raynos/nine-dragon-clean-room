# Existing 211 m crossing: source inventory and art handoff

V3 flags the real span east of The Well, turning into Red Door, as a weak place. This pass maps what is already built before duplicating props or placing art through a walkable lane. It does not implement new gameplay.

[Staged game images and original plan](https://github.com/Raynos/nine-dragon-clean-room/blob/8a68d5ad6986708036b557aff66936e39812db76/docs/plans/NINE-DRAGON-CITY-SAGA/v3/CITY.md#the-two-cells-at-211-m). The east frame already has a large lamp under a complete pavilion. The useful contrast is the dark shed aperture and rear utility wall framed by it, not another shelter.

- **152** existing coarse solid records overlap X52–110, Y206–220, Z−12–8, including **76 parts from 23 roof placements**. These are not unique assets. The long deck records are structural bounds, not proof of a safe playable lane.
- Row **256**, the pavilion, is at **(82.1, 211, −1.6)**. Row **257** is the west hut at **(69.4, 211, 0.1)**; row **263** is the east hut at **(90.3, 211, 0.7)**. The bend has an arbour (208), cooler bank (210), and two huts (205).
- The SVG is a top-down schematic, the CSV is the placement index, and section.json has the complete intersecting records with native roof part indices.

| Priority | Existing element | Art-only treatment |
|---|---|---|
| 1 | East hut 263, aperture and roof edge | Recess the dark aperture visually with a lintel, sill and reflected interior tone. Make the eave and its shadow read as distinct bands from under the pavilion. Hold the existing footprint, doorway and collision. No new room. |
| 2 | Pavilion 256, lit fixture | Better hanger, shade ribs and one dark side without a bigger glow ball. Retain lamp count, light level and aisle clearance. |
| 3 | Arbour 208 and coolers 210, east bend | Tie leaves to the existing wires and carry the trellis silhouette to the uprights. Retain cooler footprints and approach path. |
| 4 | West hut 257, awning 258, stair head 259 | Paired material wear and clearer stair-side edging. Model final scullery furniture as independent props, not placed obstructions. |

## Reproduce and verify

Executed the pinned source's undress, raised pieces, room cuts, all 132 rooftop exclusions and roof composition against released 878defec-7f242b7d.city.gz. Intersected transformed box/hull AABBs with the section. This does not include live district painters, exact terrain collision, walking graph, lamp placements or NPCs. Use actual play before changing collision, positions, lighting or paths.

From a clean 049726043ac62e634b1e81867733ae8253763554 checkout with dependencies, run Node 24 with --experimental-transform-types, then section.mjs /path/to/game /path/to/878defec.city.gz /tmp/section.json. CITY2_THREE_DIR can point to an external Three package. The V3 planning commit adds docs and media only; the runtime code used here was unchanged.
