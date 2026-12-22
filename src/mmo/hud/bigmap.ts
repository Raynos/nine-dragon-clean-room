// The big map, on the map key or a tap on the round one: the storey he is on, north up, with everybody and every pin that is known. The game goes
// on under it, and he may walk.
import type { Vec } from '../../core/hook';
import type { Mark, Mmo } from '../state';
import { ASLEEP, chart, COLOUR, FOE, sized, type Ground, type Paper } from './chart';
import { h, say } from './dom';
import type { Seen } from './hud';
import { Plan } from './plan';
import { fights, known } from './target';

/** metres from him to the nearer edge, at least and at most: as much as the floor he is on needs. And how far the ground is cut out */
const LEAST = 11, MOST = 38, HALF = 72, EDGE = 3;
interface Box { x0: number; x1: number; z0: number; z1: number }
/** `want`: metres from the middle to the nearer edge; `from`: where he stood when it was laid out */
interface Look { on: Box; turned: boolean; want: number; from: { x: number; z: number } }
const WORDS: Partial<Record<Mark['kind'], string>> = { goal: 'Goal', giver: 'Work', board: 'Contracts', shop: 'Shop', food: 'Food', activity: 'Activity', view: 'Viewpoint', mission: 'Mission', camp: 'Camp', elite: 'Elite', rare: 'Rare', door: 'Way out', friend: 'Friend', loot: 'Loot' };

export class BigMap {
  readonly root = h('section', 'mmo-map'); on = false;
  private readonly canvas = h('canvas'); private readonly g = this.canvas.getContext('2d')!; private readonly name = h('strong'); private readonly how = h('span'); private readonly found = h('em'); private readonly key = h('footer'); private keyIs = ''; private plan: Plan | null = null; private beat = 0; private reach = 0; private look: Look | null = null; ground: Ground | null = null;
  constructor(private readonly mmo: Mmo, private readonly quest: string) { this.root.append(h('header', '', this.name, this.found, this.how), this.canvas, this.key); this.root.setAttribute('aria-label', 'Map'); this.root.addEventListener('click', () => this.shut()); }
  turn(): void { this.on = !this.on; this.root.classList.toggle('on', this.on); this.reach = 0; this.look = null; if (this.on && this.plan) this.plan.at.x = Infinity; }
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
  shut(): void { if (this.on) this.turn(); }
  draw(dt: number, now: Seen, to: Vec | null, key: string): void {
    if (!this.on) return; this.beat += dt; const { mmo } = this; if (!this.plan) { this.plan = new Plan(HALF, 6); this.plan.light = true; } const { plan } = this, paper = sized(this.canvas), p = now.hero.pos;
    if (!this.look || Math.hypot(p.x - this.look.from.x, p.z - this.look.from.z) > 15) { this.look = this.looks(now, to, paper); }
    plan.follow(now.fight.phys, p, dt, 12, !!now.deck); say(this.name, mmo.area?.name ?? mmo.zone ?? this.quest); say(this.found, (mmo.area?.found ?? []).map((f) => `${f.word} ${f.have}/${f.of}`).join('   '));
    const { want, on, turned } = this.look, least = Math.min(paper.w, paper.h);
    // (in the middle of all that, but never so far from him that he is not on it)
    const near = (mid: number, his: number, side: number): number => { const most = Math.max(0, want * side / least - 5); return Math.max(his - most, Math.min(his + most, mid)); }, mid = { x: near((on.x0 + on.x1) / 2, p.x, turned ? paper.h : paper.w), z: near((on.z0 + on.z1) / 2, p.z, turned ? paper.w : paper.h) };
    const sharp = Math.min(26, least / 2 / want), half = Math.ceil(want * Math.max(paper.w, paper.h) / least + 14 + Math.max(Math.abs(mid.x - p.x), Math.abs(mid.z - p.z)));
    // (cut again as fine as the screen shows it)
    if (sharp / plan.scale > 1.3 || sharp / plan.scale < 0.6) { plan.fit(Math.min(HALF, half), Math.min(sharp, 1900 / half)); plan.follow(now.fight.phys, p, 0, 12); } this.reach = this.reach ? this.reach + (want - this.reach) * Math.min(1, dt * 5) : want;
    say(this.how, key); const ground = now.deck ? this.ground : null; chart(this.g, paper, { ground, reach: ground ? 1.5 * ground.reach : this.reach, mid: ground ? null : mid, yaw: turned && !ground ? -Math.PI / 2 : 0, round: false, plan, now, mmo, to, beat: this.beat });
    const men = now.fight.foes.filter((f) => fights(f) && known(f)), rows: [string, string, boolean][] = [...(men.some((f) => f.awake) ? [['Enemy', FOE, false] as [string, string, boolean]] : []), ...(men.some((f) => !f.awake) ? [['Has not seen you', ASLEEP, false] as [string, string, boolean]] : []), ...(to ? [['Goal', COLOUR.goal, true] as [string, string, boolean]] : []), ...[...new Set(mmo.pins.map((m) => m.kind))].map((m) => [WORDS[m] ?? '', COLOUR[m], m !== 'friend' && m !== 'loot'] as [string, string, boolean])];
    const said = new Set<string>(); for (let i = 0; i < rows.length; i++) if (said.has(rows[i][0])) rows.splice(i--, 1); else said.add(rows[i][0]);
    const is = JSON.stringify(rows); if (is === this.keyIs) return; this.keyIs = is; this.key.replaceChildren(...rows.map(([word, colour, square]) => { const i = h('i', square ? 'square' : ''); i.style.setProperty('--c', colour); return h('span', '', i, word); }));
  }
}
