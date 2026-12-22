// Look 5, the talk screen: real talks from the script, to tap through on a laptop and in both phone layouts.
//   ?talk=<id>   opens that talk at once    &size=large   bigger words    &quiet   no voices
import { TalkBox } from '../../src/talk/box';
import { TALKS } from '../../src/talk/book';
import { Log } from '../../src/talk/log';
import { NOTHING } from '../../src/talk/talk';
import { Voices } from '../../src/talk/voice';
import bridge from '../../docs/mockups/both-hands/scenes/01-stuck-in-the-middle-approved.jpg?url';
import car from '../../docs/mockups/both-hands/scenes/07-cable-car-fight-approved.jpg?url';
import deep from '../../docs/mockups/both-hands/scenes/02b-up-from-the-deep-approved.jpg?url';
import duel from '../../docs/mockups/both-hands/scenes/08-one-hand-approved.jpg?url';

const SHOWN: readonly [string, string, string, string][] = [
  ['m1/bucket', 'The bucket', 'Mission 1. Three short lines, two strangers', car],
  ['m1/both-hands', 'Both hands', 'Mission 1. Zhen, before the first fight', duel],
  ['m10/the-pump', 'The pump goes by', 'Mission 10. The longest talk, with a reply', deep],
  ['m19/the-last-wheel', 'The last wheel', 'Mission 19. A choice that must be held', bridge],
];
/** the story these talks happen in: he put her flowers back */
const KNOWN = { ...NOTHING, chose: (quest: string, choice: string) => (quest === 'm8' && choice === 'flowers' ? 'kept' : null) };
const clips = import.meta.glob<string>('../../story/voices/*/*.m4a', { eager: true, import: 'default', query: '?url' });
const takes = new Map<string, string[]>();
for (const [path, url] of Object.entries(clips).sort()) {
  const voice = /voices\/(.+)\.\d+\.m4a$/.exec(path)![1];
  takes.set(voice, [...(takes.get(voice) ?? []), url]);
}

const $ = (id: string): HTMLElement => document.getElementById(id)!;
const asked = new URLSearchParams(location.search), log = new Log((() => { try { return localStorage; } catch { return null; } })());
let large = asked.get('size') === 'large', loud = !asked.has('quiet'), voices: Voices | null = null, goalTimer = 0;

function open(id: string): void {
  const [, , , picture] = SHOWN.find((s) => s[0] === id)!;
  if (loud && !voices && takes.size) voices = new Voices(new AudioContext(), (v) => takes.get(v) ?? []);
  $('place').style.backgroundImage = `url("${picture}")`;
  document.body.classList.add('talking');
  $('goal').classList.remove('on');
  const box = new TalkBox(TALKS[id], {
    log, voices: loud ? voices : null, known: KNOWN,
    over: ({ skipped, chosen: kept, next }) => {
      document.body.classList.remove('talking');
      document.body.dataset.end = JSON.stringify({ skipped, kept });
      if (skipped) say(next);
      $('menu').querySelector<HTMLElement>(`[data-talk="${id}"]`)?.focus({ preventScroll: true });
    },
  });
  box.root.classList.toggle('large', large);
}
function say(text: string): void {
  $('goal').textContent = text;
  $('goal').classList.add('on');
  clearTimeout(goalTimer);
  goalTimer = window.setTimeout(() => $('goal').classList.remove('on'), 5000);
}
function phone(w: number, h: number): void {
  const over = document.createElement('div'), frame = document.createElement('iframe'), shut = document.createElement('button');
  over.id = 'phone';
  frame.width = String(w); frame.height = String(h);
  frame.title = 'Phone';
  frame.src = `?in${large ? '&size=large' : ''}${loud ? '' : '&quiet'}`;
  shut.textContent = 'Back to the laptop';
  shut.onclick = () => over.remove();
  over.append(frame, shut);
  document.body.append(over);
}
function menu(): void {
  const inside = asked.has('in');
  $('menu').innerHTML = `<h1>Talk</h1><p>One tap, one line. Hold to skip. Nothing moves until you do.</p>
    <div class="talks">${SHOWN.map(([id, name, what]) => `<button data-talk="${id}">${name}<small>${what}</small></button>`).join('')}</div>
    <div class="row"><button data-do="large" aria-pressed="${large}">Large words</button><button data-do="loud" aria-pressed="${loud}">Voices</button>
    ${inside ? '' : '<button data-do="tall">Phone, upright</button><button data-do="wide">Phone, sideways</button>'}</div>`;
}
$('menu').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b?.dataset.talk) open(b.dataset.talk);
  else if (b?.dataset.do === 'large') { large = !large; menu(); }
  else if (b?.dataset.do === 'loud') { loud = !loud; if (!loud) voices?.stop(); menu(); }
  else if (b?.dataset.do === 'tall') phone(402, 874);
  else if (b?.dataset.do === 'wide') phone(874, 402);
});
$('place').style.backgroundImage = `url("${bridge}")`;
menu();
const first = asked.get('talk');
if (first && TALKS[first]) open(first);
