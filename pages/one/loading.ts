// What he reads while a place loads: how far it is, and of what. The screen itself stands in index.html, so that it is there before any script; here its numbers
// come in, and it goes along to the next place (stands() in title.ts makes the picture, this hangs the screen into it). Every number is a count of what was truly done:
// files and bytes from the browser's own list (index.html), the rest from src/core/works.ts. Nothing runs by the clock. How many there will be nobody knows
// beforehand: it goes by what this very place took last time, and at a first visit by what it took here (FIRST).
import type { Kind } from '../../src/core/works';
import { browser, type Shelf } from '../../src/zone/saves';
import { LANDMARK, LEVELS, SAYS, TIPS } from './loading-words';

type Part = 'files' | Kind;
export type Counts = Record<Part, number>;
/** what a place took: how many of each (files: bytes), and how far the sum of them was (`share`) after each twentieth of the time */
export interface Took { of: Counts; curve: readonly number[] }
const PARTS: readonly Part[] = ['files', 'streets', 'people', 'shaders', 'lamps'], STEPS = 20;
/** how much of the sum each is. The curve makes time of it, so these only have to be about right */
const WEIGH: Counts = { files: .25, streets: .3, people: .12, shaders: .28, lamps: .05 };
/** the square, opened for the first time (measured on the public page, 23 December 2026: between a fast line and one of 10 Mbit/s), and a journey from there to the next district */
export const FIRST: Took = { of: { files: 43.2e6, streets: 470, people: 25, shaders: 64, lamps: 140 }, curve: [0, .01, .028, .07, .08, .12, .2, .255, .284, .306, .36, .38, .42, .5, .63, .655, .68, .7, .8, .9, .96] };
export const ROAD: Took = { of: { files: 6e6, streets: 260, people: 12, shaders: 30, lamps: 128 }, curve: Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS) };

/** Of so many expected, n are there: 0 to 1. The last tenth is never quite full, however many more come: only whoever knows that all are there may say so */
export const near = (n: number, of: number): number => (of <= 0 ? (n > 0 ? .9 : 0) : n <= of * .9 ? n / of : 1 - .1 * Math.exp(-(n - of * .9) / (of * .1)));
export const share = (n: Counts, of: Counts): number => PARTS.reduce((sum, p) => sum + WEIGH[p] * near(n[p], of[p]), 0);
/** which part of the time that was last time, 0 to 1 */
export function timeOf(sum: number, curve: readonly number[]): number {
  const n = curve.length - 1, i = curve.findIndex((v) => v > sum); if (i < 0) return 1; if (i === 0) return 0; const a = curve[i - 1]!, b = curve[i]!; return (i - 1 + (sum - a) / (b - a)) / n;
}
/** the sums of a load, each with the ms it was seen at, as a curve for the next one */
export function curveOf(seen: readonly (readonly [number, number])[], ms: number): number[] {
  let i = 0; return Array.from({ length: STEPS + 1 }, (_, k) => { while (i < seen.length - 1 && seen[i + 1]![0] <= (ms * k) / STEPS) i++; return k ? seen[i]?.[1] ?? 0 : 0; });
}

interface Came { bytes: number }
interface Page { came?: Came; /** bytes of the city's file, on their way (src/zone/city/early.ts) */ coming?: number; made?: Partial<Record<Kind, number>>; loadFirst?: number }
const page = window as unknown as Page, body = document.body, root = document.documentElement, KEPT = 'nine-dragon loads';
/** what earlier loads took is kept beside the saves: it is there a moment after this file (null until then, or where nothing may be kept) */ let shelf: Shelf | null = null;
/** A partial measurement must never stall the next opening or make the
 * meter jump to 98% before any work arrives. Keep the other good records. */
export function measurements(raw: string | null): Record<string, Took> {
  const kept: Record<string, Took> = {};
  try {
    for (const [key, t] of Object.entries(JSON.parse(raw ?? '{}') as Record<string, Took>)) {
      if (key !== 'page' && !key.startsWith('to ')) continue;
      if (!t?.of || !PARTS.every(p => Number.isFinite(t.of[p]) && t.of[p] >= 0)) continue;
      const c = t.curve;
      if (Array.isArray(c) && c.length === STEPS + 1 && c[0] === 0 && c[STEPS]! > 0 &&
        c.every((v, i) => Number.isFinite(v) && v <= 1 && (!i || v >= c[i - 1]!))) kept[key] = t;
    }
  } catch { /* the first estimate still works */ }
  return kept;
}
const all = (): Record<string, Took> => { try { return measurements(shelf?.getItem(KEPT) ?? null); } catch { return {}; } };
const counts = (): Counts => ({ files: (page.came?.bytes ?? 0) + (page.coming ?? 0), streets: page.made?.streets ?? 0, people: page.made?.people ?? 0, shaders: page.made?.shaders ?? 0, lamps: page.made?.lamps ?? 0 });
// Keep using real work to measure progress, without putting the engine's
// component list in front of the player.
export function loadStage(step: string): string {
  if (/^(begins|waits|)$/.test(step)) return 'Opening the city';
  if (step === 'heads') return 'Preparing the view';
  if (step === 'shaders') return 'Lighting the street';
  if (/^(free|warm|light|beat)/.test(step)) return 'Getting ready';
  return 'Loading the street';
}

