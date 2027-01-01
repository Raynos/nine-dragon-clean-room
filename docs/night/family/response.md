# The moment you give the print

[Make a print](README.md) · [Watch the handoff near the end of the film](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-you-can-still-come-back.mp4) · [Eight runs](counter.csv)

The seller clips **your** photograph between the two swallow kites. You should see it as soon as you give it away. The earlier game could leave Tao standing under the awning for most of a second before showing the photograph.

## Half a second after giving

Both columns follow the same route. These are browser screenshots. The timer begins just before the key or touch input. The times below mark the camera sample immediately before each capture.

| View | Earlier | Kept |
| --- | --- | --- |
| Desktop | ![Still under the awning after 518 ms](desktop-counter-earlier.jpg) | ![The print already on the clip after 509 ms](desktop-counter-kept.jpg) |
| Touch | ![Still under the awning after 460 ms](portrait-counter-earlier.jpg) | ![The portrait sheet in its clip after 434 ms](portrait-counter-kept.jpg) |

## Where the delay went

| First frame with the camera on the print | Desktop | Touch |
| --- | ---: | ---: |
| Make the enlargement at handoff | 791 ms | 556 ms |
| Prepare it and compile in advance | 1,010 ms | 498 ms |
| Also submit both surfaces at zero area | 115 ms | 121 ms |
| Repeat in the [combined build](https://github.com/Raynos/nine-dragon-clean-room/tree/415cd18c) | 126 ms | 74 ms |

Compiling early left a slow first draw. The [mount](../../../src/zone/neighbourhood/dragon-gate/mount.ts) now submits both surfaces at zero area while Tao approaches. No picture appears until the exchange succeeds. The [shop](../../../src/zone/neighbourhood/dragon-gate/kite-prints.ts) checks the identity, exposure and development time of the sheet. Leaving, replacing a photo or developing it again invalidates the prepared copy. A two-second limit ends the extra submission if a draw goes missing.

These are individual observations on a working Mac, one per cell. They measure the first sampled camera position within 30 cm of x = −12.62 m after the input, including browser dispatch. They do not measure panel latency or isolate shader compilation time. All eight runs saved a **Two swallows** photo, lifted the paper, then recorded a later gift in the local album. The route used the regular controls for the flights, shutter, tray and gift. The driver shortened travel and positioned Tao at the shops. Touch used a portrait Chrome viewport on the same Mac.

## After the shutter

The ordinary shot still counts as a photo. A miss leaves the shutter available to try for both birds. Once the album accepts the pair, the second prompt disappears for the rest of the display.

| At 5.65 seconds into the display | Earlier | Kept |
| --- | --- | --- |
| Desktop | ![A saved photo and a second invitation to shoot](desktop-receipt-earlier.jpg) | ![The two swallows receipt alone](desktop-receipt-kept.jpg) |
| Touch | ![Old button over the skyline and confirmation below](portrait-receipt-earlier.jpg) | ![Confirmation at the top, skyline clear](portrait-receipt-kept.jpg) |

The [shutter tests](../../../tests/v3/kites.test.ts) cover the prompt. The [shop tests](../../../tests/zone/kite-prints.test.ts) and [mount tests](../../../tests/zone/photo-mount.test.ts) exercise the physical print and its lifetime.
