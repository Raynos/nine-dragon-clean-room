// The signs that hang in the picture over people and doors: who has work, whose work is done, where a shop, a meal, a game, a view or a mission is.
// Small from afar, with the name from near by, and behind a wall not there at all. The same small pictures stand on both maps.
import { Vector3 } from 'three/webgpu';
import { PICTURES, picture, type PictureId } from '../../ui/icons';
import type { Mark, Mmo } from '../state';
import { h, say } from './dom';
import type { Seen } from './hud';

/** over whoever stands there (m); how far one is seen, and from where on its name stands with it; how many at most */
const OVER = 2.15, FAR = 45, NAMED = 11, MOST = 12;
/** those that have a sign of their own in the picture. A camp and its men have their names, what fell lies there and shines */
const ART: Partial<Record<Mark['kind'], PictureId>> = { shop: 'coins', food: 'dumplings', activity: 'lantern', board: 'parcel' };
const WORD: Partial<Record<Mark['kind'], string>> = { giver: '!', mission: '!', view: '◉', door: '▲' };
export const glyph = (m: Mark): string | null => (m.kind === 'giver' ? (m.quest === 'running' || m.quest === 'ready' ? '?' : m.quest === 'done' ? null : '!') : m.kind === 'mission' ? '!' : null);

/** the small picture as the maps want it: made once, there from the moment it is ready */
const images = new Map<PictureId, HTMLImageElement>();
export function imageOf(m: Mark): HTMLImageElement | null {
  const id = ART[m.kind]; if (!id) return null; let i = images.get(id); if (!i) { i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${PICTURES[id]}</svg>`)}`; images.set(id, i); }
  return i.complete && i.naturalWidth ? i : null;
}
interface Sign { el: HTMLElement; art: HTMLElement; name: HTMLElement; is: string; seen: boolean; look: number }

export class Signs {
  readonly root = h('div', 'mmo-signs'); private readonly all = new Map<string, Sign>(); private readonly v = new Vector3();
  clear(): void { for (const s of this.all.values()) s.el.remove(); this.all.clear(); }
  draw(dt: number, g: Seen, mmo: Mmo, covered: (x: number, low: number, half: number, tall: number) => boolean): void {
    const { hero, camera, fight } = g, far = (m: Mark): number => Math.hypot(m.at.x - hero.pos.x, m.at.y - hero.pos.y, m.at.z - hero.pos.z);
    // (while he fights only who has something to do with it: the rest is in the way of the blows)
    const now = fight.fighting ? [] : mmo.pins.filter((m) => m.over !== null && !m.done && (ART[m.kind] || WORD[m.kind]) && (m.kind !== 'giver' || m.quest !== 'done') && far(m) < (m.kind === 'door' ? NAMED : FAR)).sort((a, b) => far(a) - far(b)).slice(0, MOST), keep = new Set(now.map((m) => m.id));
    for (const [id, s] of this.all) if (!keep.has(id)) { s.el.remove(); this.all.delete(id); }
    for (const m of now) {
      let s = this.all.get(m.id); if (!s) { const art = h('i'), name = h('span'), el = h('div', 'mmo-sign', name, art); this.root.append(el); this.all.set(m.id, (s = { el, art, name, is: '', seen: false, look: 0 })); }
      const is = `${m.kind} ${m.quest ?? ''}`; if (is !== s.is) { s.is = is; s.el.className = `mmo-sign ${m.kind} ${m.quest ?? ''}`; const id = ART[m.kind]; if (id) s.art.innerHTML = picture(id); else s.art.textContent = glyph(m) ?? WORD[m.kind] ?? ''; }
      const d = far(m), y = m.at.y + (m.over ?? OVER), v = this.v.set(m.at.x, y, m.at.z).project(camera), on = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1; s.el.hidden = !on || covered((v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight, 34, 56); if (s.el.hidden) continue;
      if ((s.look -= dt) <= 0) { s.look = 0.25; const c = camera.position, dx = m.at.x - c.x, dy = y - c.y, dz = m.at.z - c.z, l = Math.hypot(dx, dy, dz); s.seen = l < 0.6 || !fight.phys.cast(c.x, c.y, c.z, dx / l, dy / l, dz / l, l - 0.6); }
      s.el.classList.toggle('hid', !s.seen); say(s.name, d < NAMED ? m.name ?? '' : ''); s.el.style.transform = `translate(-50%, -100%) translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((0.5 - v.y * 0.5) * innerHeight).toFixed(1)}px) scale(${Math.max(0.6, Math.min(1, 1.12 - d / 60)).toFixed(2)})`;
    }
  }
}
