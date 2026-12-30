// What hangs over the heads in the picture: a foe's level, name, health and stagger, and the numbers that fly up where a blow lands.
import { settings } from '../../ui/settings';
import { Vector3 } from 'three/webgpu';
import type { FightEvent } from '../../combat/events';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { h, put, say } from './dom';
import type { Seen } from './hud';
import type { Box } from './city-map';
import { teaches, type Learned } from './answers';
import { aside, besideHim, clearOfTitle, type Beside, type Frame } from './aside';
import { frameOf, openLabel, stackPlate } from './float';
import { deed } from '../../ui/icons';
import { answer, breathless, comesIn, endless, fights, holdsOnce, known, named, pressNow, skull, threat } from './target';

/** so many names at most, no further than this (m), and one who has not seen him only from near by */
const NAMES = 10, FULL = 3, FAR = 32, ASLEEP = 16;
/** s a number flies */
const FLIES = 0.95;
/** `lift`: so far (px) over his head, for one nearer to him stands before it */
interface Plate { /** its name is written out */ big: boolean; lift: number; el: HTMLElement; level: HTMLElement; name: HTMLElement; hp: HTMLElement; stagger: HTMLElement; /** the upper edge of it on the screen; NaN: not to be seen */ top: number; foe: Foe | null; seen: boolean; look: number }
/** at the edge of the picture: where somebody is who is not in it, and where he has to go */
interface Pointer { el: HTMLElement; way: HTMLElement; far: HTMLElement }
const POINTERS = 4;
/** how far from the picture's edges a mark is held (left, right, top, bottom; px): on a phone, and on a desk */
const SMALL = [26, 26, 118, 92] as const, LARGE = [54, 54, 140, 150] as const;
/** An arrow at the edge of a phone's picture, off both thumbs: it lay on the blade's button, and he tapped blind there. Upright it stays over them all; on its side it stands between the round map and the bow at the right, and over the stick at the left */
export const offThumbs = (x: number, y: number, w: number, h: number, /** the buttons are at his left */ left = false): number => { const off = left ? x : w - x; return Math.min(w, h) >= 500 ? y : h > w ? Math.min(y, h - 256) : off < 205 ? Math.min(y, 128) : w - off < 170 ? Math.min(y, h - 194) : y; };
/** px that its metres go to the side of where they start (the arrow is 40 wide): under the middle of it, and whole in the picture. Those of four digits stood off it, and were cut at the right edge ("1120 n") */
export const farAt = (x: number, text: string, w: number): number => { const half = text.length * 4.3; return Math.max(half + 4, Math.min(w - half - 4, x)) - x + (half > 20 ? 20 - half : 0); };
const ABOVE = 34, BELOW = 28;
/** The 40 px pointer and its metre label may have different centres near an edge.
 * Reserve their whole outline, including the rotated arrow head and the text shadow. */
export function pointerBox(x: number, y: number, text: string, w: number): Box {
  const half = text.length*4.3, centre = x + farAt(x,text,w) + Math.max(0,half-20);
  const left = Math.min(x-20,centre-half), right = Math.max(x+20,centre+half);
  return { x:(left+right)/2, foot:y+BELOW, half:(right-left)/2, high:ABOVE+BELOW };
}
const onControl = (b: Box, controls: readonly Frame[]): boolean => controls.some(r =>
  b.foot-b.high < r.bottom+6 && b.foot > r.top-6 && b.x+b.half > r.left-6 && b.x-b.half < r.right+6);
/** A visible destination can sweep across the controls as it enters the
 * picture. Find the first free position above the discs in that column. */
export function aboveControls(b: Box, controls: readonly Frame[], blocked: (b: Box) => boolean): number {
  if (!onControl(b,controls)) return 0;
  let best = -Infinity;
  for (const r of controls) {
    if (b.x+b.half <= r.left-6 || b.x-b.half >= r.right+6) continue;
    const foot = r.top-7, dy = foot-b.foot;
    if (dy>=0 || dy<=best || foot-b.high<6) continue;
    const at = { ...b, foot };
    if (!onControl(at,controls) && !blocked(at)) best = dy;
  }
  return Number.isFinite(best) ? best : 0;
}
/** When a hand spans the centre, the outward slide can put the arrow beyond
 * the edge even though farAt has brought its metres back into the picture. */
export const onGlass = (x: number, w: number, h: number): number =>
  w < 500 && h > w ? Math.max(SMALL[0], Math.min(x, w-SMALL[1])) : x;
