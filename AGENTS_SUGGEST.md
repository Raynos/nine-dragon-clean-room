# Proposed: a new README.md

The README is yours to edit, so nobody has touched it. Its links to `voices/`, `site/`, `project/archive/`, `NEXT.md`,
`GLOSSARY.md`, `ZONE-DESCRIPTION.md` and `src/main.ts` lead nowhere since the old game was deleted on 22 December 2026.
Everything below the line can replace it whole. Then delete this file.

---

# Nine Dragon City

**[Play](https://raynos.github.io/nine-dragon-clean-room/)**

Nine Dragon is a single-player action RPG in the browser. It plays in a single city stacked 500 metres high,
where a company wants to drop the lower half.

| I want to find | Open |
|---|---|
| Where the work stands | [Next session](docs/NEXT.md) · [Status](project/README.md) |
| The story and the city | [Zone](docs/ZONE-DESCRIPTION.md) · [Glossary](docs/GLOSSARY.md) |
| Everything written | [Documentation](docs/README.md) |
| The first game, Dead Drop | [Tag dead-drop](https://github.com/Raynos/nine-dragon-clean-room/tree/dead-drop) |

## Run the game

Use Node 24 and pnpm 10. Install with `pnpm install --frozen-lockfile`, run `pnpm dev`, then open
[localhost:47331/one/](http://localhost:47331/one/).

| Command | Result |
|---|---|
| `pnpm typecheck` | Check the types |
| `pnpm test` | Run the tests |
| `pnpm site` | Build the public site into `dist-site/` |

The game starts at [pages/one](pages/one). Its code is in [src/](src/), its words in [story/](story/), its tests in
[tests/](tests/) and its tools in [tools/](tools/README.md).
