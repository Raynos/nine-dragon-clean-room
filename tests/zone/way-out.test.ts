import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// On a phone nothing of the stick is there while a deed has a lens of its own and `hands: 'none'` (pages/one/page.css, .watches), and what `use()` offers is
// hidden under a lens (pages/one/page.ts): only a `prompt` with 'interact' can be tapped. The radio held whoever had no keyboard fast for good. So whoever
// takes the hands says here how one gets out with a finger, and tries it.
const OUT: Readonly<Record<string, string>> = {
  'src/life/at-table.ts': 'buttons of the table itself: Get up',
  'src/life/sorting-play.ts': 'Leave is a button of its own at the lower right, 48 px high, and the boxes can be tapped; after the last letter it ends by itself',
  'src/one/stories/city/complaint-number-one.ts': 'talks with a Skip of their own; the hand at the tap, the sign on its rope and the look at it end by themselves',
  'src/one/stories/city/four-front-doors.ts': 'on the chair and on the bed Get up stands on the screen and can be tapped (tools/walks/four-front-doors-touch.mjs, by one finger); the stick gets him up as well',
  'src/one/stories/city/twelve-a-minute.ts': 'talks with a Skip of their own; six squeezes that go on by her hand if his does nothing, and end after six of his',
  'src/one/stories/edge-gate-yard/the-tenth-family.ts': 'the looks end by themselves; the book has Leave it as a button of its own, and its page can be tapped',
  'src/one/stories/four-towers/let-him-sleep.ts': 'both rides in the lift end by themselves at the bottom',
  'src/one/stories/hum-street/whos-on-the-stairs.ts': 'ends by itself after the last steps',
  'src/one/stories/kitchen-line/tank/flat.ts': 'a look at one thing: ends by itself',
  'src/one/stories/riverside/the-wall.ts': 'the words\' own buttons',
  'src/one/stories/city/one-hand.ts': 'the talk before the duel ends by itself, and its words have their own buttons',
  'src/one/stories/red-door/a-place-in-the-queue.ts': 'the wrist is a prompt one can tap, and Get up is a button of its own',
  'src/zone/head-talk.ts': 'a talk like every other: it goes on by itself, and has its Skip button',
  'src/one/stories/station-road/the-odds.ts': 'dark for two seconds, and the two talks at the tin: all end by themselves',
  'src/one/stories/west-market/the-long-hour.ts': 'the shot of the light going round ends by itself',
  'src/zone/open/clothes.ts': 'ends by itself',
  'src/zone/open/coil.ts': 'let go, and after 5 s he puts it down; the button says so',
  'src/zone/open/explore.ts': 'ends by itself',
  'src/zone/open/food.ts': 'ends by itself',
  'src/zone/open/kites.ts': 'both returns end by themselves within ten seconds, including the rise over the rooftops',
  'src/zone/open/kite-fights.ts': 'Leave is a button of its own at the upper right, 48 px high, while a finger is what he plays with; and after 45 s without a cut the wind ends it',
  'src/zone/neighbourhood/hands.ts': 'the lens stays free and keeps the stick. Pull back to leave a dial or bell. The Use prompt will also finish at the mark',
  'src/zone/neighbourhood/engine-row/hands.ts': 'the stick stays free. Pull back to leave the wheel, shade or handover, or wait 16 s without holding the prompt',
  'src/zone/neighbourhood/four-towers/hands.ts': 'the nod ends by itself after 1.25 s',
  'src/zone/neighbourhood/west-market/hands.ts': 'Get up appears after sitting down for 0.48 s. Tap it or move the stick to leave.',
  'src/zone/open/sling.ts': 'no lens, the stick pumps and brakes. Even untouched or braking all the way the sling reaches the other landing and stands him up',
  'src/zone/open/radio.ts': 'a finger turns the knob, and Let go can be tapped',
  'src/zone/rooms/hands.ts': 'a finger drawn down over the picture, or 16 s of nothing; and Let go can be tapped wherever the button has no other use',
  'src/zone/rooms/line.ts': 'Tap Step back after 0.22 s, swipe down, or let the camera return on its own after 18 s.',
  'src/zone/open/rooms.ts': 'sitting has no lens of its own, so the stick stays and gets him up, and Get up can be tapped',
  'src/zone/open/seats.ts': 'sitting has no lens of its own, so the stick stays and gets him up, and Get up can be tapped',
  'src/zone/stories/run.ts': 'the words\' own buttons',
  'src/zone/stories/side.ts': 'its question is a prompt one can tap, things on a shelf are buttons, and Get up is a button of its own',
};
const files = (dir: string): string[] => readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => join(dir, f));
describe('a deed that takes the stick away', () => {
  it('says how one gets out of it on a phone', () => {
    const takes = ['src/zone', 'src/life', 'src/town', 'src/side', 'src/one/stories'].flatMap(files).filter((f) => /hands: 'none'/.test(readFileSync(f, 'utf8'))).sort(); expect(takes).toEqual(Object.keys(OUT).sort());
  });
});
