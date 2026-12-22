# Nine Dragon City tools

Run commands from the [repository root](../README.md#run-the-game). `pnpm dev` serves the pages; `pnpm site` builds the whole site into `dist-site/`.

| Task | Where to start |
|---|---|
| Measure performance | [bench/](bench/) · Each script says at its top what it measures and how to start it. |
| Time the new pages | `node tools/timing.mjs -- node tools/bench/new-parts.mjs page <address>` times each part of a frame on a new page, and `fight` a tick with more and more foes ([new-parts.mjs](bench/new-parts.mjs)). [draws.mjs](bench/draws.mjs) times the ways of drawing. [quiet.mjs](bench/quiet.mjs) builds the last commit and takes all of these and the look street in one go, for a quiet window. Results: [FRAME-TIMES.md](../project/FRAME-TIMES.md). |
| Time one change | `node tools/bench/two.mjs <commit>^ <commit>` draws the deep street before and after a commit, by turns, and says whether the difference is larger than the readings of one commit lie apart. `--stand FOLDER` takes a small page of your own instead ([two.mjs](bench/two.mjs)) |
| See what each part of the street costs | `node tools/bench/costs.mjs` waits for its turn, then draws the deep street whole and without each part, in ms a picture; `--as 2,3` draws it as a chip two or three times slower would ([costs.mjs](bench/costs.mjs)). |
| See how evenly a page runs | `node tools/bench/pace.mjs "train/?bot=1&mute=1"` gives pictures a second, the worst gaps and where the stalls fall ([pace.mjs](bench/pace.mjs)) |

| See if anything hangs in the air | `node tools/air.mjs` looks at the finished shapes of every ground of the new page, as drawn and as solid, never at the plan, and names a ground to look at only that. It says where, in metres, writes a picture of each to `.vite/air/`, and ends with 1 when it finds something. `--plan <folder>` does the same for the planned city before it reaches the game, the joined one for example, and writes each fault with its piece and owner to a list. [How it judges](air/stand.ts) · [what it must refuse and pass](../tests/air/cases.ts) |
| Find asset production scripts | [Foundry models](foundry/) · [painting](paint/) · [voice and mouth tracks](voice/) · [font baking](bake-letters.py). Check the [model selection](foundry/selection.json) and [audio notes](../docs/v2/astra/AUDIO.md) before regenerating assets. |
| Open every link of the owner's page | `node tools/owner-links.mjs` opens them on the public site, on a laptop's and a phone's screen. The links are in [project/owner-links.json](../project/owner-links.json) ([owner-links.mjs](owner-links.mjs)). |
| Try pages in Firefox and Safari's engine | `node tools/engines.mjs --only firefox climb` opens pages of the public site and says what a player would see. WebKit needs a Mac with somebody signed in on screen: `gh workflow run engines.yml -f pages="climb yard"` does both on a Mac of GitHub's ([engines.mjs](engines.mjs)). |
| Build the whole site | `pnpm site` runs [site.mjs](site.mjs) into `dist-site/`. The front page is the game, a copy of `next/one` ([front-door.ts](front-door.ts)). `dead-drop/` is the old game, built from the tag `dead-drop`. [dead-drop.ts](dead-drop.ts) checks that the old half is unchanged. |
