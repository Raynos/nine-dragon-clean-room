# The living city, and how the story is told

**[M]** measured, **[C]** read in the code, **[E]** estimate, **[G]** guess.
The studies behind this: [talk](../story-v2/study-text-talk.md) and
[cutscenes](../story-v2/study-cutscenes.md). M1 to M20 are the main missions, one
per level. Row numbers match the
[build plan](../../../plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md).

## 1. What the player gets

Every street was busy before you came. A boy has cut his hat to match yours.
Steal, and somebody runs for a guard. Win, and people talk about it two streets
up. When a district is switched off you see it from across the city, then walk
in and hear that the hum has stopped. People speak in short lines you tap
through. Film takes over only twelve times. The tone is cool and serious, with a joke
only now and then: the rules are in [the brief](../story-v2/BOTH-HANDS-BRIEF.md).

## 2. What exists today

**Keep**

| Part                | Why                                           |
|---------------------|-----------------------------------------------|
| `src/town/crowd.ts` | Daily rounds, fleeing, watching, clapping     |
| `src/town/view.ts`  | Near bodies, far figures, one look for both   |
| `src/town/talk.ts`  | Street talk that follows events               |
| `src/scene/`        | Scenes as data, tall and wide shots, skipping |
| `src/audio/` core   | Mixing, voice timing, echo, rain, warnings    |
| `tools/voice/`      | Levels, clip lengths, mouth movement          |
| `src/ui/settings.ts`| Volumes, caption size, camera shake           |

The old city is gone from `main`. Read its parts on the tag:

- bodies near and far: `git show dead-drop:src/town/view.ts`.
  New: `src/crowd/view.ts`
- street talk: `git show dead-drop:src/town/talk.ts`
- replies in a talk: `git show dead-drop:src/game/game.ts`

Crowd logic is cheap: 300 awake and 4,000 asleep took 0.3 ms a tick on a fast
Mac, on flat ground, without drawing [M].

**Must go**

- **The music as heard.** `music.ts` makes every note in code. Keep only its
  switching between moods.
- **The effects as heard** (`sfx.ts`, `ambience.ts`), also made in code.
- **Cuts between faces in talk** (`src/game/talk-lens.ts`).
- **The first reply starting selected** (`src/game/game.ts`), so mashing picks
  it [C]. Talk also lacks a skip, a log and portraits.
- **The old story:** `src/chapter/*-scenes.ts`, its 732 English lines, and the
  scenes in `CUTSCENES.md`, whose notes on tools still hold. Some 45 Mandarin
  street lines stay.
- **`stack-lives.ts`**, which is tied to the old city.

**Missing:** a clock (light follows height, not the hour), theft, guards who
hunt you, and homes [C].

## 3. The design

### How many people

| Ring                         | Laptop        | Phone        |
|------------------------------|--------------:|-------------:|
| Full bodies                  | 24, to 34 m   | 10, to 22 m  |
| Triangles in each            | 12,000; 6,000 | 6,000        |
|                              | past 10 m     |              |
| Acting faces among them      | 4             | 2            |
| Simple moving figures, 300   | 250, to 140 m | 80, to 90 m  |
| triangles each               |               |              |
| Shapes in windows, on        | 2,000         | 500          |
| bridges, 40 triangles each   |               |              |
| Thinking at once             | 300           | 120          |
| Residents in the whole city  | 4,000         | 4,000        |

All [E]. Today's limits are 16 and 10 bodies, and 48 figures of each look [C].

Budget: 80 draws and 450,000 triangles on a laptop, 35 and 130,000 on a phone
[E]. The [build chapter](build.md) now carries this line. **It covers everyone:**
Ren Tao, foes, bosses and residents. With six bodies inside 10 m, the laptop's rings come
to 415,000 [S]. A resident costs one draw, not today's four [C]. In a fight the crowd nearby thins to make
room, so a phone never shows more than ten full bodies.

### Homes and days

- Each resident has a home, a job and an evening place. The clock alone says
  where they are, so nothing needs saving.
- Residents of designed rooms are written by hand. Only passers-by may be
  generated.
- Streets change four times a day: sweepers, trade, food and mahjong, a thin
  night.

### How they answer you

| You                | They                          | Then               |
|--------------------|-------------------------------|--------------------|
| Walk into a home   | Speak within 1 s. Of ten: 4   | Unwanted for 15 s: |
|                    | send you out, 3 offer tea, 2  | a guard is fetched |
|                    | hide or run, 1 fights         |                    |
| Take what is owned | Shout, if they see it within  | Someone runs; you  |
|                    | 10 m                          | have 8 to 15 s     |
| Fight              | The timid run, the bold watch | Two wary minutes   |
|                    | from 16 m                     |                    |
| Beat a boss        | Greet you, cut prices         | Half the guards    |

