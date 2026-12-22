# Talk the player taps through

How conversations should work and read. Cutscenes are not covered here.

## 1. The short answer

- **One tap, one line.** The whole line appears at once. Nothing types itself
  out, and nothing waits for a voice.
- **A line is 6 to 12 words, never more than 16.** Two rows on a laptop, three
  on an upright phone.
- **A main talk is 6 to 8 lines, never more than 10.** That takes 15 to 25
  seconds to read. A side story opens in 4 to 6.
- **One press leaves any talk.** The player gets the goal and one line saying
  what they missed. No "are you sure?".
- **Nobody stops for chat.** On the move, lines show by themselves, four at
  most, and nothing in them is needed to play.
- **The hero says little, but every line does something.** He wants, warns or
  jokes. If he only agrees, cut him.

## 2. The exact limits

### One line

| Limit                          | Aim     | Never more than    |
|--------------------------------|---------|--------------------|
| Words in a line                | 6 to 12 | 16                 |
| Characters, spaces included    | 35 to 65| 90                 |
| Average words, whole talk      | 6 to 8  | 10                 |
| Rows on screen: laptop         | 1 to 2  | 2                  |
| Rows on screen: phone, upright | 2       | 3                  |
| Facts in a line                | 1       | 1                  |
| Lines in a row by one person   | 1 to 2  | 3                  |
| New names in a talk            | 0 to 1  | 1                  |

### One talk

Each line is one tap, so the line cap is also the tap cap.

| Kind of talk                | Aim      | Cap  | Word cap | Choice   |
|-----------------------------|----------|------|----------|----------|
| Main quest                  | 6 to 8   | 10   | 100      | 0 or 1   |
| Big turn (5 in the game)    | 10 to 12 | 14   | 140      | 1        |
| Side story, opening         | 4 to 6   | 8    | 80       | 0 or 1   |
| Side story, ending          | 2 to 4   | 5    | 50       | 0 or 1   |
| Crew at the hideout         | 4 to 6   | 8    | 80       | 0 or 1   |
| Boss, before the first fight| 2 to 3   | 4    | 40       | none     |
| Boss, every try after that  | 1 shout  | 0 taps | 8      | none     |
| Shop, guard, trainer        | 1        | 2    | 20       | the shop |
| On foot, on the move        | 2 to 4   | 4    | 40       | none     |
| On a long ride              | 4 to 6   | 8    | 80       | none     |
| Street shout                | 1        | 1    | 6        | none     |
| Message from the crew       | 1        | 3    | 36       | none     |

### Taps and time

| Thing                               | Limit                          |
|-------------------------------------|--------------------------------|
| Taps to show the next line          | 1                              |
| Presses to leave any talk           | 1, in half a second            |
| "Are you sure?" boxes               | 0                              |
| Screens between last line and play  | 0. No "accept quest" page      |
| What the job is, clear by           | line 3                         |
| Longest wait for a line to appear   | a tenth of a second            |
| Reading time, main talk at the cap  | 25 s, at 240 words a minute    |

### The whole game

A suggested budget. The counts of talks are ours, for the writers to adjust.

| Part                            | Talks | Words each | Words |
|---------------------------------|-------|------------|-------|
| Main quests                     | 40    | 80         | 3,200 |
| Big turns                       | 5     | 140        | 700   |
| Bosses, one per district        | 24    | 40         | 960   |
| Crew at the hideout             | 20    | 60         | 1,200 |
| **Main story**                  |       |            | **6,060** |
| Side stories, one per district  | 24    | 160        | 3,840 |

The main story is then about 25 minutes of reading across 20 levels. For scale,
the middle FFXIV main quest in our sample had 835 words of talk. Our whole main
story is about seven of those.

## 3. What loved games really do

We counted public transcripts to get past opinions. Only counts were kept.

