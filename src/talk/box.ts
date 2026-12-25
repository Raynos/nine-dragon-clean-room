// The talk on the screen: the box, the two faces, the replies, Log and Skip. The rules are talk.ts's; this draws them and
// hears the keys, the mouse, the finger and the pad. Sizes are in talk.css, one block for each of the three screens.
import { PEOPLE, portrait } from './book';
import type { Chosen, TalkData } from './data';
import { Log } from './log';
import { NOTHING, Talk, type Said, type Spot } from './talk';
import type { Known } from '../zone/when';
import { talkBox } from '../game/above-box';
import type { Voices } from './voice';
import './talk.css';
import { noClick } from '../ui/no-click';
import { settings } from '../ui/settings';

export interface Over { skipped: boolean; chosen: Chosen; next: string }
export interface BoxOptions {
  log: Log; voices?: Voices | null;
  /** his story so far (zone/when.ts) */
  known?: Known;
  over(end: Over): void;
}
const NEXT = new Set(['KeyE', 'Space', 'Enter', 'NumpadEnter']);
const PAD = { yes: 0, log: 3, up: 12, down: 13 } as const;
const seconds = (): number => performance.now() / 1000;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** the portraits that are here already: they stand there in the same picture as the words */ const loaded = new Set<string>(), wanted = new WeakMap<HTMLElement, string | null>();
/** The frame comes with its portrait: on a slow line it stood there empty beside the first words. If the portrait never comes, there is no frame */
function shows(side: HTMLElement, url: string | null): void {
  const here = (): void => { side.style.backgroundImage = `url("${url!}")`; side.classList.add('here'); };
  wanted.set(side, url); if (url && loaded.has(url)) { here(); return; } side.classList.remove('here'); if (!url) return;
  const asks = (rests: readonly number[]): void => { const img = new Image(); img.onload = () => { loaded.add(url); if (wanted.get(side) === url) here(); }; /* (the line broke: once more, as long as whoever it is still speaks) */ img.onerror = () => { if (rests.length) setTimeout(() => { if (wanted.get(side) === url) asks(rests.slice(1)); }, rests[0]); }; img.src = url; }; asks([500, 2000, 5000]);
}

export class TalkBox {
  readonly root = el('div', 'talk');
  readonly talk: Talk;
  private readonly name = el('div', 'talk-name');
  private readonly answered = el('div', 'talk-answered');
  private readonly words = el('p', 'talk-words');
  private readonly go = el('i', 'talk-go');
  private readonly replies = el('div', 'talk-replies');
  private readonly faces = { them: el('div', 'talk-face them'), hero: el('div', 'talk-face hero') };
  private readonly skipButton = el('button', 'talk-skip', 'Skip');
  private readonly logButton = el('button', 'talk-log', 'Log');
  private sheet: HTMLElement | null = null;
  private readonly off = new AbortController();
  private frame = 0;
  private padWas: readonly boolean[] = [];

  constructor(data: TalkData, private readonly o: BoxOptions, home: HTMLElement = document.body) {
    const box = el('div', 'talk-box'), low = el('div', 'talk-low'), top = el('div', 'talk-top');
    this.words.setAttribute('aria-live', 'polite');
    this.replies.setAttribute('role', 'group');
    this.replies.setAttribute('aria-label', 'Your reply');
    this.go.setAttribute('aria-hidden', 'true');
    box.append(this.name, this.answered, this.words, this.go);
    low.append(this.faces.them, this.replies, box, this.faces.hero);
    top.append(this.logButton, this.skipButton);
    this.root.append(low, top);
    // (the lens keeps the faces above it: game/above-box.ts)
    if (typeof ResizeObserver !== 'undefined') { const size = new ResizeObserver(() => { if (low.isConnected) talkBox.top = low.getBoundingClientRect().top / innerHeight; }); size.observe(low); size.observe(document.documentElement); this.off.signal.addEventListener('abort', () => { size.disconnect(); talkBox.top = 1; }); }
    for (const b of [this.skipButton, this.logButton]) b.type = 'button';
    home.append(this.root);
    this.talk = new Talk(data, o.known ?? NOTHING, seconds(), {
      line: (said, after) => this.show(said, after),
      replies: () => this.offer(),
      hush: () => { this.o.voices?.stop(); this.root.classList.add('hush'); },
      over: (end) => this.close(end),
    });
    o.voices?.warm(voicesOf(data));
    this.listen();
    const beat = (): void => { this.tick(); if (!this.talk.over) this.frame = requestAnimationFrame(beat); };
    beat();
  }

