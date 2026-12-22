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

## 3. Where the heads stand (22 December)

**Ren Tao and Zhen both stand on the free base:** MPFB's person, in the public
domain. The owner chose it for Ren Tao over Epic's (row L16d): close enough,
lighter, and no contract. Epic's stays in reserve.

See them with `pages/faces/index.html`, outside the game: `?who=ren-tao` or
`zhen`, `?light=picture`, `lantern`, `lamp`, `neon` or `noon`, `&play` for play
size. The arrow keys turn the head.

| Check                        | Ren Tao        | Zhen            |
|------------------------------|----------------|-----------------|
| Distances within 3% [M]      | 12 of 12       | 8 of 12         |
| Their average [M]            | 1.2%           | 2.0%            |
| Width of the face, average   | 0.9%           | 1.4%            |
| in the picture's pose [M]    |                |                 |
| A person, not a doll, of 10  | 9, 9, 10       | not tried       |
| The same person, of 5 judges | "almost", 3/3  | "almost", 5/5   |
| Nearer than the head before  | not tried      | 4 of 5          |
| Age, asked of the picture    | not tried      | 24 to 27        |
| alone: 26, 26, 26, 26, 27    |                |                 |
| Her hair, of 5 judges, as it | not tried      | plastic, 5/5    |
| was before the cards         |                |                 |
| Hair under the clothes in a  | not tried      | 0 points        |
| turn [M]                     |                |                 |

![Zhen: the approved picture; now by lantern, by day, from the side and behind][zhen-now]
![Ren Tao: before, the approved picture, now, half a smile][tao-now]

The judges are fresh runs of Codex with blind names in a shuffled order. Three
heads by the old head-maker (`src/hero/head.ts`) hid among Ren Tao's ten shots,
and were called dolls 9 times in 9. That was before his brows came down a little
and his crooked smile came back; nobody has judged him again since.

Distances (`tools/faces/like.py`) are averages over four lights, because the face
finder's answer moves by several percent with the light alone. They compare with
the flat face sheet; the widths are taken from the approved picture itself. Hair
hides the edge of a painted cheek, and the finder then guesses.

**What still looks wrong**

- Zhen's hair was called a "plastic helmet" (2) or "plastic wig" (3) by five of
  five judges. It has been built anew with cards (below), and new judges have yet
  to see it. Still there: small clumps on the crown's outline, and a fringe that
  ends in small points.
- Zhen: upper lip 7% too thin, nose 4% too wide; the other lengths are within 5%,
  the widths of the face within 2% [M].
- Clean skin looked like wax in hard sun. Light now goes half as far under it, and
  tone and shine change from pore to pore (`grain` in `src/faces/person.ts`).
- Ren Tao: asked alone, judges call his lids too straight and sharp, 3 of 3, and
  the painting's natural, 3 of 3. His brows stand 25% too high over the eyes.
- Ren Tao: a quieter, more even half-smile was tried and lost 5 to 0 against the
  crooked one, which stays. The open mouth is his weakest face.
- Fine strands break into dashes in a very fast turn.
- Both: scarf, collar and robe are stand-ins until F8.

| Triangles [M] | Ren Tao, close / play | Zhen, close / play |
|---------------|----------------------:|-------------------:|
| Skin          |        20,000 / 7,400 |     20,000 / 7,400 |
| Hair          |       48,800 / 11,600 |     60,900 / 7,500 |
| Teeth         |         1,600 / 1,150 |      1,600 / 1,100 |
| Eyes          |           2,480 / 900 |        2,480 / 900 |
| Hat           |        18,500 / 3,100 |                  - |

At play size that leaves too little of a person's 40,000 for clothes: hair and
hat have to lose about a third in F5. Each person is about 4.3 MB of files.

### People in the street (row L16i)

