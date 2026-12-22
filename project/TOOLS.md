# The tools, and how to run each one

Checked on 22 December 2026 (row B0). Each tool below was run that day, except where it says so.
`$T` is `~/.cache/nine-dragon-tools`, on the build Mac. The test files are in `$T/proof/b0`.
Nothing in `$T` belongs in this repository.

Big jobs wait their turn: put `node tools/timing.mjs --busy --` in front of the command.

## The line for memory

Pictures, films, type checks, tests and strength runs all go through one line, so that together
they fit into the build Mac's memory: `tools/ship/room.py`. `timing.mjs`, `test.mjs`, `try.mjs` and
`mini-run.sh` use it by themselves. For anything else over 2 GB, put
`python3 tools/ship/room.py run --gb 4 --kind strength --what "name" --` in front.
`python3 tools/ship/room.py list` shows who is in, who waits, and browsers running outside it.

- **Order:** the whole city, then strength runs, pages and films, type checks and tests. Whoever has
  waited 10 minutes goes by arrival, before all but the whole city. After every two other runs a
  test gets a turn, the smallest first, unless somebody has waited 25 minutes. With 30 waiting and
  6 GB really free, three get that turn together.
- **Order of the day, 22 December,** by the run's name: `L16 M1` (mission 1), then the join, then
  `L16 M2` to `L16 M6` (the other missions) and `L16 city page`, then other `L16` (levels 1 to 6),
  then the checker and the rest. Pages go by turns: after each one of mission 1 the oldest of
  missions 2 to 6 (one per mission at a time), and never more than two of mission 1 at once.
  Among missions 2 to 6 pages and tests come first, with the New Tower's core and the Red Door,
  then heads, then other strength runs. For `try.mjs` and `test.mjs`, which name their runs
  themselves: `L16='L16 M1' node tools/try.mjs ...`, or `L16=1`. The rows L16a, L16b and so on are
  the faces' and do not count. Whole-city storms wait until the evening.
- **The checker's runs** stand before all but those put first by hand, one at a time, because each
  closes a row. Before them goes the join of the next city, whose name is "join". The checker's are
  known by their name, which begins "the checker" or "tests: checker", and ask
  for 3 GB at most.
- **Small checks have a lane of their own:** types and tests of 2 GB and 3 minutes at most go in two at
  a time, as soon as they fit, without waiting for the runs ahead: mission 1, then missions 2 to 6,
  then the rest. Say the minutes in the name only if it takes more than 3.
- **Type checks do not wait in the line:** `node tools/types.mjs src/kit/house.ts tests/kit` checks the
  whole working tree in about 5 seconds, one check at a time for all who ask, and prints the faults
  in your files and folders; a check begun after your last change answers at once. Not
  `npx tsc` through the line. For your files alone on a clean main: `node tools/try.mjs <your files>`; what has
  passed once is answered at once.
- **One short test file does not wait either:** `node tools/test.mjs tests/kit/house.test.ts` runs at
  once, three such at a time, when it took under 20 seconds the last time (or never ran) and needs
  no browser. `--minutes` and options after `--` do not matter. After a minute it is ended there, and
  the next time it takes its place in the line.
- **A page that only plays keeps its browser:** agent-browser closes a browser that got no command for one
  or two minutes, without an error. The line therefore asks each run's own browsers for their address
  every 20 s. Never look into another run's browser session from a shell: with other `AGENT_BROWSER_`
  settings than the run's that starts the browser anew, and the page is gone.
- **For a true picture rate ask for 60:** agent-browser may be set to draw 30 pictures a second at most
  (`window.__agentFpsCap` in the page says so). 33 ms between pictures is then that limit, not the page.
  Set `AGENT_BROWSER_INIT_SCRIPTS` to the script for 60, for that measurement only.
