// Short words in passing, by whoever stands there: at a counter, as something is handed over, as somebody is asked, in a room. The words are text first, as
// ever; a voice goes with them if there is one for that body. A line of the story always comes first: nothing here begins while one is up, and one that
// begins cuts this off (one mouth for all of them: src/talk/voice.ts). Nothing is fetched before he presses.
import { takesOf } from '../../talk/clips';
import type { Vec } from '../../core/hook';
import type { Zone } from '../open';
import { street } from '../people';

export type Said = 'counters' | 'givers' | 'asks' | 'rooms';
type Here = Pick<Zone, 'fight' | 'game' | 'mmo'> & Partial<Pick<Zone, 'voice' | 'film'>>;

/** the name of a voice, out of who says it and the words: other words are another voice, and then it is only read */
export function asideOf(list: string, body: string, text: string): string {
  let n = 0x811c9dc5; for (const c of text) n = Math.imul(n ^ c.codePointAt(0)!, 0x01000193) >>> 0; return `${list}/${body}.${n.toString(36)}`;
}
/** what of a line is spoken: what stands in quotes, or all of it if nothing does */
export const spokenOf = (text: string): string => { const q = [...text.matchAll(/“([^”]+)”/g)].map((m) => m[1]!); return q.length ? q.join(' ') : text; };

/** m: so near to the place stands whoever is meant */
const NEAR = 3.5;
/** the bodies there, the nearest first */
function bodiesAt(at: Vec): string[] {
  const all = (street.all?.() ?? []).map((a) => ({ a, m: Math.hypot(a.pos.x - at.x, (a.pos.y - at.y) * 1.5, a.pos.z - at.z) })).filter(({ m }) => m < NEAR).sort((x, y) => x.m - y.m);
  return [...new Set(all.map(({ a }) => (a.who.kind === 'child' ? 'child' : a.who.voice ?? '')).filter(Boolean))];
}
/** nobody of the story says anything now, and nobody fights him. (In a room his hands' work has the lens until its last word is said, and nobody else is there) */
const free = ({ fight, game, voice, film }: Here, list: Said): boolean => !!voice && (!film || list === 'rooms') && !fight.fighting && !game.saying && !game.line && !voice.busy;

/** Whoever it is says it, if there is a voice for them: by their body, or by where they stand. False: nobody does. Never throws: the words are there anyway */
export async function speaks(o: Here, list: Said, text: string, who: string | Vec): Promise<boolean> {
  if (!free(o, list)) return false;
  for (const body of typeof who === 'string' ? [who] : bodiesAt(who)) {
    const id = asideOf(list, body, text), takes = await takesOf(id); if (!takes.length) continue;
    if (!free(o, list)) return false; void o.voice!.say(id).catch(() => 0); return true;
  }
  return false;
}
const reads = (o: Here, text: string): void => { o.mmo.note({ type: 'say', text: `“${text}”` }); };

/** at each counter: when it last said good evening, and how often he has bought there (since the page was opened) */
const met = new Map<string, { at: number; bought: number }>();
/** s until a counter may greet him again, and how often it then does */
const AGAIN = 240, OFTEN = .4;
/** as he comes up (`hello`): the first time, and then now and then; as he has bought something (`thanks`): the first time, then every third */
export function serves(o: Here & Pick<Zone, 'place'>, counter: string, what: 'hello' | 'thanks', who: string | Vec): void {
  const key = `${o.place}/${counter}`, now = performance.now() / 1000, was = met.get(key);
  if (what === 'hello') { met.set(key, { at: now, bought: was?.bought ?? 0 }); if (was && (now - was.at < AGAIN || Math.random() > OFTEN)) return; }
  else { const n = was?.bought ?? 0; met.set(key, { at: was?.at ?? now, bought: n + 1 }); if (n % 3) return; }
  void import('./counters').then(({ COUNTERS }) => { const body = typeof who === 'string' ? who : bodiesAt(who).find((b) => COUNTERS[b]), lines = body ? COUNTERS[body]?.[what] : null; if (!body || !lines) return; const text = lines[Math.floor(Math.random() * lines.length)]!; reads(o, text); return speaks(o, 'counters', text, body); }).catch(() => {});
}
/** something of a contract goes from hand to hand there: 0 he gets it, 1 he gives it */
export function hands(o: Here, job: string, side: 0 | 1, at: Vec): void {
  void import('./givers').then(({ GIVERS }) => { const text = GIVERS[job]?.[side]; if (!text) return; reads(o, text); return speaks(o, 'givers', text, at); }).catch(() => {});
}
/** what the right one says who has been asked, when the contract has no words for it */
export const YES = ['Yes. You’ve come to the right one.', 'Ah. Yes. That one I can help you with.'] as const;
/** these ask nobody: he looks at something */
const THINGS: ReadonlySet<string> = new Set(['village-wheel.knots', 'kite-fall.name']);
/** somebody has been asked, and it is they */
export function yes(o: Here, job: string, at: Vec): void { if (THINGS.has(job)) return; const text = YES[Math.floor(Math.random() * YES.length)]!; void speaks(o, 'asks', text, at).then((did) => { if (did) reads(o, text); }).catch(() => {}); }
/** and it is somebody else, whose words are up already */
export function no(o: Here, job: string, text: string, at: Vec): void { if (!THINGS.has(job)) void speaks(o, 'asks', text, at).catch(() => {}); }