  private show(said: Said, after?: Said): void {
    const who = PEOPLE[said.who], hero = !!who?.hero;
    this.name.textContent = who?.name ?? said.who;
    if (who?.han) { const han = el('span', 'talk-han', who.han); han.lang = 'zh-Hant'; this.name.append(han); }
    this.words.textContent = said.text;
    if (said.han) { const han = el('span', 'talk-spoken', said.han); han.lang = 'zh-Hant'; this.words.prepend(han); }
    this.answered.textContent = after?.text ?? '';
    this.replies.replaceChildren();
    this.root.classList.remove('asks', 'red', 'hush');
    this.root.classList.toggle('his', hero);
    const side = hero ? this.faces.hero : this.faces.them, url = portrait(said.who, said.face);
    // (a stranger has no face, so nobody else's stays up in their place, nor beside their words)
    this.root.classList.toggle('faceless', !url); shows(side, url);
    this.faces.hero.classList.toggle('speaks', hero);
    this.faces.them.classList.toggle('speaks', !hero);
    void this.o.voices?.say(...(after ? [after.voice, said.voice] : [said.voice]));
  }

  private offer(): void {
    const choice = this.talk.choice!;
    this.root.classList.remove('hush');
    this.root.classList.add('asks');
    this.root.classList.toggle('red', !!choice.changes);
    this.replies.replaceChildren(...choice.replies.map((r, i) => {
      const b = el('button', 'talk-reply'), n = el('b', '', String(i + 1)), t = el('span', '', r.text);
      b.type = 'button';
      b.append(n, t);
      if (choice.changes) b.append(el('small', '', 'Hold'));
      noClick(b);
      return b;
    }));
  }

