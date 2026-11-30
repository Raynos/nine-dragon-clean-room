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

![The title card, portrait 402x874](title-p.jpg) ![The title card, landscape 874x402](title-l.jpg)

![The title card, desktop 1440x900](title-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title card: 九龍疊城 in tall gold, NINE DRAGON STACK under it and a TAP TO BEGIN plate, over the live square with the Courier standing in the rain.
- **Where:** A new game, before the first tap (index.html #boot, src/ui/title.ts).
- **Why:** The title card is in index.html so it is the very first frame; once the city is built the camera circles the Courier behind it (src/ui/title.ts).

## Exploring: the HUD at rest

![Exploring: the HUD at rest, portrait 402x874](explore-p.jpg) ![Exploring: the HUD at rest, landscape 874x402](explore-l.jpg)

![Exploring: the HUD at rest, desktop 1440x900](explore-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The HUD at rest: level badge, health and stamina top left (bottom centre in landscape and desktop), the minimap and the tracked quest card at the right, the thumb stick and the 攻 attack, 技 skill, 閃 dodge, 躍 jump and 鉤 grapple buttons; desktop swaps the buttons for a skill bar.
- **Where:** Nine Dragon Square, level 5, at the second main quest.
- **Why:** Portrait and landscape are tuned for iOS Safari with the landscape layout after Genshin Impact; desktop is an MMO bar (README.md, Platforms; src/ui/hud.ts, hud.css).

## In a fight

![In a fight, portrait 402x874](combat-p.jpg) ![In a fight, landscape 874x402](combat-l.jpg)

![In a fight, desktop 1440x900](combat-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Mid-combo against three Rat Gang thugs: a jian arc, gold damage numbers, an enemy's name and bar over it, and the XP and cash feed at the left as one falls.
- **Where:** Taiping Ward, level 5 (0, 112), three Rat Gang foes.
- **Why:** Enemy bars float over the foes in the fight (Hud.update, src/ui/hud.ts); damage numbers rise off each hit.

## First person with the crossbow

![First person with the crossbow, portrait 402x874](crossbow-aim-p.jpg) ![First person with the crossbow, landscape 874x402](crossbow-aim-l.jpg)

![First person with the crossbow, desktop 1440x900](crossbow-aim-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person with the repeating crossbow raised and aimed, two Neon Visors by the Opera Stage in the sight, the bolt count (10/10) and the fire button 射 in red.
- **Where:** Teahouse Terraces, level 6 (0, -70), two Neon Visors ahead.
- **Why:** "With a ranged weapon in hand the game goes first person, like PUBG Mobile" (README.md, Camera); src/actors/camera.ts and src/combat/gun.ts.

## A dungeon boss and its bar

![A dungeon boss and its bar, portrait 402x874](boss-p.jpg) ![A dungeon boss and its bar, landscape 874x402](boss-l.jpg)

![A dungeon boss and its bar, desktop 1440x900](boss-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The boss's name card, 沉寨將軍 THE DROWNED GENERAL, "WHO WALKS MY WALL", over his bar at the top, the Courier swinging in the hall below; the boss is small in the back of the frame.
- **Where:** The Drowned General's hall in the drowned fort, level 1 (-98, -148).
- **Why:** Each mini dungeon ends in a boss with phases and its own bar (src/core/dungeons.ts).

## A conversation

![A conversation, portrait 402x874](dialogue-p.jpg) ![A conversation, landscape 874x402](dialogue-l.jpg)

![A conversation, desktop 1440x900](dialogue-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Granny Mei framed close at her teahouse, her name plate (梅婆婆, Keeper of the Jade Rabbit) and her line typed out, with a quest choice: "Hand over the jade seal."
- **Where:** Granny Mei at the Jade Rabbit Teahouse, level 5 (-49, 89).
- **Why:** Conversations frame the speaker and type their lines out (src/ui/dialogue.ts; npcs.ts).

## The bag

![The bag, portrait 402x874](bag-p.jpg) ![The bag, landscape 874x402](bag-l.jpg)

![The bag, desktop 1440x900](bag-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Bag: level, health, damage, defence and crit, items and charm slots, and the weapons list with Equip buttons.
- **Where:** Menu, Bag tab, at the Dragon Line quest (level 9).
- **Why:** Weapons, charms and items in one screen (Menus.bagHtml, src/ui/menus.ts).

## The quest log

![The quest log, portrait 402x874](quests-p.jpg) ![The quest log, landscape 874x402](quests-l.jpg)

![The quest log, desktop 1440x900](quests-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The quest log: the tracked main quest with its steps and reward, and side quests below with who gives them.
- **Where:** Menu, Quests tab.
- **Why:** Main and side quests with their steps (Menus.questsHtml, src/ui/menus.ts).

## The map

![The map, portrait 402x874](map-p.jpg) ![The map, landscape 874x402](map-l.jpg)

![The map, desktop 1440x900](map-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The map as the list of levels, each with its name, band, line and its Dragon Line dock state, the current level marked HERE.
- **Where:** Menu, Map tab, on level 5.
- **Why:** One map per level of the Stack (Menus.mapHtml, src/ui/menus.ts).

## Choosing a Dragon Line dock

![Choosing a Dragon Line dock, portrait 402x874](dragon-line-p.jpg) ![Choosing a Dragon Line dock, landscape 874x402](dragon-line-l.jpg)

![Choosing a Dragon Line dock, desktop 1440x900](dragon-line-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same list in travel mode: every found dock has a TRAVEL button.
- **Where:** The map in travel mode, opened at a Dragon Line dock.
- **Why:** Fast travel up the city on the Dragon Line (ZONE-DESCRIPTION.md, Features; Game.travel in src/core/game.ts).

## A shop

![A shop, portrait 402x874](shop-p.jpg) ![A shop, landscape 874x402](shop-l.jpg)

![A shop, desktop 1440x900](shop-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Jade Rabbit Teahouse's shop: Buy and Sell tabs, each item with its price and a red BUY.
- **Where:** Granny Mei's shop, the Jade Rabbit Teahouse, level 5.
- **Why:** Shops buy and sell (src/game/data/shops.ts; Menus.shopHtml).

## The smith's upgrades

![The smith's upgrades, portrait 402x874](smith-p.jpg) ![The smith's upgrades, landscape 874x402](smith-l.jpg)

![The smith's upgrades, desktop 1440x900](smith-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The smith: each weapon's tier, damage now and after, the copper and scrap iron cost, and the Temper button.
- **Where:** Old Tie's Forge, level 2.
- **Why:** Weapon upgrades by tier (upgradeCost in src/game/rpg.ts; Menus.smithHtml).

## The Bounty Wall

![The Bounty Wall, portrait 402x874](bounty-wall-p.jpg) ![The Bounty Wall, landscape 874x402](bounty-wall-l.jpg)

![The Bounty Wall, desktop 1440x900](bounty-wall-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Bounty Wall: paper notices, each with its target, recommended level, reward and a TAKE THE NOTICE button.
- **Where:** The Bounty Wall on Nine Dragon Square, level 5 (38, 96).
- **Why:** "A bounty wall on the square" (ZONE-DESCRIPTION.md, Quests); Menus.boardHtml.

## Paused: settings

![Paused: settings, portrait 402x874](settings-p.jpg) ![Paused: settings, landscape 874x402](settings-l.jpg)

![Paused: settings, desktop 1440x900](settings-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The pause menu: Resume, look sensitivity, invert Y and gyro aim, music and effects volumes, and the graphics tier (Auto, High, Low).
- **Where:** The pause menu.
- **Why:** Sensitivity, invert, volumes, quality and gyro (MenuSettings, src/ui/menus.ts).

## Something to use: the interact prompt

![Something to use: the interact prompt, portrait 402x874](interact-prompt-p.jpg)

![Something to use: the interact prompt, desktop 1440x900](interact-prompt-d.jpg)

(portrait 402x874; desktop 1440x900)

- **What:** At the dock: the touch HUD grows a hand button labelled "Call the Dragon Line" next to the hero; desktop shows a key prompt with the same words.
- **Where:** At the Dragon Line dock on level 5 (38, -38).
- **Why:** On touch the interact button grows a label; on desktop a key prompt shows instead (Hud.update, src/ui/hud.ts).

## A grapple point in reach

![A grapple point in reach, portrait 402x874](grapple-reticle-p.jpg) ![A grapple point in reach, landscape 874x402](grapple-reticle-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** Looking up from the square: a green grapple marker sits on a hookable point, the 鉤 button lit.
- **Where:** Nine Dragon Square, level 5, looking up at the canopy and the buildings around it.
- **Why:** "The wrist grapple: hook any sign, mast or balcony" (ZONE-DESCRIPTION.md); the reticle marks the anchor the next press goes to (Player.findGrapple, Hud.update).

## Arriving on a level: the area banner

![Arriving on a level: the area banner, portrait 402x874](area-banner-p.jpg) ![Arriving on a level: the area banner, landscape 874x402](area-banner-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The area banner: 夜市, LANTERN MARKET and "Level 4 of 9" across the top of the screen over the market's lanterns.
- **Where:** The Lantern Market, level 4, as a player arrives.
- **Why:** Every level is announced by its Chinese name, its English name and its place in the Stack (Game.enterLevel, src/core/game.ts).

## Level up

![Level up](level-up.jpg)

- **What:** The level-up banner: 升, LEVEL 3, "The Stack feels smaller", over the square, with +206 XP in the feed.
- **Where:** Nine Dragon Square, level 5, at the moment of a level up.
- **Why:** Levels 1 to 20, levelled by fighting (ZONE-DESCRIPTION.md); the banner, the gold burst and the chime are Game.onRpgEvent (src/core/game.ts).

## A happening: the blackout

![A happening: the blackout, portrait 402x874](blackout-p.jpg) ![A happening: the blackout, landscape 874x402](blackout-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The Blackout's tracker card under the quest card ("Put down the jiangshi before the lights return"), with the street's neon dark and jiangshi coming in.
- **Where:** Paper Offering Street, level 3, a few seconds into the Blackout.
- **Why:** "Happenings, for example a blackout that kills the neon" (ZONE-DESCRIPTION.md, Quests); the tracker card shows its goal and clock (src/core/weather.ts, Happenings).

## Low health

![Low health](low-health.jpg)

- **What:** The health bar nearly empty (20 of 113) and drained red, on the square.
- **Where:** Nine Dragon Square, level 5, with health under 30%.
- **Why:** Under 30% the player frame takes its low state and a faint red vignette pulses at the screen edges (Hud.update, src/ui/hud.ts).

## Defeated

![Defeated, portrait 402x874](defeated-p.jpg) ![Defeated, landscape 874x402](defeated-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The death card: a red 敗 and THE STACK TAKES YOU over the darkened screen, the hero's hat lying on the stone.
- **Where:** Nine Dragon Square, level 5, after the hero falls.
- **Why:** The death card; the hero wakes at the last checkpoint after about three seconds (Game.onPlayerDied, src/core/game.ts).

## The ending card

![The ending card, portrait 402x874](ending-p.jpg) ![The ending card, landscape 874x402](ending-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The ending card: 九龍歸一, THE NINE DRAGONS SLEEP, a line of story, the run's stats (level, time, put down, seals) and WALK THE STACK.
- **Where:** On the Dragon Crown, level 9, after the last main quest.
- **Why:** The story ends over the Crown with a stats card and fireworks; "Walk the Stack" plays on (Title.showEnding, src/ui/title.ts).
