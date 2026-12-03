# Round 1: Nine Dragon

Scored 6.14/10 as an MMO zone (evidence in `docs/REVIEW-R1.md`). Aim
for 7 in every category; polish (5.5), UI (5.7) and animation (6.0)
are weakest. Keep the art, the nine levels, the dive and the dragon.

## Fix first (confirm each is still broken)

1. The waypoint walks the hero off ledges and into walls. Route it on
   walkable ground; rail lethal rims.
2. A death in the dragon fight heals it but keeps its phase. Health
   and phase reset together; respawn on solid ground.
3. A required wall tap and the pawnbroker sit behind solid walls.
4. A ride dock steals the fort door's prompt, and the ride prompt
   shows before the line wakes.
5. Falls pay kills and XP. Only foes hit in the last 5 s pay.
6. Desktop right-click aim should toggle.
7. Unseen attackers hit on the well stair.
8. Dialogue blocks walking, and quests hide the shop.
9. Foes stick behind walls; lunges leave the street.
10. Messages overlap and slide under the controls.

## Five borrows, in order

1. **Fair fights.** Every attacker, ranged and elite included, takes
   one of two slots; the dragon holds one itself. One pull wakes four
   at most. Tells last 0.5 s, 0.8 s for elites; unseen attackers get
   edge arrows.
2. **A map you can plan on.** Each level gets a plan: streets, stairs,
   lifts, named places, fog until walked, and a route on walkable
   ground to the next stair or ride.
3. **A camera that pulls in.** It stops in front of solids and eases
   out over 0.3 s; thin poles fade. The hero slides along low props
   and corners.
4. **Other couriers and a radio.** Eight to ten named couriers with
   levels share the city. Chat is an icon with a badge: two unprompted
   lines a minute at most, quick replies, no typing. Givers keep short
   routines.
5. **A quiet HUD.** Exploring: minimap, one quest line, the radio icon;
   health only in fights. One notice at a time, at most seven fixed
   thumb buttons, each hint once.

## Not this round

Hinted secrets, shadows, a loading screen, a money sink, models,
the phone pass.

## Done means

Each item checked in a real browser, phone portrait and desktop, from
a fresh save, with a shot in `docs/media/`; then a fresh run to the
ending card. Write `docs/ROUND-1.md`: each item done, partial or
skipped, with its commit and shot.
