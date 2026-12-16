# Round 1: Nine Dragon Stack

Overall 6.14 of 10; evidence in `docs/REVIEW-R1.md`. Aim: 7 in every
category. Weakest: polish 5.5, UI 5.7, animation 6.0. Keep the
ink-and-neon look, the Throat dive and the dragon.

## Fix first (confirm each is still broken)

1. Waypoint follows walkable ground; the first points at Lam. Check: a
   waypoint-only bot never falls unplanned.
2. A Crown death resets the dragon: full health, phase one, no adds.
   Check: retry thrice.
3. Rat Alley's buried tap onto a reachable face, with anchors. Check:
   three taps cut within 60 s.
4. Fort Breach door and dock get separate interacts. Check: door works.
5. Mr. Ho at an open counter. Check: both approaches.
6. XP only for kills the Courier causes. Check: climbing pays nothing.
7. All attacks share the two-attacker budget; off-screen hits warn.
   Check: bot log.
8. Camera pulls in before walls. Check: under 1 frame in 1,000 inside.
9. Talk, trade and turn-in by choice. Check: walk past Mei.
10. One alert slot, one fire button. Check: no overlaps.
11. Desktop aim toggles. Check: two clicks, in and out.
12. "Call the Dragon Line" only once it works. Check: new save.

## Borrow

**A plan of every street.** Each level opens as an ink plan with fog,
legend, search, a pin and a dotted route ("212 m by route · up the
Coin Well stair"); rails on well edges. Done when route and tracker
agree within 5 %.

**A radio and a resting HUD.** A radio with an unread badge and
replies that drop pins, hints once, a desktop target frame, a cutaway
loading screen. Done when a rest shows only minimap, quest chip and
thumbs.

**Streets that hold up.** Two places per level orbited at six
headings; backs and undersides dressed; contact shadows. Done when
no orbit shows a bare face.

**Every blow announced.** Heavy hits wind up 0.5 s with pose, ground
mark and sided caption. Done when every heavy hit has a tell.

**A city at work.** Named people walk rounds and gesture;
couriers work the streets and talk on radio; chalk notes point at
finds. Done when four people change post in 5 minutes.

## Not this round

Economy sink, return hooks, hero and dragon detail, phone tests.

## Projected

G 7.0 · W 7.3 · M 6.8 · A 6.6 · U 7.0 · P 6.8 · overall 6.9
