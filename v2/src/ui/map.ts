// The map screen: the drawing of map-draw.ts under the fingers, with the parts of the city by height down its right side.
// A part is slid to or pressed, and the rest of the city goes dim. It is drawn again only when something on it changed.
import PLAN from '../../../docs/v2/city-plan.json';
import type { Vec } from '../core/hook';
import type { FlatData } from '../ground/flat-nav';
import { handCity } from '../game/where';
import type { P3 } from '../places/build';
import { atlasOf } from './atlas';
import { drawMap, heightOn, place, sheetOf, type Here, type Sheet, type Shown, type View } from './map-draw';
import type { Screen } from './screen';

/** what the maps ask of the game */
export interface Ahead {
  me(): Here;
  /** the way the yellow mark stands on (game.ts) */
  route(): { at: Vec; walk: readonly Vec[]; ride: { from: Vec; stop: string } | null } | null;
  /** what there is to do, and how far it is */
  words(): { what: string; far: string } | null;
  /** how far over or under the hero the goal is, by stairs (a road's slope is no other level) */
  up(): number;
  floors(): FlatData | null;
  /** who and what is worth a dot on the small map, near the hero */
  dots?(): readonly Dot[];
  /** the place they are in, and for which levels it is */
  zone?(): { name: string; levels: string } | null;
}
export interface Dot { kind: 'foe' | 'elite' | 'ask' | 'shop' | 'errand' | 'trial' | 'board' | 'radio' | 'rail' | 'locked'; at: Vec; level?: number; /** it has seen the hero */ awake?: boolean }

export const p3 = (p: Vec): P3 => [p.x, p.y, p.z];
let sheet: Sheet | null = null;
/** made once, when a map is first drawn; none on the old plan */
export function citySheet(from: Ahead): Sheet | null {
  const city = handCity(), floors = sheet ? null : from.floors();
  if (!sheet && city && floors) sheet = sheetOf(atlasOf(city, floors));
  return sheet;
}
/** the way as points: on foot, and then along the rail to the stop */
export function wayOf(s: Sheet, from: Ahead): { goal: P3 | null; walk: P3[]; ride: P3[] } {
  const r = from.route();
  if (!r) return { goal: null, walk: [], ride: [] };
  const { rail, stops } = s.atlas, to = r.ride && stops.find((q) => q.id === r.ride!.stop);
  if (!to) return { goal: p3(r.at), walk: r.walk.map(p3), ride: [] };
  const f = r.ride!.from, off = (q: P3): number => Math.hypot(q[0] - f.x, q[1] - f.y, q[2] - f.z), a = rail.reduce((b, q, i) => (off(q) < off(rail[b]) ? i : b), 0);
  const ride = a <= to.on ? rail.slice(a, to.on + 1) : rail.slice(to.on, a + 1).reverse();
  return { goal: to.at, walk: r.walk.map(p3), ride };
}

/** the highest first, as on a lift's plate */
const BANDS = [...PLAN.bands].sort((a, b) => b.y0 - a.y0);
const MOST = 9, EASE = 260;
const ICON = '<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 3.5v14.5M15 6v14.5"/>';

