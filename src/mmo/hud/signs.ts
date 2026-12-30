// The signs that hang in the picture over people and doors: who has work, whose work is done, where a shop, a meal, a game, a view or a mission is.
// Small from afar, with the name from near by, and behind a wall not there at all. The same small pictures stand on both maps.
import { Vector3 } from 'three/webgpu';
import { PICTURES, picture, type PictureId } from '../../ui/icons';
import { settings } from '../../ui/settings';
import { thumbLayout } from '../../ui/thumbs';
import type { Mark, Mmo } from '../state';
import { touch, type Box } from './city-map';
import { h, say } from './dom';
import type { Seen } from './hud';

/** over whoever stands there (m); how far one is seen, and from where on its name stands with it; how many at most */
const OVER = 2.15, FAR = 45, NAMED = 11, MOST = 12;
/** The way into a dungeon says what it is, and how strong one should be: from so far away (m), on the same floor, through walls too. (Each lies in a recess or behind a corner: one saw its sign only from straight before it) */
const deep = (m: Mark): boolean => m.kind === 'door' && m.level !== undefined, DEEP = 14, FLOOR = 4;
/** those that have a sign of their own in the picture. A camp and its men have their names, what fell lies there and shines */
const ART: Partial<Record<Mark['kind'], PictureId>> = { shop: 'coins', food: 'dumplings', activity: 'lantern', board: 'parcel' };
const WORD: Partial<Record<Mark['kind'], string>> = { giver: '!', mission: '!', view: '◉', door: '▲', stop: '◆' };
export const glyph = (m: Mark): string | null => (m.kind === 'giver' ? (m.quest === 'running' || m.quest === 'ready' ? '?' : m.quest === 'done' ? null : '!') : m.kind === 'mission' ? '!' : null);

/** the small picture as the maps want it: made once, there from the moment it is ready */
const images = new Map<PictureId, HTMLImageElement>();
export function imageOf(m: Mark): HTMLImageElement | null {
  const id = ART[m.kind]; if (!id) return null; const i = image(id); return i.complete && i.naturalWidth ? i : null;
}
function image(id: PictureId): HTMLImageElement {
  let i = images.get(id); if (!i) { i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${PICTURES[id]}</svg>`)}`; images.set(id, i); }
  return i;
}
/** The letters and small pictures of the round map drawn once, on a paper nobody sees, while the cover still lies over the game: the first letter in this face and the first of each picture take 20 to 40 ms, and fell into the first second of play */
export async function drawsMarks(): Promise<void> {
  const g = document.createElement('canvas').getContext('2d'); if (!g) return; const u = Math.min(2, devicePixelRatio || 1);
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [size, weight, text] of [[12.5, 800, '!?'], [9.5, 700, 'N']] as const) { g.font = `${weight} ${size * u}px system-ui, sans-serif`; g.fillText(text, 20, 20); }
  await Promise.all(Object.values(ART).map(async (id) => { const i = image(id); await i.decode(); g.drawImage(i, 0, 0, 14 * u, 14 * u); }));
}
/** A sign on a phone's thumb buttons, low in the picture: "Tailor" and its coin lay on the blade's, and he saw neither. It goes while it is there, and a dungeon's too; the round map still shows the place.
 *  `x`, `y`: the foot of its drawing (px); `half`, `tall`: how far it reaches */
export function onThumbs(x: number, y: number, half: number, tall: number, w: number, h: number, left = false): boolean {
  if (Math.min(w, h) >= 500) return false; const { attack, dodge, parry, jump, grapple } = thumbLayout(w, h, NO_INSETS, left).buttons;
  return [attack, dodge, parry, jump, grapple].some((d) => !!d && Math.abs(d.x - x) < d.r + half && y > d.y - d.r && y - tall < d.y + d.r);
}
const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 } as const;
interface Sign { el: HTMLElement; art: HTMLElement; name: HTMLElement; is: string; seen: boolean; look: number }

/** a sign in the picture: the foot of its small drawing, how large it is drawn, the name it would like, and whether it has it now */
export interface Hung { x: number; y: number; scale: number; name: string; /** height of the drawing (px) */ art: number; had: boolean; /** px that its name stands beside its drawing (`slid`) */ slid?: number }
/** A name whole in the picture: over a sign near the edge of a phone "The Odds" lost its first letters. So far does it move aside from over its drawing (px); `wide`: the picture's width */
export const slid = (x: number, name: string, scale: number, wide: number): number => { const half = name.length * 4 * scale + 6; return half * 2 > wide ? 0 : Math.max(half, Math.min(wide - half, x)) - x; };
/** Who may have his name, the nearest given first: a name that would touch the name or the drawing of a nearer one stays away, and only its drawing is left.
 *  One that is away comes back only with some room to spare, so that none flickers as he walks */
