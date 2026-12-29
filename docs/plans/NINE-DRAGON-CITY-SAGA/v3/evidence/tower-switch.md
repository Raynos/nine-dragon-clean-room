# The switch above Engine Row

[Camera checks](camera.md) · [Opening walk](../OPENING.md) · [Release tests](../REVIEW.md)

## Clearing the roof

The first trip to the roof inherited the ordinary sheds, plant pots and awnings. They crossed the fight even though all the renderer bounds were healthy. On entry, both story scenes now ask the city to clear the same deck. Leaving gives the street its roof back. The vent is a louvred intake occupying the original footprint.

| M18 in the joined city, desktop 1280 × 720 | Same moment after the change |
| --- | --- |
| ![The ordinary sheds inside the fight](tower-switch/deck-before.jpg) | ![The open fight deck with the mast still present](tower-switch/deck-without-sheds.jpg) |
| ![The old switch at the reach](tower-switch/switch-before.jpg) | ![The switch on its bearings with a supported handle](tower-switch/switch-seated.jpg) |

The earlier pair isolates the roof clearance (`a88a8c94`). The later pair shows the reach with and without the switch repair (`c3a719a08`). The staged M18 run sampled ten frames. The joined geometry retained 327 translated bounds at arrival and released the CPU index buffer. No page error was recorded.

## Pull, let go and catch

Tao, Ren and Zhen take the same moving bar. With the old poses the target could miss by nearly 40 cm. The regression measures the rendered palms at 60 Hz as the bar moves, drops and catches. The largest gap must stay under 36 mm for an individual pull, both hands together, the tentative reach and the earlier memory. The bottom of the arm stays between 6 and 15 mm above the deck at its closest point.

| Actual inputs on emulated touch screens | At the switch | At the catch |
| --- | --- | --- |
| Portrait, 390 × 844, offer a hand | [Lever](tower-switch/lever-portrait.jpg) | [Catch](tower-switch/caught-portrait.jpg) |
| Landscape, 844 × 390, left-handed layout, turn | [Lever](tower-switch/lever-landscape.jpg) | [Catch](tower-switch/caught-landscape.jpg) |

These two browser runs began at the M20 choice, reached the film at home and reported no page or console errors. They exercise the touch bindings after a staged arrival. Physical devices and continuous campaign play are separate checks.

Run `node tools/test.mjs tests/v3/roof-grip.test.ts` to repeat the hand and clearance measurements.
