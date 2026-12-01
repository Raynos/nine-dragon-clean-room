# The HUD

The HUD in its contexts and every panel, in portrait and landscape (touch) and desktop (mouse and keyboard). Layouts are src/ui/hud.ts, hud.css, menus.ts and dialogue.ts.

Re-shoot: `node tools/media/shoot.mjs hud/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The title card](#the-title-card)
- [Exploring: the HUD at rest](#exploring-the-hud-at-rest)
- [In a fight](#in-a-fight)
- [First person with the crossbow](#first-person-with-the-crossbow)
- [A dungeon boss and its bar](#a-dungeon-boss-and-its-bar)
- [A conversation](#a-conversation)
- [The bag](#the-bag)
- [The quest log](#the-quest-log)
- [The map](#the-map)
- [Choosing a Dragon Line dock](#choosing-a-dragon-line-dock)
- [A shop](#a-shop)
- [The smith's upgrades](#the-smiths-upgrades)
- [The Bounty Wall](#the-bounty-wall)
- [Paused: settings](#paused-settings)
- [Something to use: the interact prompt](#something-to-use-the-interact-prompt)
- [A grapple point in reach](#a-grapple-point-in-reach)
- [Arriving on a level: the area banner](#arriving-on-a-level-the-area-banner)
- [Level up](#level-up)
- [A happening: the blackout](#a-happening-the-blackout)
- [Low health](#low-health)
- [Defeated](#defeated)
- [The ending card](#the-ending-card)

## The title card

<a href="title-p.jpg"><img src="title-p.jpg" height="180" alt="The title card, portrait 402x874"></a> <a href="title-l.jpg"><img src="title-l.jpg" height="180" alt="The title card, landscape 874x402"></a> <a href="title-d.jpg"><img src="title-d.jpg" height="180" alt="The title card, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title card: 九龍疊城 in tall gold, NINE DRAGON STACK under it and a TAP TO BEGIN plate, over the live square with the Courier standing in the rain.
- **Where:** A new game, before the first tap (index.html #boot, src/ui/title.ts).
- **Why:** The title card is in index.html so it is the very first frame; once the city is built the camera circles the Courier behind it (src/ui/title.ts).

## Exploring: the HUD at rest

<a href="explore-p.jpg"><img src="explore-p.jpg" height="180" alt="Exploring: the HUD at rest, portrait 402x874"></a> <a href="explore-l.jpg"><img src="explore-l.jpg" height="180" alt="Exploring: the HUD at rest, landscape 874x402"></a> <a href="explore-d.jpg"><img src="explore-d.jpg" height="180" alt="Exploring: the HUD at rest, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The HUD at rest: level badge, health and stamina top left (bottom centre in landscape and desktop), the minimap and the tracked quest card at the right, the thumb stick and the 攻 attack, 技 skill, 閃 dodge, 躍 jump and 鉤 grapple buttons; desktop swaps the buttons for a skill bar.
- **Where:** Nine Dragon Square, level 5, at the second main quest.
- **Why:** Portrait and landscape are tuned for iOS Safari with the landscape layout after Genshin Impact; desktop is an MMO bar (README.md, Platforms; src/ui/hud.ts, hud.css).

## In a fight

<a href="combat-p.jpg"><img src="combat-p.jpg" height="180" alt="In a fight, portrait 402x874"></a> <a href="combat-l.jpg"><img src="combat-l.jpg" height="180" alt="In a fight, landscape 874x402"></a> <a href="combat-d.jpg"><img src="combat-d.jpg" height="180" alt="In a fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Mid-combo against three Rat Gang thugs: a jian arc, gold damage numbers, an enemy's name and bar over it, and the XP and cash feed at the left as one falls.
- **Where:** Taiping Ward, level 5 (0, 112), three Rat Gang foes.
- **Why:** Enemy bars float over the foes in the fight (Hud.update, src/ui/hud.ts); damage numbers rise off each hit.

## First person with the crossbow

<a href="crossbow-aim-p.jpg"><img src="crossbow-aim-p.jpg" height="180" alt="First person with the crossbow, portrait 402x874"></a> <a href="crossbow-aim-l.jpg"><img src="crossbow-aim-l.jpg" height="180" alt="First person with the crossbow, landscape 874x402"></a> <a href="crossbow-aim-d.jpg"><img src="crossbow-aim-d.jpg" height="180" alt="First person with the crossbow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person with the repeating crossbow raised and aimed, two Neon Visors by the Opera Stage in the sight, the bolt count (10/10) and the fire button 射 in red.
- **Where:** Teahouse Terraces, level 6 (0, -70), two Neon Visors ahead.
- **Why:** "With a ranged weapon in hand the game goes first person, like PUBG Mobile" (README.md, Camera); src/actors/camera.ts and src/combat/gun.ts.

## A dungeon boss and its bar

<a href="boss-p.jpg"><img src="boss-p.jpg" height="180" alt="A dungeon boss and its bar, portrait 402x874"></a> <a href="boss-l.jpg"><img src="boss-l.jpg" height="180" alt="A dungeon boss and its bar, landscape 874x402"></a> <a href="boss-d.jpg"><img src="boss-d.jpg" height="180" alt="A dungeon boss and its bar, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The boss's name card, 沉寨將軍 THE DROWNED GENERAL, "WHO WALKS MY WALL", over his bar at the top, the Courier swinging in the hall below; the boss is small in the back of the frame.
- **Where:** The Drowned General's hall in the drowned fort, level 1 (-98, -148).
- **Why:** Each mini dungeon ends in a boss with phases and its own bar (src/core/dungeons.ts).

## A conversation

<a href="dialogue-p.jpg"><img src="dialogue-p.jpg" height="180" alt="A conversation, portrait 402x874"></a> <a href="dialogue-l.jpg"><img src="dialogue-l.jpg" height="180" alt="A conversation, landscape 874x402"></a> <a href="dialogue-d.jpg"><img src="dialogue-d.jpg" height="180" alt="A conversation, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Granny Mei framed close at her teahouse, her name plate (梅婆婆, Keeper of the Jade Rabbit) and her line typed out, with a quest choice: "Hand over the jade seal."
- **Where:** Granny Mei at the Jade Rabbit Teahouse, level 5 (-49, 89).
- **Why:** Conversations frame the speaker and type their lines out (src/ui/dialogue.ts; npcs.ts).

## The bag

<a href="bag-p.jpg"><img src="bag-p.jpg" height="180" alt="The bag, portrait 402x874"></a> <a href="bag-l.jpg"><img src="bag-l.jpg" height="180" alt="The bag, landscape 874x402"></a> <a href="bag-d.jpg"><img src="bag-d.jpg" height="180" alt="The bag, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Bag: level, health, damage, defence and crit, items and charm slots, and the weapons list with Equip buttons.
- **Where:** Menu, Bag tab, at the Dragon Line quest (level 9).
- **Why:** Weapons, charms and items in one screen (Menus.bagHtml, src/ui/menus.ts).

## The quest log

<a href="quests-p.jpg"><img src="quests-p.jpg" height="180" alt="The quest log, portrait 402x874"></a> <a href="quests-l.jpg"><img src="quests-l.jpg" height="180" alt="The quest log, landscape 874x402"></a> <a href="quests-d.jpg"><img src="quests-d.jpg" height="180" alt="The quest log, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The quest log: the tracked main quest with its steps and reward, and side quests below with who gives them.
- **Where:** Menu, Quests tab.
- **Why:** Main and side quests with their steps (Menus.questsHtml, src/ui/menus.ts).

## The map

<a href="map-p.jpg"><img src="map-p.jpg" height="180" alt="The map, portrait 402x874"></a> <a href="map-l.jpg"><img src="map-l.jpg" height="180" alt="The map, landscape 874x402"></a> <a href="map-d.jpg"><img src="map-d.jpg" height="180" alt="The map, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The map as the list of levels, each with its name, band, line and its Dragon Line dock state, the current level marked HERE.
- **Where:** Menu, Map tab, on level 5.
- **Why:** One map per level of the Stack (Menus.mapHtml, src/ui/menus.ts).

## Choosing a Dragon Line dock

<a href="dragon-line-p.jpg"><img src="dragon-line-p.jpg" height="180" alt="Choosing a Dragon Line dock, portrait 402x874"></a> <a href="dragon-line-l.jpg"><img src="dragon-line-l.jpg" height="180" alt="Choosing a Dragon Line dock, landscape 874x402"></a> <a href="dragon-line-d.jpg"><img src="dragon-line-d.jpg" height="180" alt="Choosing a Dragon Line dock, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same list in travel mode: every found dock has a TRAVEL button.
- **Where:** The map in travel mode, opened at a Dragon Line dock.
- **Why:** Fast travel up the city on the Dragon Line (ZONE-DESCRIPTION.md, Features; Game.travel in src/core/game.ts).

## A shop

<a href="shop-p.jpg"><img src="shop-p.jpg" height="180" alt="A shop, portrait 402x874"></a> <a href="shop-l.jpg"><img src="shop-l.jpg" height="180" alt="A shop, landscape 874x402"></a> <a href="shop-d.jpg"><img src="shop-d.jpg" height="180" alt="A shop, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Jade Rabbit Teahouse's shop: Buy and Sell tabs, each item with its price and a red BUY.
- **Where:** Granny Mei's shop, the Jade Rabbit Teahouse, level 5.
- **Why:** Shops buy and sell (src/game/data/shops.ts; Menus.shopHtml).

## The smith's upgrades

<a href="smith-p.jpg"><img src="smith-p.jpg" height="180" alt="The smith's upgrades, portrait 402x874"></a> <a href="smith-l.jpg"><img src="smith-l.jpg" height="180" alt="The smith's upgrades, landscape 874x402"></a> <a href="smith-d.jpg"><img src="smith-d.jpg" height="180" alt="The smith's upgrades, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The smith: each weapon's tier, damage now and after, the copper and scrap iron cost, and the Temper button.
- **Where:** Old Tie's Forge, level 2.
- **Why:** Weapon upgrades by tier (upgradeCost in src/game/rpg.ts; Menus.smithHtml).

## The Bounty Wall

<a href="bounty-wall-p.jpg"><img src="bounty-wall-p.jpg" height="180" alt="The Bounty Wall, portrait 402x874"></a> <a href="bounty-wall-l.jpg"><img src="bounty-wall-l.jpg" height="180" alt="The Bounty Wall, landscape 874x402"></a> <a href="bounty-wall-d.jpg"><img src="bounty-wall-d.jpg" height="180" alt="The Bounty Wall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Bounty Wall: paper notices, each with its target, recommended level, reward and a TAKE THE NOTICE button.
- **Where:** The Bounty Wall on Nine Dragon Square, level 5 (38, 96).
- **Why:** "A bounty wall on the square" (ZONE-DESCRIPTION.md, Quests); Menus.boardHtml.

## Paused: settings

<a href="settings-p.jpg"><img src="settings-p.jpg" height="180" alt="Paused: settings, portrait 402x874"></a> <a href="settings-l.jpg"><img src="settings-l.jpg" height="180" alt="Paused: settings, landscape 874x402"></a> <a href="settings-d.jpg"><img src="settings-d.jpg" height="180" alt="Paused: settings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The pause menu: Resume, look sensitivity, invert Y and gyro aim, music and effects volumes, and the graphics tier (Auto, High, Low).
- **Where:** The pause menu.
- **Why:** Sensitivity, invert, volumes, quality and gyro (MenuSettings, src/ui/menus.ts).

## Something to use: the interact prompt

<a href="interact-prompt-p.jpg"><img src="interact-prompt-p.jpg" height="180" alt="Something to use: the interact prompt, portrait 402x874"></a> <a href="interact-prompt-l.jpg"><img src="interact-prompt-l.jpg" height="180" alt="Something to use: the interact prompt, landscape 874x402"></a> <a href="interact-prompt-d.jpg"><img src="interact-prompt-d.jpg" height="180" alt="Something to use: the interact prompt, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** At the dock: the touch HUD grows a hand button labelled "Call the Dragon Line" next to the hero; desktop shows a key prompt with the same words.
- **Where:** At the Dragon Line dock on level 5 (38, -38).
- **Why:** On touch the interact button grows a label; on desktop a key prompt shows instead (Hud.update, src/ui/hud.ts).

## A grapple point in reach

<a href="grapple-reticle-p.jpg"><img src="grapple-reticle-p.jpg" height="180" alt="A grapple point in reach, portrait 402x874"></a> <a href="grapple-reticle-l.jpg"><img src="grapple-reticle-l.jpg" height="180" alt="A grapple point in reach, landscape 874x402"></a> <a href="grapple-reticle-d.jpg"><img src="grapple-reticle-d.jpg" height="180" alt="A grapple point in reach, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Looking up from the square: a green grapple marker sits on a hookable point, the 鉤 button lit.
- **Where:** Nine Dragon Square, level 5, looking up at the canopy and the buildings around it.
- **Why:** "The wrist grapple: hook any sign, mast or balcony" (ZONE-DESCRIPTION.md); the reticle marks the anchor the next press goes to (Player.findGrapple, Hud.update).

## Arriving on a level: the area banner

<a href="area-banner-p.jpg"><img src="area-banner-p.jpg" height="180" alt="Arriving on a level: the area banner, portrait 402x874"></a> <a href="area-banner-l.jpg"><img src="area-banner-l.jpg" height="180" alt="Arriving on a level: the area banner, landscape 874x402"></a> <a href="area-banner-d.jpg"><img src="area-banner-d.jpg" height="180" alt="Arriving on a level: the area banner, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The area banner: 夜市, LANTERN MARKET and "Level 4 of 9" across the top of the screen over the market's lanterns.
- **Where:** The Lantern Market, level 4, as a player arrives.
- **Why:** Every level is announced by its Chinese name, its English name and its place in the Stack (Game.enterLevel, src/core/game.ts).

## Level up

<a href="level-up-p.jpg"><img src="level-up-p.jpg" height="180" alt="Level up, portrait 402x874"></a> <a href="level-up-l.jpg"><img src="level-up-l.jpg" height="180" alt="Level up, landscape 874x402"></a> <a href="level-up-d.jpg"><img src="level-up-d.jpg" height="180" alt="Level up, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The level-up banner: 升, LEVEL 3, "The Stack feels smaller", over the square, with +206 XP in the feed.
- **Where:** Nine Dragon Square, level 5, at the moment of a level up.
- **Why:** Levels 1 to 20, levelled by fighting (ZONE-DESCRIPTION.md); the banner, the gold burst and the chime are Game.onRpgEvent (src/core/game.ts).

## A happening: the blackout

<a href="blackout-p.jpg"><img src="blackout-p.jpg" height="180" alt="A happening: the blackout, portrait 402x874"></a> <a href="blackout-l.jpg"><img src="blackout-l.jpg" height="180" alt="A happening: the blackout, landscape 874x402"></a> <a href="blackout-d.jpg"><img src="blackout-d.jpg" height="180" alt="A happening: the blackout, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Blackout's tracker card under the quest card ("Put down the jiangshi before the lights return"), with the street's neon dark and jiangshi coming in.
- **Where:** Paper Offering Street, level 3, a few seconds into the Blackout.
- **Why:** "Happenings, for example a blackout that kills the neon" (ZONE-DESCRIPTION.md, Quests); the tracker card shows its goal and clock (src/core/weather.ts, Happenings).

## Low health

<a href="low-health-p.jpg"><img src="low-health-p.jpg" height="180" alt="Low health, portrait 402x874"></a> <a href="low-health-l.jpg"><img src="low-health-l.jpg" height="180" alt="Low health, landscape 874x402"></a> <a href="low-health-d.jpg"><img src="low-health-d.jpg" height="180" alt="Low health, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The health bar nearly empty (20 of 113) and drained red, on the square.
- **Where:** Nine Dragon Square, level 5, with health under 30%.
- **Why:** Under 30% the player frame takes its low state and a faint red vignette pulses at the screen edges (Hud.update, src/ui/hud.ts).

## Defeated

<a href="defeated-p.jpg"><img src="defeated-p.jpg" height="180" alt="Defeated, portrait 402x874"></a> <a href="defeated-l.jpg"><img src="defeated-l.jpg" height="180" alt="Defeated, landscape 874x402"></a> <a href="defeated-d.jpg"><img src="defeated-d.jpg" height="180" alt="Defeated, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The death card: a red 敗 and THE STACK TAKES YOU over the darkened screen, the hero's hat lying on the stone.
- **Where:** Nine Dragon Square, level 5, after the hero falls.
- **Why:** The death card; the hero wakes at the last checkpoint after about three seconds (Game.onPlayerDied, src/core/game.ts).

## The ending card

<a href="ending-p.jpg"><img src="ending-p.jpg" height="180" alt="The ending card, portrait 402x874"></a> <a href="ending-l.jpg"><img src="ending-l.jpg" height="180" alt="The ending card, landscape 874x402"></a> <a href="ending-d.jpg"><img src="ending-d.jpg" height="180" alt="The ending card, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The ending card: 九龍歸一, THE NINE DRAGONS SLEEP, a line of story, the run's stats (level, time, put down, seals) and WALK THE STACK.
- **Where:** On the Dragon Crown, level 9, after the last main quest.
- **Why:** The story ends over the Crown with a stats card and fireworks; "Walk the Stack" plays on (Title.showEnding, src/ui/title.ts).
