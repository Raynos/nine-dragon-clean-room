# Trailers

Two cuts, 30 s and 15 s, each in landscape (1920x1080) and portrait
(1080x1920), H.264 at 30 fps with sound. Every shot is the game itself
with the HUD off, recorded frame by frame on the fixed clock; the edit
is cut to a 126 bpm grid (the game's combat score), and the sound is
the game's own score, ambience beds, loops and effects rendered
offline through its own mix (`tools/media/trailer/audio.ts`). The last
three and a half seconds are the title card. Staging is the same as
the stills: the story is stepped to the right quest, foes are spawned,
the hero cannot die, lenses are held.

| File                                                               | Length |
|--------------------------------------------------------------------|--------|
| [nine-dragon-stack-30s.mp4](nine-dragon-stack-30s.mp4)             | 30 s   |
| [nine-dragon-stack-30s-portrait.mp4](nine-dragon-stack-30s-portrait.mp4) | 30 s   |
| [nine-dragon-stack-15s.mp4](nine-dragon-stack-15s.mp4)             | 15 s   |
| [nine-dragon-stack-15s-portrait.mp4](nine-dragon-stack-15s-portrait.mp4) | 15 s   |

## The 30 s cut

![Poster, 30 s](nine-dragon-stack-30s-poster.jpg)

The stack from the Crown, looking down the Dragon's Throat past the
hung pagoda; Nine Dragon Square in the drizzle; a run up the Lantern
Market in a downpour; the umbrella glide off the Leap over the
Teahouse Terraces; the head-first dive down the Throat to a market
bridge; the monorail braking into Southern Cross; a jian fight under
the market lanterns; the firework launcher down the same street; a
chain bolt into the drowned at the Drowned Fort in the rain; the
Abbot of Wires on the Server Pagoda; the typhoon over the Antenna
Forest; and the Dragon of Nine Coils coiling past the Courier on the
Crown; then the card. The score moves explore, combat, final boss,
title, with the game's own gong, rain, wind, umbrella, monorail,
weapon, roar and thunder effects on the cuts.

- What: the city from the bottom of the story to the top, the way a player
  climbs it: the streets, the ways through the Throat, the fights,
  the storm and the dragon.
- Where: every shot is a scene in `tools/media/trailer/shots.js` with
  its level and place; the edit is `tools/media/trailer/cuts.json`.
- Why: a walled city nine levels high under one blue hour, where the
  weather is the clock and the Throat is the road (README.md;
  ZONE-DESCRIPTION.md).
- Weak: the typhoon shot is towers and driven rain with no hero in
  it, and in portrait a passer-by walks near the lens on the square.

![Poster, 30 s portrait](nine-dragon-stack-30s-portrait-poster.jpg)

## The 15 s cut

![Poster, 15 s](nine-dragon-stack-15s-poster.jpg)

The stack from the Crown, the Lantern Market in the rain, the dive
down the Throat, the jian fight, the Abbot of Wires and the Dragon of
Nine Coils, then the card.

![Poster, 15 s portrait](nine-dragon-stack-15s-portrait-poster.jpg)

## Re-cutting

See "Re-shooting it" in `../README.md`, step 4. The shots are
recorded once per aspect; `cuts.json` takes frames from each by beat,
so a re-cut needs no new recording. Each edit's shot lengths must
round to the edit's frame count; the card absorbs the rounding.