- **One browser for everybody's stills:** `node tools/stills.mjs page='/one/?at=wreck' go=3 shot=/path/a.png`
  puts your wish down and ends when the picture is there. One browser stays open for all missions, stands
  before everybody in the line, and takes the wishes one after another. A picture is 1280x720 unless
  `view=` says otherwise, and a wish has 100 s. Wishes for the same page share one opening of it. Steps (`go`, `press`, `js`, `view`) are in
  the head of the file.
- **Three page runs at once, three minutes each:** a fourth waits while others go past it, and after three
  minutes a page run is ended, with a line in its own output. More at once only crawl.
- **One page server for everybody:** `http://localhost:47353`, the working tree as it is, without live
  reload. `node tools/pages.mjs` says so, and starts it if it does not run; it ends by itself after
  half an hour without a question. A server of your own only for another commit or for files outside
  the repository: start it in your run and end it there.
- **By day, 22 December,** only strength runs that missions 1 to 6 need today; all others after 20:00.
  Small ones outside the line: one at a time per helper, with `nice -n 15` in front.
- **A short test does not wait long:** one of under two minutes that has waited 20 goes before every
  longer run but cities, joins and the checker. The line knows it by its last run under the same
  name; a name that says "2 min" or more does not count.
- **Starting again:** a run that is ended while it waits, and started again within ten minutes under
  exactly the same name, keeps the time it had already waited. When the rules here change, whoever
  waits takes them over by itself.
- **Passing:** when the first in line has not fitted for 3 minutes, others that fit may go in, until
  it has stood first for 15. Nobody passes the whole city.
- **Beside a whole city that asked for 15 GB or more** no test goes in, except by the small door: 1.5 GB at most, two at a time.
  The door is open too while the whole city waits for a larger run to end, but not for the last
  stretch.
- **Ask for what you need.** Whoever holds more than twice that is told so. Above three times, or
  above 20 GB, the run is stopped, with the reason in its own output. Under 4 GB nobody is stopped,
  and whoever asked for more than 20 GB may hold it.
  `room.py peaks` shows what finished runs held at most and what to ask for: a third more.
  `room.py less --pid N --gb 2` lets a run that waits or runs ask for less, and it keeps its place.
- **Free memory** is what the Mac itself can give at once, less what those in the line were promised
  and do not hold yet, less 4 GB. After two minutes a run is promised only a third more than it has
  held at most; the whole city keeps all it asked for. If anything was moved to the swap file in the last two minutes, the
  sum of all programs counts instead, which is stricter.
- **Free disk:** under 60 GB nobody gets in; above it all go by the same rules, films too. Nobody
  gets in either while memory is being moved to the swap file.
- **Pack your cities:** `python3 tools/ship/pack.py <your scratch folder>` packs every file of 1 MB or
  more where it lies, by the file system itself, so every tool reads it as before. A joined city then
  takes about a fifth. Nobody has to wait for it. Only your own folders; again after each new city, for a rewritten file is plain.
- **A red main goes first:** a single short test that mends it, 3 minutes and 3 GB at most, never in
  a quiet window. Ask the lead rows' helper, who checks that main is really red. Nobody else puts
  runs first, and each one is written down with its reason.
- Close the browser after each view: a page that is left gives none of its 1 to 2 GB back.

## The game

| Tool             | Version       | Licence      | Test                       |
|------------------|---------------|--------------|----------------------------|
| Node             | 24.18.1       | MIT          | The site and its tests     |
| pnpm             | 10.34.9       | MIT          | A frozen install           |
| Chrome           | 157.0.8103    | Free to use  | Walked the old city twice  |
| agent-browser    | 0.37.1        | Apache-2.0   | Opened `play/` and `next/` |
| ffmpeg           | 9.0.2         | GPL          | Measured the sounds here   |

- Node 24 comes from nvm: `nvm use 24`. The publishing machine uses 24.24.0 exactly, because
  the old game must come out byte for byte the same (`tools/dead-drop.ts`).
