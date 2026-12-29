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

The original probe and observations are at `cb5658a4a`. The current probe also exercises the repairs. Use the project’s browser queue, a running local page, the dedicated `nine-dragon-v3-readability` session and a fresh output directory outside the repository for each run.

Within that reservation, run `node tools/v3/readability.mjs http://localhost:54113/one/ <fresh-output> <layout> <walk> [check] [left]`. Each invocation closes the profile and writes a frame log and JPEGs. A failed assertion retains the earlier frames and the last visible text. Each row below lists the arguments after the output directory.

| Walk | Arguments |
| --- | --- |
| Interrupt the keyboard choice, reopen, choose Cut and go home | `desktop choice cut` |
| Take the offered hand and reopen on a narrow screen | `portrait choice hand` |
| Change hands in settings, rotate, walk to the lever and pull with two fingers | `landscape choice turn left` |
| Meet the first two blocks | `portrait kang check` and `desktop gap check` |
| First hook and the next lamp | `portrait lamps check` |
| Attempt the whole Red Door circuit | `desktop lamps round` |
| Tap along the Engine Row rail and mark one dull rivet | `desktop rivets mark` or `portrait rivets mark` |

## V04 · Builder walks

The inputs below start at the named story beat in the real game. No script supplies damage, chooses an outcome, skips a film, edits the save or moves a character after entry. Reopening uses the game's own address after it has removed the story staging parameters.

- **Interrupt and return.** On desktop the first release took the rim from 19% to zero. Tab reached the three actions in key order and then the alternative mode. Shift+Tab went back to the third action. Pausing while holding Enter cleared the press. A single click in two-press mode asked for confirmation. Cancel removed it. Reopening while holding 2 at 32% restored three empty choices and no saved answer.
- **Keyboard.** Holding 1 chose Cut. Holding E and C together filled both rims to 46% before release. They returned to zero. A fresh pull caught. After the city answered, reopening retained the same choice. The arrow at the red door led to the hat, then the mat. One question started the film.
- **Portrait touch.** Releasing at 20% and a separate touch cancellation left no choice. Two taps on the same action confirmed the offered hand. The single grip went back up after release at 44%. Tap mode also released on Cancel. A fresh hold caught. Reopening at evening preserved the decision. Following the arrow with the stick brought the hat into reach. Taking it led into the film without a request to ask the question.
- **Landscape touch.** At 844 × 390 I selected left-handed controls through Settings. Lifting, interrupting a contact, sliding into another action and rotating to portrait mid-hold all cleared the press. Holding the second sign opened the walk to the lever. The decision stayed empty until the walk. Two fingers filled the grips together. Release cleared them. Latching and cancelling also let go. A new pull caught. I took the hat and asked once at the mat. The film began. The evening capture on this walk caught the load in progress. The following frames show the door, hat, question and film.
- **Repeated denials.** At the actual stair, repeated touch attacks produced “Iron bar” and then “Stand still. Block to shift his heel.” with the defensive control lit. In the first rooftop stage, desktop attacks produced “Point rising” and “Guard up”, then the parry key and a timing cue. Ring tests cover all four stages. They check that a successful counter clears the advice and that the first surprise is held back.
- **Lamps.** The first bearing pointed diagonally up towards “Canopy above · 7 m”. Moving right brought up the hook cue. Using the hook on keyboard and on the touch stick lit the canopy. The next bearing pointed down towards the rail, with five posts left and one suggested on the map. A direct line to the rail ran into the travel stop. These arrows give bearings. They do not plan around obstacles.
- **Full desktop circuit.** A second walk used the terrace path around the stop. Canopy, rail, south steps, mid-terrace, north end and passage lit in that order. The map gave one suggestion at each change and none at the finish. The clock read “Lit 6 of 6”. The result was 34.6 seconds, bronze and 12 coins. Leave and reopen retained the best time with the race closed. This walk used known waypoints and the visible game controls.
- **Metal.** On desktop, a tap on rivet 2 rang. Rivet 4 was dull. Holding on it changed the tally to “Found 1 of 3”. On portrait touch, the press on 2 gave a ring. The walk strayed outside the row at 8 and stopped before a mark. That exposed an instruction without a bearing. The follow-up change adds a camera-relative arrow back to the nearest piece. A turn through 180 degrees now reverses that suggestion in the tests.

### Focused checks and limits

`node tools/test.mjs tests/v3/readability-choice.test.ts tests/v3/readability-fights.test.ts tests/v3/readability-activities.test.ts` passed 29 checks. These include release just before commitment, conflicting presses, held controls across a pause, repeated denials, other first lamps, completed versus interrupted saves and tap results for every piece on both rows. Filtered types passed on the touched source and tests.

The walks began at staged entries in a shared development build. The final grip position, return arrow on the rail and turn-back adjustments have test coverage but lack a repeat on glass. A rising damage number briefly crossed a word in the desktop duel. Chrome logged the existing culling fallback while drawing the city. No exception interrupted the completed walks. An unaided newcomer, remapped live keys, a pad and a physical phone still need independent review.
