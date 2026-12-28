# Rope burn and Black eyes · medicine shelves

One reusable shelf design in four exact existing places: slots 13 and 15 in each of the two clinics. Generic jars give way to amber and ceramic bottles, dressing stacks, metal tins, and steel-edged enamel cabinets. The original widths, heights, and transforms are unchanged. [Before/after renders](matched.png) use the real 1.35 m Rope burn asset mesh and the same neutral preview lighting; they are **not gameplay screenshots**.

The native room-geometry check touched only four stock fixture draws out of 765 and left all 55 sampled room records unchanged. In particular, “Hold the lamp for her” and “Grind the medicine” retain their authored behavior records and positions. The same fixture build was byte-identical on replay. [Counts and footprints](check.json) distinguish checked mesh geometry from runtime behavior.

Both clinics' source paths call the room renderer on the phone path, separately from The Well's generic shopfront plug. Simplified stock raises the whole Rope burn near/furniture layer by 462 triangles on that path; there is no device or performance claim. Before shipping, inspect the two shelves from the actual door and work area, sample all story prompts in both clinics, and verify rendering and performance on desktop and phone.

## Apply in a scratch worktree

- Start at City 2 `049726043ac62e634b1e81867733ae8253763554`. Use [clinic-shelves.patch](clinic-shelves.patch) if no earlier visual patch is applied.
- If The Well's five ice counters and five CRT racks **and** the Dragon Gate fish hatch patch are already applied, use [clinic-shelves-after-refits.patch](clinic-shelves-after-refits.patch) instead. The combined native fixture build retained exactly those eleven earlier changes plus these four. Do not apply both clinic patches. For a custom combination, merge the two independent clinic call sites with the current room files rather than copying the stock overlay over the previous work.
- `validate.mjs` drives the pinned native room/Shape generators and reads the sibling `overlay` when run with `REFIT=1`. Expected arguments are the pinned checkout and an output directory. `compare.mjs` takes the stock, refit, repeated refit, and combined output directories. No live game or site was updated.
