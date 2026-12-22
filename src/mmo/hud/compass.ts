// Top right: the round map, turned the way he looks, with the streets he can walk, foes, pins, the goal and north on its rim; the place's name
// under it; then the quest with its goal and how far that is, and what else he has taken on.
import type { Vec } from '../../core/hook';
import type { Mark, Mmo } from '../state';
import { h, say } from './dom';
import type { Seen } from './hud';
import { Plan } from './plan';
import { named } from './target';

/** metres from the middle to the rim, and how much further the ground is cut out */
const REACH = 26, MORE = 14, SCALE = 5;
const COLOUR: Record<Mark['kind'], string> = { goal: '#f7cf6b', giver: '#f7cf6b', board: '#f7cf6b', shop: '#8fd8c4', camp: '#e5623f', elite: '#ff8a3c', rare: '#c08cff', door: '#d9cbb0', friend: '#7fd08a', loot: '#fff1c9' };

export class Compass {
  readonly root = h('aside', 'mmo-side'); readonly plan = new Plan(REACH + MORE, SCALE); readonly canvas = h('canvas', 'mmo-round');
  private readonly g = this.canvas.getContext('2d')!; private readonly zone = h('div', 'mmo-zone'); private readonly quest = h('strong', 'mmo-quest'); private readonly far = h('span', 'mmo-far'); private readonly fight = h('p', 'mmo-fight'); private readonly tasks = h('div', 'mmo-tasks'); private tasksAre = ''; private size = 0; private beat = 0;
  constructor(private readonly mmo: Mmo, o: { quest: string; goal: HTMLElement }) {
    this.canvas.setAttribute('role', 'img'); this.canvas.setAttribute('aria-label', 'Map of what is round you'); this.quest.textContent = o.quest;
    this.root.append(h('div', 'mmo-disc', this.canvas), this.zone, h('div', 'mmo-track', h('div', 'mmo-main', this.quest, this.far), o.goal, this.fight, this.tasks));
  }
  draw(dt: number, now: Seen, to: Vec | null, comes: Vec | null = null): void {
    const { hero, cam, fight } = now, p = hero.pos, { mmo, g } = this; this.beat += dt; this.plan.follow(fight.phys, p, dt, MORE - 4, !!now.deck);
    const box = this.canvas.clientWidth || 150, dpr = Math.min(2, devicePixelRatio || 1), size = Math.round(box * dpr); if (size !== this.size) { this.size = size; this.canvas.width = this.canvas.height = size; }
    const r = size / 2, k = (r - 5 * dpr) / REACH, yaw = cam.look.yaw, c = Math.cos(yaw), s = Math.sin(yaw), rim = r - 9 * dpr, on = (at: Vec): [number, number, number] => { const x = (at.x - p.x) * k, z = (at.z - p.z) * k; return [r + x * c - z * s, r + x * s + z * c, Math.hypot(x, z)]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size, size); g.save(); g.beginPath(); g.arc(r, r, r - 3 * dpr, 0, 7); g.clip(); g.fillStyle = '#0c0a0c'; g.fillRect(0, 0, size, size);
    g.translate(r, r); g.rotate(yaw); const { picture, at, half, scale } = this.plan, m = k / scale; g.drawImage(picture, (at.x - half - p.x) * k, (at.z - half - p.z) * k, picture.width * m, picture.height * m); g.setTransform(1, 0, 0, 1, 0, 0);
    const shade = g.createRadialGradient(r, r, r * 0.55, r, r, r); shade.addColorStop(0, '#0000'); shade.addColorStop(1, '#000a'); g.fillStyle = shade; g.fillRect(0, 0, size, size); g.restore();
    const dot = (x: number, y: number, w: number, fill: string, square = false): void => { g.beginPath(); if (square) { g.moveTo(x, y - w); g.lineTo(x + w, y); g.lineTo(x, y + w); g.lineTo(x - w, y); g.closePath(); } else g.arc(x, y, w, 0, 7); g.fillStyle = fill; g.strokeStyle = '#0b0809'; g.lineWidth = 1.6 * dpr; g.stroke(); g.fill(); };
    /** on another storey: a small arrow says up or down */ const storey = (x: number, y: number, dy: number, fill: string): void => { if (Math.abs(dy) < 2.6) return; const d = dy > 0 ? -1 : 1; g.beginPath(); g.moveTo(x - 3 * dpr, y + d * 6 * dpr); g.lineTo(x + 3 * dpr, y + d * 6 * dpr); g.lineTo(x, y + d * 10 * dpr); g.closePath(); g.fillStyle = fill; g.fill(); };
    const pin = (q: Mark): void => { let [x, y, d] = on(q.at); const out = d > rim; if (out && !(q.rim ?? q.kind === 'goal')) return; if (out) { x = r + (x - r) * rim / d; y = r + (y - r) * rim / d; } const fill = q.back ? '#8a8178' : COLOUR[q.kind], w = (q.kind === 'goal' ? 5.4 + 0.7 * Math.sin(this.beat * 4) : 4.4) * dpr; dot(x, y, w, fill, q.kind !== 'friend' && q.kind !== 'loot'); if (!out) storey(x, y, q.at.y - p.y, fill); };
    for (const q of mmo.marks) pin(q);
    for (const f of fight.foes) if (f.alive && !f.staged) { const [x, y, d] = on(f.pos); if (d > rim) continue; const fill = f.awake ? '#ff4a35' : '#c9674f', big = named(f) || f.rank !== 'common'; g.globalAlpha = f.awake ? 1 : 0.75; dot(x, y, (big ? 5 : 3.5) * dpr, fill, big); storey(x, y, f.pos.y - p.y, fill); g.globalAlpha = 1; }
    if (to) pin({ id: 'to', kind: 'goal', at: to });
    // him: an arrow the way his body stands
    const face = hero.facing, fx = Math.sin(face), fz = Math.cos(face), hx = fx * c - fz * s, hz = fx * s + fz * c, a = 7.5 * dpr; g.beginPath(); g.moveTo(r + hx * a, r + hz * a); g.lineTo(r - hx * a * 0.7 - hz * a * 0.62, r - hz * a * 0.7 + hx * a * 0.62); g.lineTo(r - hx * a * 0.28, r - hz * a * 0.28); g.lineTo(r - hx * a * 0.7 + hz * a * 0.62, r - hz * a * 0.7 - hx * a * 0.62); g.closePath(); g.strokeStyle = '#0b0809'; g.lineWidth = 2.4 * dpr; g.stroke(); g.fillStyle = '#fff6e2'; g.fill();
    const nx = r + s * (r - 9 * dpr), nz = r - c * (r - 9 * dpr); g.beginPath(); g.arc(nx, nz, 7.5 * dpr, 0, 7); g.fillStyle = '#120d0e'; g.fill(); g.strokeStyle = '#d3a650'; g.lineWidth = 1.2 * dpr; g.stroke(); g.fillStyle = '#ffe2a0'; g.font = `700 ${9.5 * dpr}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', nx, nz + 0.5 * dpr);
    say(this.zone, mmo.zone ?? ''); const d = to ? Math.hypot(to.x - p.x, to.y - p.y, to.z - p.z) : 0; say(this.far, to ? `${Math.round(d)} m${to.y - p.y > 2.6 ? ' up' : to.y - p.y < -2.6 ? ' down' : ''}` : ''); this.drawFight(now, comes); this.drawTasks(p);
  }
  /** what a fight asks of him, counted: how many are left here, or how many are on their way and how far off */
  private drawFight(now: Seen, comes: Vec | null): void {
    const p = now.hero.pos, men = now.fight.foes.filter((f) => f.alive && f.awake && !f.staged), far = (q: Vec): number => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), here = men.filter((f) => far(f.pos) < 14), names = new Set(men.map((f) => f.name)), who = names.size === 1 ? [...names][0] : 'Enemies';
    say(this.fight, men.length === 1 && named(men[0]) ? `Beat ${men[0].name}` : here.length ? `${who}: ${men.length} left` : men.length ? `${who}: ${men.length} on the way, ${Math.round(Math.min(...men.map((f) => far(f.pos))))} m` : comes ? `More are coming, ${Math.round(far(comes))} m` : ''); this.fight.hidden = !this.fight.textContent;
  }
  private drawTasks(p: Vec): void {
    const far = (at?: Vec | null): string => (at ? `${Math.round(Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z))} m` : ''), is = JSON.stringify(this.mmo.tasks.map((t) => [t, far(t.at)])); if (is === this.tasksAre) return; this.tasksAre = is;
    this.tasks.replaceChildren(...this.mmo.tasks.slice(0, 3).map((t) => h('section', t.kind, h('div', 'mmo-main', h('strong', 'mmo-quest', t.name), h('span', 'mmo-far', far(t.at))), ...t.lines.map((l) => h('p', l.done ? 'done' : '', l.text, ...(l.of !== undefined ? [h('b', '', `${l.have ?? 0}/${l.of}`)] : []))))));
  }
}