| Game and sample                 | Words a box | Longest tenth | Boxes a talk |
|---------------------------------|-------------|---------------|--------------|
| Hades, 308 talks, 5 people      | 23          | 40 or more    | 3            |
| Octopath 2, 195 party talks     | 9           | 15 or more    | 12           |
| Octopath 0, 86 party talks      | 11          | 17 or more    | 25           |
| FFXIV, 40 main quests           | 16          | 30 or more    | not counted  |
| Disco Elysium, all but player   | 16          | 31 or more    | not counted  |
| Disco Elysium, player's replies | 7           | 15 or more    | 3 to pick    |
| FF7 Remake, spoken lines        | 6           | 21 or more    | not counted  |

The first and last columns of numbers are medians. The one between them is where
the longest tenth of boxes starts. What it tells us:

- **Short talks land near 80 to 100 words.** Hades has 81 and Octopath 2 has
  102, though one uses 3 big boxes and the other 12 small ones. Our 6 to 8
  lines sit between them: fewer taps than Octopath, smaller boxes than Hades.
- **Replies are short even in the wordiest game.** Disco Elysium's player says
  7 words at a time, with about 3 replies on offer.
- **Lines made to be spoken are the shortest.** FF7 Remake's middle line is 6
  words, shouts in fights included. If it is hard to say, it is hard to read.

### What to take from each, and what to leave

| Game            | Take                         | Leave                      |
|-----------------|------------------------------|----------------------------|
| Hades           | One short talk per visit [1] | 40-word boxes              |
| Disco Elysium   | Snappy, feed-like pace [2]   | A million words [3]        |
| Persona 5       | Faces, log, run-on button [4]| Texts that recap [5]       |
| FFXIV           | Waits for you to press       | 800 words for one quest    |
| The Witcher 3   | A hard cap of 15 lines [6]   | Camera cuts for every chat |
| Citizen Sleeper | One person's story at a time [7] | Long paragraphs        |
| Octopath        | Tiny boxes, optional chat    | 12 to 25 taps              |
| Yakuza          | A hero who plays it straight | Slow scrolling text [8]    |
| Oxenfree        | Walk, cut in, or say nothing [9] | Key facts you can miss |
| Firewatch       | A cut-off talk restarts [10] | Timers on replies          |

- Kurvitz of Disco Elysium wanted talk "as addictive and as snappy as Twitter",
  in a column where the eye already rests [2].
- Persona 5's stylish boxes were hard to read early on, and took a lot of
  rework [11]. Style the frame. Keep the words plain.
- Oxenfree's testers sometimes walked off without the key fact in their head,
  and scenes were rewritten for it [9]. So we never put the goal in walking
  talk alone.

## 4. Why players skip

The best numbers we found come from a [2021 survey of World of Warcraft
players][wang]. 83 people said why they skip, and could give several reasons:

| Reason given                    | People |
|---------------------------------|--------|
| I have seen it already          | 74     |
| I need to finish levelling      | 21     |
| It takes too long               | 13     |
| It is boring                    | 9      |

They were mostly story fans, so read it as why even fans skip. It is one small
survey of one game.

| Cause                  | What we found                  | Our answer         |
|------------------------|--------------------------------|--------------------|
| Seen it                | 74 of 83 above                 | Never play it twice|
| Voice slower than eyes | People [read faster][fred]     | Tap cuts the voice |
|                        | than the actor speaks          |                    |
| Recap                  | A Persona 5 player calls the   | Ban recaps         |
|                        | texts [constant reiterations][5] |                  |
| No way out             | A [petition][petition] for a   | One press, always  |
|                        | skip button in Genshin Impact  |                    |
| It moves without you   | FFXIV added [auto-advance for  | Wait for the tap   |
|                        | voiced lines only][mp1st]      |                    |
| Chatter during play    | Forspoken [patched][axios] how | Four lines, and a  |
|                        | often its pair talk            | chatter setting    |

**One finding goes against us.** The same survey ranked voiced talk above text
talk, 8.6 against 6.8 out of 11. Text wins on speed, not on love. So keep the
voice, and never make the player wait for it.

## 5. How it looks

### Which kind of talk gets what

| Who is speaking          | On screen                      | Player   |
|--------------------------|--------------------------------|----------|
| Named person, a real talk| Box and painted portrait       | Taps     |
| Crew, while you move     | Caption strip and a small head | Plays on |
| Stranger in the street   | Bubble over the head           | Plays on |
| Boss, mid-fight          | Caption strip, top of screen   | Fights on|

