# Cutscenes and voice: how it works, and can we reach it

Jake asked: can everything be voice acted, with in-game cutscenes like
Cyberpunk 2077's? Short answer: yes to scenes that play in the real
place with the real characters and real voices. No to matching 2077's
faces shot for shot. We can match its staging, and that is where most of
the feeling comes from. Every scene, main quest and side quest line is
spoken in English. Mandarin stays in the street, no Cantonese: hawkers,
crowd, announcements, fight shouts. Everything gets English subtitles.

## 1. Four kinds of scene

| Kind | You keep | Used for | Length |
|------|----------|----------|--------|
| Around you | walk, look | most story; people talk as you pass | 10–60 s |
| Short talk | look, leave | quest givers, shops, side quests | 5–30 s |
| Framed | nothing; skip | the few big beats | 20–90 s |
| Bark | everything | warnings, flavour, fights | 1–3 s |

All scenes are third person. The Courier is our best asset: a hat, a
scarf and a coat that act even when the face is in shadow, and the
player should see who they are. The first-person view stays for aiming a
ranged weapon; a scene may use it for one look down a barrel or up the
Throat, never for a talk.

Each shot names who must be in frame, and a small solver fits them to
the screen. Landscape gets two-shots and over-shoulders. Portrait gets
singles, faces stacked one above the other, and quicker cuts. Subtitles
sit above the thumb zone in portrait.

## 2. From script to screen

1. **Line.** Id, speaker, English text, an acting note, a feeling.
2. **Voice.** The local speech model; two takes; the better one kept.
3. **Mouth timing.** Scene lines: an offline aligner that knows the
   words bakes a small track per take (jaw, wide, round, lips shut,
   teeth on lip). Barks and street talk with no track: the mouth is
   measured from the sound alone, 60 times a second, in any language.
4. **Face.** A feeling held for the line, with brow and lid accents on
   the loud syllables.
5. **Gaze.** Eyes move apart from the head: at the speaker, away to
   think, at the thing being talked about. A big move blinks.
6. **Gesture and body.** Keyed gestures (point, wave off, cough, shrug)
   over the game's own idle, weight shifts and walking.
7. **Staging.** Named marks in the level; actors walk to them.
8. **Camera.** A shot list: lens, subjects, rule. Longer lenses than
   play, shallow focus on faces.
9. **Light.** Each shot may carry a key and a rim that follow a face.
10. **Rain, crowd, music.** Crowd thins near the lens; music ducks.
11. **Subtitles, skip, pause.** Hold to skip jumps to the end state.
    Pause stops sound and motion together.
12. **Hand back.** The last shot eases into the play camera. No cut
    unless the scene ended somewhere else.

All of it runs live in the game. No video files.

## 3. The performance problem (our biggest risk)

We have no motion capture. Four ways to get acting:

| Way | Good | Bad |
|-----|------|-----|
| Keyed poses | exact, needs no one | slow per scene; can look stiff |
| Layered, automatic | free for every line | alive, but not acting |
| Body from video | real timing | noisy feet and hands; cleanup |
| Face from a camera | real nuance, fast | needs a person to perform |

**Recommended:** automatic layers under every line, plus keyed poses for
each beat of a framed scene. That needs nothing from anyone and is what
the proof scene uses. **Upgrade, if Jake agrees:** record a face on a
phone or webcam for the ten or so lines that matter most. An open model
that runs in the browser gives the same kind of face channels our rig
uses. **Fallback:** keyed poses only, and stage the scene wider.

Questions for Jake, not assumptions: would you (or anyone) act lines to
a camera? May we download an open face-tracking model (a few MB)?

## 4. Where code-made faces fail, and the answer

They fail on skin close up (no scan detail, no light under the skin),
wet eyes, the inside of the mouth, hair, and the tiny uneven moves of a
real actor. Smooth young faces fail worst; old lined faces hold up best.

So we stage for it, as a style: hat brims and hoods, opera masks, faces
lit from one side by a sign, steam and rain between lens and face,
medium shots held longer than close-ups, no face on screen alone for
more than about three seconds, and hands, posture and cloth carrying as
much as the face. 2077's best scenes do the same.

## 5. Phone cost

| Thing | Phone | Desktop |
|-------|-------|---------|
| Full acting faces at once | 2 | 4 |
| Lesser faces (jaw, blink) | 4 | 10 |
| Bones per person | 58 | 58 |
| Face shapes per head | 20 | 20 |
| Head memory (shapes + map) | ~2 MB | ~9 MB |
| Draws per acting person | 5 | 5 |
| Voice, streamed | 3 KB a second | same |
| Mouth track per line | ~2 KB | same |

One hour of speech is about 11 MB. A body costs about 0.06 ms of CPU on
the desktop test machine; the face adds almost nothing.

## 6. First-slice scenes (story pitch 3)

1. **"Don't go up there" (the proof, 25 s, framed).** Foot of the rim
   stairs, Dragon Gate Square. Old Yeung, Siu Ling, the Courier. He
   coughs and lifts a hand; warns you off the stairs; she drops in,
   teases him, takes you; he watches you go. Job: the first hint that
   up is wrong, and a guide.
2. **Arrival (45 s, around you).** The covered road opens on the
   square; the Throat falls away; the Spire stands above. Ma's voice
   reads a calm notice over the lift speaker. One four-second push of
   the camera, no control lost. Job: the place, and her voice early.
3. **The plumb line (70 s, framed).** You hand Chief Engineer Ma her
   parcel. She tests it; it does not hang straight. "Every floor they
   add, the bottom carries." Job: a villain who is right.
4. **The lift sticks (40 s, around you, then framed).** Cups slide at
   Auntie Seven's; a crack runs across the paving; the Throat Lift jams
   with people in it; everyone looks up. Ends on your next goal. Job:
   the cracks turn serious.

Place and cast of 3 need the lead's nod against `DISTRICTS.md`.

## 7. Build order, who builds what, and the score sheet

1. Face rig (in the hero viewer) and mouth tracks baked from each
   line's words (`tools/voice`). Both exist.
2. The proof scene on the hero stage, phone and desktop. It plays;
   it is being looped.
3. Scene player in the game. 4. Scenes 2 to 4. 5. Camera capture, if
   Jake agrees.

Two Opus 5.6 lanes (Jake, 2026-12-22: it replaces Fable 5.2).
**Player:** scene player and its clock, loading and timing of sound,
subtitles, save, skip and pause safety, hand back to play. **Acting:**
faces, mouth shapes, acting layers, gestures, shots, lenses, light.

Score each scene 0 to 3 beside a 2077 scene of the same kind. Ship at
2 or more on every row, with no row at 0:

| Row | What a 3 looks like |
|-----|---------------------|
| Mouth | shut on M, B, P; open on vowels; never late |
| Eyes | look at something; blink; never glassy |
| Feeling | readable with the sound off |
| Body | weight, hands and breath belong to the line |
| Staging | who stands where tells the story |
| Camera | each shot has a reason; frames on both screens |
| Light | faces read; shadows are chosen |
| Sound | voice clear over rain and music |
| Hand back | you do not notice control returning |
