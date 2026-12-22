# Faces and main characters

[M] measured, [R] read in code or documents, [E] estimated, [G] a guess. Rows
F1 to F8 replace L16 in [look.md](look.md) and feed L17 to L19.

## 1. What the player gets

Ren Tao, Zhen and the bosses look like people, not dolls: real skin and eyes,
long hair that swings, and worn robes, sash and scarf that move with the fight.

## 2. What exists today

**Keep:** the skeleton (`src/hero/skeleton.ts`, 58 bones for a full-fingered
hero), the clips, and the cloth solver, which already moves a skirt and a scarf
(`src/hero/garments.ts`).

**Goes, for named people:** `src/hero/head.ts` and `facetex.ts`, a head from 15
sliders with a painted face, and the solid hair.

## 3. The design

### What Humanoit is

A browser editor for realistic people, public for one week when checked. **The
code is free. The person inside it belongs to Epic: it is a MetaHuman.**

| Part                  | May we ship it?                              |
|-----------------------|----------------------------------------------|
| Code                  | Yes, MIT. Keep the notice                    |
| Base body, face data, | Only on Epic's terms, below                  |
| rig, exported GLB     |                                              |
| Built-in hair cuts    | Yes, by our reading: made by the MIT code,   |
|                       | exported with no terms attached [M]          |
| Hair from a photo     | No. Noncommercial research only              |
| Ready-made faces, the | No, unless its author agrees. Outside the    |
| "Shadow Blonde" hair  | MIT grant                                    |
| Skin maps             | "Soft Porcelain" only, MIT                   |
| Clothes               | Shapes made by code, yes. Fabric maps, no    |
| Animation             | Not needed. We keep ours                     |

`LICENSES.md` says the MIT grant "excludes models, data, artwork and media", and
puts "character models, rig data, textures" under "Publisher terms".

**Epic's terms** (10 December 2026, read from the copy inside Humanoit; Epic's
own site refused our reader):

- Free until one product has earned $1 million, then 5% of what follows. No paid
  seats under $10 million a year.
- Older reports say other engines owe no royalty. The new text does not. Plan as
  if it applies.
- The game needs Epic's credit line, player terms with Epic's disclaimer, and a
  form sent to Epic before it earns money.
- Model files in a public repository need Epic's agreement beside them and can
  never be put under an open licence.

This is a contract, and its text counts use as acceptance. The editor loads
Epic's person even to make hair. So the owner decides, before more work.

### How good it is

One agent's eye:

| Test                   | Humanoit             | MPFB, public domain   |
|------------------------|----------------------|-----------------------|
| Woman's face           | A believable person  | A doll                |
| Man's face             | Believable, but      | A doll                |
|                        | European; no stubble |                       |
| Long black hair        | Very near Zhen's     | A smooth shell        |
| Robes, sash, scarf     | None. 30-odd modern  | None                  |
|                        | Western pieces       |                       |

The woman was a ready-made face we may not ship; the man, a few sliders. MPFB
had one quick pass. **Neither makes our clothes.**

### The recommended way

1. **Head and body:** Humanoit's neutral person, shaped to the approved picture.
   Never a ready-made face.
2. **Hair:** a Humanoit cut, exported as game hair. "Cascade" at 150% length
   suits Zhen; "Braid" suits `queen-2-approved.jpg`. Loose strands, stubble and
   beards are ours, as painted strips.
3. **Clothes:** ours, modelled in Blender with folds and torn hems. Only loose
   ends move: skirt layers, sash tail, scarf, on today's solver.
4. **Skin and eyes:** ours. Humanoit's best shading is written for another
   renderer and does not come with the export [R].
5. **Into the game:** re-skin the mesh to our bones. Do not convert the clips.

**Skeleton.** Humanoit's game export has 52 bones and 51 face shapes [R]. 51
bones match ours. We also have a jaw, eyes, lids and forearm twists; it has one
more spine bone. Its jaw and blinks are shapes, so the face code needs a table
from 51 shapes to our 20.

**Driving it.** An agent can work the hosted page through a browser [M]. Its
assistant link needs a helper program; a local copy needs private files.

### The fallback

If the owner says no: the same steps on MPFB, whose base mesh, shapes and skins
are public domain. It has Asian skins at three ages, a 52-bone rig and face
shapes. Hair becomes our own strips, made in Blender. Expect about 45% close up,
against 65% for the recommended way [G].

Others, on paper only:

