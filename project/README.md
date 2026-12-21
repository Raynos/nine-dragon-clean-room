# Nine Dragon City · Project status

**[V2 master plan](../docs/v2/astra/CITY-MEGABUILD.md)** · [Next session](../NEXT.md) · [Documentation](../docs/README.md) · [Archive](archive/README.md)

Updated 21 December 2026 UTC after the first player review. **Keep working on the six playable districts.** The chapter can be played through. The city, fights, camera and rendering still need work before expanding to levels 7–20.

## Which plan owns what?

| Scope | Plan | Status |
|---|---|---|
| Entire city, long-term progression, district order | [City Megabuild](../docs/v2/astra/CITY-MEGABUILD.md) | **Master plan.** Six districts playable. The other 25 are future work. |
| The chapter in production | [Levels 1–6](../docs/v2/astra/LEVELS-1-6.md) | **Playable, under review.** Eight main missions, both endings, three major bosses, six district stories, 24 contracts and two optional dungeons. |
| Street supports, crossings and long views | [City structure](../docs/v2/astra/CITY-STRUCTURE.md) | **Under review.** Six paired views, district decisions, camera positions and the next inspection route. |
| How the game should look and move | [Graphics Maxx](../docs/v2/astra/GRAPHICS-MAXX.md) | **Active.** Street views, combat close-ups, motion and phone performance need another pass. |
| Tokyo street reference | [Realism study](../docs/v2/astra/REALISM.md) and [Semichenko’s original clip](https://x.com/semichenkko/status/2134451442706497834) | **Reference.** Compare continuous movement and light travelling across different materials. |
| Model choices and replacements | [Foundry](../docs/v2/astra/FOUNDRY.md) and [catalog](../docs/v2/astra/FOUNDRY-INDEX.md) | **Active.** Check [runtime selection](../tools/foundry/selection.json) before assuming a model is in the game. |
| Routes, vertical clearances, points and platforms | [Street layout](../docs/v2/STACK-PLAN.md) and [data](../docs/v2/stack-plan.data.mjs) | **Built, being revised.** Adjacent routes need to look plausible from above, below and across the city. |
| Test evidence | [Build](../docs/v2/astra/BUILD.md) and [review matrix](../docs/v2/astra/REVIEW-MATRIX.md) | **Evidence.** Results apply to the build, route and device tested. |
| Current work and checks to repeat | [NEXT.md](../NEXT.md) | **Live queue.** Start with the city. |

## Decisions from the playtest

- Walk, climb and land in any of the six playable districts from the start. Quests govern story events, specific locked rooms and train service. Earlier references to unlocking entire districts are superseded.
- Keep the compact streets, crowds, steps and alleyways. Rework what carries them. A roof should belong to a building, a bridge should have abutments, and a view down should end on a lower part of the city.
- A successful automated run establishes a route through the story. Player review determines whether it feels good. Avoid reporting a percentage complete.

## What has evidence?

| Area | Demonstrated | Still open |
|---|---|---|
| Movement and saves | [Physics](../docs/v2/astra/PHYSICS.md), [navigation](../docs/v2/astra/NAVIGATION.md), [recovery](../docs/v2/astra/STABILITY.md) | Check all escape routes after a long drop, unclimbable facades and camera turns under stairs. |
| Story and combat | [Exploration](../docs/v2/astra/EXPLORATION.md), [progression](../docs/v2/astra/PROGRESSION.md), [combat](../docs/v2/astra/COMBAT.md), [audio](../docs/v2/astra/AUDIO.md) | Review attack transitions, the theatre in blackout, train re-entry and both Hawk conversations during a real run. |
| Rendering | [Lighting](../docs/v2/astra/LIGHTING.md), [photo comparisons](https://nine-dragon-field-notes.raynos.chatgpt.site/#changes) | Confirm the distant city and the street under the player tell the same story. Inspect enemies and weapons at dialogue distance. |
| Phone | [Startup measurements](../docs/v2/astra/PHONE-STARTUP.md), [controls](../docs/v2/astra/CONTROLS.md), [performance](../docs/v2/astra/PERFORMANCE.md) | Retest on a physical device. Watch for memory pressure, reloads and hitches. |

## How to keep the tree readable

Code, tests and build tools have one home at the repository root. The [structure audit](STRUCTURE-AUDIT.md) records the old layout and reasons for retiring it. Keep ongoing decisions and status in this directory, next actions in [NEXT.md](../NEXT.md), and design references or measured results in [docs/](../docs/README.md). Move superseded documents and dated captures into [archive/](archive/README.md). Check live links and build inputs before moving data files.
