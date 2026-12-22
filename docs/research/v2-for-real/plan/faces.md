# Faces and main characters

[M] measured, [R] read in code or documents, [E] worked out, [G] a guess. Rows
F1 to F8 are L16a to L16h in [look.md](look.md) and the plan.

## 1. What the player gets

Ren Tao, Zhen and the bosses look like people, not dolls: real skin and eyes,
long hair that swings, and worn robes, sash and scarf that move with the fight.

## 2. What exists today

**Keep:** the skeleton (`src/hero/skeleton.ts`), the clips, and the cloth solver,
which already moves a skirt and a scarf (`src/hero/garments.ts`).

**Goes, for named people:** `src/hero/head.ts` and `facetex.ts`, a head from 15
sliders with a painted face, and the solid hair.

## 3. Where the head test stands (22 December)

Ren Tao's bare head was made twice, outside the game, in a small three.js page
with one warm lamp and pink neon. Both got the same skin, stubble, eyes and
light, and three rounds each.

- **Free base:** MPFB's person, in the public domain.
- **Epic base:** the MetaHuman inside Humanoit, a free browser editor.

**Both read as a real man, and as Ren Tao's relative more than his twin.** The
free head did far better than an earlier quick try, which looked like a doll.

| One agent's eye        | Free base            | Epic base            |
|------------------------|----------------------|----------------------|
| Face at rest           | Good; nose tip soft  | Better nose and lids |
| Blink                  | Closes; lid smooth   | Good                 |
| Speech                 | Gap in the upper     | Good                 |
|                        | teeth                |                      |
| Smile                  | Weak                 | Good                 |
| Of the picture [G]     | 60%                  | 65%                  |
| Face distances within  | 7 of 12              | 6 of 12              |
| 3% [M]                 |                      |                      |

| Head only                 | Free, close / play | Epic, close / play |
|---------------------------|-------------------:|-------------------:|
| Triangles [M]             |    62,460 / 25,488 |    68,880 / 33,572 |
| Mesh and 20 shapes [E]    |      26 MB / 8 MB  |     31 MB / 13 MB  |
| Three 2048 pictures,      |      17 MB / 17 MB |     17 MB / 17 MB  |
| compressed [E]            |                    |                    |

**Chosen by the owner on 22 December (row L16d): Ren Tao is made from the free
base.** It is close enough, lighter, and carries no contract. Epic's stays in
reserve, above all for Zhen: no woman has been shaped on the free base this way
yet.

**Neither has passed section 6.** Check 1 failed for both. The two eyes in the
picture differ in length and our heads are symmetric, which explains two of the
misses. No fresh judge has looked, and nothing ran inside the game.

**What closes the gap,** biggest first:

1. The wet hair across his brow, and the hat. Much of his look is there.
2. Eyes: a clear glint, a wet lower edge, greyer whites, thicker lashes.
3. Skin colour with more sun, dirt and redness.
4. Denser brows, and deeper folds under the eyes.
5. Free base only: a whole upper row of teeth, and a stronger smile.

**Cut before the game:** at play distance the head alone takes 25,000 of a
person's 40,000 triangles. Take teeth to 1,000, eyes to 1,000, and paint the
stubble. Put face shapes on the skin only; hair strips now carry about half of
that memory. Give the skull more triangles, because its outline shows corners.

### The steps, to repeat or go on

1. **Shape the base.** Free: `f2_export.py` in Blender, from the recipe
   `r3.json`. Epic: load `p3.json` into Humanoit's page, export "Game-ready GLB",
   read it with `f3_read.py`.
2. **Mark 13 points** on a grey front view, by hand (`marks3.json`).
3. **`fit.py`** finds the camera of two cast pictures, `ren-tao-face.jpg` and
   `ren-tao-front.jpg`, bends the head to them, adds his frown, and keeps the lids
   outside the eyeball.
4. **`bake.py`** paints skin, pores, scars and stubble, and grows hair strips.
5. **`pack.py`** cuts two sizes and keeps 20 face shapes.
6. **`final.py`** draws the pictures; `measure.py` takes the distances.

**Versions:** Blender 5.2.2, MPFB 2.0.18, three.js 0.187.0, meshoptimizer 1.3.0,
Node 24.18, Python 3.15 with NumPy 2.5.5, SciPy 1.18.1 and Pillow 13.0, Humanoit's
hosted page on 22 December.

**Files** come in two folders. `free-head` holds the scripts and the free head.
`epic-private` holds everything made from Epic's person, its pictures included,
and never enters the repository. The scripts hold no Epic data, but they do hold
local paths: clean those before a commit.

## 4. The design

1. **Head and body:** the free base, shaped as above. Epic's only where the free
   one fails a named person.
