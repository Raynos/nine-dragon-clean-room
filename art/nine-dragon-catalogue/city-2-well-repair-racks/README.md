# The Well · repair shop television racks

One procedural asset family, **five existing shelf placements across four repair shops**: curved CRT glass, tapered rear housings, screen bezels, control panels, speaker grilles, and slotted steel uprights. Powered test sets use static color bars, not extra light entities. This is not a new interaction or five separate asset families. The existing workbenches and repair interactions are unchanged.

[Matched 3D comparison](matched.png) of the actual 1.63 m rack geometry, not gameplay. Asset colors use a neutral preview shader rather than the city's lighting. The small rack grows from 978 to 2,568 triangles on desktop. The full mobile furniture layer of its room grows from 3,140 to 4,736 triangles with reduced detail; this is geometry math, **not** a physical phone test. The Well's default painted plug on phone is not overridden.

## Integration

Apply [repair-racks.patch](repair-racks.patch) to pinned main `049726043ac62e634b1e81867733ae8253763554` in a test worktree. If the [ring fish counter refit](../city-2-well-ice) is already applied, use [repair-racks-after-ice.patch](repair-racks-after-ice.patch) instead. Both were applied or checked against their intended base; the combined fixture build retains exactly the five previous fish changes and the five repair-rack changes. Don't apply both rack patches.

The check ran the native room generator twice and matched fixture bytes. See [exact slots and geometry counts](check.json). All 55 sampled room records, including repair action positions, room shade, people, and collision records, were unchanged. 760 unrelated fixture draws were byte-identical. Runtime acceptance: enter all four shops, verify “Have something mended” and sightlines, check scene load and frame cost from the ring, and verify actual visibility on phone before shipping. No live game or deployment change.