All [G].

### Guards

| Trouble          | Who comes                     | They give up after |
|------------------|-------------------------------|-------------------:|
| 1. Theft         | 2 guards, to the district edge|        20 s unseen |
| 2. A guard hurt  | 4 and a drone                 |               40 s |
| 3. A squad beaten| 8 (6 on phone), one elite;    |               60 s |
|                  | lifts shut                    |                    |

Height is the escape: they need stairs or a lift. They never pop up in view. A
fine clears trouble 1 and 2.

### Talk about you

People can know 40 facts, such as a boss beaten or a shop robbed. News is local
at once, next door after 10 minutes, and everywhere after half an hour. No line
repeats within the hour. The cut hat spreads too: none at level 1, one hat in
three by level 20.

### When the lights go out

One number for each district drives signs, lamps, windows, lifts, hum, shops
and people.

| Time       | What happens                                          |
|------------|-------------------------------------------------------|
| 0 to 6 s   | Streets go dark one after another. The hum dies       |
| 6 to 10 s  | Silence. All look up                                  |
| 10 to 60 s | Candles and torches                                   |
| 2 min on   | 6 in 10 people indoors, 1 shop in 3 open by candle,   |
|            | queues at water and stairs, looters in the lanes      |

From far off it is black with a few warm dots, as in
`06-lower-half-dark-approved.jpg`. Turning it on again plays in reverse.

### Talk

- The normal camera eases back in 0.4 s to show both people. It never cuts.
- **One tap, one whole line.** 6 to 12 words, 16 at most. The voice starts with
  it. A tap fades the voice in under 0.1 s and shows the next line. Nothing
  moves on by itself.
- **Main talk:** 6 to 8 lines. Bosses: 2 to 3, then one shout on each retry.
- **Skip:** hold half a second. One line then says what to do.
- **Log:** the last 200 lines, each replayable.

|              | Laptop           | Phone upright     | Phone sideways |
|--------------|------------------|-------------------|----------------|
| Box          | 640 px, centred, | Full width, 3 rows| 520 px, 2 rows |
|              | 2 rows           |                   |                |
| Words        | 22 px            | 18 px             | 18 px          |
| Portrait     | 160 x 220, left  | 88 x 104, above   | 112 x 150, left|
| Replies      | On the box, 48 px| Full width, 54 px | Right thumb    |
| Next         | E, Space, click  | Tap anywhere      | Tap anywhere   |
| Log and Skip | Top right        | Top right         | Top right      |

- **Replies:** two or three, seven words at most, exactly what he will say. No
  timer. Nothing starts selected. One that changes the story has a red edge and
  must be held.
- **Portraits** are rendered from the finished heads in the game (row L25), lit
  like the approved stills: five faces for each of five regulars, two for each
  boss. Until then, crops of the approved pictures. Strangers get a bubble.
- **On the move** up to four lines play as captions and never need a tap. A
  fight stops them.
- **Language:** tapped talk is English, with Chinese names. Shouts, chatter and
  announcements are Mandarin with small English under them; signs use
  traditional characters. Nothing needed is only in Chinese. No Cantonese: a
  Chinese speaker found ours inaccurate.

### Cutscenes

Twelve, under five minutes in all. The list follows the
[story bible](../story-v2/both-hands-bible.md), which numbers them C1 to C12.

| No. | Scene                                       | Seconds |
|-----|---------------------------------------------|--------:|
| C1  | M1, the cable car over the valley           |      12 |
| C2  | M1, Zhen lands and saves a guard            |      14 |
| C3  | M1, **the first defeat**                    |      28 |
| C4  | M18, the night the master died              |      30 |
| C5  | M19, Zhen kills Shing, on every screen      |      18 |
| C6  | M9, the riverside goes dark                 |      20 |
| C7  | M6, **the block lets go**                   |      20 |
| C8  | M6, **the friend at the door; it lands**    |      35 |
| C9  | M12, the first power station runs up        |      20 |
| C10 | M20, **both hands**                         |      30 |
| C11 | M20, **the last clash**                     |      10 |
| C12 | M20, the city answers; one for each choice  |      40 |

Bosses shout their names in play. An entrance (10 s) and finish (5 s) must pass
the bar below. First sights of the hollow tower, the bottom and the top are
camera leans of 3 to 6 s while he walks.

**The first defeat.** He plays 60 to 90 s of the duel and cannot touch her. The
last clash is his own press.

1. Side on, whole bodies. Blades lock, her other hand behind her. Half a
   second's silence.
2. One turn of her wrist. A slice of straw spins past.
3. She could finish it, and lowers her sword. One line.
4. She steps, and he is off the roof. Straight down: a red scarf shrinking,
   three signs breaking in turn.
