# Nine Dragon City archive

For the current [city plan](../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md), [levels 1–6](../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md) and [build status](../../docs/v2/astra/BUILD.md), see the [docs index](../../docs/README.md).

These records describe the builds and branches their authors saw at the time. Some paths and commands refer to those earlier checkouts.

## Earlier city designs

| Record | What it preserves |
| --- | --- |
| [District register](v2/MASTER-PLAN.md#3-the-city) | The 31 district reservations still used by City Megabuild, within the earlier six-part plan. |
| [First city layout](v2/CITY-PLAN.md) | The earlier 18-district map. |
| [Sunny City](v2/SLICE-1-PLAN.md) · [First slice review](v2/reviews/r1-first-slice.md) | The original quality targets and the playtest at `3af762f`. |
| [Story pitches](v2/STORY-PITCHES.md) · [Quests](v2/QUESTS.md) · [First ten minutes](v2/FIRST-TEN.md) | Story alternatives and the opening before Dead Drop. |

## Earlier progress board

The [old board](v2/board/) records the first district studies and prototype milestones. Its “now” and “next” labels refer to that period. The [generator](v2/board/build.mjs) reads the archived master plan and the six sets of ten concept paintings. Rebuilding that separate page also needs its 82 externally supplied media files. The current game and guide build independently.

## Development history

- [V2 development log](v2/V2-PLAN.md) · [December 19 handoff](v2/HANDOFF.md) · [Integration history](../../docs/v2/astra/RECOVERY.md)
- [V1 reuse audit](v2/AUDIT.md) · [Showcase comparisons](v2/LESSONS-SHOWCASE.md) · [WebGPU in other rooms](v2/SIBLINGS-WEBGPU.md)

## Nine Dragon Stack · V1

- [Original brief](v1/README.md) · [Follow-up tasks](v1/NEXT.md) · [Save format](v1/SAVES.md)
- [Screenshots, clips and trailers](v1/media/README.md) · [Ink remaster proposal](v1/REMASTER.md)
- [Round one review](v1/REVIEW-R1.md) · [Round one recommendations](v1/BORROW-R1.md)

## Recover a previous checkout

[dbb98f40](https://github.com/Raynos/nine-dragon-clean-room/tree/dbb98f40e8dae2b07716f603c11552ecbd7277fd) preserves the last two-game tree, including the complete V1 source, tests, tools, media scripts, matching lockfile and the previous game under v2. To inspect V1 separately, run the following from the repository root.

~~~sh
git worktree add --detach ../nine-dragon-v1 dbb98f40
cd ../nine-dragon-v1
pnpm install --frozen-lockfile
pnpm dev
~~~

The archived V1 brief and task list use the paths and ports in that checkout. [Earlier V2 viewer captures](v2/shots/) and [generated city drawings](v2/drawings/) remain available here.