**A portrait means this person matters.** Strangers never get one. Use painted
portraits in the approved style, not a 3D close-up. The earlier cutscene notes
say our built faces fail worst close up.

Five regulars with five faces each (calm, amused, angry, hurt, surprised) is 25
paintings. Make those first. Bosses and side-story leads can start with two.

### Laptop

```
+--------------------------------------------------------------+
|                                               [Log] [Skip]   |
|                                                              |
|            the two of them, in the real place,               |
|            the city still moving behind them                 |
|                                                              |
|                                                              |
|              | 1  Show me the way in.                  |     |
|  +--------+  | 2  Who else have you sent?              |     |
|  |        |  | 3  Find another sword.                  |     |
|  | paint- |  +-----------------------------------------+     |
|  | ed     |  | HACKER                                  |     |
|  | face   |  | The lifts lock at nine. Pump station's  |     |
|  |        |  | straight down.                        v |     |
|  +--------+  +-----------------------------------------+     |
+--------------------------------------------------------------+
```

| Part       | Laptop, 1440 x 900                                    |
|------------|-------------------------------------------------------|
| Box        | 640 wide, centred, 48 up from the bottom              |
| Words      | 22 px, about 50 characters a row, two rows            |
| Name       | 16 px, gold, above the words                          |
| Portrait   | 160 x 220, left of the box. The hero's goes right,    |
|            | and hides while replies are showing                   |
| Choices    | Up to 3, stacked on the box, 48 tall each             |
| Behind box | Dark, 90% solid, so neon never eats the words         |
| The rest   | Health, map and skill bar fade out while talking      |

The camera eases back over 0.4 seconds until both people stand in the top half.
It does not cut from face to face. That would be a cutscene.

### Phone, upright

```
+----------------------+
|        [Log] [Skip]  |
|                      |
|   the two of them    |
|                      |
|                      |
| +------+             |
| | face |             |
| +------+             |
| | Show me the way in.|
| | Who else?          |
| | Find another sword.|
| +------------------+ |
| | HACKER           | |
| | The lifts lock at| |
| | nine. Pump       | |
| | station's below. | |
| +------------------+ |
+----------------------+
```

### Phone, sideways

```
+----------------------------------------------+
|                                [Log] [Skip]  |
|      the two of them                         |
|                        | Show me the way in. |
|                        | Who else?           |
| +------+               | Find another sword. |
| | face |  +--------------------------+       |
| |      |  | HACKER                   |       |
| |      |  | The lifts lock at nine.  |       |
| +------+  +--------------------------+       |
+----------------------------------------------+
```

| Part      | Upright, 402 x 874         | Sideways, 874 x 402        |
|-----------|----------------------------|----------------------------|
| Box       | Full width less 12 a side  | 520 wide, centred          |
| Words     | 18 px, three rows          | 18 px, two rows            |
| Portrait  | 88 x 104, over the box     | 112 x 150, left of the box |
| Choices   | Full width, 54 tall        | Right thumb, 300 wide, 48  |
| Next line | Tap anywhere               | Tap anywhere               |
| Log, Skip | Top right, 64 x 44         | Top right, 64 x 44         |

We built a rough page at these sizes and measured it. A 92-character line took
2 rows on the laptop, 3 on the upright phone and 2 sideways. Nothing overlapped.
At the game's "large" caption size it took the same rows in a taller box. It was
a desktop browser at phone size, not a real phone.

Why these sizes: Apple's default text is [17 points, and 11 is the least][hig].
Subtitle advice for games is [about 38 characters a row and two rows][subs]. We
go a little wider on a laptop because the player sets the pace. About
[half of people hold a phone one-handed][hoober], so everything but Log and
Skip sits low. Keep the game's existing "large" caption setting.

## 6. How it works

### Keys and taps

| Do this             | Laptop                       | Phone               |
|---------------------|------------------------------|---------------------|
| Start a talk        | E                            | Talk button         |
| Next line           | E, Space, Enter or click     | Tap anywhere        |
| Pick a reply        | 1, 2, 3, or click            | Tap it              |
| Skip the talk       | Hold E half a second, or Skip| Hold anywhere, Skip |
| Read back           | Wheel up, or Log             | Swipe down, or Log  |
| Walk off            | Push a direction half a second | Push the stick    |