5. Behind him, in the wreck of the stall that broke his fall. Guards pour in, and
   his controls are already live.

**The block.** C7 starts on a clash: the roof drops half a metre, both
stop, windows burst in rows, the floor tips. He is playing while he slides. For 6
to 8 minutes he and Zhen bring people down through it together, as it catches and
drops at least three times. C8 holds the friend in the doorway. The jump out is the player's press.
Then one wide shot of the fall, six quiet seconds, and the gap in the skyline.

- Outside, record one true physics fall and play it back. Everyone gets the
  same rubble, and a phone needs no physics. About 3 MB for 300 pieces; 1.3 MB
  for 120 on a phone [E].
- Inside, two or three big sections follow a planned path. Untested.

**The last duel.** Target frame: `14-both-hands-approved.jpg`. It opens fight
5. They stand level
for the first time. Only the sash moves as she unties it. Lightning shows the
second blade, sound stops, she attacks. After C11 the player makes the
last choice with a held button.

**How they are made.** Live, no video. The fighters perform a written list of
real combat moves. Until the owner approves Zhen's face in the engine, faces
fill under a third of the frame, for under 3 s.

The scene player lacks [C]: starting or ending in the air, sword moves, live
controls in a long last shot, slow motion, shake, riding a falling section, big
names and a rewatch list.

**The bar.** The eleven questions in part 9 of the cutscene study, in short:

1. On paper: the player could not do it himself, and something changes.
2. In grey blocks with no sound, a stranger can say what happened and who won.
3. Finished: of five newcomers nobody reaches for skip, and three want it
   again.

**One repair; a second failure deletes the scene, however much work is in it.**
Only fine means failed.

Every scene has subtitles, skips with the same half-second hold as talk, and leaves the
same result.
None replays after a death.

### Sound

**Music.** About 35 pieces, 45 minutes [E].

| Height | The city                       | The orchestra              |
|--------|--------------------------------|----------------------------|
| Top    | Wind, birds, far horns         | Brass, choir, high strings |
| Middle | Trains, hawkers, rain, mahjong | Strings, pipa, erhu, drums |
| Bottom | Drips, pumps, fans, machines   | Low strings, deep drums    |

- Each piece is one recording split into drums, bass and the rest, so layers
  always fit. Being seen adds bass. Fighting adds drums.
- Fights change within a bar, height over 8 s. Streets have no music 4 minutes
  in 10.
- Zhen has one tune, on a solo violin, through all five duels.

**City.** An electric hum lies under everything, so its loss is heard. Its beds
change with depth and four times a day. Other levels come through muffled.

**Weapons.** Six families, seven sounds each, four takes: 168 recordings. A
hit is swing, contact and room. Zhen's sword alone has one clear note; her
second adds another.

**Voices.** Every tapped line is voiced, about an hour [E], with two takes.
Today's 47 minutes, recorded twice, fit in 37 MB [M].

**Tools.** All run locally, so they cost no cash.

| Tool                  | Makes       | Licence asks                     |
|-----------------------|-------------|----------------------------------|
| MiniMax Music 3       | Music       | Show "MiniMax-Music3" in game;   |
|                       |             | permission above $20M a year     |
| Fish Audio Drama 3    | Voices      | "Built with Fish Audio"; free    |
|                       |             | below $500,000 a year            |
| VoxCPM2               | New voices  | Nothing (Apache 2.0)             |
| MOSS-SoundEffect 2    | Effects     | Nothing (Apache 2.0)             |
| Stable Audio 3 Medium | Effects     | Register; free below $1M a year  |
| Demucs                | Music layers| MIT code; model terms unstated   |
| VSCO 2 orchestra      | Solo tunes  | Nothing (CC0)                    |

- Checked: licence files for the first two, Stability's own site.
- In earlier use the music tool ignored the key, missed about half the
  requested speeds and often stopped early. Eight takes a piece is about 18
  machine hours [E].
- Sonniss's free effects are a spare, but never in this public repository.
- Every credit goes in `src/credits.ts`.

## 4. Work rows

Within a letter, rows run in order unless they say otherwise. Letters run side
by side. **(Yes)** means the owner must agree. Film rows are done when they
pass the bar.

**Talk**

- **T1. Talk box, all three layouts.** Needs nothing. Done: one talk works on a
  laptop, and in both phone layouts in a small window; mashing never picks a reply.
  (Yes)
- **T2. Line checker.** Done: the build fails if a line or talk is over its limit, a voice
  clip has no caption, or anything cannot be skipped to the same result.
- **T3. One steady camera.** Done: no cut in ten talks in tight places.
- **T4. Talk on the move.** Done: a fight stops it, and it resumes.
- **T5. The script as data,** levels 1 to 20. Needs T2 and the finished
  [missions](../story-v2/missions/). Done: T2 passes, a fresh reader has checked it
  against the tone rules, a Chinese speaker has checked the Chinese.
