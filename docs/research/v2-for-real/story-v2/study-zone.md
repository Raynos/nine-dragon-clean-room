# How the story and the zone fit together

Study for the Nine Dragon story, 21 December 2026. It says what the other rooms
hold, what this zone needs for levels 1 to 20, and how to make the side work
feel like the story. It does not write the story.

**How to read it**

- Heights are metres from the start: 0 is where he arrives, +250 the top, −250
  the bottom. Older files count from the floor, so take 250 off theirs.
- **[counted]** means a number read out of a room's own data files today.
- **[judgement]** means our opinion. Argue with it.
- **[extract]** means we saw it only in a search result. Treat it as weak.
- Lines marked *Example* show a shape. They are not story decisions.

## The short version

1. **One trouble, many doors.** The company wants to drop the lower city. Every
   camp, side story, event and boss is a piece of that plan or a person hurt by
   it. Nothing in the zone is unrelated.
2. **Main story: 20 missions, about one a level.** Six and a half hours. It
   works on its own, with no camp clearing.
3. **Each of the 24 districts is one short gang film:** a boss with a style, a
   hideout, at least three camps that are his, and a side story.
4. **Camps weaken the boss.** Clear his archers' camp and there are no archers
   in the boss fight. That is why you grind.
5. **People you save on the way down turn up on the way up,** and in the crew's
   hideout. This zone goes down and then climbs back, so it is made for it.
6. **The upper half is too thin today.** The draft list has 13 districts below
   the start and 6 above. Keep every one below, and pack twice as much into each
   one above (part 3.2). The owner should confirm this.
7. **Our rooms' weak spot is side quests.** Nearly half are only "kill these,
   bring those, talk to him". We found none where a choice changes the outcome.
8. **The ending must not delete half the zone.** The player still has to be
   able to play there afterwards.

---

## 1. What the other rooms contain

### 1.1 The four rooms that go to level 20 by their brief

| What                 | Mossgate | Driftwood | Brasscap | Cratefall |
|----------------------|----------|-----------|----------|-----------|
| Main quests          | 13       | 13        | 13       | 23 (a)    |
| Side quests          | 59 (b)   | 21        | 20       | 15        |
| Kinds of foe         | 17       | 29        | 29       | 6 (c)     |
| Elites               | 11       | 5         | 14       | 9         |
| Bosses               | 5        | 5         | 8        | 4         |
| Wanted posters       | 33       | 39        | 12       | 19        |
| Kinds of event       | 4        | 7         | 8        | 3         |
| Small dungeons       | 3        | 3         | 3        | 3         |
| Camps, outdoors      | 120 (d)  | (e)       | 90       | 69        |
| Foes standing in them| 373      | about 200 | 246      | 243       |
| Named people         | 20       | 22        | 17       | 38 (f)    |
| Races and courses    | 13       | (e)       | 11       | 8         |
| Things to find       | 106      | 90        | 84       | (e)       |

### 1.2 The four smaller rooms

| What                 | Nalati | Pine Hollow | Signal Dunes | Sky Reach |
|----------------------|--------|-------------|--------------|-----------|
| Levels in the brief  | 1–15   | 1–15        | 1–15         | 1–12      |
| Main quests          | 16     | 9           | 10           | 10        |
| Side quests          | 14 (g) | 11          | 12           | 10        |
| Kinds of foe         | 26     | 19          | 13           | 12        |
| Elites               | 6      | 10          | 9            | 11        |
| Bosses               | 4      | 6           | 2            | 4         |
| Wanted posters       | 13     | 10          | 17           | 36        |
| Kinds of event       | 6      | 11          | 6            | 5         |
| Small dungeons       | 1      | 3           | 1            | 2         |
| Camps                | 70     | 66          | 113          | 83        |
| Foes standing in them| 148    | 239         | 249          | 185       |
| Named people         | 13     | 42          | 12           | 16        |
| Things to find       | 38 (h) | 27          | 80           | 63        |

**Notes.** All **[counted]** unless marked.

