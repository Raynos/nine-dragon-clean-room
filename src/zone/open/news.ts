// What people in the city say as he goes by: about what he has done, as far as they have heard of it by now (where he did it at once, next
// door ten minutes later, everywhere after half an hour), and about what is coming, before a mission that begins away from any street
// (src/news). One of them at a time, near enough and in the picture, so that one sees who it is: the words stand over them. Never in a
// fight or a talk, and never while something else goes on in the street.
import { turnOf } from '../../news/before';
import { Watch } from '../../news/deeds';
import { News, tale, type Fact } from '../../news/news';
import { StreetTalk } from '../../news/street';
import { LINES } from '../../talk/book';
import { PAUSE, readFor } from '../../talk/moving';
import { names } from '../../../story/news.json';
import { EVERY, whose } from '../city/district';
import type { Part } from '../open';
import arenaPart from '../parts/arena';
import homesPart from '../parts/homes';
import newsPart from '../parts/news';
import nightPart from '../parts/night';
import racesPart from '../parts/races';
import { street } from '../people';
import { localReply } from '../public/neighbours';
import { holds } from '../when';

/** m over the seat of whoever sits, and over the feet of whoever stands: where their name would be */
const OVER = { sits: 1.2, stands: 1.88 }, /** m over his feet */ EYES = 1.6;
/** the districts next to each: where its ways lead, there and back */
const near = (): Record<string, string[]> => { const out: Record<string, string[]> = {}; for (const { id, ways = [], partOf } of EVERY) for (const to of [...ways.map((w) => w.to), ...(partOf ? [partOf] : [])]) { (out[id] ??= []).push(to); (out[to] ??= []).push(id); } return out; };

export default {
  id: 'news', places: ['city'],
  begin(o) {
    if (o.inside) return; const { game, visit, clock, fight, mmo } = o, { file, quests, won, earner } = visit, save = file.mine.get(newsPart), known: Readonly<Record<string, string>> = names;
    let place = whose(game.hero.pos, null)?.id ?? o.place, on: string | null = null; const eyes = { x: 0, y: 0, z: 0 };
    const tales = new Map<string, Fact | null>(), news = new News(save, near(), clock, (w) => holds(w, quests), () => turnOf((id) => quests.done(id), o.missions)?.split('/')[0] ?? null, () => { const { story } = street; if (story === null) return null; if (!tales.has(story)) tales.set(story, tale(story, LINES)); return tales.get(story)!; });
    const watch = new Watch({ won, homes: file.mine.get(homesPart), races: file.hero.get(racesPart), arena: file.hero.get(arenaPart), night: file.hero.get(nightPart), person: earner.person, over: () => quests.book.quests.filter((q) => quests.done(q.id)), name: (id) => known[id] }, news, save, clock, place);
    const talk: StreetTalk = new StreetTalk(news, (s) => { if (s.voice) void o.voice?.say(s.voice).then((secs) => { if (secs && talk.now === s) talk.lasts(secs); }); o.soon(); }, (p) => fight.seesAt(p.pos), localReply);
    // Let a nearby seller answer first when the lens comes back. Leave a
    // voice already speaking alone, unless play itself has interrupted it.
    let last = mmo.lastReply, reading = 0;
    /** nobody fights, talks or plays, no caption is up and no big word over the picture, and nothing goes on in the street but rain */
    const quiet = (): boolean | 'finish' => {
      if (game.saying || game.line || mmo.banner || o.voice?.busy || fight.fighting ||
          (street.event!==null && street.event!=='shower')) return false;
      // Buying a bowl is quiet. The people at the next stall can finish
      // their sentence while he eats, even though the lens has moved.
      if (o.playedBy==='food') return 'finish';
      return o.calm;
    };
    return {
      tick(dt) {
        const { pos } = game.hero; place = whose(pos, place)?.id ?? place; if (watch.tick(dt, place)) o.soon();
        reading = Math.max(o.calm ? 0 : PAUSE, reading - dt);
        if (mmo.lastReply !== last) {
          last = mmo.lastReply;
          if (last) reading = readFor(last.text) + PAUSE;
        }
        const was = talk.now, still = (!!was || !reading) && quiet();
        talk.tick(dt, pos, place, street.mouths?.() ?? [], still);
        const s = talk.now;
        if (was && !s && !still && was.voice) o.voice?.hush();
        // A neighbour answers the person who spoke. Leave the hands free to
        // carry whatever the job already put there.
        const first = s?.replyTo, toward = first?.pos ?? pos;
        eyes.x = toward.x; eyes.z = toward.z;
        eyes.y = toward.y + (first?.seat ? first.seat + OVER.sits - .28 : EYES);
        const id = s?.who.who.id ?? null;
        if (id !== on) { on = id; street.speaks = id === null ? null : { id, to: eyes }; }
        if (s !== was) mmo.spoken = s && { id: id!, at: s.who.pos, over: s.who.seat ? OVER.sits + s.who.seat : OVER.stands, text: s.text, ...(s.han && { han: s.han }) };
      },
      end() { if (talk.now?.voice) o.voice?.hush(); street.speaks = null; mmo.spoken = null; },
    };
  },
} satisfies Part;