- **End only your own programs, one by one, by number:**
  `python3 tools/ship/room.py end --pid N --what "a word of its command"`. Never `pkill` or `killall`:
  on macOS `pkill -f X -u 501` takes everything after X as further patterns, and 501 is in the path
  of every scratch folder. On 22 December that ended a run of nine minutes on the whole city
  and 28 that waited.
- This Mac has no `timeout` command: with errors hidden, `timeout 40 grep …` looks like a search that
  found nothing. Give the time limit to the tool that starts the command.
- **Firefox 162 and WebKit 27.2, the engine of Safari, open six of our pages:** `tools/engines.mjs`,
  with Playwright 1.66.1 in `$T/browsers/npm`. Firefox starts here once it has a home folder of its
  own; the tool gives it one. WebKit hangs in a helper's session, likely for want of a window: it runs on
  a Mac of GitHub's: `gh workflow run engines.yml -f pages="climb yard"`.
- **WebGPU in Firefox and Safari is not tested by this.** Neither build has it, so every page there
  draws through WebGL2. They are Playwright's builds, not the browsers people have.
- Safari 27.0 is on the Mac. Nothing here drives it. `tools/bench/safari.mjs` is for the
  iPhone simulator.

## The two games to match

`showcase-zone-clean-room` and `signal-dunes-clean-room` sit beside this folder. Read them,
never change them. Both open from the `dist/` they already have:

```sh
python3 -m http.server 47351 --bind 127.0.0.1 --directory ../showcase-zone-clean-room/dist
python3 -m http.server 47352 --bind 127.0.0.1 --directory ../signal-dunes-clean-room/dist
```

## Bodies and heads

| Tool             | Version       | Licence            | Test                 |
|------------------|---------------|--------------------|----------------------|
| Blender          | 5.3.0         | GPL. What you make | A person, drawn and  |
|                  |               | is yours           | exported as GLB      |
| MPFB             | 2.0.18        | GPL 3 or later,    | The same person,     |
|                  |               | for the code       | 19,158 points        |

MPFB is installed apart from the owner's own Blender settings:

```sh
export BLENDER_USER_RESOURCES=$T/blender
blender -b --python your-script.py
```

MPFB's base mesh, the assets that come with it and what it exports are CC0, by its own licence
(sections C and D). The faces chapter was made with Blender 5.2.2. Compare one head before trusting 5.3.

## The city's own tools

Python 3.13.18, NumPy 2.5.5, SciPy 1.18.1, Pillow 13.0.0 and Apple clang 21. All free licences.
In `docs/research/v2-for-real/big/tools`:

```sh
LANE=mine THREADS=3 ./mini-run.sh pic city <out> start
LANE=mine THREADS=3 ./mini-run.sh test collapse-fast <out> stand check in/case-arch-stands.json
```

It drew the start in 24 s, and the stone arch stands.

## Voice, music and effects

| Tool               | Where      | Licence and what it asks             |
|--------------------|------------|--------------------------------------|
| VoxCPM2, bf16      | Build Mac  | Apache-2.0. Nothing                  |
| Drama 3, 8-bit     | Second Mac | Fish Audio Community. Show "Built    |
|                    |            | with Fish Audio". Free below         |
|                    |            | $500,000 a year. Never copy a real   |
|                    |            | person's voice                       |
| MiniMax Music 3,   | Build Mac  | MiniMax Community. Show              |
| mxfp8              |            | "MiniMax-Music3" in the game. Say    |
|                    |            | publicly that it is machine-made     |
| MOSS-SoundEffect 2,| Build Mac  | Apache-2.0. Nothing                  |
| bf16               |            |                                      |
| Stable Audio 3     | Second Mac | **Publish nothing it made:** nobody  |
| Medium             |            | has read the licence yet. Stability  |
|                    |            | Community. Register before selling.  |
|                    |            | Free below $1M a year. Show "Powered |
|                    |            | by Stability AI"                     |
| Demucs 4.1.0,      | Build Mac  | Code MIT. The model's own terms are  |
| htdemucs           |            | unclear. Split nothing new with it   |
|                    |            | until the owner has decided          |

