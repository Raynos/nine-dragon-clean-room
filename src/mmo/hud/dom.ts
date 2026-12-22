// Small helps for the screen's own elements: nothing is written to the page that stands there already, for that is what costs.
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: (Node | string)[]): HTMLElementTagNameMap[K] { const el = document.createElement(tag); if (cls) el.className = cls; el.append(...kids); return el; }
const texts = new WeakMap<HTMLElement, string>(), styles = new WeakMap<HTMLElement, Record<string, string>>();
export function say(el: HTMLElement, text: string): void { if (texts.get(el) === text) return; texts.set(el, text); el.textContent = text; }
export function put(el: HTMLElement, name: string, value: string): void { let s = styles.get(el); if (!s) styles.set(el, (s = {})); if (s[name] === value) return; s[name] = value; el.style.setProperty(name, value); }

/** a bar with its numbers. What was just lost stands there pale for a moment and then runs after */
export class Meter {
  readonly root: HTMLElement; private readonly fill = h('i'); private readonly gone = h('u'); private readonly text = h('span'); private late = 1; private rest = 0;
  constructor(kind: string) { this.root = h('div', `mmo-meter ${kind}`, this.gone, this.fill, this.text); }
  set(now: number, most: number, dt: number, words?: string): void {
    const k = most > 0 ? Math.max(0, Math.min(1, now / most)) : 0;
    if (k >= this.late) { this.late = k; this.rest = 0.35; } else if ((this.rest -= dt) <= 0) this.late = Math.max(k, this.late - dt * 0.9);
    if (k === this.late) this.rest = 0.35;
    put(this.fill, 'transform', `scaleX(${k.toFixed(4)})`); put(this.gone, 'transform', `scaleX(${this.late.toFixed(3)})`); say(this.text, words ?? `${Math.ceil(now)} / ${Math.round(most)}`);
  }
}
