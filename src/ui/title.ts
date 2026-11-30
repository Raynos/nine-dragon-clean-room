// Title and ending. The title card is in index.html so it is the very first frame; once the city
// is built this takes it over: the card's ground thins, the camera circles the Courier, and a tap
// (which also unlocks audio on iOS) hands the game over. The ending is the same idea in reverse.
import * as THREE from 'three';
import type { Game } from '../core/game';
import { LEVELS, floorY } from '../core/constants';
import { fmtTime } from './ui-logic';
import { audio } from '../core/audio';
import './title.css';

export class Title {
  active = false;
  private el: HTMLElement | null;
  private ang = Math.random() * 6.283;
  private pos = new THREE.Vector3();
  private look = new THREE.Vector3();
  private armed = 0;
  private ending: HTMLElement | null = null;
  private endT = -1;
  private fw = 0;

  constructor(private game: Game) {
    this.el = document.getElementById('boot');
    const skip = /[?&](notitle|bot)\b/.test(location.search);
    if (!this.el || skip) { this.el?.remove(); this.el = null; this.wire(); return; }
    this.active = true;
    document.body.classList.add('titling');
    game.peaceful = true;
    game.player.setBusy(true);
    const s = game.rpg.state, has = s.playSeconds > 20 || s.level > 1;
    const ft = this.el.querySelector('.ft') as HTMLElement;
    const where = LEVELS[(s.checkpoint?.level || game.level) - 1];
    ft.innerHTML = has
      ? `<button class="tb go"><b>Continue</b><span>Lv ${s.level} · ${where?.name ?? ''} <i>${where?.zh ?? ''}</i></span></button><button class="tb new">New journey</button>`
      : `<button class="tb go solo"><b>${'ontouchstart' in window || /[?&]touch/.test(location.search) ? 'Tap to begin' : 'Click to begin'}</b><span><i>開始</i></span></button>`;
    this.el.classList.add('live');
    const go = (e: Event) => {
      e.preventDefault();
      if (performance.now() < this.armed) return;
      const t = e.target as HTMLElement, nw = t.closest('.new') as HTMLElement | null;
      if (nw) {
        e.stopPropagation();
        if (!nw.classList.contains('sure')) { nw.classList.add('sure'); nw.textContent = 'Erase the old journey? Tap again'; return; }
        game.rpg.reset();
        location.reload();
        return;
      }
      this.begin();
    };
    this.armed = performance.now() + 450;
    this.el.addEventListener('pointerup', go);
    window.addEventListener('keydown', this.key);
    this.wire();
  }
  private key = (e: KeyboardEvent) => { if (e.code === 'Enter' || e.code === 'Space') this.begin(); };

  begin(instant = false) {
    if (!this.active) return;
    const g = this.game;
    this.active = false;
    window.removeEventListener('keydown', this.key);
    g.unlockAudio();
    g.sfx('gong');
    this.el?.classList.add('gone');
    document.body.classList.remove('titling');
    const el = this.el;
    this.el = null;
    setTimeout(() => el?.remove(), instant ? 0 : 1000);
    g.cam.cine = null;
    g.peaceful = false;
    g.player.setBusy(false);
    const info = LEVELS[g.level - 1];
    if (info) setTimeout(() => g.hud.banner(info.zh, info.name, `Level ${g.level} of 9`), instant ? 0 : 900);
  }

  /** the last main quest closing is the end of the story */
  private wire() {
    const g = this.game, last = g.rpg.content.mainOrder[g.rpg.content.mainOrder.length - 1];
    g.rpg.on((e) => { if (e.type === 'quest_done' && e.quest === last) this.endT = 7; });
  }

  private showEnding() {
    const g = this.game, s = g.rpg.state;
    const el = document.createElement('div');
    el.className = 'end';
    const seals = Object.keys(s.flags).filter((k) => /^used:seal_\d$/.test(k)).length;
    el.innerHTML = `<div class="ec">
      <div class="ez">九龍歸一</div>
      <div class="et">The nine dragons sleep</div>
      <p>The typhoon breaks over the Crown and goes out to sea. Below you, level by level, nine streets put their lights back on.</p>
      <div class="es"><div><b>${s.level}</b><span>Level</span></div><div><b>${fmtTime(s.playSeconds)}</b><span>Time</span></div><div><b>${s.kills}</b><span>Put down</span></div><div><b>${seals}</b><span>Seals</span></div></div>
      <button class="tb go solo"><b>Walk the Stack</b><span><i>太平</i></span></button>
    </div>`;
    document.getElementById('app')!.appendChild(el);
    this.ending = el;
    document.body.classList.add('titling');
    g.peaceful = true;
    g.player.setBusy(true);
    g.weather?.calm();
    g.musicLock = true;
    audio.setMood('victory');
    const armed = performance.now() + 1500;
    el.addEventListener('pointerup', (e) => {
      if (performance.now() < armed || !(e.target as HTMLElement).closest('.tb')) return;
      el.classList.add('gone');
      setTimeout(() => el.remove(), 1000);
      this.ending = null;
      document.body.classList.remove('titling');
      g.cam.cine = null;
      g.peaceful = false;
      g.player.setBusy(false);
      g.musicLock = false;
      g.rpg.save();
    });
    requestAnimationFrame(() => el.classList.add('on'));
  }

  update(real: number) {
    const g = this.game, pl = g.player.pos;
    if (this.endT > 0) { this.endT -= real; if (this.endT <= 0 && !this.ending) this.showEnding(); }
    if (!this.active && !this.ending) return;
    this.ang += real * (this.ending ? 0.09 : 0.055);
    // a wide circle when there is room for one (the Square, the Crown), a close one otherwise
    const open = (g.level === 5 && Math.hypot(pl.x, pl.z) < 30) || this.ending;
    const r = this.ending ? 15 : open ? 27 : 6.5, h = this.ending ? 5.5 : open ? 8.5 : 2.6;
    this.pos.set(pl.x + Math.sin(this.ang) * r, pl.y + h, pl.z + Math.cos(this.ang) * r);
    this.look.set(pl.x, pl.y + (this.ending ? 3.2 : open ? 6.5 : 1.7), pl.z);
    if (g.cam.portrait && !this.ending) this.look.y += open ? 5 : 0.6; // keep the Courier under the calligraphy
    g.cam.cine = { pos: this.pos, look: this.look, fov: open ? 46 : 40, k: 8 };
    if (this.ending) {
      this.fw -= real;
      if (this.fw <= 0) {
        this.fw = 0.35 + Math.random() * 0.9;
        const a = Math.random() * 6.283, d = 30 + Math.random() * 50;
        g.fx.firework(new THREE.Vector3(pl.x + Math.cos(a) * d, Math.max(pl.y, floorY(9)) + 14 + Math.random() * 26, pl.z + Math.sin(a) * d), 1.2 + Math.random() * 1.2);
        g.sfx('firework_burst', undefined, 0.3);
      }
    }
  }
}