- Escape stays as pause. It already means that everywhere else in the game.
- Act on the press, not the release, so a tap feels instant.
- **Guard against stray taps.** Ignore presses for a quarter of a second when
  the box first opens, and again when replies appear. Players arrive mid-swing.
- No reply is picked until the player picks one. Mashing E must never choose.

### Voice

- Named people have full voices in main talks. Side-story people speak their
  first line, then a laugh, a sigh or a grunt.
- The line shows whole, at once, as the voice starts.
- A tap fades the voice in under a tenth of a second and shows the next line.
- When a voice ends, the line stays. It never moves on by itself unless the
  player turns on "play by itself", which starts off.
- People read fiction at about [260 words a minute and read aloud at
  183][brysbaert]. Readers will always finish first. That is fine.
- Voice has its own volume and can be off. The words are always complete.

### Skipping

- Skip jumps to the end of the talk, or to the next choice that changes the
  story. After the choice, skipping carries on.
- Then one line, 15 words at most: "Drop onto the pay train from the bridge at
  six." Honkai: Star Rail also [shows a summary][hsr] after a skip.
- Skipping never costs loot, choices or a map marker.
- After a lost fight, no talk replays. The boss shouts one line as you run in.

### Log

- Keep the last 200 lines: who, what they said, what you answered.
- It opens over the talk without closing it. A tap on a line plays its voice.
- The same log is in the quest page, so a player back after a week can read the
  last talk. Missed lines being [gone for good][access] is a common failing.

### Choices

- **Two or three, never four.** Jon Ingold's talk, as noted by a designer who
  studied it, says [two feels like a test and four lacks focus][ingold].
- **Seven words at most, and exactly what the hero will say.** No paraphrase.
- **Three kinds:** go along with it, push back, or change the subject.
- **One reply always moves things on.** A player who wants to leave can do it
  in the hero's voice.
- **No timers.** Pressure belongs in fights.
- **A choice that changes the story has a red edge and must be held.**
- **No fake choices.** If every reply gets the same answer, cut the choice.
- "Say nothing" may appear once in a talk, if someone reacts to it.

### Talk while you keep moving

- **It never needs a tap and never takes the controls.**
- A line stays for 1 second plus 0.3 seconds a word, and at least 2 seconds. Ten
  words get 4 seconds.
- Four such lines take 16 seconds, which is about 100 m at the hero's run. If
  the way is shorter, cut a line.
- **Lifts, trains and cable cars are the best place for it.** The view is good
  and the hands are free. Eight lines need a 32-second ride.
- A fight, a fall or a hook throw stops it at once. After 5 quiet seconds it
  picks up from the last line. If the place has changed, drop it.
- **One voice at a time.** Story beats crew, crew beats street.
- **No puzzle hints** until the player has been stuck for a minute. Then one.
- Settings has chatter: all, some or none.

### Messages from the crew

The hacker can write to him. This is cheap, and players like it when it is good.

- One to three messages, 12 words each. They arrive only in quiet moments.
- Each brings something new: a tip, a joke, a photo, a reaction to your choice.
- Never repeat what the player just did. That is the complaint about Persona 5.
- They never open by themselves, and never cover a talk.

### Chinese words

Shouts and street chatter are in Chinese, with English under them in the bubble.
In a tapped talk, only names are Chinese. Nobody should need a word explained.

## 7. Ten rules for lines

The people are only labels here. These are samples, not script.

### 1. One line, one fact

> *Before.* Hacker: The pump station is below us, but the lifts lock at nine, so
> you'll have to go before then and watch out for the guards.

> **Hacker:** Pump station's straight down. The lifts lock at nine.
> **Hero:** Guards?
> **Hacker:** Twelve.
> **Hero:** Then I'll be back by ten.

### 2. What they want comes first

> *Before.* Cook: Ah, a visitor! We don't get many down here these days. Not
> since all the trouble started.