  private listen(): void {
    const { signal } = this.off, on = { signal, capture: true } as const;
    const replyAt = (t: EventTarget | null): number => [...this.replies.children].indexOf((t as HTMLElement | null)?.closest?.('.talk-reply') as Element);
    this.root.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const t = e.target as HTMLElement, spot: Spot = { x: e.clientX, y: e.clientY };
      if (this.sheet || t.closest('.talk-top')) return;
      e.preventDefault();
      const i = replyAt(t);
      if (i >= 0) this.talk.pick(i, seconds(), spot); else this.talk.press(seconds(), spot);
    }, { signal });
    /* (a tap for the next line, which may be the last. The buttons at the top and the sheet of what was said want their click) */ noClick(this.root, (e) => !this.sheet && !(e.target as HTMLElement).closest('.talk-top'));
    for (const up of ['pointerup', 'pointercancel', 'blur'] as const) addEventListener(up, () => this.talk.release(), { signal });
    this.root.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    this.root.addEventListener('wheel', (e) => { if (e.deltaY < -20 && !this.sheet) this.openLog(); }, { signal, passive: true });
    this.skipButton.addEventListener('click', () => { this.o.voices?.stop(); this.talk.skip(); }, { signal });
    this.logButton.addEventListener('click', () => (this.sheet ? this.closeLog() : this.openLog()), { signal });
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.body.classList.contains('paused')) return; // (the menu's: Enter on "Go on" must not turn the talk's page as well)
      if (this.sheet) { if (e.code === 'Escape' || e.code === 'KeyL') { e.preventDefault(); e.stopPropagation(); this.closeLog(); } return; }
      const onTop = (document.activeElement as HTMLElement | null)?.closest('.talk-top'), n = /^(?:Digit|Numpad)([1-3])$/.exec(e.code);
      // Tab goes to Log and Skip, and there Enter and Space are theirs. Escape is the game's pause.
      if (e.code === 'Escape' || e.code === 'Tab' || (onTop && e.code !== 'KeyE')) return;
      const by = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0, ours = NEXT.has(e.code) || !!n || !!by || e.code === 'KeyL';
      // (his own key for the pause goes through as Escape does, unless he has put it on one of the talk's)
      if (!ours && e.code === (settings.keys.pause ?? 'KeyP')) return;
      e.stopPropagation();
      if (!ours) return;
      e.preventDefault();
      if (e.repeat) return;
      if (by) this.talk.light(by);
      else if (e.code === 'KeyL') this.openLog();
      else if (n) this.talk.pick(Number(n[1]) - 1, seconds());
      else this.yes();
    }, on);
    addEventListener('keyup', (e) => { if (NEXT.has(e.code) || /^(?:Digit|Numpad)[1-3]$/.test(e.code)) this.talk.release(); }, on);
  }
  /** the button that goes on: the next line, or the reply that the arrows have lit */
  private yes(): void {
    const { talk } = this, focused = [...this.replies.children].indexOf(document.activeElement as Element), i = talk.lit >= 0 ? talk.lit : focused;
    if (talk.choice && i >= 0) talk.pick(i, seconds()); else talk.press(seconds());
  }

  private tick(): void {
    this.readPad();
    const now = seconds(), { talk } = this;
    talk.tick(now);
    if (talk.over) return;
    this.root.style.setProperty('--skip', String(talk.skipFilled(now)));
    this.skipButton.disabled = !talk.canSkip;
    [...this.replies.children].forEach((b, i) => {
      (b as HTMLElement).style.setProperty('--full', String(talk.filled(i, now)));
      b.classList.toggle('lit', talk.lit === i);
    });
  }
  private readPad(): void {
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    if (!pad) return;
    const down = pad.buttons.map((b) => b.pressed), stick = pad.axes[1] ?? 0;
    down[PAD.up] ||= stick < -0.6;
    down[PAD.down] ||= stick > 0.6;
    const hit = (i: number): boolean => down[i] && !this.padWas[i];
    if (this.sheet) { if (hit(PAD.log) || hit(1)) this.closeLog(); }
    else {
      if (hit(PAD.up)) this.talk.light(-1);
      if (hit(PAD.down)) this.talk.light(1);
      if (hit(PAD.log)) this.openLog();
      if (hit(PAD.yes)) this.yes();
    }
    if (!down[PAD.yes] && this.padWas[PAD.yes]) this.talk.release();
    this.padWas = down;
  }

  /** it lies over the talk, and the talk waits under it. A tap on a line says it again */
  private openLog(): void {
    this.sheet = logSheet([...this.o.log.lines, ...this.talk.said], (voice) => void this.o.voices?.say(voice), () => this.closeLog());
    this.root.append(this.sheet);
    this.sheet.querySelector('ol')!.scrollTop = 1e9;
    this.sheet.querySelector<HTMLElement>('.talk-shut')!.focus({ preventScroll: true });
  }
  private closeLog(): void { this.o.voices?.stop(); this.sheet?.remove(); this.sheet = null; }

  private close(end: Over): void {
    for (const s of this.talk?.said ?? []) this.o.log.add(s);
    this.o.log.keep();
    this.remove();
    this.o.over(end);
  }
  /** broken off from outside, with nothing changed */
  remove(): void {
    cancelAnimationFrame(this.frame);
    this.off.abort();
    this.o.voices?.stop();
    this.root.remove();
  }
}

/** every line and reply that has a voice */
export function voicesOf(data: TalkData): string[] {
  const out: string[] = [];
  const walk = (steps: TalkData['steps']): void => {
    for (const s of steps) {
      if ('who' in s) out.push(`${data.id}.${s.id}`);
      else if ('choice' in s) for (const r of s.replies) { if (!r.deed && !r.silent) out.push(`${data.id}.${s.choice}.${r.id}`); walk(r.then ?? []); }
    }
  };
  walk(data.steps);
  return out;
}

/** the log as a sheet: here over a talk, and in the quest page */
export function logSheet(lines: readonly Said[], say: (voice: string) => void, shut: () => void): HTMLElement {
  const sheet = el('section', 'talk-sheet'), list = el('ol', ''), head = el('header', ''), close = el('button', 'talk-shut', 'Close');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'What was said');
  close.type = 'button';
  close.addEventListener('click', shut);
  head.append(el('h2', '', 'What was said'), close);
  let talk = '';
  for (const s of lines) {
    const item = el('li', s.reply ? 'reply' : ''), b = el('button', '');
    if (s.talk !== talk && talk) item.classList.add('new');
    talk = s.talk;
    b.type = 'button';
    b.append(el('b', '', PEOPLE[s.who]?.name ?? s.who), el('span', '', s.text));
    b.addEventListener('click', () => say(s.voice));
    item.append(b);
    list.append(item);
  }
  if (!lines.length) list.append(el('li', 'none', 'Nobody has said anything yet.'));
  sheet.append(head, list);
  return sheet;
}
