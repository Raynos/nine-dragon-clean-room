# A second chance at the photograph

**[Play](https://raynos.github.io/nine-dragon-clean-room/)** · [How to catch the two kites](../README.md)

Return both kites and step up to the stall again. Choose **Watch swallow fireworks**. Let the red one open, wait for the jade one to catch up and press **B** or tap **Take a photo** just as their beaks touch. You can ask the seller to do it again. He only pays for the kites once.

![The two kites hanging behind the seller and the invitation to see the show again](watch.jpg)

## The moment they meet

| Earlier flight | Longer burn, more lift |
|---|---|
| ![The red swallow has almost disappeared at 4.77 seconds](desktop-early.jpg) | ![Both forks clear of the roofs and two bright beaks together](desktop-pair.jpg) |
| ![One faint green wing in the tall view at 4.96 seconds](portrait-early.jpg) | ![The two birds still visible as the silver rocket rises](portrait-pair.jpg) |

The leading bird used to go out as the two shapes met. Simply keeping it lit let the tail fall into the roof. The pair now break with a little of their upward velocity intact. The red stars burn longer than the green, and the drag on both is greater than on a solitary bird. All three launches still happen on the same beats. [A view above Victoria Harbour](https://www.hongkonghike.com/how-to-hike-red-incense-burner-summit-unforgettable-views-in-just-15-mins/) gave us a useful comparison for the separation between the silhouettes, haze and lights of the buildings below.

## How we checked

The stall is a play capture. The four sky views are controlled comparisons in the running game. We held the rooftop camera, evening light and rain steady and advanced the effect to eight points from 4.05 through 5.28 seconds. The left column uses `a5b60af3e`. The right uses that same build with just the two effect files from `ade5aa9ba`. The surrounding city can stream different detail between runs.

At 4.77 seconds the first long-burn trial drew 2,546 quads for the stars and their trails on desktop. Two short segments per patterned trail brought that to 1,532. The original used 1,636 at this moment, with part of the display already extinguished. We kept the long curves on the silver shell.

| Chrome on this Mac | Earlier | First trial | Kept |
|---|---:|---:|---:|
| Desktop | 2.95 ms | 3.04 ms | 2.97 ms |
| Emulated portrait | 2.06 ms | 1.90 ms | 2.13 ms |

Each number is the median of eight held-view GPU timings. Each view uses 17 samples after dropping two warm-ups. These small differences include run-to-run variation. The readings exclude input, simulation and display pacing. A physical phone still needs testing.