> **Cook:** They've hung my brother off the crane. He's still up there.
> **Hero:** Which crane?

### 3. End on something to do

> *Before.* Bruiser: The market is in a bad way. Someone really ought to do
> something about it.

> **Bruiser:** Butcher's Row is theirs. Hit the man with the gong first.
> **Hero:** Why him?
> **Bruiser:** He calls the other thirty.

### 4. Say what you see, not a title

> *Before.* Hacker: That is Deputy Overseer Shen of the Ninth Levy Bureau, who
> administers the Eastern Concourse.

> **Hacker:** White coat, gold teeth. She charges people for air.
> **Hero:** For air?
> **Hacker:** Two coins an hour. Don't sigh.

### 5. Somebody disagrees

> *Before.* Bruiser: We should attack the front gate. Hero: Agreed. It is their
> weak point.

> **Bruiser:** Front gate. I'll knock.
> **Hacker:** There are forty men behind it.
> **Bruiser:** Then I'll knock loud.

### 6. Show the feeling, don't name it

> *Before.* Kid: I am really frightened that they will drop our home and we will
> lose everything.

> **Kid:** I packed. Gran won't. She says you'll stop it.
> **Hero:** Go and unpack.

### 7. No hello, no recap, no goodbye

> *Before.* Hacker: Welcome back! So you beat the guards and took the key, just
> like I asked you to.

> **Hacker:** Is that their key? There's blood on it.
> **Hero:** It still turns.

### 8. A threat is calm and exact

> *Before.* Hero: You will pay for what you have done! I am going to destroy
> every one of you!

> **Hero:** Nine of you, one stairwell. Who wants to be at the front?

### 9. Cover the name and still know who it is

> *Before.* Hacker, Bruiser and Kid: This looks dangerous. We should be careful.

> **Hacker:** Nine cameras, two drones, one of you. I hate this sum.
> **Bruiser:** I'll hold the door. Might keep it after.
> **Kid:** There's a gap round the back. I fit.

### 10. Get out on the best line

> *Before.* Bruiser: Good luck out there. Come back and see me when you are
> done.

> **Bruiser:** If you hear the gong twice, jump.
> **Hero:** Jump where?
> **Bruiser:** Off.

## 8. A dry, dangerous hero who is never dull

The risk is a man who grunts and agrees. Quiet is not the same as blank. The
actor who voices Geralt was first told to play him with no emotion. He says he
never believed that: the man ["feels very, very deeply"][cockle], and holds it
in to stay alive. That is the model. A lot going on, little of it said.

### Every line does one of four jobs

| Job     | Share | Sample                                             |
|---------|-------|----------------------------------------------------|
| Want    | 4 in 10 | "Which floor is she on?"                         |
| Joke    | 3 in 10 | "Eleven swords. I'll need a cart."               |
| Warning | 2 in 10 | "Put it down. You'll want both hands for the stairs." |
| Truth   | 1 in 10 | "She was better than me. She still is."          |

The truth line is rare, so it lands. One in a main talk at most.

### His limits

| Limit                         | Number                           |
|-------------------------------|----------------------------------|
| Words in most lines           | 2 to 8                           |
| His longest line in a talk    | 16, once                         |
| His share of a main talk      | a third of the words or less     |
| Lines before he speaks again  | 3 at most                        |
| Grunts or bare "yes" and "no" | 1 a talk                         |
| Jokes in a row                | 1. Then somebody means something |
| Same joke again               | never                            |

### Dull against dry

| They say                 | Dull                 | Dry and dangerous         |
|--------------------------|----------------------|---------------------------|
| Who sent you?            | Nobody.              | Nobody who'd admit it.    |
| Are you here to kill me? | Yes.                 | Depends. Are you any good?|
| Is your arm all right?   | I'm fine.            | The other one works.      |
| There are too many.      | I'll handle it.      | Stand behind me and count.|
| What do you want?        | Justice.             | The woman upstairs.       |
|                          |                      | You're on the stairs.     |

### Eight habits

1. **He answers the real question.** Asked if he is scared, he asks how many.
2. **He reads people like a swordsman.** Grip, feet, which hand shakes. This
   gives him something exact to say, and exact is never dull.