const panel = document.getElementById('load')!, blank = panel.cloneNode(true) as HTMLElement;
/** one load, from its first moment to the lifting of its cover */
class Load {
  private readonly was: Counts; private readonly key: string; private last: Took; private readonly seen: [number, number][] = [[0, 0]];
  private readonly at: HTMLElement; private readonly most: Counts = { files: 0, streets: 0, people: 0, shaders: 0, lamps: 0 }; private ms = 0; private then = performance.now(); private timer = 0;
  /** how far, 0 to 1. It only grows */ far = 0;
  constructor(private readonly road: boolean) {
    const zero: Counts = { files: 0, streets: 0, people: 0, shaders: 0, lamps: 0 }, first = document.getElementById('first'), place = first?.dataset.place ?? ''; this.was = road ? counts() : zero;
    this.key = road ? `to ${place}` : 'page'; this.last = this.knows(); clearInterval(page.loadFirst); if (!road) { this.ms = performance.now(); this.far = Number(panel.dataset.far) || 0; }
    let at = first?.querySelector<HTMLElement>('.load') ?? null; if (first && !at) first.append((at = blank.cloneNode(true) as HTMLElement)); this.at = at ?? panel;
    this.names(place); this.timer = window.setInterval(() => this.draw(), 80); this.draw();
  }
  private el(q: string): HTMLElement { return this.at.querySelector<HTMLElement>(q)!; }
  /** what this place took last time, or else what it took here */ private knows(): Took { return all()[this.key] ?? (this.road ? ROAD : FIRST); }
  /** the shelf is there */ learns(): void { this.last = this.knows(); }
  /** The exact district is known only when the save has been read. A
   * mission room has no district levels or street of its own. */
  names(place: string): void {
    const data = document.getElementById('first')?.dataset;
    const local = data?.inside === undefined && LANDMARK[place], levels = local && LEVELS[place];
    this.el('.l-levels').textContent = levels ? `Levels ${levels[0]} to ${levels[1]}` : '';
    const line = !place && SAYS.find((s) => s.of.startsWith(`m${data?.m}/street-before/`));
    this.el('.l-lore b').textContent = local ? 'Landmark' : line ? 'Heard in the street' : 'Tip';
    this.el('.l-lore span').textContent = local || (line ? `“${line.say}”` : TIPS[0]!.say);
  }
  private draw(done = false): void {
    const t = performance.now(), titled = body.classList.contains('titled'), ready = root.dataset.shown === 'yes', step = root.dataset.step ?? ''; /* (while the title waits for him nothing loads: all is there, or on a phone nothing has begun) */ if (!(titled && (ready || step === 'waits'))) this.ms += t - this.then; this.then = t;
    const now = counts(), n = this.most; for (const p of PARTS) n[p] = Math.max(n[p], now[p] - this.was[p]); const { of, curve } = this.last, sum = share(n, of); this.seen.push([this.ms, sum]);
    this.far = done ? 1 : Math.max(this.far, Math.min(.98, timeOf(sum, curve)));
    const percent = String(Math.floor(this.far * 100));
    this.at.dataset.far = String(this.far);
    this.at.style.setProperty('--far', String(this.far));
    this.el('.l-num').firstChild!.textContent = percent;
    this.el('.l-bar').setAttribute('aria-valuenow', percent);
    this.el('.l-now').textContent = done ? 'Ready' : this.road ? 'Travelling' : loadStage(step);
  }
  /** the cover goes */
  ends(): void {
    if (!this.timer) return; clearInterval(this.timer); this.timer = 0; this.draw(true); const of = this.most, end = this.seen.at(-1)![1];
    /* (its sums were taken by the numbers expected: by those that it really took they are others) */ const real = this.seen.map(([ms, s]) => [ms, end ? (s / end) * share(of, of) : 0] as const); try { shelf?.setItem(KEPT, JSON.stringify({ ...all(), [this.key]: { of, curve: curveOf(real, this.ms).map((v) => Number(v.toFixed(3))) } })); } catch { /* then by the first one again */ }
  }
  breaks(): void { clearInterval(this.timer); this.timer = 0; }
}

let load: Load | null = null, been = false;
/** for the title: how far the city behind it is, 0 to 1, and 1 only when it stands there */
export const farNow = (): number => (root.dataset.shown === 'yes' ? 1 : load?.far ?? 0);
const looks = (): void => {
  const on = body.classList.contains('loading'); if (on && !load) { load = new Load(been); been = true; } else if (!on && load) { load.ends(); load = null; }
};
new MutationObserver(looks).observe(body, { attributes: true, attributeFilter: ['class'] }); looks();
new MutationObserver(() => { const place = document.getElementById('first')?.dataset.place; if (load) load.names(place ?? ''); }).observe(body, { attributes: true, attributeFilter: ['data-place', 'data-inside'], subtree: true });
void browser().then((s) => { shelf = s; load?.learns(); });