export function mapScreen(from: Ahead): Screen {
  let body: HTMLElement | null = null, canvas: HTMLCanvasElement, eyes: ResizeObserver | null = null, frame = 0, d = 1;
  const view: View = { w: 1, h: 1, k: 1, u: 0, v: 0 }, shown: Shown = { me: null, goal: null, walk: [], ride: [], band: null, picked: null };
  let glide: { from: [number, number, number]; to: [number, number, number]; t0: number } | null = null, least = 0.5;
  const touches = new Map<number, [number, number]>();
  let moved = 0, sliding = false;

  const ask = (): void => { frame ||= requestAnimationFrame(draw); };
  function draw(t: number): void {
    frame = 0;
    if (!body || !sheet) return;
    if (glide) {
      const x = Math.min(1, (t - glide.t0) / EASE), e = 1 - (1 - x) ** 3, at = (i: number): number => glide!.from[i] + (glide!.to[i] - glide!.from[i]) * e;
      view.u = at(0); view.v = at(1); view.k = at(2);
      if (x < 1) ask(); else glide = null;
    }
    drawMap(canvas.getContext('2d')!, sheet, view, shown, d);
  }
  const hold = (): void => {
    view.k = Math.max(least, Math.min(MOST, view.k));
    view.u = Math.max(-260, Math.min(260, view.u)); view.v = Math.max(heightOn(470), Math.min(heightOn(0) + 70, view.v));
  };
  const go = (u: number, v: number, k = view.k): void => {
    const was: [number, number, number] = [view.u, view.v, view.k];
    Object.assign(view, { u, v, k }); hold();
    glide = { from: was, to: [view.u, view.v, view.k], t0: performance.now() };
    [view.u, view.v, view.k] = was;
    ask();
  };
  /** zooms by `by` with the point under the finger held still */
  const zoom = (by: number, x = view.w / 2, y = view.h / 2): void => {
    glide = null;
    const u = view.u + (x - view.w / 2) / view.k, v = view.v + (y - view.h / 2) / view.k;
    view.k *= by; hold();
    view.u = u - (x - view.w / 2) / view.k; view.v = v - (y - view.h / 2) / view.k; hold();
    ask();
  };
  /** so that all of these are in sight, clear of what lies over the edges of the map */
  const fit = (at: readonly (readonly [number, number])[], most: number, now = false): void => {
    const us = at.map((p) => p[0]), vs = at.map((p) => p[1]), a = Math.min(...us), b = Math.max(...us), c = Math.min(...vs), e = Math.max(...vs), side = 92, foot = 78;
    const k = Math.min(most, (view.w - side - 70) / Math.max(1, b - a), (view.h - foot - 80) / Math.max(1, e - c)), to = [(a + b) / 2 + side / 2 / k, (c + e) / 2 + (foot - 20) / 2 / k] as const;
    if (now) { Object.assign(view, { u: to[0], v: to[1], k }); hold(); ask(); } else go(to[0], to[1], k);
  };
  const size = (): void => {
    d = Math.min(2, devicePixelRatio || 1);
    view.w = body!.clientWidth; view.h = body!.clientHeight;
    canvas.width = Math.round(view.w * d); canvas.height = Math.round(view.h * d);
    least = Math.max(0.74, Math.min((view.w - 20) / 500, (view.h - 20) / 780));
    hold();
    if (frame) cancelAnimationFrame(frame);
    draw(performance.now());
  };

  const tell = (): void => {
    const card = body!.querySelector('.told')!, w = sheet!.atlas.wards.find((q) => q.id === shown.picked), to = from.words();
    card.innerHTML = w ? `<b>${w.name} <i lang="zh-Hant">${w.zh}</i></b><span>${w.open ? w.line : `Still shut. It opens at level ${w.first}`}</span>` : to ? `<b>${to.what}</b><span>${to.far}</span>` : '';
  };
  const band = (id: string | null): void => {
    const b = BANDS.find((q) => q.id === id) ?? null;
    shown.band = b && [b.y0, b.y1]; shown.picked = null;
    body!.querySelectorAll<HTMLElement>('[data-band]').forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.band === id)));
    const on = b ? sheet!.atlas.wards.filter((w) => w.at[1] >= b.y0 && w.at[1] < b.y1) : [];
    if (on.length) fit(on.flatMap((w) => [place(w.box.min[0], w.at[1], w.box.min[2]), place(w.box.max[0], w.at[1], w.box.max[2])]), 2.2);
    tell(); ask();
  };
  const step = (by: number): void => { const i = BANDS.findIndex((b) => shown.band?.[0] === b.y0); band(BANDS[i < 0 ? BANDS.findIndex((b) => shown.me!.at[1] >= b.y0) : Math.max(0, Math.min(BANDS.length - 1, i + by))].id); };
  const pick = (x: number, y: number): void => {
    const s = sheet!, g = canvas.getContext('2d')!, u = view.u + (x - view.w / 2) / view.k, v = view.v + (y - view.h / 2) / view.k;
    // (a name, then a floor, then the sheet of a shut one)
    const tag = s.atlas.wards.find((w) => { const [tu, tv] = s.tags.get(w.id) ?? [1e9, 0]; return Math.abs(tu - u) * view.k < 56 && Math.abs(tv - v) * view.k < 24; });
    g.setTransform(1, 0, 0, 1, 0, 0);
    const slab = tag ? undefined : [...s.slabs].reverse().find((p) => p.zone >= 0 && u > p.box[0] && u < p.box[2] && v > p.box[1] && v < p.box[3] && g.isPointInPath(p.top, u, v, 'evenodd'));
    const shut = s.atlas.wards.find((w) => { if (w.open) return false; const a = place(w.box.min[0], w.at[1], w.box.min[2]), b = place(w.box.max[0], w.at[1], w.box.max[2]); return u < a[0] && u > b[0] && v < a[1] && v > b[1]; });
    const id = (tag ?? (slab && s.atlas.wards[slab.zone]) ?? shut)?.id ?? null;
    shown.picked = id === shown.picked ? null : id;
    tell(); ask();
  };

  return {
    id: 'map', name: 'Map', zh: '地圖', icon: ICON, key: 'map',
    open(el) {
      body = el;
      const s = citySheet(from);
      if (!s) { el.innerHTML = '<p>There is no map of this place.</p>'; return; }
      Object.assign(shown, { me: from.me(), band: null, picked: null }, wayOf(s, from));
      const at = (y: number): string => BANDS.find((b) => y >= b.y0)!.id, mine = at(shown.me!.at[1]), goal = shown.goal && at(shown.goal[1]);
      el.innerHTML = `<canvas></canvas>
        <div class="levels" role="group" aria-label="The city by height">${BANDS.map((b) => `<button data-band="${b.id}" aria-pressed="false"><b>${b.name}</b><small>${b.y0} m</small>${b.id === mine ? '<i class="me" title="You are here"></i>' : ''}${b.id === goal ? '<i class="goal" title="The goal"></i>' : ''}</button>`).join('')}</div>
        <div class="foot"><div class="told" role="status"></div><div class="tools"><button data-do="me">Me</button>${shown.goal ? '<button data-do="goal">Goal</button>' : ''}<button data-do="in" aria-label="Closer">+</button><button data-do="out" aria-label="Further">&minus;</button></div></div>`;
      canvas = el.querySelector('canvas')!;
      size();
      eyes = new ResizeObserver(size); eyes.observe(el);
      tell();
      // first the whole way there, or the streets round the hero
      const ends = [p3v(shown.me!.at), ...shown.walk.map(p3v), ...shown.ride.map(p3v), ...(shown.goal ? [p3v(shown.goal)] : [])];
      if (ends.length > 1) fit(ends, 4, true); else { const [u, v] = p3v(shown.me!.at); Object.assign(view, { u, v, k: 2.4 }); hold(); ask(); }

      const at2 = (e: PointerEvent | WheelEvent): [number, number] => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); if (!touches.size) moved = 0; touches.set(e.pointerId, at2(e)); glide = null; });
      canvas.addEventListener('pointermove', (e) => {
        const was = touches.get(e.pointerId), now = at2(e);
        if (!was) return;
        const other = [...touches].find(([id]) => id !== e.pointerId)?.[1];
        moved += Math.hypot(now[0] - was[0], now[1] - was[1]);
        touches.set(e.pointerId, now);
        if (other) {
          const l = Math.hypot(was[0] - other[0], was[1] - other[1]) || 1;
          view.u -= (now[0] - was[0]) / 2 / view.k; view.v -= (now[1] - was[1]) / 2 / view.k;
          zoom(Math.hypot(now[0] - other[0], now[1] - other[1]) / l, (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
        } else if (moved > 6) { view.u -= (now[0] - was[0]) / view.k; view.v -= (now[1] - was[1]) / view.k; hold(); ask(); }
      });
      const up = (e: PointerEvent): void => { const was = touches.delete(e.pointerId); if (was && e.type === 'pointerup' && !touches.size && moved < 7) pick(...at2(e)); };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), ...at2(e)); }, { passive: false });
      canvas.addEventListener('dblclick', (e) => { const r = canvas.getBoundingClientRect(); zoom(1.8, e.clientX - r.left, e.clientY - r.top); });

      // the plate: pressed, or slid along
      const plate = el.querySelector<HTMLElement>('.levels')!;
      let first: string | null = null;
      const under = (e: PointerEvent): string | undefined => (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-band]')?.dataset.band;
      plate.addEventListener('pointerdown', (e) => { plate.setPointerCapture(e.pointerId); sliding = true; first = plate.querySelector<HTMLElement>('[aria-pressed=true]')?.dataset.band ?? null; const id = under(e); if (id && id !== first) band(id); });
      plate.addEventListener('pointermove', (e) => { const id = sliding && under(e); if (id && plate.querySelector(`[data-band=${id}]`)!.getAttribute('aria-pressed') !== 'true') { first = null; band(id); } });
      plate.addEventListener('pointerup', (e) => { sliding = false; if (first && under(e) === first) band(null); });
      plate.addEventListener('pointercancel', () => { sliding = false; });
      // (a key on a button of it)
      plate.addEventListener('click', (e) => { if (e.detail) return; const b = (e.target as HTMLElement).closest<HTMLElement>('[data-band]'); if (b) band(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.band!); });
      el.querySelector('.tools')!.addEventListener('click', (e) => {
        const what = (e.target as HTMLElement).dataset.do, to = what === 'me' ? shown.me!.at : what === 'goal' ? shown.goal : null;
        if (to) go(...place(...to), Math.max(view.k, 2.6)); else if (what === 'in') zoom(1.5); else if (what === 'out') zoom(1 / 1.5);
      });
    },
    close() { eyes?.disconnect(); eyes = null; if (frame) cancelAnimationFrame(frame); frame = 0; glide = null; touches.clear(); body = null; },
    press(e) {
      if (!sheet || !body) return false;
      const far = 70 / view.k, by = ({ ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] } as Record<string, [number, number]>)[e.code];
      if (by) { glide = null; view.u += by[0] * far; view.v += by[1] * far; hold(); ask(); return true; }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') zoom(1.3); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoom(1 / 1.3);
      else if (e.code === 'PageUp' || e.code === 'BracketRight') step(-1); else if (e.code === 'PageDown' || e.code === 'BracketLeft') step(1);
      else if (e.code === 'Home' || e.code === 'KeyH') go(...place(...shown.me!.at), Math.max(view.k, 2.6)); else if ((e.code === 'End' || e.code === 'KeyG') && shown.goal) go(...place(...shown.goal), Math.max(view.k, 2.6)); else return false;
      return true;
    },
  };
}
const p3v = (p: P3): [number, number] => place(...p);