- (a) All quests given in town. The 15 below it are the outposts' own.
- (b) Five of them open only at level 20.
- (c) Each also has a rare, a night and a named version. Cratefall's foe kinds,
  bosses, events and courses come from its brief, and so do all dungeon counts.
- (d) 74 above ground and 46 below. The other rooms' dungeons are left out.
  Brasscap has 55 more groups, with 124 foes, inside its mines and dungeons.
- (e) Not counted the same way in that room's data, so left blank. Driftwood
  places its foes by rule, with a budget of 200.
- (f) From the brief: residents with something to say.
- (g) Thirteen old ones plus one new. Its remake folds several into everyday
  jobs, races and finds. Its data now runs to level 20.
- (h) From its plan, not its data.

**A room in one line:** about 13 main quests, 10 to 20 side quests (Mossgate has
59), 70 to 120 camps, about 240 foes standing in the world, one to three small
dungeons.

### 1.3 How long they take

- **Cratefall** has the only written time plan. A first run to level 20 is set
  at about 6 hours 27 and about 1,550 kills. Bands grow from 15 minutes for
  levels 1 to 3 to an hour and a half for 16 to 18 ([plan][crate-plan]).
- **Mossgate** was played start to finish by touch in 4 hours 36, with some help
  from the tester along the way ([notes][moss-round]). Its rule: the main quest
  pays half of the levels, and the foes in its path pay the other half. Side
  work only puts you ahead.
- **Nalati's** first main line took a test bot 31 minutes. Reviewers called that
  short for the range ([review][nal-r1]).

### 1.4 What went wrong, so we do not repeat it

| What reviewers found                                   | Where         |
|--------------------------------------------------------|---------------|
| Story step waits on a lucky drop: 2 of 5 in 15 minutes | Sky Reach     |
| One wick from six kills, and the story stops           | Mossgate      |
| Taking a side quest hides the main goal                | Mossgate, Sky |
| Side quests: a new story on the same fetch or kill     | Nalati        |
| First poster counts the same wolves as the story       | Nalati        |
| Errands need more consequence                          | Nalati        |
| A man talks about his bad leg before you find him      | Pine Hollow   |
| Early story sends you back over the same town          | Signal Dunes  |
| Elites are just ordinary foes with more health         | Cratefall     |
| Twelve of 21 quests are kill counts                    | Cratefall     |