- **T6. Menus:** title, three saves, pause, settings, gear, lessons, quest log, scenes
  seen, credits. Needs T1, Z1, Z3. Done: all work by keyboard, gamepad and touch.
- **T7. Twelve heads and seven masters, on paper.** Needs the district sheets (G9) and
  the mended story (W5). Done: each has a fight idea with a cause, something to teach, and
  a line on how they differ from the rest.

**Sound**

- **S1. Listening page:** one fight piece in layers, one street by day and
  night, one sword. Needs nothing. (Yes)
- **S2. Voices for Ren Tao and Zhen,** three each. Beside S1. (Yes)
- **S3. Music player:** fights, height, silence. Done: ten switches, no clash.
- **S4. City beds.** Needs the finished city (G8). Done: a listener tells top, middle
  and bottom blind.
- **S5. Weapon sounds.** Needs the combat move list. Done: families told apart
  blind.
- **S6. The full score.** Needs S3. Done: every height and duel has its piece.
- **S7. Story voices.** Needs S2 and the locked script. Done: a speech checker
  reads back every line.
- **S8. World and body sounds:** footsteps by surface, hook, umbrella, trains, lifts,
  doors, menus, falling walls. Needs S1. Done: eight in ten named with eyes shut.
- **S9. Every other voice:** foes' shouts, street chatter, Shing's shows, side stories.
  Needs S2, T5 and W3. Done: each has a caption.

**People**

- **R1. Crowd in one grey street.** Done: the laptop numbers above hold at half
  speed, inside 80 draws and 450,000 triangles, counted by the renderer with shadows in. The phone numbers stay estimates until there is
  a real phone.
- **R2. Homes, jobs and daily routes.** Needs R1 and the clock (Z3). Done: follow one resident for a whole day.
- **R3. Entering and stealing.** Needs one finished room (B16). Done: all four
  answers seen.
- **R4. Guards.** Needs R3 and routes in tiles (B8b). Done: 20 chases over three
  levels, none stuck.
- **R5. The power switch.** Needs R2 and district lights (L7). Done: seen from
  afar and in the street. (Yes)
- **R6. News and cut hats.** Needs R3. Done: three facts travel on time.
- **R7. City screens.** Shing's show, news and live pictures. Needs the new page
  (B6). Done: one live picture on 30 screens at once, inside the frame budget.

**Film**

- **F1. Scene player gaps,** rewatch list included. Needs nothing. Done: a test
  scene starts on a hook and ends in a fight.
- **F2. Fights inside scenes.** Needs F1 and the new sword moves (P3). Done: three
  exchanges; blades meet within 5 cm.
- **F3. The Rail King's entrance and finish.** Needs F2, the moving roof (P8) and
  his body (L19); starts with a stand-in. (Yes)
- **F4. The first defeat,** grey, then finished. Needs F3, L18 and fight 1 in place
  (P22). (Yes)
- **F5. Fall recorder.** Needs the collapse code (B10a). Beside F2 to F4. Done: the
  same heap ten times out of ten. The moving room itself is row B13.
- **F6. The block.** Needs F4, F5 and the coming-apart building (K8). (Yes)
- **F7. The last duel.** Needs F4 and P21. (Yes)
- **F8a–F8g. The rest:** C1, C2, C4, C5, C6, C9 and C12, one a sitting: grey, test,
  finish or delete. (Yes, each)

## 5. Look first

T1 and S1, before any district exists: one talk to tap through, and one page to
listen to. Then F3, to see if our film can be good.

## 6. Risks, worst first

1. **Duels look stiff.** There is no motion capture, and today his sword cuts
   behind him. *Test:* F3. If it fails twice: fewer scenes, wide silhouettes.
2. **The crowd breaks a slow laptop.** *Test:* R1 at half speed. Cut figures first.
   No real phone has been timed.
3. **The falling block feels fake.** It is a rescue and a fight down through a
   building coming apart, both at once. *Test:* K8, in a grey room.
4. **Music sounds generic, or Zhen's tune is lost.** *Test:* S1.
5. **Zhen's face fails up close.** *Test:* the engine beside her approved
   picture.
6. **Guards get lost.** *Test:* R4.

## 7. Questions for the owner

Answered on 22 December: the voice tool may be used. The build uses the
recommended answers below until the owner overrules one.

1. **Can he hurt ordinary people?** Recommended: no. They duck and run.
2. **Can five people new to the game judge the finished scenes?** Recommended:
   yes, twice. Otherwise the owner alone decides.

## 8. Fill in later

- **City shape:** where sound and music change, and guard routes.
- **District count:** residents and guards for each, boss shouts.
- **Story:** every line, the 40 facts, and any change to the twelve scenes.