2. **Hair:** a Humanoit cut, exported as game hair. "Cascade" at 150% length suits
   Zhen; "Braid" suits `queen-2-approved.jpg`. Loose strands are ours.
3. **Clothes:** ours, modelled in Blender with folds and torn hems. Neither tool
   has robes, a sash or a scarf. Only loose ends move, on today's solver.
4. **Skin and eyes:** ours for both. Epic's exported skin is almost one flat
   colour [M].
5. **Into the game:** re-skin the mesh to our bones. Do not convert the clips.

### What the licences allow

| Part                        | May we ship it?                         |
|-----------------------------|-----------------------------------------|
| MPFB body, skins, teeth     | Yes, public domain                      |
| Humanoit's code             | Yes, MIT. Keep the notice               |
| Its body, face data, rig    | On Epic's terms, in the built game only |
| Its built-in hair cuts      | Yes, by our reading: made by MIT code   |
| Hair from a photo           | No. Noncommercial research only         |
| Ready-made faces, "Shadow   | No, unless the author agrees            |
| Blonde" hair                |                                         |
| Its fabric maps             | No                                      |

**Epic's terms** (10 December 2026), accepted by the owner for the main
characters: free until one product has earned $1 million, then 5%. Epic's credit
line, player terms and form are due before the game earns money. If no Epic-based
file ships, plan none of this.

### What a whole person may cost

| Per named person [E]    | Laptop, close | Laptop, play | Phone  |
|-------------------------|--------------:|-------------:|-------:|
| Triangles               |       120,000 |       40,000 | 25,000 |
| Memory                  |         64 MB |        62 MB |  15 MB |

A raw Epic export is 302,416 triangles and 64.5 MB, of which teeth and gums are
166,908 [M]. Never load one as it is. A long Humanoit cut is 31,312 triangles, or
3,788, 1,826 and 900 in its game sizes [M].

## 5. Work rows

"Yes" means the owner must approve.

- **F1. The terms.** Done: accepted on 22 December.
- **F2. Ren Tao's head, free base.** Three rounds done outside the game. Left:
  section 3's list, then the game's own light (L1). Done: section 6's shots.
- **F3. The same head, Epic base.** Three rounds done. Left: nothing, unless F4
  picks it.
- **F4. Choose.** Done: the owner chose the free head for Ren Tao on 22 December.
  Section 6's checks still have to pass, in F7 and L17.
- **F5. Onto our bones.** Skin weights, shapes, three sizes. Needs: F4. Beside:
  F6. Done: today's run, cut and hang play with no tearing; blink, smile and
  speech read correctly; memory is within the table.
- **F6. Zhen's face and hair.** Her face on the free base, by the same steps; her
  hair from Humanoit. Beside: all. Done: at 1 m judges prefer both to today's;
  no hair passes through the shoulder in a turn.
- **F7. Skin, eyes, stubble.** Needs: F4. Beside: F5. Done: in lamp, neon and noon
  light, judges call it a person in 8 of 10 shots.
- **F8. Ren Tao's robes.** Layers, wraps, sash, scarf, hat. Needs: F5. Done: ten
  seconds of fighting with no cloth through skin. **Yes.**

**The face sheets (L15).** Front, three-quarter and side of Ren Tao, Zhen and the
Rail King are in `docs/mockups/both-hands/cast/sheets/`, painted by Codex from the
approved pictures. `python tools/faces/agree.py` holds the three views of each
to one head: all twelve heights agree within 3% (the worst is 2.2%). Three fresh
judges matched every sheet to its approved picture out of twelve, 9 of 9, and
gave the likeness 8, 8 and 9 out of 10. They find Ren Tao's cheekbones sharper
and Zhen's lower face longer than in the approved pictures. The Rail King has
no approved close-up, so his sheet leads.

Then Zhen and the Rail King (L18, L19).

## 6. Look first: what a pass is

The head stands in the game under one warm lamp and pink neon: front,
three-quarter, side, and a ten-second turn with a blink and speech.

1. Twelve face distances within 3% of the picture. Average the two eyes.
2. Fresh judges pick him from five similar faces, 8 times in 10.
3. Judges call it a person, not a doll, 8 times in 10.
4. A whole person stays inside section 4's table.
5. The owner says yes.

## 7. Risks, worst first

1. **The free base cannot make a woman as real as Zhen.** *Test:* F6's face, now.
   If it fails after three rounds, make her on Epic's base.
2. **The face loses its life in the game.** *Test:* F2 in L1's light.
3. **Robes look like boards or pass through legs.** *Test:* F8, before Zhen's
   long skirt.
4. **Every face looks like a cousin.** *Test:* check 2 across the whole cast.

## 8. Questions for the owner

1. Epic's agreement: **accepted.**
2. Epic-based files in the public repository: **never.** Only in the built game.
3. Is the free head good enough to go on with: **yes, for Ren Tao.**
