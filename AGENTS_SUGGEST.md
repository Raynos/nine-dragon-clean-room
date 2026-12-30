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
| The walk to the cable car | [Before and after, measurements and independent reviews](docs/night/first-walk.md) |
| Everything written | [Documentation](docs/README.md) |
| The first game, Dead Drop | [Tag dead-drop](https://github.com/Raynos/nine-dragon-clean-room/tree/dead-drop) |

## Run the game

Use Node 24 and pnpm 10. Run `pnpm install --frozen-lockfile`, then `pnpm build` and `pnpm preview`.
Open the local address printed by the preview server. The first build downloads the city if the current
release is missing from `.vite/films/`.

For development, run `pnpm dev` and open [the game on port 47331](http://localhost:47331/one/).
To populate the city cache without a build, run `node tools/films.mjs .vite/films --city`.

| Command | Result |
|---|---|
| `pnpm typecheck` | Check the types |
| `pnpm test` | Run the tests |
| `pnpm build` | Check types and build a playable package in `dist-site/` |
| `pnpm preview` | Serve the local production build |
| `pnpm site` | Build the same package without the type check |

The game starts at [pages/one](pages/one). Its code is in [src/](src/), its words in [story/](story/), its tests in
[tests/](tests/) and its tools in [tools/](tools/README.md).
