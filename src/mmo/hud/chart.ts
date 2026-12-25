// Draws the ground round him with everybody on it, for the round map (turned the way he looks) and the big one (north up): streets, stairs, walls,
// foes, pins, the goal, him and north.
import type { Vec } from '../../core/hook';
import type { Mark, Mmo } from '../state';
import { BOSS, bossColour, crown } from './crown';
import type { Seen } from './hud';
import type { Plan } from './plan';
import { glyph, imageOf } from './signs';
import { fights, known, named } from './target';

export const COLOUR: Record<Mark['kind'], string> = { stop: '#63e6d2', goal: '#f7cf6b', giver: '#f7cf6b', board: '#f7cf6b', shop: '#8fd8c4', food: '#f2a65a', activity: '#7fb8ff', view: '#e6e0ff', mission: '#ffd76a', camp: '#e5623f', elite: '#ff8a3c', boss: BOSS, rare: '#c08cff', door: '#d9cbb0', friend: '#7fd08a', loot: '#fff1c9' };
/** a mark's colour on both maps */
export const colourOf = (q: Mark): string => (q.kind === 'boss' ? bossColour(q) : q.back || q.done ? '#8a8178' : COLOUR[q.kind]);
export const FOE = '#ff4a35', ASLEEP = '#c9674f';
export interface Paper { w: number; h: number; dpr: number }
/** a stop so far above or below him (m) belongs to another part of the city */ const STOREYS = 25;
const sizes = new WeakMap<HTMLCanvasElement, string>();
/** the canvas in the screen's own points */
export function sized(c: HTMLCanvasElement): Paper {
  const dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round((c.clientWidth || 150) * dpr)), h = Math.max(1, Math.round((c.clientHeight || 150) * dpr)), is = `${w}x${h}`; if (sizes.get(c) !== is) { sizes.set(c, is); c.width = w; c.height = h; } return { w, h, dpr };
}
/** what lies round the place and is not solid: painted under the plan, in metres of the place. `reach`: how far the round map looks there */
export interface Ground { reach: number; draw(g: CanvasRenderingContext2D, drift: { gone: number; end?: number | null }): void }
export interface Chart { ground?: Ground | null; /** metres from him to the rim, or to the nearer edge */ reach: number; /** what lies in the middle; he himself without it */ mid?: { x: number; z: number } | null; yaw: number; round: boolean; plan: Plan; now: Seen; mmo: Mmo; to: Vec | null; beat: number; /** where he points on the paper, in its own dots: whoever is there says his name */ point?: { x: number; y: number } | null }

