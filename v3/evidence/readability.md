# B07 · Reading the next action

[Repair and acceptance walk](../../docs/plans/NINE-DRAGON-CITY-SAGA/v3/REVIEW.md#the-thirteen-repairs) · [Play](../../docs/plans/NINE-DRAGON-CITY-SAGA/v3/PLAY.md) · [Input probe](../../tools/v3/readability.mjs)

## V02 · Reproduction on 29 December 2026

The staged routes below isolate the reported moments. I used the local `pages/one` game, city `878defec`, in a separate Chrome profile. The entry arguments are the game's story diagnostics. All actions from there use ordinary controls. Desktop was 1280 × 720 and portrait was 390 × 844 with touch emulation. Other lanes were working on the shared tree. The source at these interactions was unchanged from `72610018f`.

- **Choice, open.** At `m20.zhen.choice` the desktop labels gave a number and an action. Touch showed only the action. Neither identified a 1.5 second hold or said how to back out. The word “Hold” occurred in one of the deeds. A short 1 key hold reached 22% on Cut, a finger reached 18%. Both returned to zero after release and the choice remained unset. Early release across frames already worked.
- **Interruptions, open.** Five control tests failed before repair. Releasing any choice at tick 89 left 98.9% progress available to a new press before the next tick. After two simultaneous presses, releasing one could choose the other without a fresh press. Hiding and showing the controls retained the earlier press.
- **Red door, open.** At `m20.home.evening` the portrait tracker read “Both Hands” and “2 m”. The starting view faced the audience and the skyline. No instruction named the walk. Moving the stick diagonally forward and left brought up “Take the hat” at close range. This direct entry tested the approach only. It did not select an ending.
- **Blocked hits, open.** The stair test walked up to Kang and struck repeatedly at the actual rotated door. The first two blocked hits had no explanation in the hit events. The later prompts alternated between approaching him and blocking. Attacking straight on in a combat ring reproduced two unexplained denials in each of the four states of the final duel. The HUD falls back to “Blocked” when the hit has no reason. No heel movement or successful cuts resulted.
- **Lamp, open.** At the Red Door show round, press E and walk forward. The running clock changed from “Light them all, in any order” to “Lamp 1 of 6”. It gave no landmark, bearing or level for a first lamp.
- **Rivet, open.** At the Engine Row rail, press E, step forward and tap E. Standing at x −223.69 and z −108.61, the selected piece was the second of twelve. The prompt read “Hold E Mark it as bad. A press only taps it” both before and after tapping. It gave no number or tap result.

### Repeat the browser observations

Use a clean named session, a running local page and a fresh folder per run. For example, run `node tools/v3/readability.mjs http://localhost:54113/one/ "$out" desktop choice`. The second-to-last argument can also be `portrait` or `landscape`. Select `choice`, `evening`, `lamps` or `rivets` for the final argument. The probe saves full frames and a JSON log of input results, visible text, control bounds and story state. Treat an exception or a missing target as an incomplete observation. Keep the output outside the repository.

These are builder diagnostics. The unaided first encounter and a walk on a real phone still need independent review.
