// What stands between the player and a world that is not ready: the title at the start, and the same picture for a
// moment whenever a place must be fetched (a death, a train). The title itself is plain HTML and CSS in index.html, so
// it is there before any script; this fills its bar with what is really done, and puts the buttons on it.
//
// The signal that play may begin is `cover.ready()`, called once by the page (world/page.ts): it also fires
// `nine-dragon:ready` on the document. `nine-dragon:play` follows when the player starts, and body.playing is on from then.
export const READY = 'nine-dragon:ready', PLAY = 'nine-dragon:play';
/** the steps of a start, and how much of the bar is full when each is done: shares of the time they take */
export const STEPS = {
  script: [0.08, 'Fetching the city'], engines: [0.24, 'Fetching the city'], plan: [0.34, 'Drawing the streets'],
  dress: [0.6, 'Lighting the lamps'], cells: [0.82, 'Building the streets'], look: [0.98, 'A first look round'],
} as const;
export type Step = keyof typeof STEPS;

const root = (): HTMLElement | null => document.getElementById('title');
const names = Object.keys(STEPS) as Step[];

export interface Choice { name: string; under?: string; sure?: string; go: () => void }

class Cover {
  private full = 0;
  private atMenu = false;
  get choosing(): boolean { return this.atMenu && !this.playing && !this.lost; }
  /** play has begun */
  playing = false;
  /** the cover is up again in the middle of play */
  up = false;

  /** `part` of this step is done (0 to 1) */
  step(step: Step, part = 1): void {
    const i = names.indexOf(step), from = i ? STEPS[names[i - 1]][0] : 0, to = from + (STEPS[step][0] - from) * Math.min(1, Math.max(0, part));
    if (to <= this.full) return;
    this.full = to;
    const next = part < 1 ? step : names[Math.min(names.length - 1, i + 1)], el = root();
    if (!el) return;
    el.querySelector<HTMLElement>('.bar i')!.style.transform = `scaleX(${to.toFixed(3)})`;
    const number = Math.round(to * 100);
    el.querySelector('.bar')!.setAttribute('aria-valuenow', String(number));
    el.querySelector('.percent')!.textContent = number + '%';
    el.querySelector('.say')!.textContent = STEPS[next][1];
  }

  /** the picture is gone for good: nothing on this page can be drawn any more */
  lost = false;

  /** everything is there. With nothing to choose (a bot, a walk in the empty city) it begins by itself */
  ready(choices: readonly Choice[], settings: () => void): void {
    if (this.lost) return;
    document.dispatchEvent(new Event(READY));
    const el = root();
    if (!el || !choices.length) return this.begin(choices[0]);
    this.atMenu = true;
    el.querySelector<HTMLElement>('.bar i')!.style.transform = 'scaleX(1)';
    el.querySelector('.bar')!.setAttribute('aria-valuenow', '100');
    el.querySelector('.percent')!.textContent = '100%';
    const list = el.querySelector<HTMLElement>('.choices')!;
    const button = (name: string, under: string, act: (b: HTMLButtonElement) => void, main = false): HTMLButtonElement => {
      const b = document.createElement('button');
      b.className = main ? 'main' : '';
      b.append(name);
      if (under) b.append(Object.assign(document.createElement('small'), { textContent: under }));
      b.addEventListener('click', () => act(b));
      list.append(b);
      return b;
    };
    const first = choices.map((c, i) => {
      let asked = !c.sure;
      return button(c.name, c.under ?? '', (b) => {
        // (asked twice: it cannot be taken back)
        if (!asked) { asked = true; b.textContent = c.sure!; b.classList.add('sure'); return; }
        c.go();
      }, i === 0);
    })[0];
    button('Settings', '', settings);
    el.classList.add('ready');
    // (for the keys: Enter starts it. A thumb needs no ring round a button)
    if (!matchMedia('(pointer: coarse)').matches && !document.body.classList.contains('touch')) first.focus({ preventScroll: true });
  }
  /** the player is in */
  begin(_by?: Choice): void {
    if (this.playing) return;
    this.playing = true;
    document.body.classList.add('playing');
    root()?.classList.add('gone');
    document.dispatchEvent(new Event(PLAY));
    (document.activeElement as HTMLElement | null)?.blur();
  }
  /** in the middle of play: up while something must be fetched, down when it is there */
  wait(on: boolean): void {
    if (on === this.up || !this.playing) return;
    this.up = on;
    const el = root();
    if (on && el) {
      el.querySelector('.say')!.textContent = 'One moment';
      el.querySelector('.bar')!.removeAttribute('aria-valuenow');
    }
    el?.classList.toggle('wait', on);
    el?.classList.toggle('gone', !on);
  }
  /** it could not start: say so, and let them try again */
  fail(why: string): void { this.stop(`The city did not open. ${why}`, 'Try again'); }
  /** The browser has taken the graphics away (Safari does when memory is short, or after a long sleep): the canvas is black from
   *  now on and only a new page gets another. `kept`: the game was written down just now */
  drop(kept: boolean): void {
    if (this.lost) return;
    this.lost = true;
    document.body.classList.remove('playing');
    document.exitPointerLock?.();
    this.stop(`The browser has dropped the picture. It does that when memory runs short.${kept ? ' Your game is kept: you go on from the last safe place you stood.' : ''}`, 'Open the city again');
  }
  private stop(say: string, again: string): void {
    const el = root();
    if (!el) return;
    el.classList.remove('gone', 'wait');
    el.classList.add('failed', 'ready');
    el.querySelector('.say')!.textContent = say;
    const b = Object.assign(document.createElement('button'), { textContent: again, className: 'main' });
    b.addEventListener('click', () => location.reload());
    el.querySelector<HTMLElement>('.choices')!.replaceChildren(b);
    if (!document.body.classList.contains('touch')) b.focus({ preventScroll: true });
  }
}
export const cover = new Cover();