3. **He gives one fair warning.** Polite, short, different each time. Players
   will wait for it. Then he moves, and the talk is over.
4. **He never says he is dangerous.** Other people do, usually while leaving.
5. **He never laughs at his own line** or explains it.
6. **He loses sometimes.** The kid gets the last word one time in four.
7. **He is kind by doing.** "Go and unpack" is as warm as he gets.
8. **With her he stops joking.** She knew him as a boy, so it does not work.

**Never:** speeches about revenge, jokes while innocent people are dying, a
catchphrase, sneering at weak people, or "..." as a line.

### The people round him do the talking

He is only funny if someone gives him something to be dry about.

| Who     | How they talk                          | Usual words |
|---------|----------------------------------------|-------------|
| Hacker  | Fast, counts everything, expects doom  | 8 to 14     |
| Bruiser | Cheerful, literal, loves a bad plan    | 3 to 9      |
| Kid     | Blunt questions nobody else dares ask  | 4 to 10     |
| Rival   | Calm, sure, never shouts, never lies   | 6 to 12     |
| Bosses  | One loud idea each, proud of it        | 5 to 12     |

The rival wins most arguments. She must sound right, or there is no story.

## 9. Four samples that keep the rules

**A main quest talk.** Nine lines, 57 words, one choice.

> **Hacker:** The company's pay train goes by at six. It doesn't stop.
> **Bruiser:** There's a bridge over the track. Forty metre drop. I measured.
> **Hero:** With what?
> **Bruiser:** A guard.
> **Kid:** That money's our rent. All of it.

*Choice: "What's guarding it?" / "Then I'll need the umbrella." / "Why is the
kid in here?"*

> **Hero:** What's guarding it?
> **Hacker:** One man. He asked for the job.
> **Hero:** Then he's expecting me. Good.
> **Hacker:** Six o'clock. Don't miss. There isn't a second train.

**A boss, before the fight.** Three lines. After a loss he only shouts the last.

> **Boss:** Eleven swordsmen came up those steps. I kept the swords.
> **Hero:** Eleven swords. I'll need a cart.
> **Boss:** Make it twelve!

**The rival.** Five lines. Nobody shouts.

> **Rival:** You still drop your left shoulder. He never fixed that.
> **Hero:** You didn't give him time.
> **Rival:** No. I gave the city time.
> **Hero:** Did you count the people downstairs?
> **Rival:** Every one. Then I counted everyone else.

**On a cable car.** Four lines, no taps, about 9 seconds.

> **Kid:** Everyone says you never lose.
> **Hero:** I lost this week.
> **Kid:** Who to?
> **Hero:** Someone who knows how I fight.

## 10. Checks before a talk goes in

A script can check the first five. A person must do the rest.

1. No line over 16 words or 90 characters.
2. No talk over its line cap, word cap or tap cap.
3. Nobody speaks more than three lines in a row.
4. Replies are seven words or fewer, two or three of them.
5. A skip line exists, with 15 words or fewer.
6. By line 3 you know what to do. The last line makes you want to go.
7. Read it aloud. If you run out of breath or cringe, cut it.
8. Cover the names. You still know who is talking.
9. Take out any line. If nothing breaks, leave it out.
10. Skip the talk, then play. You still know where to go and why.

## 11. Sources, and what we could not check

Opened, most of them through a tool that sums up the page:

- [Wang's thesis][wang], pages 37 to 39
- [Subtitle advice, Game Developer][subs]
- [Kurvitz on the text box][2]
- [Oxenfree, MCV][9]
- [Notes on Ingold's talk][ingold]
- [Why players skip, Fred Z][fred]
- [Improving narrative accessibility][access]
- [Doug Cockle interview][cockle]
- [Persona 5 controls][4]
- [Yakuza 0 review, RPGFan][8]
- [Apple text sizes][hig]
- [Phone grips, Hoober][hoober]

Seen only as search extracts, so treat them as leads: [Hades visits][1],
[Disco Elysium's length][3], [Persona 5 texts][5], [the Witcher 3 rule][6],
[Citizen Sleeper][7], [Firewatch][10], [Persona 5 boxes][11], [FFXIV
auto-advance][mp1st], [the Forspoken patch][axios], [Star Rail summaries][hsr],
[the Genshin petition][petition] and [reading speeds][brysbaert].

Counts came from the [Hades][w-hades], [Octopath][w-octo] and [FF7
Remake][w-ff7] fan wikis, a [public copy of FFXIV's quest text][w-ff14] and a
[fan database of Disco Elysium][w-disco]. Fan transcripts can have gaps. The
Hades count is five people, not the whole game.

**Not settled:**

- The Witcher 3's 15-line rule comes from an extract of a Kotaku report about
  its side stories. We could not open the page to see exactly what it covers.
- We found no public text to count for Persona 5, Yakuza, Citizen Sleeper or The
  Witcher 3. Notes on them without a link are general knowledge.
- The caps in section 2 are our judgement from these numbers. Nobody has played
  them. Try one main talk in the game, on a laptop and a real phone, before the
  rest is written.

[1]: https://m.motoring.co.za/technology/gaming/hades-game-makes-going-back-to-hell-addictive-and-fresh-90788fec-1c81-4105-8e36-3219c2f992ac
[2]: https://gamermatters.com/disco-elysiums-text-box-design-is-inspired-by-how-we-use-computers-and-twitter/
[3]: https://www.pcgamer.com/au/games/rpg/disco-elysium-had-so-much-text-it-broke-the-branching-narrative-software-we-were-writing-too-much/
[4]: https://samurai-gamers.com/persona-5/basic-game-controls-3/
[5]: https://steamcommunity.com/app/1687950/discussions/0/3721692478283144780
[6]: https://kotaku.com/how-the-witcher-3s-developers-ensured-their-open-world-1735034176
[7]: https://www.gamedeveloper.com/business/how-citizen-sleeper-was-inspired-by-tabletop-rpgs-and-gig-work
[8]: https://www.rpgfan.com/review/yakuza-0-2/
[9]: https://mcvuk.com/business-news/i-thought-we-were-going-to-go-out-of-business-sean-krankel-on-the-development-of-oxenfree
[10]: https://gdcvault.com/play/1024000/Do-You-Copy-Dialog-System
[11]: https://kotaku.com/metaphor-refantazio-persona-5-menu-ui-hashino-1851667088
[wang]: https://uwspace.uwaterloo.ca/items/994d5e60-0659-49fd-a2df-7756c11633e4
[subs]: https://www.gamedeveloper.com/audio/how-to-do-subtitles-well-basics-and-good-practices
[ingold]: https://www.blog.radiator.debacle.us/2018/11/notes-on-sparking-dialogue-great.html
[fred]: https://fredzed.substack.com/p/why-do-players-skip
[access]: https://gamedeveloper.com/design/improving-narrative-accessibility
[cockle]: https://www.gamepressure.com/newsroom/geralt-is-part-of-my-soul-interview-with-doug-cockle-the-english/z15462
[hig]: https://developer.apple.com/design/human-interface-guidelines/typography
[hoober]: https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
[mp1st]: https://mp1st.com/title-updates-and-patches/final-fantasy-xiv-update-10-64-released-for-patch-7-0-dawntrail
[axios]: https://www.axios.com/2023/05/25/forspoken-ai-character-dialogue
[hsr]: https://www.icy-veins.com/honkai-star-rail/news/v3-4-honkai-star-rail-adds-story-skip-summary-and-character-reworks
[petition]: https://www.change.org/p/skip-button-for-genshin-impact
[brysbaert]: https://www.bps.org.uk/research-digest/most-comprehensive-review-date-finds-average-persons-reading-speed-slower
[w-hades]: https://hades.fandom.com/wiki/Achilles/Quotes
[w-octo]: https://octopathtraveler.fandom.com/wiki/Travel_Banter_(Octopath_Traveler_II)
[w-ff7]: https://finalfantasy.fandom.com/wiki/Final_Fantasy_VII_Remake_script
[w-ff14]: https://github.com/xivapi/ffxiv-datamining
[w-disco]: https://rosecolinlarry.github.io/DiscoBrowser