What each made, on a Mac that others were using:

| Tool          | Test file                | Length | Took  |
|---------------|--------------------------|-------:|------:|
| VoxCPM2       | `voxcpm2_000.wav`        |  4.5 s |  27 s |
| Drama 3       | `b0_line__t1.wav`        |  6.2 s |  11 s |
| Music 3       | `music3.wav`             |  9.0 s | 108 s |
| MOSS          | `moss-sword.wav`         |  3.0 s | 137 s |
| Demucs        | `stems/`, four layers    |  9.0 s |  19 s |

Nobody has listened to them. The people helper measured them and ran a speech checker (Whisper):

- Both spoken lines came out word for word as written.
- The sword is a swing, not a hit, and 2.2 of its 3 seconds are silence. Cut that off.
- Music 3 was asked for 15 s and stopped at 9. It is cut off at both ends and does not loop.
- Of the four layers, the bass is empty and the drums are thin. A bowed string landed in
  "vocals". Join "vocals" and "other" before use.

**Effects are made with MOSS-SoundEffect 2.** Stable Audio 3 made eleven takes of music on
the second Mac on 22 December (`fight-c` 1 to 6, `fight-d` 1 to 5). They are not in the repository,
and none may be published: nobody has read that licence yet. Its official download needs an account.

Two things the sound rows found the same day: one MOSS clip in four was silent, and Music 3
often stops well short of the length asked for. Make several takes and measure each one.

**On the build Mac.** The models are in `$T/models`, from `mlx-community` on Hugging Face:
VoxCPM2 at `a7fb80d9`, Music 3 at `d00a12c3`, MOSS at `71a08a42`. They run on mlx 0.33.0 and
mlx-audio 0.6.13. MOSS also needs `xocialize/moss-soundeffect-mlx` at `4e8e3e36`, in `$T/src`,
and the `ftfy` package, which is now in `$T/audio`.

```sh
export HF_HOME=$T/hf HF_HUB_OFFLINE=1
$T/audio/bin/python -m mlx_audio.tts.generate --model $T/models/VoxCPM2-bf16 \
  --instruct "A tired man of about forty, low and dry" --text "Keep your lamp low." \
  --output_path out --file_prefix line --audio_format wav
$T/audio/bin/python -m mlx_audio.music.generate --model $T/models/MiniMax-Music3-mxfp8 \
  --caption "Slow solo violin, D minor, 70 BPM" --lyrics "[instrumental]" \
  --duration 15 --steps 20 --seed 7 --output music.wav
PYTHONPATH=$T/src/moss-soundeffect-mlx $T/audio/bin/python \
  $T/src/moss-soundeffect-mlx/scripts/generate.py --model-dir $T/models/MOSS-SoundEffect-v2.0-bf16 \
  --prompt "a heavy steel sword is drawn" --seconds 3 --steps 40 --out sword.wav
$T/stems/bin/python -m demucs -n htdemucs --out stems music.wav
```

**On the second Mac.** Drama 3 was too big for the build Mac's disk and was already there. Other people's agents work on that Mac, so:

- One job at a time, at low priority, in your own folder under `~/.cache`. Change nothing else.
- Always go through its memory gate and its model lock. Its own notes say how. If either says
  no, wait and try again.
- Its notes on speech list the traps: one speaker a clip, level every clip, give a voice to
  copy that one of these tools made.

## The twelve lessons

How a mission calls one, what its place must have, and what comes back: [LESSONS.md](LESSONS.md).

## Not here

- **VSCO 2**, the free orchestra (CC0) the sound chapter names. B0 does not ask for it. S rows
  that need it fetch it.
- **The real Safari, and WebGPU in Safari or Firefox.** See above.
- **Epic's person.** It stays outside this repository, always.
