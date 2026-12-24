import type { Mark } from '../state';

export const BOSS = '#ff7a4d';
/** three looks: to be fought; still too strong for him; beaten */
export const bossColour = (q: Pick<Mark, 'done' | 'pale'>): string => (q.done ? '#7fd08a' : q.pale ? '#a7a29a' : BOSS);
/** a boss on any map: a crown on a shield larger than any other's, and a tick when he is beaten. `u`: one point of the screen in the paper's dots */
export function crown(g: CanvasRenderingContext2D, q: Mark, x: number, y: number, u: number): void {
  const z = 9.5 * u, a = z * 0.56, fill = bossColour(q); g.beginPath(); g.arc(x, y, z, 0, 7); g.fillStyle = '#161012'; g.strokeStyle = '#0b0809'; g.lineWidth = 3 * u; g.stroke(); g.fill(); g.strokeStyle = fill; g.lineWidth = 1.7 * u; g.stroke();
  g.beginPath(); for (const [i, j] of [[-1, 0.75], [-1.05, -0.55], [-0.48, 0.02], [0, -0.95], [0.48, 0.02], [1.05, -0.55], [1, 0.75]] as const) g.lineTo(x + i * a, y + j * a); g.closePath(); g.fillStyle = q.done || q.pale ? fill : '#ffd76a'; g.fill(); if (!q.done) return;
  const tx = x + z * 0.72, ty = y + z * 0.68; g.beginPath(); g.moveTo(tx - 3.6 * u, ty); g.lineTo(tx - 1 * u, ty + 2.8 * u); g.lineTo(tx + 4 * u, ty - 3.4 * u); g.strokeStyle = '#0b0809'; g.lineWidth = 5 * u; g.stroke(); g.strokeStyle = '#d8ffd2'; g.lineWidth = 2.2 * u; g.stroke();
}
/** whoever has a side story to give, on the map of the city: the sign that stands over his head, its foot at (x, y) */
export function calls(g: CanvasRenderingContext2D, x: number, y: number, u: number): void {
  const body = (): void => { g.beginPath(); g.moveTo(x - 3.4 * u, y - 19 * u); g.lineTo(x + 3.4 * u, y - 19 * u); g.lineTo(x + 1.7 * u, y - 7 * u); g.lineTo(x - 1.7 * u, y - 7 * u); g.closePath(); }, dot = (): void => { g.beginPath(); g.arc(x, y - 2.6 * u, 2.5 * u, 0, 7); };
  g.lineJoin = 'round'; g.strokeStyle = '#0b0809'; g.lineWidth = 4.5 * u; for (const part of [body, dot]) { part(); g.stroke(); } g.fillStyle = '#ffd76a'; for (const part of [body, dot]) { part(); g.fill(); }
}