/** An off-screen goal can lie on a hand that spans the middle of a narrow phone.
 * Radial motion alone cannot clear that box. Keep its side and pick the closest
 * free height. The tracker still has the destination if the hand needs the whole edge. */
export function clearHand(x: number, y: number, text: string, w: number, h: number, said: readonly Frame[], tasks: Frame | null, title: Frame | null): number | null {
  if (w >= 500 || h <= w || !said.length) return y;
  const a = pointerBox(x,y,text,w), left = a.x-a.half-6, right = a.x+a.half+6;
  const crosses = (b: Frame): boolean => left < b.right && right > b.left;
  const free = (at: number, b: Frame): boolean => at <= b.top-32 || at >= b.bottom+32;
  if (said.every(b => !crosses(b) || free(y,b))) return y;
  const boxes = said.filter(crosses);
  for (const q of [tasks,title]) if (q && crosses(q)) boxes.push(q);
  let best: number | null = null;
  for (const b of boxes) for (const at of [b.top-32,b.bottom+32]) {
    if (at < SMALL[2] || at > offThumbs(x,h,w,h) || !boxes.every(q => free(at,q))) continue;
    if (best === null || Math.abs(at-y) < Math.abs(best-y)) best = at;
  }
  return best;
}
/** and on a desk or an upright phone off the box with his tasks, under the round map: it lay behind it, and only its metres looked out. It stands under it */
export const offTasks = (x: number, y: number, box: { left: number; right: number; top: number; bottom: number } | null): number => {
  if (!box || x < box.left - 24 || x > box.right + 24 || y < box.top - BELOW - 6) return y;
  return Math.max(y,box.bottom+ABOVE+2);
};
/** On a phone held across the box with his tasks hangs left of the round map, and right under it is the jump button: an arrow that would lie behind the box stands left of it, at the same height */
export const besideTasks = (x: number, y: number, box: { left: number; right: number; top: number; bottom: number } | null): { x: number; y: number } => (box && offTasks(x, y, box) !== y ? { x: box.left - 26, y } : { x, y });
/** Under a long box in a low window there is no room any more: the arrow lay on the menu's buttons there. Then it stands to the left of the box, as high as it was */
export const clearOf = (x: number, y: number, h: number, box: { left: number; right: number; top: number; bottom: number } | null): { x: number; y: number } => { const low = offTasks(x, y, box); return box && low !== y && low > h - 116 ? { x: box.left - 46, y: Math.min(y, h - 150) } : { x, y: low }; };
/** Nor on a lesson or on what is being said: four men coming from ahead wrote their metres right across "W A S D Walk". Their arrows stand under the box */
export const underSaid = (x: number, y: number, boxes: readonly { left: number; right: number; top: number; bottom: number }[]): number => { for (const b of boxes) if (x > b.left - 30 && x < b.right + 30 && y > b.top - 34 && y < b.bottom + 24) y = b.bottom + 26; return y; };
/** over the head of whoever strikes: what to do against it, in a shape and a colour of its own, and it fills up until the blow lands */
interface Sign { el: HTMLElement; fill: HTMLElement; /** on glass: the picture that is on the button itself */ glyph: HTMLElement; shows: string; key: HTMLElement; word: HTMLElement; under: HTMLElement }
const SIGNS = 5;
interface Number {
  el: HTMLElement; at: Vec; t: number; dx: number; up: number;
  width: number; height: number; shiftX: number; shiftY: number;
}

interface Guide {
  to?: Vec | null; comes?: Vec | null; side?: Vec | null;
  learned?: Learned | null;
  key: (does: 'parry' | 'dodge' | 'jump') => string;
  /** Distance according to the tracker, or null for a straight line. */
  metres?: readonly [number | null, number | null];
  /** Show keys for every attack while he is learning. */
  fresh?: boolean;
}

