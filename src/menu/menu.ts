// The menus: one page over another, worked the same way by keyboard, gamepad and touch. A page is data (data.ts).
// It hears its keys before the game does, and stops them there. The game stands still behind it: that is the owner's to do.
import { isLive, type Live, type Page, type Pick, type Row, type Slide } from './data';
import { PadReader, type PadLike, type Word } from './pad';
import './menu.css';

export type Heard = 'move' | 'pick' | 'back';
export interface MenuOptions {
  /** for the sounds */
  tell?: (what: Heard) => void;
  /** Escape, B or Back on a first page. Without it nothing happens there */
  leave?: () => void;
  /** where a page stands: over the game, or over the title's picture */
  look?: 'title' | 'pause';
}

const KEYS: Readonly<Record<string, Word>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', KeyE: 'ok', Escape: 'back', Backspace: 'back' };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const nameOf = (r: Live): string => ('go' in r ? r.go : 'act' in r ? r.act : 'slide' in r ? r.slide : 'pick' in r ? r.pick : r.key);

export class Menu {
  readonly root = el('div', 'menu');
  private readonly stack: { page: Page; at: string | null; scroll: number }[] = [];
  private rows: { row: Row; el: HTMLElement }[] = [];
  /** the row he is on */
  private at: string | null = null;
  private waits: { row: Extract<Row, { key: string }>; news?: string } | null = null;
  private news = '';
  private holding: { row: Extract<Row, { act: string }>; el: HTMLElement; by: 'key' | 'pad' | 'touch'; since: number } | null = null;
  private readonly pad = new PadReader();
  private frame = 0;
  private open_ = true;
  private deaf = false;
  /** something lies over it, such as a scene: it stays where it is and hears nothing until that is gone */
  get asleep(): boolean { return this.deaf; }
  set asleep(on: boolean) { this.deaf = on; this.drop(); if (!on && this.open_) this.focus(false); }
  /** one line at the foot of the page */
  say(text: string): void { this.news = text; this.draw(); }

