# M10 audio and speech

## December 20, 2026

Foreground and street speech now have distinct playback keys. A bark starting on the same frame as a dialogue line kept both playheads running, and stopping the bark left the dialogue on its original buffer. Setting speech to zero restores the other buses while the line’s clock continues. A crowded phone effects pool keeps the active attack warning and stays within 16 voices.

The controller tests cover the opening timing and the 227 ms slow-frame regression, dialogue interruptions and explicit seeks, missing recordings, captions and lip sync. The voice manifest verified both takes for all 823 lines. The location test resolves all six district beds from the actual Stack ground, visits them in both orders and verifies that the default dry weather produces no rain loops. The audio, scene and frame suites passed 1,788 tests.

## Browser recording

The production probe unlocks from a trusted desktop click or phone-tier tap. It records only the game’s Web Audio mixer, without canvas readback. Audited sections isolate the story and side quest voices, a master mute, the same warning on each side, combat music, each district bed and a combined mix with two voices and attack cues. The level comparisons use the decoded stereo samples from the recording.

| Sample | Desktop WebGPU | Phone-tier WebGL2 |
|---|---:|---:|
| Story window RMS | about −18 dBFS | about −18 dBFS |
| Master-muted window RMS | about −65 dBFS | about −64 dBFS |
| Warning advantage on the source side | 11–12 dB | 11–12 dB |
| Six isolated district beds | −26 to −22 dBFS | −26 to −22 dBFS |
| Peak simultaneous spoken voices | 2 | 2 |

Both profiles emitted trusted hidden and pagehide events on an actual navigation. The old page’s audio context was suspended. Chromium reloaded the game on return. Audio ran on the returning page after a new trusted gesture. Lifecycle tests exercise resuming the same live context after pagehide and pageshow, and an interrupted context that recovers on the next gesture.

The separate 27-minute campaign recording measured −14.8 LUFS integrated with a true peak near full scale. That earlier recording provides story and street context for listening. Human listening checks still cover district recognition, tells under the late-game mix and dialogue intelligibility. Recovery from an OS interruption still needs a physical Safari test.

## Still ringing

Fei points towards the Shared Kitchen in the second half of the Herbalists’ Court recording. After the Ward opens, an untuned set gives a short pair of bells when the Courier comes within eight horizontal metres on the same floor. Its position drives the stereo placement. Entering a conversation, opening the radio, fighting, riding or pausing cancels a pending second ring. The next pair requires both leaving and waiting at least 45 game seconds since the previous pair. A saved recording silences the bell permanently on that save.

In `c879ead3` the Chrome test loaded an unlocked district, placed the Courier in the kitchen, listened for two scheduled rings and used the HUD to tune 105.8 MHz. It checked the two decoded voice takes while the matching lines played, the eight-coin reward and the green lamp. A fresh tab read the save. The needle still pointed to 105.8. Both clips played again without a reward or a second call. This passed locally at 1320 × 780 on WebGPU and at 402 × 874 and 844 × 390 on touch WebGL2. The desktop test also passed on GitHub Pages. A Mac ran all three layouts.

The phone mesh comes from Foundry’s `ND_Payphone_LOD1.glb` at art commit `2d49f27b5717c4b1a3eeeca0a8cd20205e43fde3`. The [baker](../../../v2/tools/bake-ward-phone.mjs) verifies the source file, packs its 3,241 triangles into 68,797 bytes and keeps the existing key and plate UVs. Cabinet fittings join the stand. Labels and the movable pointer share one more draw. Rebuilding the packed asset produced identical bytes.

Use a disposable browser context. Each run creates its own test save and writes screenshots and a JSON record.

```sh
PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-kitchen.mjs http://127.0.0.1:47840/ /tmp/ward-desk
PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-kitchen.mjs http://127.0.0.1:47840/ /tmp/ward-tall --portrait
PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-kitchen.mjs http://127.0.0.1:47840/ /tmp/ward-wide --landscape
```

## Reproduce

```bash
pnpm v2:test tests/audio tests/scene tests/frames.test.ts --maxWorkers=2
node v2/tools/bench-audio.mjs http://127.0.0.1:47840/ /tmp/stack-audio-desktop
node v2/tools/bench-audio.mjs http://127.0.0.1:47840/ /tmp/stack-audio-phone --phone
```

Serve a production build as in the performance guide. Supply Playwright through `PLAYWRIGHT_MODULE` when it is installed outside the repo and make FFmpeg available to decode the recorded samples. Each run writes the audio and a JSON report with segment measurements, clip lengths and trusted lifecycle events. [Production build and startup probe](PERFORMANCE.md)
