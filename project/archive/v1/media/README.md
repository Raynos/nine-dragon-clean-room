# Nine Dragon Stack media library

Pictures and short videos of the game as it is, organised so an agent
arriving cold can see what the game is, how it looks and plays, and why
it is built that way, before reading any code.

## The game in one paragraph

Nine Dragon Stack is a single-player game that plays like one zone of
an MMO: a walled city stacked nine levels high inside a cube about
500 m on a side, each level a real street under a sky screen. From the
bottom: the Sump in the black water (1), the Rust Foundry (2), the
Ghost Alleys (3), the Lantern Market (4), Taiping Ward where a new game
starts (5), the Teahouse Terraces (6), Rail City with its monorail (7),
the Cloud Pavilions under a hung server pagoda (8) and the Crown of
antennas in the typhoon (9). Five wells drop through the levels, the
Dragon's Throat at the centre. The light is blue hour forever and the
weather changes instead (drizzle, downpour, dry, the typhoon). The
hero, the Courier, fights with a neon jian, a hooked guandao and a rope
dart in third person and a repeating crossbow, a firework launcher and
thunder talismans in first person, grapples any sign or balcony,
glides on an umbrella, dives the wells, rides the monorail, the cable
car and the crown lift, and levels from 1 to 20 through 22 main
quests, three mini dungeons and the Dragon of Nine Coils on the Crown.
It is phone first (portrait and landscape touch HUDs) with a full
desktop HUD, built in TypeScript with three.js and Rapier, no server.
The brief is `README.md` and the zone spec is `ZONE-DESCRIPTION.md` at
the repo root.

## How it is organised

Each folder has a README that shows its pictures inline. Every caption
says what is in the frame, where it is in the game (a place,
coordinates, or how to reach it) and why it is like that, pointing at
the doc or code that holds the reason. Where something is weak, the
caption says so and starts "Weak:".

| Section                         | What is in it                         |
|---------------------------------|---------------------------------------|
| [zone/](zone/README.md)         | Every level, bottom to top            |
| [golden/](golden/README.md)     | Fixed golden frames, HUD off          |
| [hud/](hud/README.md)           | The HUD in three layouts; every panel |
| [combat/](combat/README.md)     | Weapons, skills, enemies, bosses      |
| [features/](features/README.md) | One showcase per system               |
| [clips/](clips/README.md)       | Gameplay videos, 10 s or less         |
| [trailer/](trailer/README.md)   | Two trailers, landscape and portrait  |

In all: 136 stills (zone 46, golden 18, hud 22, combat 28, features
22), each shot in portrait, landscape and desktop, so 408 takes; 18
clips and 4 trailers; about 107 MB.

## What is not here yet

- Day, night and dawn frames: the game has none. The light is blue
  hour always (`ZONE-DESCRIPTION.md`, Look), so zone/ and golden/ vary
  by level (each has its own palette), by place and by weather
  instead: drizzle by default, a downpour in the Lantern Market, the
  rain held off at the Cloud-Mist Teahouse, and the typhoon on the
  Crown as the storm.
- Sound in the clips: clips are silent by design; only the trailers
  carry the game's audio.
- A guandao fight clip: the Rust Foundry welders' torch flames flared
  white over most of the frame, so it was dropped; the guandao is in
  combat/ as stills.
- A landscape take of the dragon clip: dropped to keep the folder
  under its size budget; the portrait take is in clips/ and the
  landscape dragon is in the trailers.
- The Dragon Line arrival is half hidden by a stall's awning
  (clips/dragon-line, marked Weak); a cleaner arrival needs a lens
  placed after the level loads, at the dock the game picks.

## Single-view shots

None. Every still has a portrait, a landscape and a desktop take.

## Below the floor

None. Every section is at or above its floor.

## Hooks added

None. Everything is driven from the page through the game's own
handle (`window.__dbg`, which `src/main.ts` sets) and a flag that
already existed: `?notitle` starts without the title card. The game
has no ready signal of its own; the adapter waits for
`__dbg.game.ready` and a built level. The patches the adapter makes
(keep the hero alive, stop natural spawns, no camera shake, the
resolution governor off, the game's own `setTimeout` timers run on the
stepped clock) are page-side, in `tools/media/adapter.js`, and none
changes play. The trailer sound is the game's audio engine on an
offline context behind a hand-wound clock, also page-side
(`tools/media/trailer/audio.ts`).