export function mayName(all: readonly Hung[]): boolean[] {
  const taken: Box[] = [];
  return all.map(({ x, y, scale, name, art, had, slid: off = 0 }) => {
    const own: Box = { x, foot: y, half: (art / 2) * scale, high: art * scale }, said: Box = { x: x + off, foot: y - (art + 3) * scale, half: name.length * 4 * scale, high: 19 * scale };
    const may = !!name && !taken.some((b) => touch(said, b, had ? 2 : 10)); taken.push(own); if (may) taken.push(said); return may;
  });
}

/** What a passer-by says never lies over the box with his goals (upper right): it hangs lower then, right under it. `x`, `y`: its middle and its lower edge; `half`, `tall`: half its width, its height (px) */
export const lower = (x: number, y: number, half: number, tall: number, box: { left: number; bottom: number } | null): number => (box && x + half > box.left - 4 && y - tall < box.bottom + 6 ? box.bottom + tall + 6 : y);
/** Keep each arrow on its destination. Move the bubble the shortest clear
 * distance, reserving a little extra space underneath for its tail. */
export function clearSpeech(line: Box, goals: readonly Box[], blocked: (b: Box) => boolean): Box {
  if (!goals.some(g=>touch(line,g,6))) return line;
  let best = line, distance = Infinity;
  const tryAt = (x: number, foot: number) => {
    const dx = Math.abs(x-line.x), d = dx+Math.abs(foot-line.foot);
    if (d>=distance || d>line.high+70 || (dx>0 && dx>line.half-18)) return;
    const b = { ...line, x, foot };
    if (goals.some(g=>touch(b,g,6)) || blocked(b)) return;
    best = b;
    distance = d;
  };
  for (const g of goals) {
    tryAt(line.x,g.foot-g.high-11);
    tryAt(line.x,g.foot+line.high+7);
    tryAt(g.x-g.half-line.half-7,line.foot);
    tryAt(g.x+g.half+line.half+7,line.foot);
  }
  return best;
}
/** A projected turn may coincide with the route to another destination. Preserve
 * the chosen names and their icons. Move only a colliding name, and leave it
 * in its old position if there is no legible alternative close to its owner. */
export function besideGoals(all: readonly Hung[], shown: readonly boolean[], goals: readonly Box[], blocked: (b: Box) => boolean): number[] {
  const delta: number[] = [];
  if (!goals.length || !all.length) return delta;
  // Most frames have no conflict. Avoid building a second list of occupied
  // rectangles until a displayed name actually reaches an arrow.
  const probe = {x:0,foot:0,half:0,high:0};
  const measure = ({x,y,art,scale,name,slid=0}: Hung) => {
    probe.x = x+slid; probe.foot = y-(art ? art+3 : 0)*scale;
    probe.half = (name.length*4+6)*scale; probe.high = 20*scale;
    return probe;
  };
  let meets = false;
  for (let i=0; i<all.length && !meets; i++) {
    if (!shown[i]) continue;
    const box = measure(all[i]!);
    for (const g of goals) if (touch(g,box,6)) { meets=true; break; }
  }
  if (!meets) return delta;
  const taken: Box[] = [], names: Box[] = [];
  for (let i=0; i<all.length; i++) {
    const {x,y,art,scale} = all[i]!;
    if (art) taken.push({ x, foot:y, half:art/2*scale, high:art*scale });
    if (!shown[i]) continue;
    const b = names[i] = {...measure(all[i]!)};
    taken.push(b);
  }
  names.forEach((b,i) => {
    if (!goals.some(g => touch(g,b,6))) return;
    const shifted = {...b};
    let best = Infinity;
    const tryAt = (foot: number) => {
      const shift = foot-b.foot;
      if (Math.abs(shift)>=Math.abs(best) || Math.abs(shift)>84) return;
      shifted.foot = foot;
      if (goals.some(g=>touch(g,shifted,6)) || taken.some(t=>t!==b && touch(t,shifted,3)) || blocked(shifted)) return;
      best = shift;
    };
    for (const g of goals) {
      tryAt(g.foot-g.high-7);
      tryAt(g.foot+7+b.high);
    }
    if (Number.isFinite(best)) { delta[i]=best; b.foot+=best; }
  });
  return delta;
}

