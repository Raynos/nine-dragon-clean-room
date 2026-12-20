# Production save and restart audit

## First download on GitHub Pages

One public run stopped on a failed dynamic import. The same game file returned 200 on a later request. A fresh entry document can also avoid an old cached index pointing at an expired filename. The cause of that individual failure is unconfirmed.

The title now asks once for a fresh document on a missing startup module. It keeps the route and fragment, removes the temporary marker from the address and leaves saved data alone. A continuing outage leaves a visible **Try again**. A code error keeps its original message. Once play begins the recovery path cannot navigate away.

`node v2/tools/bench-boot.mjs "$URL"` uses an isolated browser for each case. With the production preview it passed temporary and persistent HTTP 503 responses for both the entry script and the imported city module, plus an application error. The two temporary failures reached play with two document requests each. Permanent failures stopped at two requests. An application error stopped at one. The test also checks the address and issues a late failure signal during play.

The same five cases passed on the [live Pages build](https://raynos.github.io/nine-dragon-clean-room/play/) on 20 December. Chrome simulated the missing files inside isolated tabs. Both short outages recovered to gameplay. The two longer outages offered a retry and the simulated code error kept its diagnostic on screen.

The voice loader retries a failed request independently. [Audio tests](../../../v2/tests/audio/voices.test.ts) cover a 503 during Shan’s whisper, a stalled take, a missed mouth track and cancellation. The second request keeps the same take. A voice transfer cannot restart the city.

## December 20, 2026 run

Chrome 157.0.8103.79 on macOS loaded the production build with entry `index-CI2z22S6.js` and navigation `stack-BJzthwxc.nav`. All 56 primary campaign checkpoints resumed with the same objective, solid footing and working movement. Every mission included a real Chrome restart using the same on-disk profile. The largest displacement from an original checkpoint to the restored point was 0.34 m in Gate Hall. Restored full health ranged from 100 to 184 HP across the campaign.

The initial matrix passed 69 cases across 138 fresh pages and 10 Chrome restarts. It covered both endings, alternate verdicts and the direct practice link. Follow-up cases verified the case on the back before Qiao’s handoff and on the left forearm afterward, both saved replies to Shan, the plated coat’s 197 HP after Continue, and the phase and starting health of all seven boss checkpoints. Red Mask’s saved landing is outside the room, so the probe walks into the fight before checking the phase. The two full controller journeys and 31 focused save, retry and ending tests passed.

The actual Replay button exposed a separate title-page write. Leaving the finished save’s title to enter practice fired both save handlers, which updated the original save’s timestamp and snapped its point to the nearest navigation node. Both handlers now wait until play has begun. On the updated build, `index-D6GMnBDu.js` with `stack-C8RBQVc4.nav`, leaving the title and entering practice through the actual button preserved both slots byte for byte, including after a Chrome restart. The updated build also passed the ordinary Continue and background-save case.

## Reproduce

Make a production build and export saves from the two ordinary-input chapter journeys. The exporter includes all 56 main quest steps, both completed endings, Shan’s two selected replies, the Gauge Yard replay checkpoint and all seven boss phases.

```bash
CHAPTER_SAVE_REPORT=/tmp/nd-qa-save pnpm v2:test tests/chapter/journey.test.ts --maxWorkers=1
pnpm exec vite build --config v2/vite.config.ts --bypass-lock --outDir /tmp/nd-qa-production
pnpm exec vite preview --config v2/vite.config.ts --bypass-lock --outDir /tmp/nd-qa-production --host 127.0.0.1 --port 47858 --strictPort
```

In a second shell, run the matrix using Chrome. Set `CHROME_BIN` to point at another Chrome installation.

```bash
node v2/tools/save-browser.mjs http://127.0.0.1:47858/ /tmp/nd-qa-save /tmp/nd-qa-save-browser.jsonl
pnpm v2:test tests/chapter/recovery.test.ts tests/chapter/carriage.test.ts tests/game/save.test.ts \
  tests/chapter/weapon-save.test.ts tests/chapter/ending.test.ts --maxWorkers=1
```

The browser report is append-only. Use a fresh filename for independent runs. `SAVE_BROWSER_FILTER` accepts comma-separated parts of case names. `SAVE_BROWSER_FROM` and `SAVE_BROWSER_LIMIT` select a zero-based range with an exclusive upper bound. `SAVE_BROWSER_FAILFAST=1` stops on the first failed assertion.

## What the browser checks

- Each case begins with an earned save in a fresh page. The script clicks Continue, waits for solid ground and uses ordinary input. Escape pauses the game and the gameplay clock holds.
- Navigating away produces trusted `visibilitychange` and `pagehide` events. A second fresh page uses the game’s persisted storage with no fixture reinserted. At least one case per mission closes Chrome, waits for its process to exit and starts a new process with the same profile before Continue.
- The script checks the tracked objective, quest indices, flags, carried quest objects, XP, wallet, gear, bag contents, claim box, weapons, ammunition, lifts, settings and checkpoint footing. It also verifies the case mount when the Courier is outside a scene. The browser restarts with checkpoint health. The equipped coat test verifies both the worn item and its health effect.
- Both Shan replies are reopened by normal interaction. The replay is entered from the finished save’s title menu and both save slots are compared byte for byte afterward. The boss-phase checks compare the opponent’s phase and health with the checkpoint recorded on the journey.

The run uses a phone-tier WebGL2 renderer in desktop Chrome with scripted mouse and keyboard input. Page navigation exercises the hidden-page save handler. Phone app switching, OS eviction, physical touch and an audible playthrough are separate device checks. The browser reopens the practice checkpoint and checks both storage slots. The controller journey plays that replay through to the ending. The focused recovery tests exercise defeat and fall under the real game controller.