## How it was shot

The stills were shot from the production build of commit `344f9b5`,
served locally, on 2026-12-01; the clips and trailers from commit
`401dbe5` on 2026-11-30. The game's code is the same at both: the
commits between them add only this library.

- **Stills** are shot three times, once per layout, each with that
  layout's own HUD: 402x874 portrait and 874x402 landscape (both
  rendered at device ratio 2 and scaled down), and 1440x900 desktop,
  JPEG quality 80. Golden frames keep the HUD off in all three; their
  lenses are framed for landscape and open to a 72 degree field of
  view in portrait. Each section README shows a shot's three takes in
  one row; click a take for its full size.
- **Clips** are frame-stepped: the page runs on a fixed 60 Hz clock
  (`tools/media/init.js`, with `performance.now` and `Date.now` on
  that clock too), the shooter freezes the game every two simulation
  frames, takes a screenshot and thaws it, and ffmpeg assembles the
  frames at 30 fps (libx264, CRF 28, `+faststart`, no audio). CSS
  animations are paused with the game between frames. The game's own
  wall-clock timers (level streaming's yields, the 6 s wait after a
  boss dies, toasts and banners, travel and respawn fades) are moved
  onto the stepped clock by the adapter, so they keep game time.
- **Trailers** are recorded the same way at 1920x1080 and 1080x1920
  with the HUD off, cut on a beat grid, and scored offline from the
  game's audio code (`tools/media/trailer/audio.ts`).
- Every shot starts from a fresh save with `?media&notitle` (the title
  card with `?media` alone), the resolution governor off, a seeded RNG
  and natural spawns and happenings off. Most stage the scene
  directly: the story is stepped to the right main quest, the hero is
  given that stage's gear and level and teleported, enemies are
  spawned, the hero cannot die and the camera is held. That is
  staging, not play: the frames show what a player would see at that
  moment, but the moment was set up by script.

## Re-shooting it

The scripts are in `tools/media/` (its `README.md` lists each file).

```sh
# 1. build a committed HEAD in a scratch copy, outside the repo
mkdir -p "$TMPDIR/media-build"
git archive HEAD | tar -x -C "$TMPDIR/media-build"
ln -s "$PWD/node_modules" "$TMPDIR/media-build/node_modules"
(cd "$TMPDIR/media-build" && npx vite build)
node tools/media/serve.mjs --dir "$TMPDIR/media-build/dist" \
  --out "$TMPDIR/media-frames" --port 27330 &

# 2. shoot (one agent-browser session, closed at the end). The browser
#    slows after about 40 page loads, so shoot a section at a time.
node tools/media/shoot.mjs list            # every id
node tools/media/shoot.mjs --url http://127.0.0.1:27330 zone/ hud/bag
node tools/media/shoot.mjs --url http://127.0.0.1:27330 --view d golden/

# 3. captions: edit shots.js / clips.js after looking, then
node tools/media/readme.mjs

# 4. trailers: record both aspects, the card, the sound, then cut
node tools/media/trailer/shoot.mjs l all
node tools/media/trailer/shoot.mjs p all
node tools/media/trailer/shoot.mjs l --frames "$TMPDIR/media-frames" card
node tools/media/trailer/shoot.mjs p --frames "$TMPDIR/media-frames" card
node tools/media/trailer/render.mjs
node tools/media/trailer/cut.mjs "$TMPDIR/media-frames" project/archive/v1/media/trailer

# 5. check, then clean up
node tools/media/check.mjs
kill %1; rm -rf "$TMPDIR/media-build" "$TMPDIR/media-frames"
```

Judge every picture before committing it: reject a black or loading
frame, a clipped hero, debug overlays, or a frame that does not show
what its caption says.

Sizes: this folder is in git, so keep stills at phone resolution (JPEG
q80), clips under about 3 MB each, trailers under 15 MB, and the whole
folder under 120 MB.
