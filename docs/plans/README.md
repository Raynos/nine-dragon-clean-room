# Nine Dragon City plans

**[Nine Dragon City · V3 remake](NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md)** is the 29 December plan. Start at Dragon Gate and the ordinary crossing at 211 m. Hold every street to the best five minutes, through a graphics remaster and a living single-player MMO zone. All build rows are open.

[City atlas](NINE-DRAGON-CITY-SAGA/v3/atlas.html) · [District walks](NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md#the-city-in-four-walks) · [Progress](NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md#progress) · [Review and 9/10 release tests](NINE-DRAGON-CITY-SAGA/v3/REVIEW.md)

[V3, the city alive](NINE-DRAGON-CITY-SAGA/2026-12-25-opus-v3-remaster-PLAN.md) stopped on 26 December. Its opening handoff records what actually reached the game.

**[The open zone](NINE-DRAGON-CITY-SAGA/2026-12-22-opus-open-zone-PLAN.md) is V2, and it is proven.** One city of 24 districts to walk, with the main quest in it. [Both Hands](NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md) came before it and stays as the reference for its rows, budgets and numbers. The rest of this page is kept for the old game, Dead Drop.

## The old city's plans

**[V2 master plan · City Megabuild](NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md)** sets the district order and the scope of levels 1–20. Keep work on the opening six districts until the level-six playtest. Start with the walk from Bridge House back to the lantern well.

Each link opens the progress table inside the full plan. The evidence and next check sit beside the work they describe.

| Plan | Rows | What it covers |
| --- | --- | --- |
| [City structure](NINE-DRAGON-CITY-SAGA/2026-12-21-codex-city-structure-PLAN.md#progress) | CS | Streets seen from above and below, stations, support walls and the next inspection route |
| [Street layout](NINE-DRAGON-CITY-SAGA/2026-12-19-opus-stack-PLAN.md#progress) | ST | District elevations, stairs, openings, landings and generated plans |
| [Dead Drop · Levels 1–6](NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md#progress) | DD | The chapter, contracts, train encounter, combat, dialogue and player review |
| [Graphics Maxx](NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md#progress) | GX | Light, motion, character close-ups and phone performance |
| [Covered Road realism](NINE-DRAGON-CITY-SAGA/2026-12-20-codex-covered-road-realism-PLAN.md#progress) | CR | The [Tokyo comparison](NINE-DRAGON-CITY-SAGA/2026-12-20-codex-covered-road-realism-PLAN.md#what-the-comparison-actually-shows), rain, handrails, train light and the return walk |
| [Foundry](NINE-DRAGON-CITY-SAGA/2026-12-20-codex-foundry-PLAN.md#progress) | FA | Asset decisions, models in play and candidates for comparison |

## Updating progress

Update the dated **State** at the top of the plan and the matching row in **Progress**. Keep its ID stable. Put `Done` in the state column when the named result has evidence. Leave playtests open until they happen. The counts describe individual tasks of different sizes. They do not estimate how much of the game is finished.

Herdr reads the `*-PLAN.md` files directly inside `NINE-DRAGON-CITY-SAGA/`. The single `*-master-PLAN.md` gets its counts from the member plans. Keep the master free of work rows. On a machine with the dotfiles checkout, run this from the game root to inspect the grouping and open rows.

```sh
V=1 node ~/projects/dotfiles/.config/herdr-app/mods/plans/test.mjs "$PWD"
```

[Next session](../NEXT.md) · [Build evidence](../v2/astra/BUILD.md) · [Project status](../../project/README.md) · [Documentation](../README.md) · [Earlier plans](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/README.md)
