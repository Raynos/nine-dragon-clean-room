// The big map, on the map key or a tap on the round one: the storey he is on, north up, with everybody and every pin that is known. The game
// stands still under it and the mouse is free. One step out is the map of the whole city (city-map.ts).
import type { Vec } from '../../core/hook';
import type { Mark, Mmo } from '../state';
import { ASLEEP, chart, COLOUR, FOE, sized, type Ground, type Paper } from './chart';
import { CityMap, talesOf } from './city-map';
import { h, say } from './dom';
import type { Seen } from './hud';
import type { Hold } from './pane';
import { Plan } from './plan';
import { fights, known } from './target';

/** metres from him to the nearer edge, at least and at most: as much as the floor he is on needs. And how far the ground is cut out */
const LEAST = 11, MOST = 38, HALF = 72, EDGE = 3;
interface Box { x0: number; x1: number; z0: number; z1: number }
/** `want`: metres from the middle to the nearer edge; `from`: where he stood when it was laid out */
interface Look { on: Box; turned: boolean; want: number; from: { x: number; z: number } }
const WORDS: Partial<Record<Mark['kind'], string>> = { stop: 'Travel stop', goal: 'Goal', giver: 'Work', board: 'Contracts', shop: 'Shop', food: 'Food', activity: 'Activity', view: 'Viewpoint', mission: 'Mission', camp: 'Camp', elite: 'Elite', boss: 'Boss', rare: 'Rare', door: 'Way out', friend: 'Friend', loot: 'Loot' };

const CITY = [['You', '#ffffff', false], ['Main quest', '#ffcf5a', true], ['Travel stop', '#63e6d2', false], ['Open', '#e9b95c', true], ['Still closed', '#5d4c42', true]] as const;
/** (its sign is a letter, no dot) */ const TALE = 'Side story';
const button = (word: string, does: () => void): HTMLButtonElement => { const b = h('button', '', word); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); does(); }); return b; };

