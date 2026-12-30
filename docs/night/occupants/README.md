# Upstairs in Dragon Gate Square

Look just below the chequered washing. The tiled walls ran straight across the openings above the shop. Now you can see the glow of a lamp behind flowers, someone at a table and the slats of the blinds one storey up.

| View from the square | [Round 13](https://github.com/Raynos/nine-dragon-clean-room/commit/e6b0c84f7) | [Round 14](https://github.com/Raynos/nine-dragon-clean-room/commit/a5b60af3e) |
| --- | --- | --- |
| Through the rain at 21:00 | ![White tile behind the washing](moist-then.jpg) | ![Warm lamp behind a potted plant](moist-now.jpg) |
| Beside the neon sign | ![Clothes below unlit windows](left-then.jpg) | ![Life behind the shutters](left-now.jpg) |
| Along the row at dusk | ![Left-hand block with little light escaping](side-then.jpg) | ![Rooms above the market](side-now.jpg) |

These are 1440 × 900 frames captured inside the game on the same Mac. The [camera geometry and weather](views.csv) match across each row. The [street photographs and lighting tests](../silver/README.md) informed this pass. An oblique angle through a dining-room window still duplicated a resident. See the [next comparison](../windows/README.md) for the correction.

## Fourteenth review

Each reviewer scored all fourteen categories on the same frozen build, out of ten. [Read the 42 individual assessments](evidence.md) for the specific frames, sounds, movement and technical issues behind each score. The only increase over [the previous review](../silver/README.md#thirteenth-review) is the director’s sound score. [Listen for the tongs and moving water](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-silver-bath.mp4) after the ten-second mark.

| Category | Graphics | Motion | Direction |
| --- | ---: | ---: | ---: |
| Photorealism | 6 | 5 | 5 |
| Visual fidelity | 7 | 6 | 7 |
| Lighting | 7 | 6 | 7 |
| Materials and textures | 7 | 7 | 7 |
| Environmental detail | 8 | 7 | 8 |
| VFX | 8 | 8 | 8 |
| Animation | 7 | 7 | 7 |
| Physics | 6 | 6 | 7 |
| Sound design | 7 | 7 | 8 |
| Immersion | 8 | 7 | 8 |
| Gameplay | 8 | 8 | 8 |
| Art direction | 8 | 8 | 8 |
| Performance | 6 | 5 | 6 |
| Overall wow factor | 9 | 8 | 9 |

## How it ran

All 58 capture jobs completed. The [32 stereo gameplay recordings](captures.csv) cover 791.4 seconds between first and last video timestamps and 21,446 instrumented samples. The recordings end at 100 HP with no errors or warnings in their traces. We also checked 340 stills across 27 sets of fixed camera angles. Portrait runs used Chrome touch emulation at 402 × 874 CSS pixels. Physical phone temperatures, battery use and prolonged frame pacing remain unmeasured.

The separate [60 fps tests](sixty.csv) skip video capture. Below are the median rates across three passes, including a repeat with reversed order. The fast desktop boarding result hides a 133.3 ms gap in one repeat. At that moment draw calls jumped from 229 to 507. That association alone does not identify the cause.

| Route | Round 13 fps | Round 14 fps |
| --- | ---: | ---: |
| Desktop walk | 52.65 | 54.02 |
| Desktop boarding | 57.18 | 58.55 |
| Touch walk | 57.60 | 58.96 |
| Touch boarding | 59.48 | 59.35 |

With recording enabled, long gaps increased from 11 of 2,823 intervals to 14 of 2,853 on the [seven shared routes](pace.csv). The longest gap fell from 99.9 to 83.4 ms. The [raw callback data](callbacks.csv) includes simulation time, position, activity and draw load. Frame times for an entire movie can include additional stalls outside these route segments.

At this pin one automated triangle-budget test also failed. [The rail repair](../bindings/README.md) brings the village back under budget. Later changes to the kites, the roll, blade contacts and lighting are outside this comparison.
