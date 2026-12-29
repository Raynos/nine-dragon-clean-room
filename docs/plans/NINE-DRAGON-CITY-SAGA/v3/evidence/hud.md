# Opening the city and reading the street

[V3 remake](../../2026-12-29-codex-v3-remake-PLAN.md) · [Repair B03](../REVIEW.md#the-thirteen-repairs) · [The quiet screen](../PLAY.md#the-quiet-screen) · [First walk](firstwalk.md)

## V02 · Before repairs

**B03 reproduced on 29 December 2026.** The [probe](../../../../../tools/v3/hud.mjs) opened the local production page at `/one/` without search parameters. This was the staging build of `049726043`, city `878defec`, with the same opening and HUD code as `8a68d5ad6`. Each layout started with a fresh Chrome profile. The player pressed Enter or tapped Play, waited 6.5 seconds on the street, walked forward with W or the stick, released, reloaded in the same tab and played again. No changes to the save, camera, position or clock. Both phone layouts used emulated touch.

| Layout | First entrance | After arriving, on both visits | Saved and resumed z |
| --- | --- | --- | ---: |
| Desktop 1440 × 900 | Play | Rough version, G Fly, FPS and frame times, full meters, four locked techniques and an unsolicited work offer | 117.15 m |
| Portrait 402 × 874 | Play anyway, then Play | Fly and FPS under the full meters. A 190 × 132 px task panel included the next fight and an unsolicited work offer | 117.26 m |
| Landscape 874 × 402 | Play anyway, then Play | Fly, FPS, full meters and a second instruction about the upcoming fight | 116.94 m |

All three started at z = 120 m. Each return named Dragon Gate Square and level 1 on the first button. On portrait the three buttons occupied y = 623–819 px. The loading panel alone was 347 px high. All showed file totals and five technical rows during loading. A desktop sample listed 317 pieces, five people and 14 shaders.

The voice production credit was in the document. The [first walk](firstwalk.md) picked it up. Checking ancestor opacity as well as text, it was invisible in these loading and street samples. The stylesheet also exposes it at the end of play. Keep the attribution in Credits.

### Repeat

With a matching city in the local build's films directory, run one layout at a time. Supply a new output folder for each set. The probe writes images, visible boxes and saved positions to the layout folder and closes its own named browser. The numbers above describe these runs. The check does not use a fixed frame rate.

```sh
out="$(mktemp -d)"
node tools/v3/hud.mjs http://127.0.0.1:54107/one/ "$out" desktop
node tools/v3/hud.mjs http://127.0.0.1:54107/one/ "$out" portrait
node tools/v3/hud.mjs http://127.0.0.1:54107/one/ "$out" landscape
```