export class BigMap {
  readonly root = h('section', 'mmo-map'); on = false;
  private readonly canvas = h('canvas'); private readonly g = this.canvas.getContext('2d')!; private readonly name = h('strong'); private readonly how = h('span'); private readonly found = h('em'); private readonly key = h('footer'); private keyIs = ''; private plan: Plan | null = null; private beat = 0; private reach = 0; private look: Look | null = null; ground: Ground | null = null; private point: { x: number; y: number } | null = null; private dots: readonly (readonly number[])[] = [];
  /** the whole city instead of the place he is in */ whole = false; private readonly city: CityMap; private readonly out = button('City', () => this.wide(!this.whole)); private last: { now: Seen; to: Vec | null } | null = null; private readonly ends = new AbortController(); private readonly fingers = new Map<number, { x: number; y: number }>(); private apart = 0;
  /** `still`: holds the game and frees the mouse. Null: the game goes on under it. `closes`: its own keys */
  constructor(private readonly mmo: Mmo, private readonly quest: string, private readonly still: Hold = null, private readonly closes: () => readonly string[] = () => []) {
    this.city = new CityMap(mmo, () => this.shut()); const shut = button('Close', () => this.shut()); shut.classList.add('mmo-x'); this.root.append(h('header', '', this.name, this.found, this.how, this.out, shut), h('div', 'mmo-sheet', this.canvas, this.city.card), this.key); this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Map');
    const at = (e: MouseEvent): { x: number; y: number } => { const b = this.canvas.getBoundingClientRect(), k = this.canvas.width / Math.max(1, b.width); return { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k }; }, { canvas, city } = this;
    // (with the mouse on somebody, or a finger, his name stands there)
    canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const p = at(e); if (this.whole) city.points(p.x, p.y); else this.point = p; }); canvas.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { this.point = null; city.leaves(); } });
    canvas.addEventListener('click', (e) => {
      const p = at(e), far = ([x, y]: readonly number[]): number => Math.hypot(x! - p.x, y! - p.y); if (this.whole) { city.press(p.x, p.y); return; } const [x, y] = this.dots.length ? this.dots.reduce((a, b) => (far(b) < far(a) ? b : a)) : [Infinity, 0];
      this.point = far([x!, y!]) < (26 * canvas.width) / Math.max(1, canvas.clientWidth) ? { x: x!, y: y! } : null; if (!this.point && (e as PointerEvent).pointerType === 'touch') this.shut();
    });
    // (one step out shows the city, one step in the place again: the wheel, or two fingers)
    this.root.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) > 3) this.wide(e.deltaY > 0); }, { passive: false });
    const span = (): number => { const [a, b] = [...this.fingers.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; }, lifts = (e: PointerEvent): void => { this.fingers.delete(e.pointerId); this.apart = 0; };
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.apart = span(); } }); canvas.addEventListener('pointerup', lifts); canvas.addEventListener('pointercancel', lifts);
    canvas.addEventListener('pointermove', (e) => { if (!this.fingers.has(e.pointerId)) return; this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const d = span(); if (!d || !this.apart) return; if (d < this.apart * 0.75) { this.wide(true); this.apart = 0; } else if (d > this.apart * 1.3) { this.wide(false); this.apart = 0; } });
    const o = { capture: true, signal: this.ends.signal }; addEventListener('keydown', (e) => this.press(e), o); addEventListener('keyup', (e) => { if (this.on && this.still) e.stopPropagation(); }, o);
  }
  private press(e: KeyboardEvent): void {
    if (!this.on || !this.still) return; e.stopPropagation(); if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if (e.repeat && !e.code.startsWith('Arrow')) return;
    if (e.code === 'Escape' || this.closes().includes(e.code)) { this.shut(); return; } if (e.code === 'Tab') { this.wide(!this.whole); return; } if (!this.whole) return;
    const to = ({ ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] } as Record<string, [number, number]>)[e.code]; if (to) this.city.step(...to); else if (e.code === 'Enter' || e.code === 'Space') this.city.card.querySelector<HTMLButtonElement>('button:not(:disabled)')?.click();
  }
  /** the whole city, or the place he is in */
  wide(on: boolean): void { if (on === this.whole || (on && !this.mmo.city)) return; this.whole = on; this.point = null; this.look = null; this.reach = 0; this.keyIs = ''; this.root.classList.toggle('whole', on); this.out.textContent = on ? 'Here' : 'City'; if (on) { this.canvas.removeAttribute('style'); this.city.aims(this.last?.to ?? null); this.city.opens(); } }
  turn(): void {
    this.on = !this.on; this.wide(false); this.root.classList.toggle('on', this.on); this.reach = 0; this.look = null; this.point = null; this.fingers.clear(); if (this.on && this.plan) this.plan.at.x = Infinity; this.still?.(this.on); if (!this.on) return;
    /* (at a travel stop he wants to go somewhere: 'open the map here' says the tracker, and the map of the street took him nowhere) */ const { city } = this.mmo; if (city?.go && !city.not && city.stops.some((t) => t.here)) this.wide(true); if (!this.still) return;
    // (under a window that holds the game nobody else draws it)
    let was = performance.now(); const next = (t: number): void => { if (!this.on) return; const dt = Math.min(0.1, Math.max(0, (t - was) / 1000)); was = t; if (this.last) this.paint(dt, this.last.now, this.last.to); requestAnimationFrame(next); }; requestAnimationFrame(next);
  }
  /** a travel stop asks where to */ trip(): void { if (!this.on) this.turn(); this.wide(true); }
  /** for good */ stop(): void { this.shut(); this.ends.abort(); this.last = null; }
  /** what is to be on the sheet: the whole street down to its foot if that fits, else the floor he is on; and every pin that is near enough. A long
   *  street that runs north and south lies on its side on a wide sheet: north is on the left then */
  private looks(now: Seen, to: Vec | null, paper: Paper): Look {
    const plan = this.plan!, p = now.hero.pos, least = Math.min(paper.w, paper.h); plan.over = [...new Set(this.mmo.pins.filter((m) => m.at.y - p.y > 1 && m.at.y - p.y < 40 && Math.hypot(m.at.x - p.x, m.at.z - p.z) < HALF).map((m) => Math.round(m.at.y * 2) / 2))]; if (plan.half !== HALF) plan.fit(HALF, 4); plan.follow(now.fight.phys, p, 0, 0.01);
    const pins = [...this.mmo.pins.map((m) => m.at), ...(to ? [to] : [])].filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < HALF), xs = pins.map((q) => q.x), zs = pins.map((q) => q.z);
    const fits = (box: Box): Look => {
      const on = { x0: Math.min(box.x0, p.x, ...xs), x1: Math.max(box.x1, p.x, ...xs), z0: Math.min(box.z0, p.z, ...zs), z1: Math.max(box.z1, p.z, ...zs) }, x = (on.x1 - on.x0) / 2 + EDGE, z = (on.z1 - on.z0) / 2 + EDGE;
      const flat = least * Math.max(x / paper.w, z / paper.h), side = least * Math.max(z / paper.w, x / paper.h), turned = side * 1.35 < flat; return { on, turned, want: turned ? side : flat, from: { x: p.x, z: p.z } };
    };
    const all = fits(plan.all), is = all.want <= MOST ? all : fits(plan.box); return { ...is, want: Math.max(LEAST, Math.min(MOST, is.want)) };
  }
  /** the window takes the shape of the street: as wide and as high as there is room, and no more black round it than it needs */
  private frames({ on, turned }: Look): void {
    const x = on.x1 - on.x0 + 2 * EDGE, z = on.z1 - on.z0 + 2 * EDGE, shape = turned ? z / x : x / z, low = innerHeight <= 500, small = innerWidth <= 700 || low, wide = small ? this.root.clientWidth - 24 : Math.min(innerWidth - 80, 1500), high = low ? innerHeight - 104 : innerHeight * 0.68;
    const w = small ? wide : Math.max(Math.min(560, wide), Math.min(wide, high * shape)); this.canvas.style.width = `${Math.round(w)}px`; this.canvas.style.height = `${Math.round(Math.max(Math.min(300, high), Math.min(high, w / shape)))}px`;
  }
  shut(): void { if (this.on) this.turn(); }
  draw(dt: number, now: Seen, to: Vec | null): void { this.last = { now, to }; if (this.on && !this.still) this.paint(dt, now, to); }
  private paint(dt: number, now: Seen, to: Vec | null): void {
    this.out.hidden = !this.mmo.city; if (this.whole) { if (!this.mmo.city) { this.wide(false); return; } say(this.name, this.mmo.zone && !this.mmo.area ? this.mmo.zone : 'Nine Dragon'); say(this.found, ''); say(this.how, ''); this.city.aims(to); this.city.draw(this.g, sized(this.canvas), dt); this.legend([...CITY, ...(talesOf(this.mmo).length ? [[TALE, '#ffd76a', false] as const] : []), ...(this.mmo.pins.some((m) => m.kind === 'boss' && m.district) ? [['Boss', COLOUR.boss, false] as const] : [])]); return; }
    this.beat += dt; const { mmo } = this; if (!this.plan) { this.plan = new Plan(HALF, 6); this.plan.light = true; } const { plan } = this, p = now.hero.pos; let paper = sized(this.canvas);
    if (!this.look || Math.hypot(p.x - this.look.from.x, p.z - this.look.from.z) > 15) { const first = !this.look; this.look = this.looks(now, to, paper); if (first) { this.frames(this.look); paper = sized(this.canvas); this.look = this.looks(now, to, paper); } }
    plan.follow(now.fight.phys, p, dt, 12, !!now.deck); say(this.name, mmo.area?.name ?? mmo.zone ?? this.quest); say(this.found, (mmo.area?.found ?? []).map((f) => `${f.word} ${f.have}/${f.of}`).join('   '));
    const { want, on, turned } = this.look, least = Math.min(paper.w, paper.h);
    // (in the middle of all that, but never so far from him that he is not on it)
    const near = (mid: number, his: number, side: number): number => { const most = Math.max(0, want * side / least - 5); return Math.max(his - most, Math.min(his + most, mid)); }, mid = { x: near((on.x0 + on.x1) / 2, p.x, turned ? paper.h : paper.w), z: near((on.z0 + on.z1) / 2, p.z, turned ? paper.w : paper.h) };
    const sharp = Math.min(26, least / 2 / want), half = Math.ceil(want * Math.max(paper.w, paper.h) / least + 14 + Math.max(Math.abs(mid.x - p.x), Math.abs(mid.z - p.z)));
    // (cut again as fine as the screen shows it)
    if (sharp / plan.scale > 1.3 || sharp / plan.scale < 0.6) { plan.fit(Math.min(HALF, half), Math.min(sharp, 1900 / half)); plan.follow(now.fight.phys, p, 0, 12); } this.reach = this.reach ? this.reach + (want - this.reach) * Math.min(1, dt * 5) : want;
    say(this.how, ''); const ground = now.deck ? this.ground : null; this.dots = chart(this.g, paper, { point: this.point, ground, reach: ground ? 1.5 * ground.reach : this.reach, mid: ground ? null : mid, yaw: turned && !ground ? -Math.PI / 2 : 0, round: false, plan, now, mmo, to, beat: this.beat });
    const men = now.fight.foes.filter((f) => fights(f) && known(f)), rows: [string, string, boolean][] = [...(men.some((f) => f.awake) ? [['Enemy', FOE, false] as [string, string, boolean]] : []), ...(men.some((f) => !f.awake) ? [['Has not seen you', ASLEEP, false] as [string, string, boolean]] : []), ...(to ? [['Goal', COLOUR.goal, true] as [string, string, boolean]] : []), ...[...new Set(mmo.pins.map((m) => m.kind))].map((m) => [WORDS[m] ?? '', COLOUR[m], m !== 'friend' && m !== 'loot'] as [string, string, boolean])];
    const said = new Set<string>(); for (let i = 0; i < rows.length; i++) if (said.has(rows[i][0])) rows.splice(i--, 1); else said.add(rows[i][0]);
    this.legend(rows);
  }
  private legend(rows: readonly (readonly [string, string, boolean])[]): void {
    const is = JSON.stringify(rows); if (is === this.keyIs) return; this.keyIs = is; this.key.replaceChildren(...rows.map(([word, colour, square]) => { const i = h('i', word === TALE ? 'call' : square ? 'square' : '', word === TALE ? '!' : ''); i.style.setProperty('--c', colour); return h('span', '', i, word); }));
  }
}