Ho, the young guard of mission 1 (19), is made the same way: 52,600 triangles close,
12,000 play, 3,100 far. He wears a helmet; bare, his shorn head is two shades of brown.
Mrs Fong (72) has 66,800, 13,500 and 3,950. Her grey braid comes
forward over her left shoulder, as in the approved picture, and slides over coat and
chest. It belongs to the head: her body needs none of its own.
Kang, the doorman (68,000, 13,800 and 3,800), wears his body's cap: his look says `cap`,
and no hair is drawn above the cap's edge, or it would come out through the cloth.
Yun, the climber (66,200, 12,600 and 3,100), has a short ponytail tied high and a teal
headband (1,152 more in every size); Fei (66,600, 12,200 and 3,000) has loose hair
pulled into a small bun.
The Rail King (68,300, 14,000 and 3,900) is bald, with a braided beard down to his
chest. No hair hides his skull, so more of his triangles go there; his neck is wide
enough for his body's own to have room inside it.
Madam Rain (67,000, 13,000 and 3,150) wears a long tail tied low. Her look names a
`grey`: many hairs of the locks marked by the baker have it, and a few of the others.
Under her wide hat the body keeps its hat: `Worn.on(body, 'madam-rain', { keep: true })`.
Foreman Wu (64,400, 13,500 and 3,800) has short grey hair combed back. Her look says
`even`: her locks share one brightness and only single hairs differ, or short hair looks
like shingles.
Seven more have no name of their own and play small parts, each face once:

| Head       | Part                  | Close  | Play   | Far   |
|------------|-----------------------|-------:|-------:|------:|
| porter     | thief, mission 2      | 66,300 | 13,400 | 3,650 |
| runner     | thief, mission 2      | 65,400 | 13,200 | 3,650 |
| fishmonger | soup woman, mission 2 | 62,600 | 13,100 | 3,050 |
| carrier    | mother, mission 3     | 60,800 | 11,500 | 3,000 |
| tea-seller | Mrs Peng, mission 3   | 44,700 | 13,500 | 6,000 |
| watchman   | big climber, 3        | 68,700 | 13,900 | 3,750 |
| cook       | older climber, 3      | 65,600 | 13,200 | 3,650 |

The four men's hair is cropped: `hair_crop` in their file shortens the locks of the short
style and combs them forward. In the far size no fine locks lie over the edge of tied hair,
so there the closed hair begins 7 mm sooner and the skull under it lies 4.5 mm deeper;
without that, a bare patch shows over the forehead.
A body keeps its own head until the first size of the finished one can be drawn.

Hair finer than a pixel is thinned in two ways, and the picture being drawn decides
which: on a desktop the frames are gathered, so each pixel is hair or none and the
frames make the half tones; a phone gathers none, and its four samples a pixel do it.
A single frame of the desktop's picture shows bright specks in the hair: let some
thirty frames go by before taking a still.

A porter (43), a tea seller (66) and a roofer (76), made the same way from
paintings of people who don't exist. A fourth, a carrier (27), is being mended:
judges call her a doll, for her hairline and waxy skin.

![Porter, tea seller, roofer; right, the head before][street-now]

Three fresh judges saw them at 3 m, by day and by lamp, with three pictures of
the old head among them. Nobody mixed two of them up.

| Seen at 3 m, 420 by 520 pixels | Called a person |
|--------------------------------|----------------:|
| Roofer                         |          6 of 6 |
| Porter                         |          5 of 6 |
| Tea seller                     |          5 of 6 |
| Carrier (not shipped)          |          0 of 6 |
| The old head                   |          0 of 9 |

Three sizes now: close, play, and far for a figure seen whole.

| Triangles [M] | Close  | Play   | Far   |
|---------------|-------:|-------:|------:|
| Porter        | 60,200 | 13,300 | 3,300 |
| Tea seller    | 44,700 | 13,500 | 6,100 |
| Roofer        | 55,600 | 12,500 | 3,200 |
| Ren Tao, with |        |        |       |
| his hat       | 97,100 | 15,300 | 4,000 |

### The steps, to repeat or go on

Every script is in `tools/faces/` and says at its top what it reads and writes.
What makes a person himself is in that person's file in `tools/faces/people/`.

1. **`body.py`**, in Blender: the free person as plain arrays, with 22 moves.
2. **`shape.py`** bends it to the face sheet, lays the lids on the painted lines,
   and takes a last small step towards the approved picture.
3. **`paint.py`** lays four large flat-lit paintings over the head (front,
   quarter, left and side, in `docs/mockups/both-hands/cast/sheets/`), then adds
   pores, shine, thin places and shade.
