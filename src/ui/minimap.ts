// Minimap: an ink plan of the level under a jade ring. Turns with the camera; quest goals, people
// with work for you, docks and anything hostile ride the rim when they are out of range.
import type { Game } from '../core/game';
import type { LevelBuild } from '../world/ctx';
import { WELLS, wellTouches, LEVELS, WORLD_HALF, floorY } from '../core/constants';
import './minimap.css';

const PPM = 2; // plan pixels per metre
const SIZE = WORLD_HALF * 2 * PPM;

export class Minimap {
  el: HTMLElement;
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private plan: HTMLCanvasElement;
  private planLevel = 0;
  private zone: HTMLElement;
  private px = 0;
  private tick = 0;
  /** metres from centre to rim */
  range = 62;

  constructor(private game: Game) {
    const el = document.createElement('div');
    el.className = 'mm';
    el.innerHTML = '<canvas></canvas><i class="n">北</i><div class="zn"></div>';
    game.hud.layer.appendChild(el);
    this.el = el;
    this.cv = el.firstChild as HTMLCanvasElement;
    this.ctx = this.cv.getContext('2d')!;
    this.zone = el.lastChild as HTMLElement;
    this.plan = document.createElement('canvas');
    this.plan.width = this.plan.height = SIZE;
    el.style.pointerEvents = 'auto';
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); game.menus?.open('map'); });
  }

  /** paint the whole level once: streets as wash, blocks as ink, wells as holes */
  private paint(b: LevelBuild) {
    const c = this.plan.getContext('2d')!, L = b.level;
    this.planLevel = L;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = L === 1 ? '#0a1322' : '#16233c';
    c.fillRect(0, 0, SIZE, SIZE);
    c.setTransform(PPM, 0, 0, PPM, SIZE / 2, SIZE / 2);
    const y0 = floorY(L);
    // what you can stand on: slabs, decks, boardwalks and stairs near street height
    c.fillStyle = '#31466a';
    const v = b.tris.verts, ix = b.tris.idx;
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, d = ix[i + 1] * 3, e = ix[i + 2] * 3;
      const ya = (v[a + 1] + v[d + 1] + v[e + 1]) / 3;
      if (ya < y0 - 3 || ya > y0 + 16) continue;
      c.beginPath(); c.moveTo(v[a], v[a + 2]); c.lineTo(v[d], v[d + 2]); c.lineTo(v[e], v[e + 2]); c.closePath(); c.fill();
    }
    for (const k of b.colliders) {
      if (k.hy >= 2.2 || k.hx * k.hz < 1.5 || k.y + k.hy < y0 - 3 || k.y + k.hy > y0 + 16) continue;
      c.save(); c.translate(k.x, k.z); if (k.rotY) c.rotate(-k.rotY); c.fillRect(-k.hx, -k.hz, k.hx * 2, k.hz * 2); c.restore();
    }
    // paving tone under plazas
    c.fillStyle = 'rgba(160, 190, 230, 0.16)';
    for (const p of b.places.values()) if (p.r >= 9) { c.beginPath(); c.arc(p.x, p.z, p.r, 0, 6.283); c.fill(); }
    // blocks: everything tall and solid
    c.fillStyle = '#0d1524';
    c.strokeStyle = 'rgba(190, 215, 255, 0.34)';
    c.lineWidth = 0.6;
    for (const k of b.colliders) {
      if (k.hy < 2.2 || k.hx * k.hz < 5 || k.y - k.hy > floorY(L) + 6 || k.y + k.hy < floorY(L) + 1) continue;
      c.save();
      c.translate(k.x, k.z);
      if (k.rotY) c.rotate(-k.rotY);
      c.fillRect(-k.hx, -k.hz, k.hx * 2, k.hz * 2);
      c.strokeRect(-k.hx, -k.hz, k.hx * 2, k.hz * 2);
      c.restore();
    }
    // wells
    for (const w of WELLS) {
      if (!wellTouches(w, L)) continue;
      const g = c.createRadialGradient(w.x, w.z, w.r * 0.2, w.x, w.z, w.r);
      g.addColorStop(0, '#04070d'); g.addColorStop(1, '#0c1626');
      c.fillStyle = g;
      c.beginPath(); c.arc(w.x, w.z, w.r, 0, 6.283); c.fill();
      c.strokeStyle = 'rgba(63, 224, 176, 0.75)'; c.lineWidth = 1.1; c.stroke();
    }
    // the edge of the world
    c.strokeStyle = 'rgba(201, 162, 78, 0.8)'; c.lineWidth = 2;
    c.strokeRect(-WORLD_HALF + 1, -WORLD_HALF + 1, WORLD_HALF * 2 - 2, WORLD_HALF * 2 - 2);
  }

  private pin(_c: CanvasRenderingContext2D, dx: number, dz: number, R: number, draw: (x: number, y: number, edge: boolean) => void) {
    // dx, dz in metres relative to player, already rotated into map space
    const k = R / this.range;
    let x = dx * k, y = dz * k;
    const d = Math.hypot(x, y), lim = R - 7;
    const edge = d > lim;
    if (edge) { x *= lim / d; y *= lim / d; }
    draw(x, y, edge);
  }

  update(real: number) {
    const g = this.game, b = g.build, pl = g.player;
    if (!b) return;
    if (b.level !== this.planLevel && b.level === g.level) { this.paint(b); this.zone.textContent = `${LEVELS[b.level - 1].zh}  ${LEVELS[b.level - 1].name}`; }
    this.tick -= real;
    if (this.tick > 0) return;
    this.tick = 1 / 30;
    const css = this.el.clientWidth;
    if (!css) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), px = Math.round(css * dpr);
    if (px !== this.px) { this.px = px; this.cv.width = this.cv.height = px; }
    const c = this.ctx, R = px / 2, yaw = g.cam.yaw;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, px, px);
    c.save();
    c.beginPath(); c.arc(R, R, R - 1, 0, 6.283); c.clip();
    // the plan, turned so that camera-forward is up
    c.translate(R, R);
    c.rotate(yaw);
    const k = R / this.range;
    c.scale(k / PPM, k / PPM);
    c.drawImage(this.plan, -(pl.pos.x * PPM + SIZE / 2), -(pl.pos.z * PPM + SIZE / 2));
    c.restore();
    // soft vignette + mist at the rim
    const vg = c.createRadialGradient(R, R, R * 0.55, R, R, R);
    vg.addColorStop(0, 'rgba(8,12,22,0)'); vg.addColorStop(1, 'rgba(8,12,22,0.7)');
    c.fillStyle = vg; c.beginPath(); c.arc(R, R, R, 0, 6.283); c.fill();

    c.translate(R, R);
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const rel = (x: number, z: number): [number, number] => { const dx = x - pl.pos.x, dz = z - pl.pos.z; return [dx * cs - dz * sn, dx * sn + dz * cs]; };
    const u = dpr;
    // enemies that have seen you
    c.fillStyle = '#ff5a3c';
    for (const e of g.enemies.near) {
      if (!e.alive || (!e.aggro && e.pos.distanceTo(pl.pos) > 26)) continue;
      const [dx, dz] = rel(e.pos.x, e.pos.z);
      if (Math.hypot(dx, dz) > this.range) continue;
      this.pin(c, dx, dz, R, (x, y) => { c.beginPath(); c.arc(x, y, (e.spec.elite || e.spec.boss ? 3.4 : 2.2) * u, 0, 6.283); c.fill(); });
    }
    // people
    for (const n of g.world.npcs) {
      const [dx, dz] = rel(n.pos.x, n.pos.z);
      const mark = n.mark.textContent;
      if (!mark && Math.hypot(dx, dz) > this.range) continue;
      this.pin(c, dx, dz, R, (x, y) => {
        if (mark) { c.fillStyle = mark === '?' ? '#6ef0c8' : '#ffd060'; c.font = `900 ${11 * u}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(mark, x, y); }
        else { c.fillStyle = '#f4ead2'; c.beginPath(); c.arc(x, y, 1.7 * u, 0, 6.283); c.fill(); }
      });
    }
    // the Dragon Line dock
    const dock = b.places.get(`dock_${b.level}`);
    if (dock && g.rpg.state.abilities.dragonLine) { const [dx, dz] = rel(dock.x, dock.z); this.pin(c, dx, dz, R, (x, y) => { c.strokeStyle = '#3fe0b0'; c.lineWidth = 1.6 * u; c.beginPath(); c.arc(x, y, 3.4 * u, 0, 6.283); c.stroke(); c.fillStyle = '#3fe0b0'; c.beginPath(); c.arc(x, y, 1.2 * u, 0, 6.283); c.fill(); }); }
    // where the tracked quest points
    for (const m of g.world.markPos) {
      const [dx, dz] = rel(m.p.x, m.p.z);
      this.pin(c, dx, dz, R, (x, y, edge) => {
        c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
        const s = (edge ? 3.2 : 4.2) * u;
        c.fillStyle = m.cls.includes('side') ? '#6ad4ff' : m.cls.includes('bounty') ? '#ff9a50' : m.cls.includes('boss') ? '#ff4a3a' : '#ffd060';
        c.fillRect(-s, -s, s * 2, s * 2);
        c.fillStyle = '#fff6d8'; c.fillRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8);
        c.restore();
      });
    }
    // the Courier: always the middle, pointing where they face
    c.save();
    c.rotate(yaw - pl.facing + Math.PI);
    c.fillStyle = '#ffffff'; c.strokeStyle = '#0a0e1c'; c.lineWidth = 1.2 * u;
    c.beginPath(); c.moveTo(0, -6.5 * u); c.lineTo(4.6 * u, 5 * u); c.lineTo(0, 2.4 * u); c.lineTo(-4.6 * u, 5 * u); c.closePath(); c.fill(); c.stroke();
    c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
    // north rides the rim
    const nEl = this.el.children[1] as HTMLElement, nr = css / 2 - 1;
    nEl.style.transform = `translate(${(-Math.sin(yaw) * nr).toFixed(1)}px, ${(-Math.cos(yaw) * nr).toFixed(1)}px) translate(-50%, -50%)`;
  }
}