/** gives back where on the paper the dots lie */
export function chart(g: CanvasRenderingContext2D, { w, h, dpr }: Paper, o: Chart): readonly (readonly number[])[] {
  const { hero, fight } = o.now, p = hero.pos, q0 = o.mid ?? p, { yaw, round } = o, mx = w / 2, my = h / 2, r = Math.min(mx, my), k = (r - (round ? 5 * dpr : 0)) / o.reach, c = Math.cos(yaw), s = Math.sin(yaw), u = round ? dpr : dpr * 1.5, inset = 9 * u;
  const on = (at: Vec): { x: number; y: number; out: boolean } => { const x = (at.x - q0.x) * k, z = (at.z - q0.z) * k, a = x * c - z * s, b = x * s + z * c, over = round ? Math.hypot(a, b) / (r - inset) : Math.max(Math.abs(a) / (mx - inset), Math.abs(b) / (my - inset)), f = over > 1 ? 1 / over : 1; return { x: mx + a * f, y: my + b * f, out: over > 1 }; };
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.save(); if (round) { g.beginPath(); g.arc(mx, my, r - 3 * dpr, 0, 7); g.clip(); } g.fillStyle = '#0c0a0c'; g.fillRect(0, 0, w, h);
  g.translate(mx, my); g.rotate(yaw); if (o.ground && o.now.drift) { g.save(); g.scale(k, k); g.translate(-q0.x, -q0.z); o.ground.draw(g, o.now.drift); g.restore(); } const { picture, at, half, scale } = o.plan, m = k / scale; g.drawImage(picture, (at.x - half - q0.x) * k, (at.z - half - q0.z) * k, picture.width * m, picture.height * m); g.setTransform(1, 0, 0, 1, 0, 0);
  const shade = g.createRadialGradient(mx, my, r * 0.55, mx, my, round ? r : Math.hypot(mx, my)); shade.addColorStop(0, '#0000'); shade.addColorStop(1, '#000a'); g.fillStyle = shade; g.fillRect(0, 0, w, h); g.restore();
  const spots: [number, number][] = [], dot = (x: number, y: number, z: number, fill: string, square = false): void => { spots.push([x, y]); g.beginPath(); if (square) { g.moveTo(x, y - z); g.lineTo(x + z, y); g.lineTo(x, y + z); g.lineTo(x - z, y); g.closePath(); } else g.arc(x, y, z, 0, 7); g.fillStyle = fill; g.strokeStyle = '#0b0809'; g.lineWidth = 1.6 * u; g.stroke(); g.fill(); };
  /** on another storey: a small arrow says up or down */
  const storey = (x: number, y: number, dy: number, fill: string): void => { if (Math.abs(dy) < 2.6) return; const d = dy > 0 ? -1 : 1; g.beginPath(); g.moveTo(x - 3 * u, y + d * 6 * u); g.lineTo(x + 3 * u, y + d * 6 * u); g.lineTo(x, y + d * 10 * u); g.closePath(); g.fillStyle = fill; g.fill(); };
  /** names on the big map: one that would lie on another, or on somebody's dot, goes higher, or under its own dot, and never over the edge; with no room it is left out (the nearer pins are asked first) */
  const said: [number, number, number][] = [], write = (text: string, x: number, low: number): void => { g.font = `600 ${13 * dpr}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom'; const wide = g.measureText(text).width, tall = 15 * dpr, free = (y: number, dots: boolean): boolean => !said.some(([a, b, w2]) => Math.abs(a - x) < (w2 + wide) / 2 + 4 * dpr && Math.abs(b - y) < tall) && !(dots && spots.some(([a, b]) => Math.abs(a - x) < wide / 2 + 5 * u && b > y - tall - 4 * u && b < y + 3 * u)); const ways = [...Array.from({ length: 12 }, (_, i) => low - i * 4 * dpr), ...Array.from({ length: 6 }, (_, i) => low + 17 * u + tall + i * 4 * dpr)].filter((q) => q > tall + 3 * dpr && q < h - 3 * dpr), y = ways.find((q) => free(q, true)) ?? ways.find((q) => free(q, false)); if (y === undefined) return; x = Math.max(wide / 2 + 5 * dpr, Math.min(w - wide / 2 - 5 * dpr, x)); said.push([x, y, wide]); g.lineWidth = 3.5 * dpr; g.lineJoin = 'round'; g.strokeStyle = '#0b0809'; g.strokeText(text, x, y); g.fillStyle = '#fff1d6'; g.fillText(text, x, y); };
  /** a mark with a picture or a letter of its own on a small round shield; false: it has none */
  const shield = (q: Mark, x: number, y: number, fill: string): boolean => {
    const text = glyph(q), art = text ? null : imageOf(q); if (!text && !art) return false; const z = (q.quest === 'ready' || q.kind === 'mission' ? 8 : 7) * u; spots.push([x, y]); g.beginPath(); g.arc(x, y, z, 0, 7); g.fillStyle = '#161012'; g.strokeStyle = '#0b0809'; g.lineWidth = 3 * u; g.stroke(); g.fill(); g.strokeStyle = fill; g.lineWidth = 1.4 * u; g.stroke();
    if (art) g.drawImage(art, x - z * 0.78, y - z * 0.78, z * 1.56, z * 1.56); else { g.fillStyle = q.quest === 'running' ? '#b9b2a6' : fill; g.font = `800 ${12.5 * u}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text!, x, y + 0.7 * u); } return true;
  };
  /** (over all pins, so that none lies on a name) */
  /* one name for a camp and all who belong to it, and each name once, until he points at somebody */
  const names: { text: string; x: number; y: number; told: boolean }[] = [], camps = o.mmo.pins.filter((q) => q.kind === 'camp' && q.name), pointed = (x: number, y: number): boolean => !!o.point && Math.hypot(o.point.x - x, o.point.y - y) < 13 * u;
  const calls = (text: string, x: number, y: number, up: number, lone: boolean): void => { names.push({ text, x, y: y - up * u, told: pointed(x, y) || (lone && !names.some((n) => n.text === text)) }); };
  const alone = (at: Vec, name: string): boolean => !camps.some((q) => q.name !== name && Math.hypot(q.at.x - at.x, q.at.y - at.y, q.at.z - at.z) < 9);
  /* (every stop of the city stood on the rim, a dozen of them: only the two nearest on his storey do, and none on the big map, which has the whole city beside it) */
  const level = (q: Mark): boolean => Math.abs(q.at.y - p.y) < STOREYS, stops = round ? o.mmo.pins.filter((q) => q.kind === 'stop' && level(q)).sort((a, b) => Math.hypot(a.at.x - p.x, a.at.z - p.z) - Math.hypot(b.at.x - p.x, b.at.z - p.z)).slice(0, 2) : [];
  /* (what lies beyond the round map stands on its rim where the way on foot to it goes on) */
  const pin = (q: Mark): void => { let { x, y, out } = on(q.at); if (out && round && q.rim) ({ x, y, out } = on(o.mmo.lead(q.at)!)); const meant = round && o.mmo.meant(q); if (q.kind === 'stop' ? !meant && (!level(q) || (out && !stops.includes(q))) : out && !(q.rim ?? q.kind === 'goal')) return; const fill = colourOf(q); if (q.kind === 'boss') { spots.push([x, y]); crown(g, q, x, y, u); } else if (!shield(q, x, y, fill)) dot(x, y, (q.kind === 'goal' || meant ? (meant ? 6.8 : 5.4) + 0.7 * Math.sin(o.beat * 4) : 4.4) * u, fill, q.kind !== 'friend' && q.kind !== 'loot'); if (!out) storey(x, y, q.at.y - p.y, fill); if (!round && !out && q.name) calls(q.level ? `${q.name}, level ${q.level}` : q.name, x, y, q.kind === 'boss' ? 13 : 10, (q.kind !== 'elite' && q.kind !== 'rare') || alone(q.at, q.name)); };
  { const far = (q: Mark): number => Math.hypot(q.at.x - p.x, q.at.z - p.z) + (q.quest || q.kind === 'mission' ? 0 : 40); for (const q of round ? o.mmo.pins : [...o.mmo.pins].sort((a, b) => far(a) - far(b))) pin(q); }
  for (const f of fight.foes) if (fights(f) && known(f)) { const { x, y, out } = on(f.pos); if (out || o.mmo.pins.some((q) => q.kind === 'boss' && q.name === f.name && Math.hypot(q.at.x - f.pos.x, q.at.z - f.pos.z) < 5)) continue; /* (his crown stands there) */ const fill = f.awake ? FOE : ASLEEP, big = named(f) || f.rank !== 'common'; g.globalAlpha = f.awake ? 1 : 0.75; dot(x, y, (big ? 5 : 3.5) * u, fill, big); storey(x, y, f.pos.y - p.y, fill); g.globalAlpha = 1; if (!round && (big || pointed(x, y)) && !o.mmo.pins.some((q) => q.name === f.name)) calls(f.name, x, y, 9, alone(f.pos, f.name)); }
  if (o.to) pin({ id: 'to', kind: 'goal', at: round ? o.mmo.lead(o.to)! : o.to });
  for (const n of [...names.filter((q) => pointed(q.x, q.y + 10 * u)), ...names.filter((q) => !pointed(q.x, q.y + 10 * u))]) if (n.told) write(n.text, n.x, n.y);
  // him: an arrow the way his body stands
  const fx = Math.sin(hero.facing), fz = Math.cos(hero.facing), hx = fx * c - fz * s, hz = fx * s + fz * c, a = 7.5 * u, me = on(p); g.beginPath(); g.moveTo(me.x + hx * a, me.y + hz * a); g.lineTo(me.x - hx * a * 0.7 - hz * a * 0.62, me.y - hz * a * 0.7 + hx * a * 0.62); g.lineTo(me.x - hx * a * 0.28, me.y - hz * a * 0.28); g.lineTo(me.x - hx * a * 0.7 + hz * a * 0.62, me.y - hz * a * 0.7 - hx * a * 0.62); g.closePath(); g.strokeStyle = '#0b0809'; g.lineWidth = 2.4 * u; g.stroke(); g.fillStyle = '#fff6e2'; g.fill();
  const nx = round ? mx + s * (r - inset) : w - 26 * dpr, ny = round ? my - c * (r - inset) : 24 * dpr, big = round ? 1 : 1.5; if (!round) { const e = 17 * dpr, t = 5 * dpr, ax = nx + s * e, ay = ny - c * e; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax - s * t - c * t, ay + c * t - s * t); g.lineTo(ax - s * t + c * t, ay + c * t + s * t); g.closePath(); g.fillStyle = '#ffe2a0'; g.fill(); } g.beginPath(); g.arc(nx, ny, 7.5 * big * dpr, 0, 7); g.fillStyle = '#120d0e'; g.fill(); g.strokeStyle = '#d3a650'; g.lineWidth = 1.2 * dpr; g.stroke(); g.fillStyle = '#ffe2a0'; g.font = `700 ${9.5 * big * dpr}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', nx, ny + 0.5 * dpr);
  if (!round) { const l = 10 * k, x = 18 * dpr, y = h - 18 * dpr; g.strokeStyle = '#0b0809'; g.lineWidth = 5 * dpr; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); g.strokeStyle = '#f3cf83'; g.lineWidth = 2 * dpr; g.stroke(); write('10 m', x + l / 2, y - 4 * dpr); }
  return spots;
}
