# Nine Dragon City

[Play Dead Drop](https://raynos.github.io/nine-dragon-clean-room/play/) · [Field guide](https://raynos.github.io/nine-dragon-clean-room/) · [Playtest journal](https://nine-dragon-field-notes.raynos.chatgpt.site/)

**[Start here for the current plan and status](project/README.md)** · [Next session](NEXT.md) · [Documentation index](docs/README.md)

Nine Dragon City is a single-player action RPG about a courier in a vertical city. The current game is **Dead Drop, levels 1–6**. The priority after the December playtest is making its six districts work as one believable city.

| I want to find | Open |
|---|---|
| V2 master plan | [City Megabuild](docs/v2/astra/CITY-MEGABUILD.md) |
| The playable chapter | [Levels 1–6](docs/v2/astra/LEVELS-1-6.md) · [Build evidence](docs/v2/astra/BUILD.md) |
| The city rebuild | [Street sections and before-and-after views](docs/v2/astra/CITY-STRUCTURE.md) · [Fight and camera comparisons](docs/v2/astra/BUILD.md#after-the-player-review) |
| The art direction | [Graphics Maxx](docs/v2/astra/GRAPHICS-MAXX.md) · [Tokyo comparison and original clip](docs/v2/astra/REALISM.md#what-the-comparison-actually-shows) |
| The original brief | [Zone description](ZONE-DESCRIPTION.md) · [Glossary](GLOSSARY.md) |
| Older work | [Archive and V1 recovery](project/archive/README.md) |

## Run the game

Use Node 24 and pnpm 10. Install with `pnpm install --frozen-lockfile`, run `pnpm dev`, then open [localhost on port 47329](http://localhost:47329/).

| Command | Result |
|---|---|
| `pnpm typecheck` | Check the game and tests |
| `pnpm test` | Run the game simulations and regression tests |
| `pnpm build` | Produce the game in `dist/` |
| `pnpm preview` | Serve the production game locally |
| `pnpm site` | Build the public guide, game under `play/` and graphics study under `look/` in `dist-site/` |

The game starts at [src/main.ts](src/main.ts). Tests live in [tests/](tests/), build and review tools in [tools/](tools/README.md), recorded dialogue in [voices/](voices/) and the guide in [site/](site/). The [deployment workflow](.github/workflows/pages.yml) builds the same game. Local save names still include `v2` so existing players can continue.
