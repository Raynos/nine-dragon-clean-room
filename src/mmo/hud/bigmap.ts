// The big map, on the map key or a tap on the round one: the storey he is on, north up, with everybody and every pin that is known. The game goes
// on under it, and he may walk.
import type { Vec } from '../../core/hook';
import type { Mark, Mmo } from '../state';
import { ASLEEP, chart, COLOUR, FOE, sized, type Ground } from './chart';
import { h, say } from './dom';
import type { Seen } from './hud';
import { Plan } from './plan';
import { fights, known } from './target';

/** metres from him to the nearer edge, at least and at most: as much as the floor he is on needs. And how far the ground is cut out */
const LEAST = 11, MOST = 38, HALF = 72;
const WORDS: Partial<Record<Mark['kind'], string>> = { goal: 'Goal', giver: 'Work', board: 'Contracts', shop: 'Shop', food: 'Food', activity: 'Activity', view: 'Viewpoint', mission: 'Mission', camp: 'Camp', elite: 'Elite', rare: 'Rare', door: 'Way out', friend: 'Friend', loot: 'Loot' };

export class BigMap {
  readonly root = h('section', 'mmo-map'); on = false;
  private readonly canvas = h('canvas'); private readonly g = this.canvas.getContext('2d')!; private readonly name = h('strong'); private readonly how = h('span'); private readonly found = h('em'); private readonly key = h('footer'); private keyIs = ''; private plan: Plan | null = null; private beat = 0; private reach = 0; ground: Ground | null = null;
  constructor(private readonly mmo: Mmo, private readonly quest: string) { this.root.append(h('header', '', this.name, this.found, this.how), this.canvas, this.key); this.root.setAttribute('aria-label', 'Map'); this.root.addEventListener('click', () => this.shut()); }
  turn(): void { this.on = !this.on; this.root.classList.toggle('on', this.on); this.reach = 0; if (this.on && this.plan) this.plan.at.x = Infinity; }
  shut(): void { if (this.on) this.turn(); }
  draw(dt: number, now: Seen, to: Vec | null, key: string): void {
    if (!this.on) return; this.beat += dt; const plan = (this.plan ??= new Plan(HALF, 6)), { mmo } = this; plan.follow(now.fight.phys, now.hero.pos, dt, 12, !!now.deck);
    say(this.name, mmo.zone ?? mmo.area?.name ?? this.quest); say(this.found, (mmo.area?.found ?? []).map((f) => `${f.word} ${f.have}/${f.of}`).join('   ')); const paper = sized(this.canvas), least = Math.min(paper.w, paper.h), want = Math.max(LEAST, Math.min(MOST, 1.12 * Math.max(plan.wide.x * least / paper.w, plan.wide.z * least / paper.h))); const sharp = Math.min(26, least / 2 / want), half = Math.ceil(want * Math.max(paper.w, paper.h) / least + 14);
    // (cut again as fine as the screen shows it)
    if (sharp / plan.scale > 1.3 || sharp / plan.scale < 0.6) { plan.fit(Math.min(HALF, half), Math.min(sharp, 1900 / half)); plan.follow(now.fight.phys, now.hero.pos, 0, 12); } this.reach = this.reach ? this.reach + (want - this.reach) * Math.min(1, dt * 5) : want;
    say(this.how, key); const ground = now.deck ? this.ground : null; chart(this.g, paper, { ground, reach: ground ? 1.5 * ground.reach : this.reach, yaw: 0, round: false, plan, now, mmo, to, beat: this.beat });
    const men = now.fight.foes.filter((f) => fights(f) && known(f)), rows: [string, string, boolean][] = [...(men.some((f) => f.awake) ? [['Enemy', FOE, false] as [string, string, boolean]] : []), ...(men.some((f) => !f.awake) ? [['Has not seen you', ASLEEP, false] as [string, string, boolean]] : []), ...(to ? [['Goal', COLOUR.goal, true] as [string, string, boolean]] : []), ...[...new Set(mmo.pins.map((m) => m.kind))].map((m) => [WORDS[m] ?? '', COLOUR[m], m !== 'friend' && m !== 'loot'] as [string, string, boolean])];
    const is = JSON.stringify(rows); if (is === this.keyIs) return; this.keyIs = is; this.key.replaceChildren(...rows.map(([word, colour, square]) => { const i = h('i', square ? 'square' : ''); i.style.setProperty('--c', colour); return h('span', '', i, word); }));
  }
}