4. **`hair.py`** grows brows, stubble, lashes and locks, strand by strand. With
   `"cards": true` in the person's file, `cards.py` lays the long hair instead: three
   layers of cards with 30 to 60 painted hairs each (`strands.py` draws them into
   `cards.webp`), a parting, single hairs along the hairline that thicken over
   15 mm, and loose wet strands beside the ears. So far only Zhen has it.
5. **`pack.py`** cuts three sizes, hangs long hair on chains, and writes the
   person's folder in `src/faces/heads/`.

**On a body of the game:** `await Worn.on(hero, 'zhen')` (`src/faces/worn.ts`) puts a
head on what `create()` made: two sizes, changed by how large it is in the picture.
`{ close: true }` loads the size for a full face as well, `{ keep: true }` leaves the
body its own hat, and `cut()` lets the hair hang still when the picture jumps. Try it
with `?body&who=zhen&close`. Ren Tao's hat is whole on a body; `hat(false)` shows it
with the piece gone, and `slice()` gives that piece, standing where it was cut.
Below its narrowest place a worn neck goes straight down into the collar.

The page's code is in `src/faces/`: skin, eyes, hair, hat, stand-in cloth, light,
and `sway.ts`, which swings the hair and keeps it off the shoulders.
`tests/faces/neck.test.ts` looks for open edges of skin above the clothes: every
head had some, 7 to 45, until the neck was carried on under them.
`tests/faces/shoulder.test.ts` turns Zhen's head hard and looks for hair under the
cloth; with the guard off it finds about 10,000 points.

**Versions:** Blender 5.3, MPFB 2.0.18, three.js 0.187.0, meshoptimizer 1.1.1,
Python 3.12 with NumPy 2.5.5, SciPy 1.18.1, Pillow 13.0, MediaPipe 1.5.0, Codex
CLI 0.179.

**Licences:** MPFB's person, skins and teeth are CC0, and so is the pack the face
moves come from (faceunits01, by Mika Suominen). MediaPipe's face finder is
Apache 2.0, and only a tool: nothing of it ships. The paintings are ours, made
with Codex from the approved pictures. Nothing here comes from Epic's person.

## 4. The design

1. **Head and body:** the free base, shaped as above. Epic's only where the free
   one fails a named person.
2. **Hair:** ours, grown by `hair.py`. A Humanoit cut, exported as game hair, is the
   second choice; "Braid" suits `queen-2-approved.jpg`.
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
- **F2. Ren Tao's head, free base.** Built, section 3. Left: the game's own light
  (L1). Done: section 6's shots.
- **F3. The same head, Epic base.** Three rounds done. Left: nothing, unless F4
  picks it.
- **F4. Choose.** Done: the owner chose the free head for Ren Tao on 22 December.
  Section 6's checks still have to pass, in F7 and L17.
- **F5. Onto our bones.** Skin weights, shapes, three sizes. Needs: F4. Beside:
  F6. Done: today's run, cut and hang play with no tearing; blink, smile and
  speech read correctly; memory is within the table.
- **F6. Zhen's face and hair.** Built, section 3; somebody else has to pass it.
  Done: at 1 m judges prefer both to today's; no hair passes through the shoulder
  in a turn.
- **F7. Skin, eyes, stubble.** Built, section 3; somebody else has to pass it.
  Done: in lamp, neon and noon light, judges call it a person in 8 of 10 shots.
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

1. **Zhen is less like her picture than Ren Tao is like his.** *Test:* section 6's
   checks 1 to 3 for her. If she fails after three rounds, use Epic's base.
2. **The face loses its life in the game.** *Test:* F2 in L1's light.
3. **Robes look like boards or pass through legs.** *Test:* F8, before Zhen's
   long skirt.
4. **Every face looks like a cousin.** *Test:* check 2 across the whole cast.

## 8. Questions for the owner

1. Epic's agreement: **accepted.**
2. Epic-based files in the public repository: **never.** Only in the built game.
3. Is the free head good enough to go on with: **yes, for Ren Tao.**

[zhen-now]: ../../../look/after/head-zhen.jpg
[street-now]: ../../../look/after/heads-street.jpg
[tao-now]: ../../../look/after/head-ren-tao.jpg