/** A displaced name must fit inside the glass and miss even the retracted buttons. */
export function underThumb(b: Box, w: number, h: number, left: boolean): boolean {
  // slid already reserves six horizontal pixels around each name.
  if (b.x-b.half < 0 || b.x+b.half > w || b.foot-b.high < 2 || b.foot > h-2) return true;
  if (Math.min(w,h)>=500) return false;
  const {rest,buttons} = thumbLayout(w,h,NO_INSETS,left);
  return [rest,...Object.values(buttons)].some(d => Math.abs(b.x-d.x)<d.r+b.half+4 &&
    b.foot>d.y-d.r-4 && b.foot-b.high<d.y+d.r+4);
}

export class Signs {
  private speech: Box | null = null;
  readonly root = h('div', 'mmo-signs'); private readonly all = new Map<string, Sign>(); private readonly v = new Vector3();
  /** what a passer-by says, over their head */ private readonly line = h('div', 'mmo-spoken'); private words = ''; private wide = 0; private asks = 0; private box: { left: number; bottom: number } | null = null;
  private tall = 0; private width = 0; private height = 0;
  private readonly controls: Box[] = [];
  constructor() { this.line.setAttribute('role', 'status'); this.root.append(this.line); }
  clear(): void { this.line.classList.remove('on'); for (const s of this.all.values()) s.el.remove(); this.all.clear(); }
  private speaks(dt: number, { camera, fight }: Seen, { spoken: s }: Mmo, goals: readonly Box[], blocked: (b: Box) => boolean): void {
    this.speech = null;
    const { line, v } = this, is = s ? `${s.id} ${s.text}` : ''; if (s && !fight.fighting) v.set(s.at.x, s.at.y + s.over, s.at.z).project(camera);
    const on = !!s && !fight.fighting && v.z < 1 && v.z > -1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1.1; line.classList.toggle('on', on); if (!s || !on) return;
    if (is !== this.words) { this.words = is; const p = h('p'), han = h('b'); p.textContent = s.text; han.textContent = s.han ?? ''; han.lang = 'zh-Hant'; line.replaceChildren(...(s.han ? [han, p] : [p])); this.asks = 0; }
    // A quest can change while someone speaks. Its heading is visible even
    // when the list of additional tasks is empty. Remeasure on rotation too.
    if ((this.asks -= dt) <= 0 || this.width!==innerWidth || this.height!==innerHeight) {
      this.asks = 0.15; this.width = innerWidth; this.height = innerHeight;
      this.wide = line.offsetWidth / 2 + 10; this.tall = line.offsetHeight;
      const b = document.querySelector('.mmo-track')?.getBoundingClientRect();
      this.box = b?.height ? b : null;
      // On a short phone the spare weapon disc would occupy the only
      // free line, even on the walk to the cable car before he has a bow.
      this.controls.length = 0;
      if (document.body.classList.contains('touch')) {
        for (const e of document.querySelectorAll<HTMLElement>('#touch .button, #touch .ring:not(.far)')) {
          if (e.style.display==='none') continue;
          const r = e.getBoundingClientRect();
          if (r.width) this.controls.push({x:r.left+r.width/2,half:r.width/2,foot:r.bottom,high:r.height});
        }
      }
    }
    const head = (v.x*0.5+0.5)*this.width, centre = Math.max(this.wide,Math.min(this.width-this.wide,head));
    const half = this.wide-10, high = this.tall;
    const foot = lower(centre,Math.max(high+8,(0.5-v.y*0.5)*this.height-8),half,high,this.box);
    const placed = clearSpeech({x:centre,foot,half,high},goals,b =>
      b.x-b.half<10 || b.x+b.half>this.width-10 || b.foot>this.height-10 || b.foot-b.high<8 ||
      blocked(b) || this.controls.some(d=>touch(b,d,6)));
    const most = half-18;
    line.style.setProperty('--tail', `${Math.max(-most, Math.min(most, head - placed.x)).toFixed(0)}px`);
    line.style.transform = `translate(-50%, -100%) translate(${placed.x.toFixed(1)}px, ${placed.foot.toFixed(1)}px)`;
    this.speech = { ...placed, half:this.wide };
  }
  draw(dt: number, g: Seen, mmo: Mmo, covered: (x: number, low: number, half: number, tall: number) => boolean,
    goals: readonly Box[] = [], blocked: (b: Box) => boolean = () => false): void {
    this.speaks(dt,g,mmo,goals,blocked); const { hero, camera, fight } = g, far = (m: Mark): number => Math.hypot(m.at.x - hero.pos.x, m.at.y - hero.pos.y, m.at.z - hero.pos.z);
    // (while he fights only who has something to do with it: the rest is in the way of the blows)
    const now = fight.fighting ? [] : [...mmo.named, ...mmo.pins].filter((m) => (m.kind === 'stop' ? /* (only the one the tracker speaks of) */ mmo.meant(m) : m.over !== null) && !m.done && m.id !== `name ${mmo.spoken?.id ?? ''}` && (ART[m.kind] || WORD[m.kind] || m.kind === 'friend') && (m.kind !== 'giver' || m.quest !== 'done') && far(m) < (deep(m) ? (Math.abs(m.at.y - hero.pos.y) < FLOOR ? DEEP : 0) : m.kind === 'door' ? NAMED : FAR)).sort((a, b) => far(a) - far(b)).slice(0, MOST), keep = new Set(now.map((m) => m.id));
    for (const [id, s] of this.all) if (!keep.has(id)) { s.el.remove(); this.all.delete(id); }
    const hung: (Hung & { s: Sign })[] = [];
    for (const m of now) {
      let s = this.all.get(m.id); if (!s) { const art = h('i'), name = h('span'), el = h('div', 'mmo-sign', name, art); this.root.append(el); this.all.set(m.id, (s = { el, art, name, is: '', seen: false, look: 0 })); }
      const is = `${m.kind} ${m.quest ?? ''}`; if (is !== s.is) { s.is = is; s.el.className = `mmo-sign ${m.kind} ${m.quest ?? ''}`; const id = ART[m.kind]; if (id) s.art.innerHTML = picture(id); else s.art.textContent = glyph(m) ?? WORD[m.kind] ?? ''; }
      const d = far(m), y = m.at.y + (m.over ?? OVER), v = this.v.set(m.at.x, y, m.at.z).project(camera), on = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1; s.el.hidden = !on || covered((v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight, 34, 56) || onThumbs((v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight, 17, 56, innerWidth, innerHeight, settings.left); if (s.el.hidden) continue;
      if ((s.look -= dt) <= 0) { s.look = 0.25; const c = camera.position, dx = m.at.x - c.x, dy = y - c.y, dz = m.at.z - c.z, l = Math.hypot(dx, dy, dz); s.seen = l < 0.6 || deep(m) || m.kind === 'stop' || !fight.phys.cast(c.x, c.y, c.z, dx / l, dy / l, dz / l, l - 0.6); }
      const x = (v.x * 0.5 + 0.5) * innerWidth, low = (0.5 - v.y * 0.5) * innerHeight, scale = Math.max(0.6, Math.min(1, 1.12 - d / 60)), name = deep(m) ? `${m.name}, level ${m.level}` : m.kind === 'stop' ? 'Travel stop' : d < NAMED ? m.name ?? '' : '';
      s.el.classList.toggle('hid', !s.seen); s.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${low.toFixed(1)}px) scale(${scale.toFixed(2)})`;
      if (s.seen) hung.push({ s, x, y: low, scale, name, art: m.kind === 'friend' ? 0 : m.kind === 'giver' ? 48 : m.kind === 'mission' ? 42 : 34, had: !!s.name.textContent, slid: slid(x, name, scale, innerWidth) });
    }
    const shown = mayName(hung), delta = besideGoals(hung,shown,goals,b =>
      blocked(b) || !!(this.speech && touch(b,this.speech,5)) || underThumb(b,innerWidth,innerHeight,settings.left));
    shown.forEach((may,i) => {
      const {s,name,scale,slid:off=0} = hung[i]!, dy = delta[i] ?? 0;
      say(s.name,may ? name : '');
      const to = dy || off ? `${(off/scale).toFixed(1)}px`+(dy ? ` ${(dy/scale).toFixed(1)}px` : '') : '';
      if (s.name.style.translate!==to) s.name.style.translate=to;
    });
  }
}