Sources: [Sky Reach][sky-r1], [Mossgate][moss-r2], [Nalati 1][nal-r1],
[Nalati 2][nal-r2], [Pine Hollow][pine-r2], [Signal Dunes][sig-r2] and
[Cratefall's own plan][crate-plan], which then fixed much of its list.

**We checked the side quests ourselves [counted].** Of 146 in seven rooms, 67
ask only for kills, pick-ups and talk. We searched their data for choices and
found none that changes the outcome. Brasscap lets you choose a reward. Signal
Dunes lets you choose a line.

**This is the gap to fill [judgement].** A side story with a real choice, and a
street that looks different afterwards, would beat all eight rooms.

---

## 2. What the best-loved zones do

| Zone or game                   | The trick                                |
|--------------------------------|------------------------------------------|
| Westfall, WoW                  | Every bandit works for one man           |
| Suramar, WoW                   | A rebel hideout that fills with people   |
| Drustvar, WoW                  | One question, 10 chapters, one house     |
| Grizzly Hills to Zul'Drak, WoW | You help the villain, then regret it     |
| Duskwood, WoW                  | A favour for a hermit builds a monster   |
| Redridge, WoW                  | You put a broken squad back together     |
| Elwynn, WoW                    | One nasty named foe everybody remembers  |
| Guild Wars 2                   | A front line that moves as you win       |
| Final Fantasy XIV              | Each zone's story ends in its dungeon    |
| Elder Scrolls Online           | A zone above, a zone below, one kit each |
| Lord of the Rings Online       | Moria: what goes wrong in a deep place   |
| Star Wars: The Old Republic    | Your story and the planet's, side by side|

### 2.1 What each one teaches

- **Westfall.** The Defias are [stonemasons who were never paid][wfall]. Their
  boss sits in a mine under the zone. You meet his men in the fields first, then
  go down and get him. The main line has [21 steps and about 14 side
  quests][wfall-story].
- **Suramar.** The closest match we have: a huge city under a bad ruler, and a
  rebel hideout outside it. The hideout starts as a ruin and is
  ["gradually filling"][shal] with people. The wiki lists each arrival next to
  the quest that earned it, and new portals as well. One columnist calls it the
  [best zone WoW has had][suramar-mein]. Another writer [praises the
  story][suramar] and says the weekly waiting annoyed people.
- **Drustvar.** [Ten story chapters][drust-ch] sit beside [33 named
  encounters][drust-rare]. The rares are a second game on the same ground.
- **Drakuru.** You [free him, fetch for him, and he turns out to serve the
  enemy][drakuru]. One zone later you work beside him in disguise and bring him
  down. A villain you have worked with is worth ten you have read about.
- **Stitches.** You run errands for a hermit. In the old version, the thing you
  helped build then [walked down the real road to town][stitches], through the
  guards, in front of everybody. A side job became an event.
- **Hogger.** An [elite at level 11][hogger], placed where new players do not
  yet know what "elite" means. He killed many of them and became a legend.
- **Redridge.** The [middle chapter][redridge] is getting the squad back, name
  by name. The last is what that squad does together.
- **Guild Wars 2.** Soldiers march. Ignore them and they [make camp, attack the
  village and take it][tth]. Its writers also put the villain's voice on
  [announcements across the whole map][gw2-open], and gave event guides a
  personal stake. A later map is one long push to [move the front line
  back][drizzle].
- **Final Fantasy XIV.** The [story corpus](../../story/mmo-and-others.md)
  covers Shadowbringers: each zone's story ends in its dungeon, and the sky
  changes. The game also has a rebuilt village where [donations bring back
  people and shops][doma] **[extract]**. One player enjoyed the rebuilding but
  thought [the reason made little sense][doma-blog] **[extract]**. The grind
  needs a reason too.
- **Elder Scrolls Online.** Greymoor is a surface zone and an underground one.
  The makers put [four world bosses above and two below][eso-grey], and let you
  start wherever you want. Its boss designers say it [starts with the
  story][eso-boss] a place is telling.
- **Moria.** A deep vertical zone, looked back on by a fan. Maps failed: you
  were ["two levels under"][moria] the goal. The walls closed in. People tired
  of it and rushed through. Our lower half runs that risk for 12 levels.
- **The Shire.** Rated [best zone in its region][lotro] by one long-time writer,
  partly for its variety of quests without fighting.
- **Star Wars: The Old Republic.** Each planet runs [your class story and the
  planet's own story][swtor] together **[extract]**. The planet's is complete in
  itself.
- **Kaplan of WoW, on his own mistakes.** Do not light up a hub with a dozen
  quests at once. Do not run one kind of quest four times in a row. Say plainly
  what to do. Collecting works when it [changes the story][kaplan].

### 2.2 The pattern under all of them **[judgement]**

1. You meet the trouble in the street before anyone explains it.
2. The small foes belong to the big one.
3. The last fight is in his house.
4. Somebody you helped is standing somewhere new.

---

## 3. What this zone must have

### 3.1 The shape

| Levels | Where he is        | What it is for                          |
|--------|--------------------|-----------------------------------------|
| 1–3    | 0 m, arriving      | Meet the city. Lose to her. Get a crew  |
| 4–6    | 0 to −70           | See people pushed out. Ends in the drop |
| 7–9    | −70 to −140        | Land in the wreck. Fight back to a lift |
| 10–12  | −140 to −250       | The bottom. Learn what holds it all up  |
| 13–15  | −250 to above 0    | The climb. Come home through the start  |
| 16–18  | +50 to +190        | The rich half, who were told lies       |
| 19–20  | +190 to +250       | The company's towers, the duel, a choice|

**The home square is the hinge.** He crosses it at level 1 as nobody, and about
level 15 as the man who came back up. Same place, same people. Make that walk
one of the best moments in the game.

**The drop splits the game in two.** Before it, the company is a rumour and some
evictions. After it, a whole block is missing and everyone can see the gap. All
camps, chat and events have a "before" and an "after".

### 3.2 A problem to fix first: the top is thin

The draft list of 24 ([DISTRICTS.md][districts]) splits like this **[counted]**.
A district that crosses 0 m counts as "at the start".

| Where                     | Districts |
|---------------------------|-----------|
| Below the start           | 13        |
| At the start height       | 5         |
| Above the start           | 6         |

Three standing rules pull against each other:

- There are 24 districts ([decisions][decisions]).
- Content above and below is equal, give or take 20%
  ([standing decisions][standing]).
- Nothing below is cut or merged to get there. Grow the weak side instead (same
  file). A planner once merged districts below, and that was undone.

An older plan met the last two with [31 districts][register]: 3 at the start,
14 below and 14 above. The newer decision says 24, so something has to give.

| Way out                                 | Cost                         |
|-----------------------------------------|------------------------------|
| A. Keep all 24. Each one above holds    | Fewer bosses above: 6, not 13|
| about twice the content                 |                              |
| B. Go back to 31                        | Seven more districts to build|
| C. Keep 24, but merge some below        | Breaks the third rule        |

**We suggest A [judgement],** and the table below uses it. The upper districts
become big, rich places with room for two side stories each. Extra elites up
there make up for some of the missing bosses. This is the owner's call.

Time helps as well. High levels last longer, so levels 16 to 20 fill about a
third of the main story.

**Give the top to low levels early.** All the low-level ground is at the start
or below, so a player who walks up at level 5 meets level 16 guards. Let him
visit safely three times before the climb. The older plan already has short
looks at levels 3, 7 and 10. *Example: a rooftop race; a break-in at a company
party; a lift ride with a guard he has fooled.*

**Do not let the bottom become Moria.** Between levels 7 and 12:

- each district has its own strong colour of light, and one landmark you can
  steer by from anywhere in it;
- the map says "above you" or "below you", never only a distance;
- one mission in each band breaks out to open air or a long view.

### 3.3 The content table

This uses way A.

| What                | 1–3 | 4–6 | 7–9 | 10–12 | 13–15 | 16–18 | 19–20 | All |
|---------------------|-----|-----|-----|-------|-------|-------|-------|-----|
| Districts           | 4   | 3   | 3   | 4     | 4     | 4     | 2     | 24  |
| District bosses     | 4   | 3   | 3   | 4     | 4     | 4     | 2     | 24  |
| Main missions       | 3   | 3   | 3   | 3     | 3     | 3     | 2     | 20  |
| Side stories        | 4   | 3   | 3   | 4     | 4     | 8     | 4     | 30  |
| Short jobs          | 8   | 6   | 6   | 8     | 8     | 16    | 8     | 60  |
| Camps               | 10  | 9   | 9   | 12    | 12    | 20    | 12    | 84  |
| Elites              | 2   | 2   | 2   | 2     | 2     | 4     | 4     | 18  |
| Named rares         | 2   | 2   | 2   | 2     | 2     | 2     | 2     | 14  |
| Big street events   | 1   | 1   | 1   | 1     | 1     | 1     | 1     | 7   |
| Sword masters       | 1   | 1   | 1   | 1     | 1     | 1     | 1     | 7   |
| Small dungeons      | –   | –   | –   | 1     | 1     | –     | 1     | 3   |
| City fun            | 2   | 1   | 1   | 1     | –     | 2     | 1     | 8   |
| Things to find      | 16  | 12  | 12  | 16    | 16    | 32    | 16    | 120 |

**The two sides, checked.** Levels 13 to 15 hold three districts below the start
and one across it.

| What           | Below | At the start | Above |
|----------------|-------|--------------|-------|
| Districts      | 13    | 5            | 6     |
| Side stories   | 13    | 5            | 12    |
| Short jobs     | 26    | 10           | 24    |
| Camps          | 39    | 13           | 32    |
| Things to find | 52    | 20           | 48    |

- **Camps** hold three to five foes, so about 340 stand in the city. That is
  inside the range of the other rooms. The home square has one camp, at its
  edge.
- **Dungeon bosses count as district bosses.** The old fort ends level 12. The
  hanging restaurant ends level 15. The Spire ends level 20 with her.
- **Elites:** one in each band guards the way into the next. The rest walk
  about.
- **Events:** the brief's own four fit the plan well. The company causes the
  blackout, the jammed lift and the fire. The typhoon is only weather.
- **Foe kinds:** about 27, each with a rare version, as the brief asks. That is
  three ordinary kinds in each of nine gangs. Seven gangs belong to a band. Two
  turn up everywhere.
- **Sword masters** each teach one move. The city hides them, and the climb to
  them is the test.
- **City fun** is eating, gambling, racing, the arena and his own flat.
- **This is a lot of named fights:** 42 bosses and elites, against 22 in
  Brasscap, the most of any room. The 14 rares come on top. If time runs short,
  cut elites first, then rares. Never cut bosses.

### 3.4 Time, for a first run **[judgement]**

| Levels | Main missions | Each   | Main story | Where              |
|--------|---------------|--------|------------|--------------------|
| 1–3    | 3             | 12 min | 36 min     | At the start       |
| 4–6    | 3             | 16 min | 48 min     | Below              |
| 7–9    | 3             | 20 min | 60 min     | Below              |
| 10–12  | 3             | 20 min | 60 min     | Below              |
| 13–15  | 3             | 22 min | 66 min     | Half and half      |
| 16–18  | 3             | 22 min | 66 min     | Above              |
| 19–20  | 2             | 30 min | 60 min     | Above              |
| All    | 20            |        | 6 h 36     |                    |

That puts about 51% of the main story below, 40% above and 9% at the start.

Add 30 side stories of about 12 minutes and 60 jobs of about 4. That makes
roughly 16 to 17 hours to see all of it once, before camps and rares.

**Levels.** Copy Mossgate's tested rule: the mission pays half the level, and
the foes inside it pay the rest. That needs about 35 foes a mission, or 700 for
the game. Nobody ever has to clear a camp to go on. Side work puts you ahead, so
foes in main missions rise to your level.

### 3.5 At level 20, after the end

- All 24 bosses again, harder, from one board.
- The three dungeons again, harder, with one new rule each.
- An arena with waves.
- Two huge hunts: one at the very bottom, one in the open sky.
- No daily chores. Nothing runs out by the clock.

### 3.6 What everybody is talking about

Shop talk, gang shouts and event lines all change with this. It is the cheapest
way to make 24 districts feel like one story.

| When          | Below                          | Above                       |
|---------------|--------------------------------|-----------------------------|
| Levels 1–6    | "They're paying us to leave."  | "Such lovely new views."    |
| After the drop| "They dropped a whole block."  | "An accident, they say."    |
| Levels 10–12  | "We're next. Who's fighting?"  | "It's empty down there."    |
| Levels 13–15  | "He's going up. Follow him."   | "Who are all these people?" |
| Levels 16–18  | "Hold the stairs for him."     | "They lied to us."          |
| Levels 19–20  | "Listen for the swords."       | "Which side are you on?"    |

---

## 4. What each kind of content is for

| Kind          | Its job in the story               | What changes after     |
|---------------|------------------------------------|------------------------|
| Main mission  | Moves the plot, with a set piece   | The city, for good     |
| District boss | Runs this place, for the company   | His people leave, join |
|               | or against it                      | you or change sides    |
| Camp          | Does the boss's dirty work         | His fight gets easier  |
| Side story    | One person the plan has hurt       | A face, sign or street |
| Short job     | One quick, fun action              | One spoken line        |
| Elite         | The boss's best, guarding a way    | The way stays open     |
| Rare          | A legend people warn you about     | You wear its thing     |
| Event         | The plan happening in front of you | Won, lost or ignored,  |
|               |                                    | the street shows it    |
| Dungeon       | The boss's house, end of a chapter | A way up opens         |
| Master        | Knew his master, and her too       | A new move             |
| Find          | A reward for looking up            | Shown in the hideout   |

**Who the foes are, in plain words [judgement].** Give each gang one reason that
takes one breath:

- *Paid:* they empty homes for company money.
- *Bought out:* they sold their own street.
- *Cut off:* the company stopped the lifts, and they got mean.
- *Machines:* the company left them running.
- *Guards:* they wear the badge.
- *Fighting back:* they hate the company too, and they are wrong about you.

The last kind is the most useful. A boss who loses to him can join him.

**Talk and cutscenes.** Talk in all of these is text the player taps through
([limits][talk]). A cutscene is for something you want to watch twice: the
block coming down, a boss's entrance, the first look at a new part of the city.
Side stories, camps and jobs do not get one.

---

## 5. Ten rules

### 1. One trouble, many doors

- **Why.** In Westfall every bandit is the plot.
- **Do it.** Before a camp, job or event is approved, finish this sentence:
  "They are here because the company…"
- **Test.** Ask a player why those men were there. They can say.

### 2. Camps weaken the boss

- **Why.** The best reason to clear a camp is a fight you can feel later.
- **Do it.** Every camp in a district belongs to its boss. Three of them each
  take something out of his fight: his archers, his alarm, his locked door. Say
  so on the map. Fighting him at full strength is allowed, and pays better.
- **Test.** Two players describe the same boss fight differently, and both know
  why.

### 3. Kills on the way, camps off the way

- **Why.** Sky Reach and Mossgate both stalled the story on kills.
- **Do it.** No main mission ever says "defeat 10". The foes are between him and
  the thing he wants. Counts live on posters, and they start by themselves.
- **Test.** Play the main story and ignore every number. It never stops you.

### 4. A side story has a person, a set piece, a choice and an after

- **Why.** We found no side quest in seven of our rooms where a choice changes
  the outcome.
- **Do it.** Three steps at most. One thing you would tell a friend. One choice
  with two good reasons. One change you can photograph.
- **Test.** Retell it in one sentence. If the sentence is "he wanted some
  things", cut it.

### 5. Nothing the story needs is ever luck

- **Why.** Both Sky Reach reviews were stuck at two of five drops when their 15
  minutes ran out.
- **Do it.** Story items drop every time. A rare or a street event is never
  required. It is always a bonus.
- **Test.** Run the main story with all lucky drops switched off.

### 6. The hideout fills up

- **Why.** Suramar's hideout is a ruin that becomes a rebel base, one earned
  person at a time.
- **Do it.** Every side story can send somebody or something there: a cook, a
  fighter, a neon sign, a stolen drone. Beaten bosses can turn up too, still
  sulking. By level 18 it is loud.
- **Test.** Screenshots at levels 3, 10 and 18 look like three different places.
  Every new face is there because of you.

### 7. Who you save below, you meet above

- **Why.** He crosses the city twice. The player has time to miss people.
- **Do it.** Give every side story below a second scene above. It can be ten
  seconds long. *Example: the fighter you freed at −120 is holding a stair at
  +90, and opens it when he sees the red scarf.*
- **Test.** On the climb, somebody he helped appears in every district.

### 8. Events have three states, and doing nothing counts

- **Why.** Guild Wars 2: soldiers march, then camp, then take the village.
- **Do it.** Each band has one big event with a warning, a fight and an after.
  Win, and the street shows it. Lose or ignore it, and the street shows that
  too, until it is put right. Never lock the story behind it.
- **Test.** Stand still and watch. Something happens, and you can tell what.

### 9. A rare has a name, a warning, one trick and a prize you wear

- **Why.** Hogger is remembered. "Elite wolf" is not. Cratefall found its elites
  were only bigger numbers.
- **Do it.** People talk about it first. You hear or see a sign of it. It does
  one thing nothing else does. You take its hat, blade or mask.
- **Test.** A player tells you its name without looking.

### 10. She is in the grind too

- **Why.** Guild Wars 2 put the villain's voice across the whole map. A villain
  nobody has met is one of the classic failures in our story corpus.
- **Do it.** Her signs are everywhere he fights: a camp she has already cut
  through, a boss with her scar, her voice on the speakers, a man who says "you
  fight like her". She crosses his path at least once in every band. She also
  does one decent thing on screen, because she believes she is saving lives.
- **Test.** A player who only did side work can still say who she is, and that
  they want the rematch.

### Six small rules that save a zone

- Taking a side quest never hides the main goal.
- Three open quests in one street at most. The next appears when one ends.
- Never two jobs in a row with the same action.
- People only talk about what has happened in this player's game.
- A poster never counts the same foes as the mission beside it.
- One quest in four has no fighting: a race, a climb, a theft, a bluff.

---

## 6. One district, done properly

*Example only, to show the pattern. The writers will do their own.*

**A stair street, levels 3 to 4.** The boss is a spear fighter. She holds the
top landing and nobody gets past without paying. The company pays her to empty
the homes on both sides.

| Piece       | What it is                                               |
|-------------|----------------------------------------------------------|
| First sight | A man flies down the stairs. She is standing at the top  |
| Camp 1      | Archers on the awnings. Clear it: no arrows in her fight |
| Camp 2      | A lock-up. Clear it: the prisoners storm her landing     |
| Camp 3      | The toll gate. Clear it: her back door is open           |
| Side story  | An old boxer wants to fight her first                    |
| The choice  | Let him go up, or go up in his place                     |
| Afterwards  | He limps and runs a gym, or he sulks and owes you one    |
| Elite       | Her brother, who throws things. Mostly furniture         |
| Rare        | A masked runner who races you down for your purse        |
| Event       | The company's crane comes for a house. Stop it, or watch |
| The fight   | Ninety metres of wet stairs, falling, fighting, falling  |
| Later, +90  | She is holding another stair. This time it is for you    |

**Why it works.** One boss. One place. Everything in it is hers. You can tell it
in a sentence: "She owned the stairs, so I threw her down them."

---

## 7. Things that clash, for the planner

1. **The zone brief is out of date.** `ZONE-DESCRIPTION.md` still opens with the
   old story and its people. It also asks for every conversation to be voiced
   and every big scene directed. Talk is now text first, and a voice is
   optional.
2. **Two falls.** `DISTRICTS.md` drops the player from an opera stage at level
   7. The agreed drop is the tower block at level 6. Keep only the block, and
   let it land him where the old fall did, on level 7 to 9 ground.
3. **24 districts, or equal halves?** Part 3.2 needs an answer before the bosses
   are written. The city is being redrawn, so now is the cheap moment.
4. **The ending.** The final choice must not remove either half of the city, or
   level 20 loses its ground. Let it change who rules, who lives where, and the
   lights.
5. **Other players, later.** WoW shows each player their own version of a
   changed place, and players at different steps [cannot see each
   other][phasing]. So keep lasting changes to people, signs and light where
   possible. Let the missing block be the one big change.
6. **The hideout needs a home.** Put it near the start height, so both halves
   can reach it. After the drop he is cut off from it until he wins back a lift.
   That makes the first return feel earned.

---

## Sources

**How the counts were made.** Small scripts loaded each room's own data files on
21 December 2026 and counted the entries. Nobody played the rooms for this
study. Counts from a brief or a plan are marked in the notes.

- Mossgate: `src/data/roster.ts`, `src/sim/quests/content/`,
  `src/game/data/population.ts` and `underpop.ts`
- Driftwood: `src/data/roster.ts`, `src/sim/quests/content/`
- Brasscap: `src/game/data/`
- Cratefall: `src/data/` in the `showcase-zone-clean-room` repo
- Nalati, Pine Hollow, Sky Reach: `src/game/data/`
- Signal Dunes: `src/quests/content/`, `src/enemies/spawnTable.ts`

Local links below work only with the other rooms checked out beside this one.

**Web pages** were read through a tool that returns parts of a page. The older
corpus in `docs/research/story/` has more on Shadowbringers, the Baron and
others.

**Not opened today.** The Guild Wars 2 wiki, the Elder Scrolls wiki, Massively
OP, Icy Veins and the Final Fantasy XIV fan wiki refused. The points marked
[extract] rest on search results only.

**Gaps.** We found no developer who explains how many side quests or camps a
zone needs. The numbers in part 3 come from our own rooms and from judgement.

[crate-plan]: ../../../../../showcase-zone-clean-room/docs/AAA-PLAN.md
[moss-round]: ../../../../../mossgate-clean-room/docs/ROUND-1.md
[moss-r2]: ../../../../../mossgate-clean-room/docs/REVIEW-R2.md
[nal-r1]: ../../../../../nalati-clean-room/docs/REVIEW-R1.md
[nal-r2]: ../../../../../nalati-clean-room/docs/REVIEW-R2.md
[sky-r1]: ../../../../../sky-reach-clean-room/docs/REVIEW-R1.md
[pine-r2]: ../../../../../pine-hollow-clean-room/docs/REVIEW-R2.md
[sig-r2]: ../../../../../signal-dunes-clean-room/docs/REVIEW-R2.md
[districts]: ../../../v2/DISTRICTS.md
[decisions]: ../DECISIONS.md
[talk]: study-text-talk.md
[standing]: ../player-and-looks.md
[register]: ../../../../project/archive/v2/MASTER-PLAN.md
[wfall]: https://warcraft.wiki.gg/wiki/Westfall
[wfall-story]: https://warcraft.wiki.gg/wiki/Westfall_storyline
[shal]: https://warcraft.wiki.gg/wiki/Shal'Aran
[suramar]: https://gamedeveloper.com/design/opinion-something-s-quite-right-here-in-praise-of-i-wow-i-s-suramar
[suramar-mein]: https://mein-mmo.de/en/wow-legion-suramar-beste-zone,99646/
[drust-ch]: https://warcraft.wiki.gg/wiki/Drust_Do_It
[drust-rare]: https://warcraft.wiki.gg/wiki/Adventurer_of_Drustvar
[drakuru]: https://warcraft.wiki.gg/wiki/Overlord_Drakuru
[stitches]: https://warcraft.wiki.gg/wiki/Stitches
[hogger]: https://warcraft.wiki.gg/wiki/Hogger
[redridge]: https://warcraft.wiki.gg/wiki/Redridge_Mountains_storyline
[tth]: https://www.tentonhammer.com/articles/dynamic-events-in-guild-wars-2-living-in-a-living-world
[gw2-open]: https://guildwars2.com/en/news/storytelling-in-guild-wars-2s-open-world
[drizzle]: https://www.guildwars2.com/en/the-game/releases/may-26-2020/
[doma]: https://consolegameswiki.com/wiki/Doman_Reconstruction
[doma-blog]: https://aywren.com/2018/10/24/ffxiv-doman-enclave-reconstruction-complete
[eso-grey]: https://www.player2.net.au/2020/05/touring-western-skyrim-with-the-eso-team/
[eso-boss]: http://www.gamebanshee.com/xq89q
[moria]: https://www.engadget.com/2011/04/08/the-road-to-mordor-re-evaluating-moria/
[lotro]: https://www.engadget.com/2011-02-25-the-road-to-mordor-rating-eriador.html
[swtor]: https://vulkk.com/2024/01/11/swtor-story-progression-guide/
[kaplan]: https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes
[phasing]: https://warcraft.wiki.gg/wiki/Phasing
