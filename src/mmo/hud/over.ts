// What hangs over the heads in the picture: a foe's level, name, health and stagger, and the numbers that fly up where a blow lands.
import { Vector3 } from 'three/webgpu';
import type { FightEvent } from '../../combat/events';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { h, put, say } from './dom';
import type { Seen } from './hud';
import { named, threat } from './target';

/** so many names at most, no further than this (m), and one who has not seen him only from near by */
const NAMES = 8, FAR = 32, ASLEEP = 16;
/** s a number flies */
const FLIES = 0.95;
interface Plate { el: HTMLElement; level: HTMLElement; name: HTMLElement; hp: HTMLElement; stagger: HTMLElement; foe: Foe | null; seen: boolean; look: number }
interface Number { el: HTMLElement; at: Vec; t: number; dx: number; up: number }

export class Over {
  readonly root = h('div', 'mmo-over'); private readonly plates: Plate[] = []; private readonly free: HTMLElement[] = []; private readonly numbers: Number[] = []; private readonly v = new Vector3(); private side = 1;
  clear(): void { for (const p of this.plates) { p.foe = null; p.el.hidden = true; } for (const n of this.numbers.splice(0)) this.gone(n); }
  private gone(n: Number): void { n.el.remove(); this.free.push(n.el); }

  number(at: Vec, text: string, cls: string): void {
    if (this.numbers.length > 22) this.gone(this.numbers.shift()!); const el = this.free.pop() ?? h('b'); el.className = `mmo-number ${cls}`; el.textContent = text; this.side = -this.side;
    this.root.append(el); this.numbers.push({ el, at: { ...at }, t: 0, dx: this.side * (10 + Math.random() * 22), up: 46 + Math.random() * 16 });
  }
  hears(e: FightEvent, g: Seen): void {
    const over = (f: Foe): Vec => ({ x: f.pos.x, y: f.pos.y + f.kind.height * 0.85, z: f.pos.z });
    if (e.type === 'hit') { const { hit } = e; if (hit.blocked && hit.amount <= 0) this.number(over(hit.foe), 'Blocked', 'word'); else if (hit.amount > 0) this.number({ x: hit.at.x, y: Math.max(hit.at.y, hit.foe.pos.y + 1), z: hit.at.z }, String(Math.round(hit.amount)), hit.crit || hit.behind ? 'crit' : hit.heavy ? 'heavy' : hit.blocked ? 'weak' : ''); }
    else if (e.type === 'hurt' || e.type === 'scathed') { if (e.amount > 0) this.number({ x: g.hero.pos.x, y: g.hero.pos.y + 1.5, z: g.hero.pos.z }, `-${Math.round(e.amount)}`, 'mine'); }
    else if (e.type === 'parry') this.number(e.at, e.precise ? 'Perfect parry' : 'Parried', 'word good'); else if (e.type === 'evade' && e.slip) this.number({ x: g.hero.pos.x, y: g.hero.pos.y + 1.7, z: g.hero.pos.z }, 'Dodged', 'word good'); else if (e.type === 'broken') this.number(over(e.foe), 'Staggered', 'word big');
  }

  draw(dt: number, g: Seen): void {
    const { camera, fight, hero } = g, w = innerWidth, height = innerHeight, v = this.v, at = (x: number, y: number, z: number): boolean => { v.set(x, y, z).project(camera); v.x = (v.x * 0.5 + 0.5) * w; v.y = (0.5 - v.y * 0.5) * height; return v.z < 1 && v.z > -1; };
    const far = (f: Foe): number => Math.hypot(f.pos.x - hero.pos.x, f.pos.y - hero.pos.y, f.pos.z - hero.pos.z), men = fight.foes.filter((f) => f.alive && !f.staged && far(f) < (f.awake ? FAR : ASLEEP)).sort((a, b) => far(a) - far(b)).slice(0, NAMES);
    for (const p of this.plates) if (p.foe && !men.includes(p.foe)) { p.foe = null; p.el.hidden = true; }
    for (const f of men) {
      let p = this.plates.find((x) => x.foe === f) ?? this.plates.find((x) => !x.foe);
      if (!p) { const level = h('b', 'mmo-level'), name = h('span'), hp = h('i'), stagger = h('i'), el = h('div', 'mmo-plate', h('div', '', level, name), h('div', 'bar', hp), h('div', 'bar thin', stagger)); this.root.append(el); this.plates.push((p = { el, level, name, hp, stagger, foe: null, seen: false, look: 0 })); }
      if (p.foe !== f) { p.foe = f; p.look = 0; p.seen = false; say(p.name, f.name); p.el.className = `mmo-plate ${f.rank}${named(f) ? ' named' : ''}`; }
      const top = f.pos.y + f.kind.height + 0.28, on = at(f.pos.x, top, f.pos.z) && v.x > -40 && v.x < w + 40 && v.y > 40 && v.y < height - 40;
      // (nobody is given away through a wall: looked for a few times a second)
      if ((p.look -= dt) <= 0) { p.look = 0.18; const c = camera.position, dx = f.pos.x - c.x, dy = top - 0.4 - c.y, dz = f.pos.z - c.z, l = Math.hypot(dx, dy, dz); p.seen = l < 0.5 || !fight.phys.cast(c.x, c.y, c.z, dx / l, dy / l, dz / l, l - 0.5); }
      p.el.hidden = !on; if (!on) continue; const near = Math.max(0.72, Math.min(1, 1.15 - camera.position.distanceTo(f.pos as Vector3) / 40));
      p.el.classList.toggle('hid', !p.seen); p.el.classList.toggle('asleep', !f.awake); p.el.classList.toggle('broken', f.broken); say(p.level, String(f.level)); p.level.dataset.is = threat(f.level, fight.fighter.level);
      p.el.style.transform = `translate(-50%, -100%) translate(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px) scale(${near.toFixed(2)})`; put(p.hp, 'transform', `scaleX(${Math.max(0, f.hp / f.maxHp).toFixed(3)})`); put(p.stagger, 'transform', `scaleX(${f.stagger.toFixed(3)})`);
    }
    for (const n of [...this.numbers]) {
      if ((n.t += dt) >= FLIES || !at(n.at.x, n.at.y, n.at.z)) { if (n.t >= FLIES) { this.gone(n); this.numbers.splice(this.numbers.indexOf(n), 1); } else n.el.style.opacity = '0'; continue; }
      const k = n.t / FLIES, out = 1 - (1 - k) ** 3, pop = k < 0.12 ? 0.6 + 5 * k : Math.max(1, 1.2 - (k - 0.12) * 1.4); n.el.style.opacity = String(k < 0.6 ? 1 : (1 - k) / 0.4); n.el.style.transform = `translate(-50%, -50%) translate(${(v.x + n.dx * out).toFixed(1)}px, ${(v.y - n.up * out).toFixed(1)}px) scale(${pop.toFixed(2)})`;
    }
  }
}