export class Over {
  /** Visible destinations in the current picture. Labels use these same coordinates. */
  readonly goals: Box[] = [];
  private readonly controls: Frame[] = [];
  private readonly occupied: Frame[] = [];
  obstructsName(b: Box): boolean {
    return onControl(b,this.controls) || this.covered(b.x,b.foot,b.half,b.high) || this.said.some(r =>
      b.foot-b.high < r.bottom && b.foot > r.top && b.x+b.half > r.left && b.x-b.half < r.right);
  }
  /** the signs that say what to press: nothing of the screen lies over them */ readonly front = h('div', 'mmo-front');
  /** `holds`: is the key for the blade down? */
  constructor(private readonly holds: () => boolean = () => false) {}
  readonly root = h('div', 'mmo-over'); private readonly plates: Plate[] = []; private readonly free: HTMLElement[] = []; private readonly numbers: Number[] = []; private readonly v = new Vector3(); private side = 1; private readonly pointers: Pointer[] = []; private readonly signs: Sign[] = [];
  clear(): void { this.said = []; this.off.clear(); for (const p of this.plates) { p.foe = null; p.el.hidden = true; } for (const p of [...this.pointers, ...this.signs]) p.el.hidden = true; this.lights(''); this.winded = false; this.used = false; for (const n of this.numbers.splice(0)) this.gone(n); }
  private gone(n: Number): void { n.el.remove(); this.free.push(n.el); }

  number(at: Vec, text: string, cls: string): void {
    if (this.numbers.length > 22) this.gone(this.numbers.shift()!); const el = this.free.pop() ?? h('b'); el.className = `mmo-number ${cls}`; el.textContent = text; this.side = -this.side;
    this.root.append(el); this.numbers.push({ el, at: { ...at }, t: 0, dx: this.side * (10 + Math.random() * 22), up: 46 + Math.random() * 16,
      width:0, height:0, shiftX:0, shiftY:0 });
  }
  hears(e: FightEvent, g: Seen): void {
    if (e.type === 'parry' && holdsOnce(g.fight) && this.holds()) this.used = true;
    const over = (f: Foe): Vec => ({ x: f.pos.x, y: f.pos.y + f.kind.height * 0.85, z: f.pos.z });
    if (e.type === 'hit') { const { hit } = e; if (hit.weak) this.number({ x: hit.at.x, y: Math.max(hit.at.y, hit.foe.pos.y + 1), z: hit.at.z }, hit.amount > 0 ? `${Math.round(hit.amount)} ${hit.weak.word}` : hit.weak.word, 'weak'); else if (hit.blocked && hit.amount <= 0) this.number(over(hit.foe), 'Blocked', 'word'); else if (hit.amount > 0) this.number({ x: hit.at.x, y: Math.max(hit.at.y, hit.foe.pos.y + 1), z: hit.at.z }, String(Math.round(hit.amount)), hit.crit || hit.behind ? 'crit' : hit.heavy ? 'heavy' : hit.blocked ? 'weak' : ''); }
    else if (e.type === 'hurt' || e.type === 'scathed') { if (e.amount > 0) this.number({ x: g.hero.pos.x, y: g.hero.pos.y + 1.5, z: g.hero.pos.z }, `-${Math.round(e.amount)}`, 'mine'); }
    else if (e.type === 'parry') this.number(e.at, e.precise ? 'Perfect parry' : 'Parried', 'word good'); else if (e.type === 'evade' && e.slip) this.number({ x: g.hero.pos.x, y: g.hero.pos.y + 1.7, z: g.hero.pos.z }, 'Dodged', 'word good'); else if (e.type === 'broken') this.number(over(e.foe), 'Staggered', 'word big');
  }

