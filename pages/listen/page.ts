// The listening page: one fight piece in layers, one street by day and night, one sword, and three voices each for two people.
import cast from '../../story/say.json';
import { loopNames, openLoop, takes } from '../../src/sound/book';
import { clip, type Loops } from '../../src/sound/loops';

const $ = (id: string): HTMLElement => document.getElementById(id)!;
let ctx: AudioContext | null = null;
/** the sound may only start at a press */
function sound(): AudioContext { ctx ??= new AudioContext({ latencyHint: 'interactive' }); void ctx.resume(); return ctx; }

function button(text: string, press: () => void, pressed?: boolean): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
  b.onclick = press;
  return b;
}
function row(name: string, ...buttons: HTMLElement[]): HTMLElement {
  const r = document.createElement('div'), n = document.createElement('span');
  r.className = 'row';
  if (name) { n.textContent = name; r.append(n); }
  r.append(...buttons);
  return r;
}
/** what has no sound yet is not on the page */
const hide = (id: string): void => { $(id).closest('section')!.hidden = true; };
const light = (all: Iterable<HTMLElement>, on: HTMLElement | null): void => { for (const b of all) b.setAttribute('aria-pressed', String(b === on)); };

// ── the fight ──────────────────────────────────────────────────────────────────────────────────────────────────────
const MOODS = { 'Not seen': { rest: 1 }, 'They see you': { rest: 1, bass: 1 }, 'Fight': { rest: 1, bass: 1, drums: 1 } } as const;
type Mood = keyof typeof MOODS;
let music: { name: string; loops: Loops } | null = null, mood: Mood = 'Not seen';
{
  const pieces = loopNames().filter((n) => n.startsWith('fight')), names = new Map<string, HTMLButtonElement>(), moods = new Map<Mood, HTMLButtonElement>();
  let turn = 0;
  const play = async (name: string): Promise<void> => {
    const mine = ++turn, was = music;
    if (was) { was.loops.stop(0.4); music = null; light(names.values(), null); if (was.name === name) return; }
    const loops = await openLoop(sound(), name, sound().destination);
    if (mine !== turn) return;
    loops.start(MOODS[mood]);
    music = { name, loops };
    light(names.values(), names.get(name)!);
  };
  pieces.forEach((name, i) => names.set(name, button(pieces.length > 1 ? `Play take ${i + 1}` : 'Play', () => void play(name), false)));
  for (const m of Object.keys(MOODS) as Mood[]) moods.set(m, button(m, () => {
    mood = m;
    light(moods.values(), moods.get(m)!);
    // (up at the next bar; down over a second)
    if (music) music.loops.mix(MOODS[m], m === 'Not seen' ? 1.5 : 0.15, m !== 'Not seen'); else if (pieces[0]) void play(pieces[0]);
  }, m === mood));
  if (pieces.length) $('fight').append(row('', ...names.values()), row('', ...moods.values())); else hide('fight');
}

// ── the street ─────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const on = new Map<string, HTMLButtonElement>(), open = new Map<string, Promise<Loops>>();
  let now: string | null = null;
  const press = async (hour: string): Promise<void> => {
    now = now === hour ? null : hour;
    light(on.values(), now ? on.get(now)! : null);
    if (now && !open.has(hour)) open.set(hour, openLoop(sound(), `street-${hour}`, sound().destination));
    for (const [h, loops] of open) {
      const l = await loops;
      if (h === now && !l.playing) l.start({ bed: 0 });
      if (l.playing) l.mix({ bed: h === now ? 1 : 0 }, 2);
    }
  };
  for (const [hour, text] of [['day', 'Day'], ['night', 'Night']]) on.set(hour, button(text, () => void press(hour), false));
  if (['street-day', 'street-night'].every((n) => loopNames().includes(n))) $('street').append(row('', ...on.values())); else hide('street');
}

// ── one sound at a time ────────────────────────────────────────────────────────────────────────────────────────────
const turns = new Map<string, number>();
async function hit(folder: 'effects' | 'auditions', name: string, wait = 0, out: AudioNode = sound().destination): Promise<AudioBufferSourceNode | null> {
  const all = takes(folder, name), n = turns.get(name) ?? 0;
  if (!all.length) return null;
  turns.set(name, n + 1);
  const at = sound().currentTime + wait, source = sound().createBufferSource();
  source.buffer = await clip(sound(), all[n % all.length]);
  source.connect(out);
  source.start(Math.max(at, sound().currentTime));
  return source;
}
{
  // (swing first; the blade meets something an eighth of a second later)
  const all: [string, () => void][] = [
    ['Draw', () => void hit('effects', 'sword-draw')], ['Swing', () => void hit('effects', 'sword-swing')],
    ['Cut', () => { void hit('effects', 'sword-swing'); void hit('effects', 'sword-hit', 0.12); }], ['Clash', () => { void hit('effects', 'sword-swing'); void hit('effects', 'sword-clash', 0.12); }],
  ];
  if (['sword-draw', 'sword-swing', 'sword-hit', 'sword-clash'].every((n) => takes('effects', n).length)) $('sword').append(row('', ...all.map(([text, press]) => button(text, press)))); else hide('sword');
}

// ── the voices ─────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const caption = (text: string): string => text.replace(/^\[.*?\] */, '');
  let turn = 0, talking: AudioBufferSourceNode | null = null;
  const say = async (voice: string, lines: [string, string][]): Promise<void> => {
    const mine = ++turn;
    talking?.stop();
    talking = null;
    for (const [line, text] of lines) {
      const source = await hit('auditions', `${voice}.${line}`);
      if (mine !== turn) { source?.stop(); return; }
      if (!source) continue;
      talking = source;
      $('said').textContent = caption(text);
      await new Promise((done) => { source.onended = done; });
      if (mine !== turn) return;
      // (after "I killed Shing" nobody says anything for a while)
      if (lines.length > 1) await new Promise((done) => { setTimeout(done, line === 'killed' ? 2200 : 450); });
      if (mine !== turn) return;
    }
    $('said').textContent = '';
  };
  // (somebody the page has no section for yet gets one after the last, under the name the list knows them by)
  const place = (person: string): HTMLElement => {
    const there = document.getElementById(person);
    if (there) return there;
    const section = document.createElement('section'), title = document.createElement('h2'), rows = document.createElement('div');
    title.textContent = person.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
    rows.id = person;
    section.append(title, rows);
    $('said').before(section);
    return rows;
  };
  for (const [person, { voices, lines }] of Object.entries(cast.auditions)) voices.forEach((voice, i) => {
    // (three lines are enough to choose by: the first three that every voice has spoken)
    const all = Object.entries(lines).filter(([line]) => voices.every((v) => takes('auditions', `${v}.${line}`).length)).slice(0, 3);
    // (as soon as the first line on the list has a sound in every voice, the real ones are here)
    if (all[0]?.[0] !== Object.keys(lines)[0]) $('old').hidden = false;
    place(person).append(row(`Voice ${i + 1}`, button('All of them', () => void say(voice, all)), ...all.map(([line, text]) => button(caption(text), () => void say(voice, [[line, text]])))));
  });
}