  constructor(first: Page, private readonly o: MenuOptions = {}, home: HTMLElement = document.body) {
    this.root.classList.add(o.look ?? 'pause');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    home.append(this.root);
    addEventListener('keydown', this.key, true);
    addEventListener('keyup', this.up, true);
    addEventListener('pointerup', this.lift, true);
    addEventListener('pointercancel', this.lift, true);
    addEventListener('blur', this.lift);
    this.show(first);
    const loop = (): void => {
      if (!this.open_) return;
      const now = performance.now() / 1000;
      for (const word of this.pad.read(navigator.getGamepads?.() as readonly (PadLike | null)[] ?? [], now)) { if (this.deaf) continue; this.root.classList.add('led'); this.word(word, 'pad'); }
      this.hold(now);
      if (this.open_) this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  get page(): Page { return this.stack.at(-1)!.page; }
  /** the row he is on, by its words */
  get on(): string | null { return this.at; }

  show(page: Page): void {
    const was = this.stack.at(-1);
    if (was) { was.at = this.at; was.scroll = this.list()?.scrollTop ?? 0; }
    this.stack.push({ page, at: null, scroll: 0 });
    this.at = null;
    this.news = '';
    this.draw(true);
  }
  back(): void {
    const { page } = this.stack.at(-1)!;
    this.o.tell?.('back');
    if (page.back) { page.back(); return; }
    if (this.stack.length < 2) { this.o.leave?.(); return; }
    this.stack.pop();
    this.at = this.stack.at(-1)!.at;
    this.news = '';
    this.draw(true);
  }
  shut(): void {
    this.open_ = false;
    cancelAnimationFrame(this.frame);
    removeEventListener('keydown', this.key, true);
    removeEventListener('keyup', this.up, true);
    removeEventListener('pointerup', this.lift, true);
    removeEventListener('pointercancel', this.lift, true);
    removeEventListener('blur', this.lift);
    this.root.remove();
  }

  private list(): HTMLElement | null { return this.root.querySelector('.menu-rows'); }

  // ── drawing ──────────────────────────────────────────────────────────────────────────────────────────────────────
  private draw(anew = false): void {
    if (!this.open_) return;
    const { page, scroll } = this.stack.at(-1)!, list = el('div', 'menu-rows'), top = anew ? scroll : this.list()?.scrollTop ?? 0;
    this.rows = page.rows().map((row) => ({ row, el: this.drawRow(row) }));
    list.append(...this.rows.map((r) => r.el));
    const head = el('header'), h = el('h1', '', page.title);
    if (page.han) { const han = el('span', 'menu-han', page.han); han.lang = 'zh-Hant'; h.append(han); }
    head.append(h);
    if (this.stack.length > 1 || (this.o.leave && !page.first)) {
      const b = el('button', 'menu-back', 'Back');
      b.type = 'button';
      b.tabIndex = -1;
      b.onclick = () => this.back();
      head.append(b);
    }
    this.root.dataset.page = page.id;
    this.root.setAttribute('aria-label', page.title);
    this.root.classList.toggle('new', anew);
    const said = el('p', 'menu-news', this.news);
    said.setAttribute('role', 'status');
    const box = el('div', 'menu-box');
    box.append(head, list, said);
    this.root.replaceChildren(box);
    list.scrollTop = top;
    const live = this.live();
    if (!live.some((r) => nameOf(r.row) === this.at)) this.at = live.length ? nameOf((live.find((r) => 'main' in r.row && r.row.main) ?? live[0]).row) : null;
    this.focus(false);
  }
  private live(): { row: Live; el: HTMLElement }[] { return this.rows.filter((r): r is { row: Live; el: HTMLElement } => isLive(r.row)); }

  private drawRow(row: Row): HTMLElement {
    if ('head' in row) return el('h2', '', row.head);
    if ('text' in row) return el('p', row.bad ? 'bad' : row.quiet ? 'quiet' : '', row.text);
    if ('slide' in row) return this.drawSlide(row);
    if ('pick' in row) return this.drawPick(row);
    const b = el('button', 'menu-row');
    b.type = 'button';
    if ('key' in row) {
      b.append(el('span', '', row.key), el('b', '', this.waits?.row.key === row.key ? 'Press a key' : row.get()));
      b.classList.toggle('waits', this.waits?.row.key === row.key);
    } else {
      b.append(el('span', '', nameOf(row)));
      const note = row.note ?? ('hold' in row && row.hold ? 'Hold' : '');
      if (note) b.append(el('small', '', note));
      b.disabled = !!row.off;
      if ('go' in row) b.classList.add('goes');
      if ('act' in row && row.hold) b.classList.add('held');
    }
    b.onclick = () => { this.on_(row); if (!('act' in row && row.hold)) this.ok(row); };
    if ('act' in row && row.hold) b.onpointerdown = (e) => { if (e.button === 0) { this.on_(row); this.begin(row, b, 'touch'); } };
    b.onpointermove = (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) this.on_(row); };
    return b;
  }
  private drawSlide(row: Slide): HTMLElement {
    const label = el('label', 'menu-row slides'), input = el('input'), out = el('b');
    input.type = 'range';
    input.min = String(row.lo); input.max = String(row.hi); input.step = String(row.step); input.value = String(row.get());
    const say = (): void => { out.textContent = row.say ? row.say(row.get()) : `${Math.round(row.get() * 100)}%`; input.style.setProperty('--at', String((row.get() - row.lo) / (row.hi - row.lo))); };
    input.setAttribute('aria-label', row.slide);
    input.oninput = () => { this.on_(row); row.set(Number(input.value)); say(); };
    label.append(el('span', '', row.slide), input, out);
    say();
    return label;
  }
  private drawPick(row: Pick): HTMLElement {
    const box = el('div', 'menu-row picks'), all = el('div', 'menu-picks');
    box.tabIndex = -1;
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', row.pick);
    for (const [value, text] of row.of) {
      const b = el('button', '', text);
      b.type = 'button';
      b.tabIndex = -1;
      b.setAttribute('aria-pressed', String(row.get() === value));
      b.onclick = () => { this.on_(row); this.o.tell?.('pick'); row.set(value); this.draw(); };
      all.append(b);
    }
    const label = el('span', '', row.pick);
    if (row.note) label.append(el('small', '', row.note));
    box.append(label, all);
    return box;
  }

  /** the light goes to a row, without a sound: a finger or the mouse is there already */
  private on_(row: Live): void { const name = nameOf(row); if (name !== this.at) { this.at = name; this.focus(false); } }
  private focus(scroll: boolean): void {
    for (const { row, el: e } of this.live()) {
      const here = nameOf(row) === this.at;
      e.classList.toggle('on', here);
      if (!here) continue;
      const to = 'slide' in row ? e.querySelector('input')! : e;
      to.focus({ preventScroll: true });
      if (scroll) {
        // (the first row shows what stands over it too)
        if (this.live()[0].el === e) this.list()!.scrollTop = 0; else e.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  // ── what is pressed ──────────────────────────────────────────────────────────────────────────────────────────────
  private readonly key = (e: KeyboardEvent): void => {
    if (this.deaf) return;
    e.stopImmediatePropagation();
    if (this.waits) {
      e.preventDefault();
      if (e.repeat) return;
      const { row } = this.waits;
      this.waits = null;
      this.news = e.code === 'Escape' ? '' : row.set(e.code);
      this.draw();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // (Tab goes from row to row as well)
    const word = e.code === 'Tab' ? (e.shiftKey ? 'up' : 'down') : KEYS[e.code];
    if (!word) return;
    e.preventDefault();
    this.root.classList.add('led');
    if (e.repeat && (word === 'ok' || word === 'back')) return;
    this.word(word, 'key');
  };
  private readonly up = (e: KeyboardEvent): void => { if (this.deaf) return; e.stopImmediatePropagation(); if (this.holding?.by === 'key') this.drop(); };
  private readonly lift = (): void => { if (this.holding && this.holding.by !== 'pad') this.drop(); };

  private word(word: Word, by: 'key' | 'pad'): void {
    if (!this.open_) return;
    if (this.waits) { if (word === 'back') { this.waits = null; this.draw(); } return; }
    if (word === 'back') { this.back(); return; }
    const live = this.live(), n = live.findIndex((r) => nameOf(r.row) === this.at), here = live[n];
    if (word === 'up' || word === 'down') {
      if (!live.length) { this.list()!.scrollBy(0, word === 'up' ? -80 : 80); return; }
      this.at = nameOf(live[(n + (word === 'up' ? -1 : 1) + live.length) % live.length].row);
      this.o.tell?.('move');
      this.focus(true);
      return;
    }
    if (!here) return;
    if (word === 'ok') { if ('act' in here.row && here.row.hold) this.begin(here.row, here.el, by); else this.ok(here.row); return; }
    this.turn(here.row, word === 'left' ? -1 : 1, false);
  }
  /** left and right change what stands there */
  private turn(row: Live, by: number, round: boolean): void {
    if ('slide' in row) {
      const v = Math.min(row.hi, Math.max(row.lo, Math.round((row.get() + by * row.step) / row.step) * row.step));
      if (Math.abs(v - row.get()) < 1e-9) return;
      row.set(Number(v.toFixed(4)));
    } else if ('pick' in row) {
      const i = row.of.findIndex(([v]) => v === row.get()), to = round ? (i + 1) % row.of.length : Math.min(row.of.length - 1, Math.max(0, i + by));
      if (to === i) return;
      row.set(row.of[to][0]);
    } else return;
    this.o.tell?.('move');
    this.draw();
  }
  private ok(row: Live): void {
    if ('slide' in row) return;
    this.o.tell?.('pick');
    if ('pick' in row) { this.turn(row, 1, true); return; }
    this.news = '';
    if ('go' in row) { this.show(row.open()); return; }
    if ('key' in row) { this.waits = { row }; this.draw(); return; }
    row.do();
    this.draw();
  }

  // ── what has to be held ──────────────────────────────────────────────────────────────────────────────────────────
  private begin(row: Extract<Row, { act: string }>, e: HTMLElement, by: 'key' | 'pad' | 'touch'): void { this.holding = { row, el: e, by, since: performance.now() / 1000 }; }
  private drop(): void { this.holding?.el.style.removeProperty('--full'); this.holding = null; }
  private hold(now: number): void {
    const h = this.holding;
    if (!h) return;
    if (h.by === 'pad' && !this.pad.ok) { this.drop(); return; }
    const full = Math.min(1, (now - h.since) / h.row.hold!);
    h.el.style.setProperty('--full', full.toFixed(3));
    if (full < 1) return;
    this.drop();
    this.o.tell?.('pick');
    h.row.do();
    this.draw();
  }
}
