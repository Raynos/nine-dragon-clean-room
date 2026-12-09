# Round 1: Nine Dragon

The Stack scores 6.1 out of 10 as an MMO zone (evidence in
`docs/REVIEW-R1.md`); the aim is 7 in every category. Weakest: polish
5.5, UI and HUD 5.7. Keep the Throat dive and umbrella, the ink-and-neon
look, and the breadth of quests up to the dragon.

## Fix first (confirm each is still broken)

1. Waypoint follows walkable ground, never off rims or into black water;
   rail edges beside routes.
2. Crown death resets dragon health and phase; respawn at checkpoint.
3. Rat Alley wall tap on an open face, anchors in view.
4. Fort Breach door and Dragon Line dock 4 m apart.
5. Mr. Ho reachable from the street.
6. No kill or experience for falls.
7. Camera out of walls; Courier and target in frame; no snags.
8. Desktop right-click aim toggles.
9. Dialogue only on interact; turn-ins pay after the choice.
10. Loot and banners never cover controls or each other.

## 1. The gangs take turns

At most two foes attack at once, gunners, casters, elites and dragon
adds included. Hits over a tenth of health wind up 0.5 s over a cinnabar
ground mark (heavy 0.9 s); off-screen attackers flash an edge arc first.
Check: a bot's Crown attack log never shows three attacks at once.

## 2. Nine drawn plans

Each level opens an ink plan: wells and black water marked, stairs and
lifts linked, five or more pins, fog, legend, the tracked route dotted.
The minimap draws well rims. Check: a tester plans the walk to Mr. Ho
from the map alone.

## 3. Couriers on the ward radio

Three to six simulated couriers fight and travel in view. A radio icon
with an unread badge carries event lines and four answered quick
replies; Mei, Tam, Lam and Wong walk rounds. Check: the badge lights
three times in 15 minutes.

## 4. Every find has a whisper

Eighteen rumours name real landmarks. Each find glints gold from 20 m
and pays twice, found and with its level's set. Check: the first rumour
comes before 5:00 and its cache within 3 minutes.

## 5. A quiet HUD that teaches once

At rest: menu, minimap, one objective line, thumbs; health shows in a
fight, fading 4 s after; one 2.5 s toast slot. Coach hints show once.
Check: a two-minute calm walk shows no health or experience.
