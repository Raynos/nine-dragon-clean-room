# Nine Dragon City media library

Pictures and short videos of the game as it is, organised so that whoever
arrives cold can see what the game is, how it looks and plays, and why it
is built that way, before reading any code. The game was rebuilt whole in
December 2026; everything here was taken from scratch from the new one.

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
| [zone/](zone/README.md)         | The 24 districts, from top to bottom |
| [golden/](golden/README.md)     | Chosen views in full size, no HUD    |
| [hud/](hud/README.md)           | The HUD in three layouts, each panel |
| [combat/](combat/README.md)     | Street gangs, his strokes, bosses    |
| [features/](features/README.md) | Ways, stories, rooms, shops, games   |
| [clips/](clips/README.md)       | Gameplay videos, 10 s or less        |
| [trailer/](trailer/README.md)   | The trailer, with sound              |

191 stills in 572 pictures: 47 in `zone/`, 23 in `golden/`, 28 in `hud/`,
54 in `combat/` and 39 in `features/`. Beside them stand 22 clips, and the
trailer in three files.

## What is not here yet

- **The end of the story.** The stills stop before the last missions, and
  no picture or caption tells how it ends.
- **The bow in the open city.** He never draws one there, though the bag
  has a slot for it, so there is no still of aiming.
- **The levels of the first game** that the root README still describes.
  They are no longer part of this build.
- **Enemies no gang fields:** the loader, the watcher and the gun drone
  have names and numbers in the game's data, but nobody meets them.
- **A few side stories** whose step has nothing to see at its place: the
  long hour, the three bows, the wall and the other pot.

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
over lookouts are off too, for they lead the player as the HUD does. No
game source was changed.

## How it was shot

Every still was shot from the production build of commit `620d5cd5e`,
served locally, on 2026-12-26.
One came a day later, from `2f786361b`, in which the train of the second
mission has its roof on a desktop: `combat/rail-king`, desktop view. The
clip `train-roof` and the trailer's shot on that train are from there too.

- **Stills** are shot three times, once per layout, each with that
  layout's own HUD: 402x874 portrait and 874x402 landscape (rendered at
  device ratio 2 and scaled down) and 1440x900 desktop, JPEG quality 80.
  Golden frames have no HUD, and their two phone takes keep the full
  804x1748 and 1748x804 pixels. The small views run as a phone, the large
  one as a desktop with a mouse. A lens that frames badly in one layout
  has an override of its own in `tools/media/shots/`. Each section README
  shows a still's three takes in one row; click a take for its full size.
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
`tmp/` (`git archive HEAD`, then `pnpm next:build` in it), never in this
folder, and serve it:

```sh
node tools/media/serve.mjs --dir tmp/stills-build/dist-next \
  --out tmp/stills-frames --port 5501 &

# shoot, in runs of at most 40 pictures
export MEDIA_SESSION=nd-stills
U=http://127.0.0.1:5501/one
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

Sizes: this folder is in git. No file over 2 MB among the stills, and the
whole folder under 170 MB (`tools/media/floors.json`).