| Source                | Licence    | Why not first                      |
|-----------------------|------------|------------------------------------|
| Meta's MHR body       | Apache 2.0 | 72 face shapes, but no skin        |
|                       |            | pictures or hair mentioned         |
| Microsoft Rocketbox   | MIT        | 115 people, low detail, last       |
|                       |            | changed in 2022                    |
| Epic's own MetaHuman  | Epic's     | Same terms, needs Unreal. The spare|
| Creator               |            | if Humanoit disappears             |

### What one costs

| Piece                         | Triangles                            |
|-------------------------------|-------------------------------------:|
| Humanoit head and body        |                          108,820 [M] |
| Its two simplest garments     |                    about 155,000 [M] |
| Long hair, full strips        |                           31,312 [M] |
| Long hair, near / mid / crowd |              3,788 / 1,826 / 900 [M] |
| Whole MPFB person, dressed    |                     about 37,000 [M] |

So cut everything down:

| Per named person [E]    | Laptop, close | Laptop, play | Phone  |
|-------------------------|--------------:|-------------:|-------:|
| Triangles               |       120,000 |       40,000 | 25,000 |
| Pictures, 8, compressed |         45 MB |        45 MB |  11 MB |
| Face shapes             |         15 MB |        15 MB |   3 MB |
| Mesh                    |          4 MB |         2 MB |   1 MB |
| **Memory**              |     **64 MB** |    **62 MB** |**15 MB**|

That just fits the look chapter's 130 MB and 35 MB for two. **All 51 face shapes
would take 39 MB instead of 15,** so keep 20.

## 4. Work rows

"Yes" means the owner must approve.

- **F1. The terms.** The owner reads Epic's agreement and answers question 1.
  Beside: F2. Done: the answer and every licence are written down. **Yes.**
- **F2. Ren Tao's head, public-domain base.** Needs: L1's light. Beside: F1, F3.
  Done: the shots in section 5.
- **F3. The same head, Epic base.** Needs: F1 yes. Beside: F2. Done: the same
  shots.
- **F4. Choose.** Needs: F2, and F3 if allowed. Done: section 5's pass. **Yes.**
- **F5. Onto our bones.** Skin weights, shape table, three sizes. Needs: F4.
  Beside: F6. Done: today's run, cut and hang play with no tearing; blink, smile
  and speech read correctly; memory is within the table.
- **F6. Zhen's hair.** Humanoit's if F1 is yes, else our strips. Needs: F1.
  Beside: all. Done: at 1 m judges prefer it to today's; none passes through the
  shoulder in a turn.
- **F7. Skin, eyes, stubble.** Needs: F4. Beside: F5. Done: in lamp, neon and
  noon light, judges call it a person in 8 of 10 shots.
- **F8. Ren Tao's robes.** Layers, wraps, sash, scarf, hat. Needs: F5. Done: ten
  seconds of fighting with no cloth through skin. **Yes.**

Then Zhen and the Rail King (L18, L19).

## 5. Look first: the first small test

**Ren Tao's bare head, made twice (F2, F3).** He is the harder case: a man, with
stubble, weak in both tools. No hat, hair or clothes. If F1 is
unanswered, F2 goes alone.

Both stand in the game under one warm lamp and pink neon, shot from the front,
three-quarter and side, plus a ten-second turn with a blink and speech.

**A pass:**

1. Twelve face distances within 3% of the approved picture, front view.
2. Fresh judges pick him from five similar faces, 8 times in 10.
3. Judges call it a person, not a doll, 8 times in 10.
4. Under 40,000 triangles in play and inside the memory table.
5. The owner says yes.

If one passes, use it. If both do, use the public-domain one. If neither does
after three rounds, stop and show the owner.

## 6. Risks, worst first

1. **The face loses its life in our renderer.** *Test:* F3 is judged in the
   game, never in the editor.
2. **The terms are wrong for this game.** *Test:* F1, before any Epic file is
   used.
3. **Humanoit changes or vanishes.** *Test:* rebuild F3 from our saved files.
4. **Robes look like boards or pass through legs.** *Test:* F8, before Zhen's
   long skirt.
5. **Every face looks like a cousin.** *Test:* check 2 across the whole cast.

## 7. Questions for the owner

1. **Will you accept Epic's agreement for the main characters?** Recommended:
   yes, once you have read it. No agent may accept it for you.
2. **May Epic-based model files sit in the public repository beside Epic's
   agreement?** Recommended: no. Ship them only with the built game.