  /** the boxes of what is being said and of what he can press (its words were under the arrow's metres), and how far (px) each of the goal's marks stands from its place because of it: it slides there, and back when nobody speaks */ private said: Frame[] = []; /** and that of a large title ("Mission done") */ private title: Frame | null = null; /** the box with his tasks */ private tasks: DOMRect | null = null; private readonly off = new Map<string, { x: number; y: number; way: -1 | 0 | 1 }>(); private dt = 0;
  private yields(s: { x: number; y: number }, cls: string): void {
    const w = innerWidth, h = innerHeight, [l, r, t, b] = Math.min(w, h) < 500 ? SMALL : LARGE, o = this.off.get(cls) ?? { x: 0, y: 0, way: 0 as const }, ways = this.said.map((box) => aside(s.x, s.y, box, { x: w / 2, y: (t + h - b) / 2 }, { left: l, right: w - r, top: t * 0.7, bottom: h - b * 0.6 }, o.way)), to = ways.find((q) => q.way) ?? (this.title ? clearOfTitle(s.x, s.y, this.title, o.way) : { x: s.x, y: s.y, way: 0 as const }), k = Math.min(1, this.dt * 14);
    this.off.set(cls, { x: o.x + (to.x - s.x - o.x) * k, y: o.y + (to.y - s.y - o.y) * k, way: to.way }); const n = this.off.get(cls)!; s.x += n.x; s.y += n.y;
  }
  /** where on the screen it is; `out`: not in the picture, and then it is the place at the edge on the way to it, and `turn` the way there (rad) */
  private find(g: Seen, at: Vec): { x: number; y: number; out: boolean; turn: number } {
    const { camera } = g, v = this.v.set(at.x, at.y, at.z).applyMatrix4(camera.matrixWorldInverse), tan = Math.tan(camera.fov * Math.PI / 360), w = innerWidth, h = innerHeight, behind = v.z > -0.1, d = Math.max(0.1, Math.abs(v.z)), nx = v.x / (d * tan * camera.aspect), ny = -v.y / (d * tan);
    const edge = Math.min(w, h) < 500 ? SMALL : LARGE, x = (nx * 0.5 + 0.5) * w, y = (ny * 0.5 + 0.5) * h; if (!behind && x > edge[0] && x < w - edge[1] && y > edge[2] * 0.7 && y < h - edge[3] * 0.6) return { ...clearOf(x, y, h, this.tasks), out: false, turn: 0 };
    // (behind him is down, and to the side he would turn to)
    let dx = behind ? v.x : nx * camera.aspect, dy = behind ? d : ny; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const cx = w / 2, cy = (edge[2] + h - edge[3]) / 2, k = Math.min((dx > 0 ? w - edge[1] - cx : cx - edge[0]) / Math.max(1e-3, Math.abs(dx)), (h - edge[3] - cy) / Math.max(1e-3, Math.abs(dy)));
    const ex = cx + dx * k, ey = offThumbs(ex, cy + dy * k, w, h, settings.left); return { ...(w > h && h < 500 ? besideTasks(ex, ey, this.tasks) : clearOf(ex, ey, h, this.tasks)), out: true, turn: Math.atan2(dx, -dy) };
  }
  /** `to`: where he has to go; `comes`: where the next ones come from, before they are there; `learned`: what he knows of the bosses' blows; `key`: what he presses for it, '' on glass */
  private points(g: Seen, { to, comes, side, learned=null, key, metres=[null,null], fresh=false }: Guide): void {
    const { hero, fight } = g, far = (p: Vec): number => Math.hypot(p.x - hero.pos.x, p.y - hero.pos.y, p.z - hero.pos.z), men = fight.foes.filter((f) => f.awake && fights(f) && known(f)).sort((a, b) => Number(!!b.act) - Number(!!a.act) || far(a.pos) - far(b.pos)), all: { x: number; y: number; turn: number; out: boolean; cls: string; text: string }[] = [];
    this.goals.length = 0;
    const add = (at: Vec, cls: string, always: boolean, m: number | null = null): void => {
      const s = this.find(g, at), text = `${m ?? Math.round(far(at))} m`;
      if (cls.startsWith('goal')) {
        this.yields(s, cls);
        if (s.out) {
          s.x = onGlass(s.x,innerWidth,innerHeight);
          const y = clearHand(s.x,s.y,text,innerWidth,innerHeight,this.said,this.tasks,this.title);
          if (y === null) return;
          s.y = y;
        }
        if (this.controls.length) s.y += aboveControls(pointerBox(s.x,s.y,text,innerWidth),this.controls,b=>this.obstructsName(b));
      } else if (s.out) s.y = underSaid(s.x, s.y, this.said);
      if ((!s.out && !always) || all.length >= POINTERS || all.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 46)) return;
      let box = pointerBox(s.x,s.y,text,innerWidth);
      if (cls.startsWith('goal')) this.goals.push(box);
      else if (s.out) {
        const edge = Math.min(innerWidth,innerHeight)<500 ? SMALL : LARGE;
        const side = s.x<=edge[0]+1 || s.x>=innerWidth-edge[1]-1;
        const placed = openLabel(box,innerWidth,innerHeight,this.occupied,side ? 'column' : 'row');
        s.x += placed.x-box.x; s.y += placed.foot-box.foot;
        box = placed;
      }
      if (this.numbers.length || men.length) this.occupied.push(frameOf(box));
      all.push({ ...s, cls: `${cls}${s.out ? '' : ' in'}`, text });
    };
    // (whoever strikes comes before everything else, the soonest first. One who only spars with another is `over` from the start)
    const blows = men.filter((f) => f.act && !f.act.tell.done && !f.act.over).sort((a, b) => comesIn(fight, b) - comesIn(fight, a));
    this.warns(g,blows,learned,key,fresh);
    for (const f of blows) add({ x: f.pos.x, y: f.pos.y + 1.2, z: f.pos.z }, 'foe hot', false);
    if (to && far(to) > 2.5) add({ x: to.x, y: to.y + 0.6, z: to.z }, 'goal', true, metres[0]); if (side && !men.length && far(side) > 2.5) add({ x: side.x, y: side.y + 0.6, z: side.z }, 'goal side', true, metres[1]);
    // (nobody is here yet: where the first of them comes from, also if it is in the picture, for the haze hides him)
    const coming = men.length > 0 && Math.min(...men.map((f) => far(f.pos))) > 14 ? men.reduce((a, b) => (far(b.pos) < far(a.pos) ? b : a)) : null;
    for (const f of men) add({ x: f.pos.x, y: f.pos.y + (f === coming ? 2.6 : 1.2), z: f.pos.z }, f.act && !f.act.tell.done ? 'foe hot' : 'foe', f === coming && !this.plates.some((p) => p.foe === f && p.seen)); if (comes && !men.length) add(comes, 'foe', true);
    while (this.pointers.length < all.length) { const way = h('i'), far = h('span'), el = h('div', 'mmo-pointer', way, far); this.root.append(el); this.pointers.push({ el, way, far }); }
    this.pointers.forEach((p, i) => { const s = all[i]; p.el.hidden = !s; if (!s) return; const cls = `mmo-pointer ${s.cls}`; if (p.el.className !== cls) p.el.className = cls; p.el.style.transform = `translate(-50%, -50%) translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`; put(p.way, 'transform', `rotate(${s.turn.toFixed(2)}rad)`); say(p.far, s.text); put(p.far, 'transform', `translateX(${farAt(s.x, s.text, innerWidth).toFixed(1)}px)`); });
  }

  /** he is asked to hold his blade up, and has no breath for it: the frame's breath flashes (hud.ts) */ winded = false; /** this hold has stopped its one blow, and he still has the key down */ private used = false;
  /** where the sign of each boss's blow stands */ private readonly beside = new WeakMap<object, Beside>();
  private lit = '';
  private lights(thumb: string): void { if (thumb === this.lit) return; this.lit = thumb; if (thumb) document.body.dataset.asks = thumb; else delete document.body.dataset.asks; }
  private warns(g: Seen, men: readonly Foe[], learned: Learned | null, key: (does: 'parry' | 'dodge' | 'jump') => string, fresh: boolean): void {
    const taken: { x: number; y: number; wide: number; tall: number }[] = [], w = innerWidth; let i = 0, thumb = '', plain = false, winded = false; if (!this.holds()) this.used = false;
    for (const f of men) {
      const a = f.act!.a, says = answer(g.fight, a, f); if (!says || i >= SIGNS) continue;
      // (a boss's: key and word, large, and what he calls the blow small under it. Once he has learned it, only that name, in the same colour)
      const boss = says[0] !== 'watch' && teaches(f, a), knows = boss && !!learned?.knows(g.fight, f, a), full = boss && !knows, does = says[0] === 'parry' || says[0] === 'hold' ? 'parry' : says[0] === 'dodge' || says[0] === 'jump' ? says[0] : null, cap = does && (full || (fresh && !knows)) ? key(does) : '', word = knows ? a.name : says[1], under = full ? a.name : '', glass = !!does && !key(does), shows = glass && (full || (fresh && !knows)) ? does! : ''; const short = breathless(g.fight, says[0], a), again = says[0] === 'hold' && this.used && !short; if (short) winded = true; if (does && !short && (full ? !thumb || plain : !thumb && /* (on glass, for a plain man too, but only at the moment itself: his sign has no key on it) */ !key(does) && pressNow(g.fight, f) && Math.hypot(f.pos.x - g.hero.pos.x, f.pos.z - g.hero.pos.z) < 5)) { plain = !full; thumb = `${does}${again ? ' again' : pressNow(g.fight, f) ? ' now' : ''}`; }
      const wide = full ? Math.max(130, (cap.length + word.length) * 12 + (shows ? 86 : 70), under.length * 7.5 + 50) : Math.max(104, word.length * 8.5 + 40 + (cap ? cap.length * 9 + 20 : shows ? 24 : 0)), tall = full ? 60 : 30; const s = this.find(g, { x: f.pos.x, y: f.pos.y + 1.2, z: f.pos.z }), top = this.plates.find((p) => p.foe === f)?.top ?? NaN;
      // (over his name, or his head; out of the picture, beside the arrow to him. Never under what stands on top of the picture)
      let { x, y } = s; if (s.out) y -= 24; else y = (top === top ? top : this.find(g, { x: f.pos.x, y: f.pos.y + f.kind.height + 0.2, z: f.pos.z }).y) - 4;
      x = Math.max(wide / 2 + 6, Math.min(w - wide / 2 - 6, x)); y = Math.max(tall + 8, y);
      let down = s.out || y < 160; for (const r of this.frames) if (y - tall - 40 < r.bottom && y > r.top && x + wide / 2 > r.left && x - wide / 2 < r.right) down = true;
      for (const r of this.frames) if (y - tall < r.bottom && y > r.top && x + wide / 2 > r.left && x - wide / 2 < r.right) { if (r.top > innerHeight * 0.5) { y = r.top - 6; continue; } y = r.bottom + tall + 6; /* (nor on his own name, which stands there already) */ if (!s.out && y > top) y = Math.max(y, top + 38 + tall); }
      if ((named(f) || f.rank === 'elite') && !s.out && Math.min(w, innerHeight) < 500) { const px = (at: Vec, up: number) => this.find(g, { x: at.x, y: at.y + up, z: at.z }), half = (at: Vec, tall: number): number => Math.min(60, Math.max(14, (px(at, 0.1).y - px(at, tall).y) * 0.2)), h = f.kind.height; const to = besideHim({ x: s.x, shoulder: px(f.pos, h * 0.8).y, knees: px(f.pos, h * 0.42).y, half: half(f.pos, h) }, { x: px(g.hero.pos, 1.2).x, half: half(g.hero.pos, 1.75) }, wide, tall, w, this.beside.get(f.act!) ?? null); this.beside.set(f.act!, to.at); ({ x, y } = to); down = true; }
      for (let n = 0; n < 6 && taken.some((o) => Math.abs(o.x - x) < (wide + o.wide) / 2 && y > o.y - o.tall && y - tall < o.y); n++) y += down ? tall : -tall;
      // A second guard may stand behind the first one's Parry sign. Keep
      // the boss's own shoulder framing, and keep an ordinary cue nearby.
      if (!s.out && !named(f) && f.rank==='common') {
        const at = openLabel({x,foot:y,half:wide/2,high:tall},w,innerHeight,this.occupied);
        if (Math.hypot(at.x-x,at.foot-y)<=88) { x = at.x; y = at.foot; }
      }
      taken.push({ x, y, wide, tall });
      this.occupied.push({left:x-wide/2,right:x+wide/2,top:y-tall,bottom:y});
      let sign = this.signs[i++]; if (!sign) { const fill = h('i'), glyph = h('em'), key = h('kbd'), word = h('span'), under = h('small'), el = h('div', '', h('b', '', fill), h('div', '', glyph, key, word), under); this.front.append(el); this.signs.push((sign = { el, fill, glyph, shows: '', key, word, under })); }
      const k = comesIn(g.fight, f), soon = pressNow(g.fight, f), cls = `mmo-warn ${says[0]}${full ? ' boss' : ''}${short ? ' short' : again ? ' again' : soon ? ' now' : ''}`; sign.el.hidden = false; if (sign.el.className !== cls) sign.el.className = cls; say(sign.word, word); say(sign.key, cap); say(sign.under, under); if (sign.shows !== shows) { sign.shows = shows; sign.glyph.innerHTML = shows ? deed(shows as 'parry' | 'dodge' | 'jump') : ''; } put(sign.fill, 'transform', `scaleY(${k.toFixed(3)})`); sign.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    for (; i < this.signs.length; i++) this.signs[i]!.el.hidden = true;
    // (on glass it is the button itself: a ring round it, and it lights up when he is to touch it)
    this.lights(thumb); this.winded = winded;
  }

  /** who has his name written out: whoever strikes just now, then the nearest; and one who has it keeps it a while */
  private first(f: Foe): number { return f.act && !f.act.tell.done ? 1 : 0; }
  private keeps(f: Foe): number { return this.plates.find((p) => p.foe === f)?.big ? 2.5 : 0; }

  private frames: DOMRect[] = []; private framed = 0; private asked = '';
  /** something `tall` by twice `half` that stands on that point would lie on what has to be read */
  covered(x: number, low: number, half: number, tall: number): boolean { return this.frames.some((r) => low - tall < r.bottom && low > r.top && x + half > r.left && x - half < r.right); }
  /** what asks for a key and what is being said. The browser keeps these three lists itself and walks through the page only when something has changed on it: looked for anew in every picture they cost more than all of this hud's numbers */
  private lists: readonly HTMLCollectionOf<Element>[] | null = null;
  private asks(): Element[] {
    const all: Element[] = [], [hints, casts, says] = (this.lists ??= ['hint-box', 'mmo-cast', 'caption'].map((c) => document.getElementsByClassName(c))) as [HTMLCollectionOf<Element>, HTMLCollectionOf<Element>, HTMLCollectionOf<Element>], count = document.getElementById('count');
    for (const e of hints) if (!e.hasAttribute('hidden')) all.push(e); for (const list of [casts, says]) for (const e of list) if (e.classList.contains('on')) all.push(e); if (count && !count.hasAttribute('hidden')) all.push(count); return all;
  }
  /** `under`: what lies on top of the picture and has to be read, such as the frame of whom he fights. No name stands on it or behind it, nor on a prompt */
  draw(dt: number, g: Seen, under: readonly HTMLElement[] = [], guide?: Guide): void {
    // (at once when a frame or a prompt comes, or says something else: it is often there for a moment only. The strip under the big bar, with a boss's blow on it, is one of them, and so is what is said)
    this.dt = dt; const asks = this.asks(), is = `${innerWidth}x${innerHeight}|${under.filter((e) => !e.hidden).length}|${asks.map((e) => e.textContent).join('|')}`;
    if ((this.framed -= dt) <= 0 || is !== this.asked) {
      this.framed = 0.15; this.asked = is;
      // Use only the active discs. On short phones a spare weapon button
      // could otherwise reserve the only free line for a street conversation.
      this.controls.length = 0;
      const touch = document.getElementById('touch');
      if (touch && document.body.classList.contains('touch')) {
        for (const e of touch.querySelectorAll<HTMLElement>('.button, .ring:not(.far)')) {
          if (e.style.display==='none') continue;
          const r = e.getBoundingClientRect();
          if (r.width) this.controls.push(r);
        }
      }
      const box = document.querySelector('.mmo-track')?.getBoundingClientRect(); this.tasks = box && box.height > 4 ? box : null;
      this.title = document.querySelector('.mmo-toast.on')?.getBoundingClientRect() ?? null;
      this.said = [...document.querySelectorAll('.caption.on, .hint-box:not([hidden]), .mmo-log .reply')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
      this.frames = [...[...under, ...asks, /* ("Travel stop" stood half under the button that lets him fly) */ ...document.querySelectorAll('#fly, .mmo-menu')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0), /* (on a phone held across the goals' box stands outside the round map's frame: a sign's name lay behind it) */ ...(this.tasks ? [this.tasks] : [])];
    }
    // Measure new values together, before the plate transforms change.
    // The same text and type size stay in place throughout each rise.
    const occupied = this.occupied;
    occupied.length = 0;
    if (this.numbers.length || g.fight.foes.length) {
      occupied.push(...this.frames,...this.said,...this.controls);
      for (const n of this.numbers) if (!n.width) {
        n.width = n.el.offsetWidth || 0;
        n.height = n.el.offsetHeight || 0;
      }
    }
    // (as the camera stands now, not as it stood in the last picture)
    g.camera.updateMatrixWorld();
    const { camera, fight, hero } = g, w = innerWidth, height = innerHeight, v = this.v, at = (x: number, y: number, z: number): boolean => { v.set(x, y, z).project(camera); v.x = (v.x * 0.5 + 0.5) * w; v.y = (0.5 - v.y * 0.5) * height; return v.z < 1 && v.z > -1; };
    const far = (f: Foe): number => Math.hypot(f.pos.x - hero.pos.x, f.pos.y - hero.pos.y, f.pos.z - hero.pos.z), men = fight.foes.filter((f) => fights(f) && known(f) && far(f) < (f.awake ? FAR : ASLEEP)).sort((a, b) => far(a) - far(b)).slice(0, NAMES), big = new Set(men.filter((f) => f.awake).sort((a, b) => this.first(b) - this.first(a) || far(a) - this.keeps(a) - far(b) + this.keeps(b)).slice(0, FULL));
    for (const p of this.plates) if (p.foe && !men.includes(p.foe)) { p.foe = null; p.top = NaN; p.el.hidden = true; }
    const taken: Frame[] = men.length ? this.controls.slice() : [];
    for (const f of men) {
      let p = this.plates.find((x) => x.foe === f) ?? this.plates.find((x) => !x.foe);
      if (!p) { const level = h('b', 'mmo-level'), name = h('span'), hp = h('i'), stagger = h('i'), el = h('div', 'mmo-plate', h('div', 'mmo-who', level, name), h('div', 'bar', hp), h('div', 'bar thin', stagger)); this.root.append(el); this.plates.push((p = { big: false, lift: 0, el, level, name, hp, stagger, top: NaN, foe: null, seen: false, look: 0 })); }
      if (p.foe !== f) { p.foe = f; p.look = 0; p.seen = false; p.lift = 0; p.big = false; say(p.name, f.name); (p.hp.parentElement as HTMLElement).hidden = endless(f); p.el.className = `mmo-plate ${f.rank}${named(f) ? ' named' : ''}`; }
      const top = f.pos.y + f.kind.height + 0.28, on = at(f.pos.x, top, f.pos.z) && v.x > 0 && v.x < w && v.y > 40 && v.y < height - 40;
      // (nobody is given away through a wall: looked for a few times a second)
      if ((p.look -= dt) <= 0) { p.look = 0.18; const c = camera.position, dx = f.pos.x - c.x, dy = top - 0.4 - c.y, dz = f.pos.z - c.z, l = Math.hypot(dx, dy, dz); p.seen = l < 0.5 || !fight.phys.cast(c.x, c.y, c.z, dx / l, dy / l, dz / l, l - 0.5); }
      p.el.hidden = !on; p.top = NaN; if (!on) continue; const near = Math.max(0.72, Math.min(1, 1.15 - camera.position.distanceTo(f.pos as Vector3) / 40));
      p.big = big.has(f) || f.rank !== 'common' || named(f) || (!f.awake && men.length < 5); p.el.classList.toggle('small', !p.big); p.el.classList.toggle('hid', !p.seen); p.el.classList.toggle('asleep', !f.awake); p.el.classList.toggle('broken', f.broken); say(p.level, String(f.level)); p.level.dataset.is = threat(f.level, fight.fighter.level); p.level.classList.toggle('skull', skull(f.level, fight.fighter.level));
      // Open a gap immediately as names cross. Ease back down when it clears.
      const half = (p.big ? w<=700 || height<=500 ? 47 : 61 : 31)*near;
      const label = stackPlate({x:v.x,foot:v.y-p.lift*Math.max(0,1-dt*9),half,high:(p.big ? 33 : 22)*near},w,taken);
      v.x = label.x; p.lift = v.y-label.foot;
      if (label.foot-label.high<0 || this.covered(v.x,label.foot,half,34*near)) { p.el.hidden = true; continue; }
      if (p.seen) {
        const frame = frameOf(label);
        p.top = frame.top; taken.push(frame); occupied.push(frame);
      }
      p.el.style.transform = `translate(-50%, -100%) translate(${v.x.toFixed(1)}px, ${(v.y - p.lift).toFixed(1)}px) scale(${near.toFixed(2)})`; put(p.hp, 'transform', `scaleX(${Math.max(0, f.hp / f.maxHp).toFixed(3)})`); put(p.stagger, 'transform', `scaleX(${f.stagger.toFixed(3)})`);
    }
    // The player's response to an incoming blow takes priority over damage.
    if (guide) this.points(g,guide);
    const returnToArc = Math.exp(-dt*12);
    for (const n of [...this.numbers]) {
      if ((n.t += dt) >= FLIES || !at(n.at.x, n.at.y, n.at.z)) { if (n.t >= FLIES) { this.gone(n); this.numbers.splice(this.numbers.indexOf(n), 1); } else n.el.style.opacity = '0'; continue; }
      const k = n.t / FLIES, out = 1 - (1 - k) ** 3, pop = k < 0.12 ? 0.6 + 5 * k : Math.max(1, 1.2 - (k - 0.12) * 1.4);
      const cx = v.x + n.dx*out, cy = underSaid(cx,v.y-n.up*out,this.said);
      const size = k<0.12 ? 1.2 : pop, half = n.width*size/2, high = n.height*size;
      if (cx+half<0 || cx-half>w || cy+high/2<0 || cy-high/2>height) { n.el.style.opacity = '0'; continue; }
      const box = openLabel({x:cx+n.shiftX*returnToArc,foot:cy+high/2+n.shiftY*returnToArc,half,high},w,height,occupied);
      const x = box.x, y = box.foot-high/2;
      n.shiftX = x-cx; n.shiftY = y-cy;
      occupied.push(frameOf(box));
      n.el.style.opacity = String(k < 0.6 ? 1 : (1 - k) / 0.4); n.el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${pop.toFixed(2)})`;
    }
  }
}
