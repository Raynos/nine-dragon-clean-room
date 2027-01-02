# Nine Dragon City media library

Pictures and short videos of the game as it is, organised so that whoever
arrives cold can see what the game is, how it looks and plays, and why it
is built that way, before reading any code. Everything here was taken
from scratch on 1 January 2027, from one build.

## The game in one paragraph

Nine Dragon City is a single-player game that plays like one zone of an
MMO: a city in one cube, 500 m a side, grown together like the Kowloon
Walled City and stacked like Chongqing, always in the same violet hour of
the evening. Ren Tao, a wandering swordsman, comes to duel Zhen, who grew
up as his sister in the same school and fights with one hand tied behind
her back. She beats him, he falls through the whole city, and climbs back
up through it in 20 missions, while the company that owns the lamps
switches the lower streets off one by one. The city is open from the
start square at its middle: 24 districts, from the wind engines at 450 m
down to a drowned power station under the river, joined by stairs, lifts,
bridges, a ring railway that never stops, cable cars, a grapple hook and
an umbrella that rides the wind. A fight is one sword and an arc crossbow
against several men, and a sign over whoever strikes says what answers
him: parry, dodge, cut it, get clear. The bosses of the missions and the
heads of the districts each teach a move once they are beaten. Between
the missions there are some thirty side stories whose choices stay, rooms
to walk into, shops, food, a tailor, dice and cards, kite fights, races
through hoops, contracts, lookouts and things hidden in the roofs. It is
phone first, with touch layouts for portrait and landscape and a desktop
layout, third person, built in TypeScript with three.js and Rapier, and
runs in a browser with no server. The brief is
[docs/ZONE-DESCRIPTION.md](../ZONE-DESCRIPTION.md).

## How it is organised

Each folder has a README that shows its pictures inline. Every caption
says what is in the frame, where it is in the game and why it is like
that. Where something is weak, the caption says so and starts "Weak:".

| Section                         | What is in it                        |
|---------------------------------|--------------------------------------|
| [zone/](zone/README.md)         | The 24 districts, and a street each  |
| [golden/](golden/README.md)     | Chosen views in full size, no HUD    |
| [hud/](hud/README.md)           | The HUD in three layouts, each panel |
| [combat/](combat/README.md)     | Street gangs, his strokes, bosses    |
| [features/](features/README.md) | Ways, stories, rooms, shops, games   |
| [clips/](clips/README.md)       | Gameplay videos, 10 s or less        |
| [trailer/](trailer/README.md)   | The trailer, with sound              |

| Section     | Shots | Files                        |
|-------------|-------|------------------------------|
| `zone/`     | 71    | 213 pictures, three of each  |
| `golden/`   | 30    | 90 pictures, three of each   |
| `hud/`      | 30    | 89 pictures, one of two only |
| `combat/`   | 57    | 171 pictures, three of each  |
| `features/` | 62    | 186 pictures, three of each  |
| `clips/`    | 29    | 29 videos, a cover for each  |
| `trailer/`  | 1     | 3 videos and the cover       |

250 stills in 749 pictures, 29 clips, and the trailer in three files.

## What is not here yet

- **The end of the story.** The stills stop before the last missions, and
  no picture or caption tells how it ends.
- **The levels of the first game** that the root README still describes.
  They are no longer part of this build.
- **The gun drone.** It has a name and numbers in the game's data, but no
  gang and no mission of the city sends one.
- **The loader.** A gang of Black Streets has one, three metres tall by its
  own description, but this build draws a man in its place.
- **Four side stories** whose step has nothing to see at its place: the
  long hour, the three bows, the wall and the other pot. Each was tried
  again in this build.

## Below the floor

None. Every section holds its floor in every view.

## Single-view shots

- `hud/techniques`: On a computer each technique has a key of its own.

## Hooks added

None. Everything is page-side, in `tools/media/adapter.js`: the game is
reached through `window.one.game`, which the game sets itself. For a
shot the page is told which mission is done (`from=`), where he stands,
which gang comes and who of them strikes, and where the lens is. With the
HUD off, the rings on what his hook can catch and the shafts of light
over lookouts are off too, for they lead the player as the HUD does.
Whoever of the street walks between the lens and him is left out of the
picture, with his shadow and what he carries. No game source was changed.

## How it was shot

Every still was shot on 2027-01-01 from the production build of commit
`aca740f31`, whose game code last changed in `14ee0a2ee`, served locally.
The clips and the trailer are from the same build and day.

- **Stills** are shot three times, once per layout, each with that
  layout's own HUD: 402x874 portrait and 874x402 landscape (rendered at
  device ratio 2 and scaled down) and 1440x900 desktop, progressive JPEG
  at quality 74. Golden frames have no HUD, and their two phone takes keep
  the full 804x1748 and 1748x804 pixels. The small views run as a phone,
  the large one as a desktop with a mouse. A lens that frames badly in one
  layout has an override of its own in `tools/media/shots/`. Each section
  README shows a still's three takes in one row; click a take for its full
  size.
- **The moments are staged.** The page opens in a save in which the right
  mission is reached; he is put at a place, a gang of that street is set
  round him and one of them is told to strike; the clock is stopped in
  the middle of the blow and the picture taken. The frames show what a
  player would see at that moment, but a script set the moment up.
- **Clips and the trailer** are frame-stepped on the same fixed 60 Hz
  clock; their own READMEs say how.
- `MEDIA_CAMERAS=<file>` makes `shoot.mjs` note the lens of every still:
  position, rotation, field of view, near, far, and where he stands.

## Re-shooting it

The scripts are in `tools/media/`; its `README.md` lists each file. The
package manager is pnpm. Build a committed HEAD in a scratch copy under
`tmp/` (`git archive HEAD`, then `pnpm build` in it), never in this
folder, and serve it:

```sh
node tools/media/serve.mjs --dir tmp/stills-build/dist-site \
  --out tmp/stills-frames --port 5501 &

# shoot, in runs of at most 40 pictures
export MEDIA_SESSION=nd-stills
U=http://127.0.0.1:5501
node tools/media/shoot.mjs list
node tools/media/shoot.mjs --url $U --out tmp/try hud/map golden/moon-gate
node tools/media/shoot.mjs --url $U --out tmp/try --view d zone/

# look at every picture, copy the good ones into docs/media, put the
# captions right in tools/media/shots/, then
node tools/media/readme.mjs
node tools/media/check.mjs
```

Judge every picture before committing it: reject a black or loading
frame, a half-loaded street, a hidden hero, a lens inside a wall, or a
frame that does not show what its caption says.

Sizes: this folder is in git. No still over 2 MB, no file over 24 MB but
the trailer's master, and the whole folder under 200 MB. The caps of each
clip and trailer file are in `tools/media/floors.json`.
