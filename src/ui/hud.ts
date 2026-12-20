// In-play HUD: player frame, touch controls (portrait + landscape), desktop skill bar, enemy bars,
// damage numbers, reticles, toasts and banners. Menus and dialogue live in their own modules.
import './hud.css';
import * as THREE from 'three';
import type { Game } from '../core/game';
import type { Action } from '../core/input';

export const ICON: Record<string, string> = {
  attack: '<path d="M5 19 L16.5 7.5 M14.5 5.5 L18.5 9.5 M17 4 L20 4 L20 7 L17.5 9 M5 19 L4 20 M7.5 16.5 L9.5 18.5"/>',
  jump: '<path d="M6 13 L12 6 L18 13 M6 19 L12 12 L18 19"/>',
  dodge: '<path d="M4 12 H15 M11 7 L16 12 L11 17 M19 6 V18"/>',
  skill: '<path d="M12 3 L14 10 L21 12 L14 14 L12 21 L10 14 L3 12 L10 10 Z"/>',
  grapple: '<path d="M12 3 V13 M12 13 C12 18 8 19 6 16 M12 13 C12 18 16 19 18 16 M9 5 H15 M4 14 L6 16 L8 14 M16 14 L18 16 L20 14"/>',
  swap: '<path d="M4 8 H18 L15 5 M20 16 H6 L9 19"/>',
  heal: '<path d="M10 3 H14 V6 C17 7.5 19 10.5 19 14 C19 18 16 21 12 21 C8 21 5 18 5 14 C5 10.5 7 7.5 10 6 Z M9 14 H15 M12 11 V17"/>',
  fire: '<path d="M4 20 L19 5 M12 5 H19 V12 M4 20 L9 19 M4 20 L5 15 M7 13 L11 17"/>',
  aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><path d="M12 1 V4 M12 20 V23 M1 12 H4 M20 12 H23"/>',
  reload: '<path d="M19 12 A7 7 0 1 1 15.5 6 M15 2 L16 6.5 L11.5 7.5"/>',
  interact: '<path d="M8 11 V6 A1.5 1.5 0 0 1 11 6 V10 M11 9 V5 A1.5 1.5 0 0 1 14 5 V10 M14 9.5 V6.5 A1.5 1.5 0 0 1 17 6.5 V14 C17 18 15 21 11.5 21 C8.5 21 7 19 5.5 16 L4 13 C3.5 11.5 5.5 10.5 6.5 12 L8 14"/>',
};
const svg = (name: string) => `<svg viewBox="0 0 24 24">${ICON[name] ?? ''}</svg>`;

const _v = new THREE.Vector3();
const FORCE_TOUCH = new URLSearchParams(location.search).has('touch');

interface Btn { el: HTMLElement; action: Action; }

export class Hud {
  root: HTMLElement;
  private touch: HTMLElement;
  private stick: HTMLElement; private knob: HTMLElement;
  private hpFill: HTMLElement; private hpLag: HTMLElement; private stFill: HTMLElement; private xpFill: HTMLElement; private hpNum: HTMLElement; private lvEl: HTMLElement;
  private pframe: HTMLElement;
  private ebars: { el: HTMLElement; fill: HTMLElement; label: HTMLElement; key: string }[] = [];
  private dmgPool: HTMLElement[] = [];
  private toasts: HTMLElement; private feedEl: HTMLElement; private bannerEl: HTMLElement;
  private vig: HTMLElement; private fadeEl: HTMLElement; private deadEl: HTMLElement;
  private reticle: HTMLElement; private cross: HTMLElement; private hitmark: HTMLElement; private ammoEl: HTMLElement;
  private promptEl: HTMLElement;
  private btns = new Map<string, Btn>();
  private slots = new Map<string, HTMLElement>();
  private vigV = 0;
  private W = 1; private H = 1;
  layout = '';
  private moveId = -1; private lookId = -1;
  private moveO = { x: 0, y: 0 };
  private lookLast = { x: 0, y: 0 };
  private btnLook = new Map<number, { x: number; y: number }>();
  private last: Record<string, string | number> = {};
  /** set by the game: what the interact prompt says, or '' */
  prompt = '';
  /** extra children (minimap, tracker, menus) mount here */
  layer: HTMLElement;

  constructor(private game: Game) {
    const root = document.getElementById('ui')!;
    this.root = root;
    root.innerHTML = `
      <div class="vig"></div>
      <div id="touch"></div>
      <div class="layer"></div>
      <div class="pframe"><div class="lv">1</div><div class="bars">
        <div class="name">Courier · <span class="zh">信使</span></div>
        <div class="bar hp"><i class="lag"></i><i class="fill"></i><span class="hpnum"></span></div>
        <div class="bar st"><i class="fill"></i></div>
        <div class="bar xp"><i class="fill"></i></div>
      </div></div>
      <div class="stick"><b></b></div>
      <div class="reticle"></div>
      <div class="cross"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="hitmark"></div>
      <div class="ammo"></div>
      <div class="toasts"></div>
      <div class="feed"></div>
      <div class="banner"><div class="z"></div><div class="t"></div><div class="s"></div></div>
      <div class="prompt"><b>E</b><span></span></div>
      <div class="skillbar"></div>
      <div class="dead"><div><div class="z">敗</div><div class="t">THE STACK TAKES YOU</div></div></div>
      <div class="fade"></div>`;
    const q = (s: string) => root.querySelector(s) as HTMLElement;
    this.touch = q('#touch'); this.layer = q('.layer');
    this.stick = q('.stick'); this.knob = q('.stick b');
    this.pframe = q('.pframe');
    this.hpFill = q('.bar.hp .fill'); this.hpLag = q('.bar.hp .lag'); this.stFill = q('.bar.st .fill'); this.xpFill = q('.bar.xp .fill'); this.hpNum = q('.hpnum'); this.lvEl = q('.lv');
    this.toasts = q('.toasts'); this.feedEl = q('.feed'); this.bannerEl = q('.banner');
    this.vig = q('.vig'); this.fadeEl = q('.fade'); this.deadEl = q('.dead');
    this.reticle = q('.reticle'); this.cross = q('.cross'); this.hitmark = q('.hitmark'); this.ammoEl = q('.ammo');
    this.promptEl = q('.prompt');
    for (let i = 0; i < 10; i++) {
      const el = document.createElement('div');
      el.className = 'ebar';
      el.innerHTML = '<i></i><span></span>';
      root.insertBefore(el, this.pframe);
      this.ebars.push({ el, fill: el.firstChild as HTMLElement, label: el.lastChild as HTMLElement, key: '' });
    }
    // touch buttons
    const mk = (id: string, action: Action, icon: string, zh: string, cls = '') => {
      const el = document.createElement('div');
      el.className = `btn b-${id} ${cls}`;
      el.innerHTML = `${svg(icon)}<span class="k">${zh}</span><span class="cd"></span>`;
      root.insertBefore(el, this.reticle);
      this.btns.set(id, { el, action });
      this.bindBtn(el, action, id === 'attack' || id === 'fire2' || id === 'aim');
    };
    mk('attack', 'attack', 'attack', '攻', 'big');
    mk('jump', 'jump', 'jump', '躍');
    mk('dodge', 'dodge', 'dodge', '閃');
    mk('skill', 'heavy', 'skill', '技');
    mk('grapple', 'grapple', 'grapple', '鉤');
    mk('swap', 'holster', 'swap', '換');
    mk('heal', 'heal', 'heal', '藥');
    mk('aim', 'aim', 'aim', '瞄', 'hide');
    mk('reload', 'reload', 'reload', '填', 'hide');
    mk('fire2', 'fire', 'fire', '', 'hide fire');
    mk('interact', 'interact', 'interact', '', 'hide glow');
    // desktop skill bar
    const sb = q('.skillbar');
    const slot = (id: string, key: string, icon: string, cls = '') => { const el = document.createElement('div'); el.className = `slot ${cls}`; el.innerHTML = `${svg(icon)}<kbd>${key}</kbd><span class="cd"></span>`; sb.appendChild(el); this.slots.set(id, el); };
    slot('attack', 'LMB', 'attack'); slot('skill', 'RMB', 'skill'); slot('grapple', 'Q', 'grapple'); slot('dodge', 'SHIFT', 'dodge'); slot('jump', 'SPACE', 'jump');
    slot('swap', 'F', 'swap', 'sep'); slot('heal', 'H', 'heal'); slot('interact', 'E', 'interact');
    this.promptEl.addEventListener('pointerdown', (e) => { e.preventDefault(); game.input.tap('interact'); });
    this.bindTouch();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
  }

  resize() {
    this.W = window.innerWidth; this.H = window.innerHeight;
    this.applyLayout();
    if (this.moveId < 0) this.restStick();
  }
  private applyLayout() {
    const touch = FORCE_TOUCH || this.game.input.device === 'touch' || (matchMedia('(pointer: coarse)').matches && this.game.input.device !== 'gamepad');
    const l = touch ? (this.W < this.H ? 'touch portrait' : 'touch landscape') : 'desktop';
    if (l !== this.layout) { this.layout = l; this.root.className = l + (this.game.player?.drawn === 'ranged' ? ' ranged' : ''); }
  }
  private restStick() {
    const port = this.W < this.H;
    this.placeStick(port ? 92 : 128, this.H - (port ? 150 : 108));
  }
  private placeStick(x: number, y: number) {
    this.moveO.x = x; this.moveO.y = y;
    this.stick.style.left = x + 'px'; this.stick.style.top = y + 'px';
  }

  private bindBtn(el: HTMLElement, action: Action, dragLook: boolean) {
    const inp = this.game.input;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      el.classList.add('down');
      inp.device = 'touch';
      inp.set(this.mapAction(action), true);
      this.btnLook.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.game.unlockAudio();
    });
    const up = (e: PointerEvent) => {
      if (!this.btnLook.has(e.pointerId)) return;
      el.classList.remove('down');
      inp.set(this.mapAction(action), false);
      // if the action was remapped while held, release both
      inp.set(action, false);
      this.btnLook.delete(e.pointerId);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointermove', (e) => {
      const l = this.btnLook.get(e.pointerId);
      if (!l) return;
      // dragging on the fire / attack button still aims: the thumb never has to leave it
      if (dragLook) inp.addTouchLook(e.clientX - l.x, e.clientY - l.y);
      l.x = e.clientX; l.y = e.clientY;
    });
  }
  /** the big button attacks with melee and fires with ranged */
  private mapAction(a: Action): Action {
    if (a === 'attack' && this.game.player.drawn === 'ranged') return 'fire';
    return a;
  }

  private bindTouch() {
    const t = this.touch, inp = this.game.input;
    t.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      inp.device = 'touch';
      this.applyLayout();
      this.game.unlockAudio();
      const port = this.W < this.H;
      const inMove = e.clientX < this.W * (port ? 0.5 : 0.42) && e.clientY > this.H * (port ? 0.42 : 0.3);
      if (inMove && this.moveId < 0) {
        this.moveId = e.pointerId;
        this.placeStick(e.clientX, e.clientY);
        this.stick.classList.add('on');
      } else if (this.lookId < 0) {
        this.lookId = e.pointerId;
        this.lookLast.x = e.clientX; this.lookLast.y = e.clientY;
      }
      t.setPointerCapture(e.pointerId);
    });
    t.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.moveId) {
        const R = 58;
        let dx = e.clientX - this.moveO.x, dy = e.clientY - this.moveO.y;
        const l = Math.hypot(dx, dy);
        // the base follows a thumb that drags past the rim
        if (l > R * 1.25) { const k = (l - R * 1.25) / l; this.placeStick(this.moveO.x + dx * k, this.moveO.y + dy * k); dx = e.clientX - this.moveO.x; dy = e.clientY - this.moveO.y; }
        const ll = Math.hypot(dx, dy);
        const m = Math.min(1, ll / R);
        const nx = ll > 0 ? dx / ll : 0, ny = ll > 0 ? dy / ll : 0;
        this.knob.style.transform = `translate(${nx * m * R}px, ${ny * m * R}px)`;
        const dead = 0.14;
        const mm = m < dead ? 0 : (m - dead) / (1 - dead);
        inp.setTouchMove(nx * mm, -ny * mm, true);
        this.stick.classList.toggle('sprint', this.game.player.sprinting);
      } else if (e.pointerId === this.lookId) {
        inp.addTouchLook(e.clientX - this.lookLast.x, e.clientY - this.lookLast.y);
        this.lookLast.x = e.clientX; this.lookLast.y = e.clientY;
      }
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId === this.moveId) {
        this.moveId = -1;
        inp.setTouchMove(0, 0, false);
        this.knob.style.transform = '';
        this.stick.classList.remove('on', 'sprint');
        this.restStick();
      } else if (e.pointerId === this.lookId) this.lookId = -1;
    };
    t.addEventListener('pointerup', end);
    t.addEventListener('pointercancel', end);
    for (const ev of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => { if ((e.target as HTMLElement).closest?.('.scroll') == null) e.preventDefault(); }, { passive: false });
  }

  // ---------------------------------------------------------------- feedback API
  toast(text: string, color = 0xffffff) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    el.style.color = '#' + color.toString(16).padStart(6, '0');
    this.toasts.appendChild(el);
    while (this.toasts.children.length > 3) this.toasts.firstChild!.remove();
    setTimeout(() => el.remove(), 1650);
  }
  feed(text: string, cls = '') {
    const el = document.createElement('div');
    el.className = cls;
    el.textContent = text;
    this.feedEl.appendChild(el);
    while (this.feedEl.children.length > 6) this.feedEl.firstChild!.remove();
    setTimeout(() => el.remove(), 3450);
  }
  banner(zh: string, title: string, sub = '') {
    const b = this.bannerEl;
    (b.children[0] as HTMLElement).textContent = zh;
    (b.children[1] as HTMLElement).textContent = title;
    (b.children[2] as HTMLElement).textContent = sub;
    b.classList.remove('go');
    void b.offsetWidth;
    b.classList.add('go');
    this.layer.classList.add('bn');
    clearTimeout(this.bnT);
    this.bnT = window.setTimeout(() => this.layer.classList.remove('bn'), 3700);
  }
  private bnT = 0;
  damageFlash(k: number) {
    this.vigV = Math.max(this.vigV, k);
  }
  fade(on: boolean) {
    this.fadeEl.classList.toggle('on', on);
  }
  showDead(on: boolean) {
    this.deadEl.classList.toggle('on', on);
  }
  hitMarker(kill = false) {
    const h = this.hitmark;
    h.classList.remove('go', 'kill');
    void h.offsetWidth;
    h.classList.add('go');
    if (kill) h.classList.add('kill');
  }
  /** screen position of a world point; returns false when behind the camera */
  project(p: { x: number; y: number; z: number }, out: { x: number; y: number }): boolean {
    _v.set(p.x, p.y, p.z).project(this.game.cam.cam);
    out.x = (_v.x * 0.5 + 0.5) * this.W; out.y = (-_v.y * 0.5 + 0.5) * this.H;
    return _v.z < 1 && _v.z > -1;
  }
  damageNumber(p: { x: number; y: number; z: number }, amount: number, crit: boolean, color?: number, me = false) {
    const s = { x: 0, y: 0 };
    if (!this.project({ x: p.x, y: p.y + 0.3, z: p.z }, s)) return;
    let el = this.dmgPool.pop();
    if (!el) { el = document.createElement('div'); this.root.insertBefore(el, this.pframe); }
    el.className = 'dmg' + (crit ? ' crit' : '') + (me ? ' me' : '');
    el.textContent = String(amount) + (crit ? '!' : '');
    el.style.setProperty('--x', `${s.x + (Math.random() - 0.5) * 30 - 12}px`);
    el.style.setProperty('--y', `${s.y - 10 + (Math.random() - 0.5) * 16}px`);
    el.style.setProperty('--dx', `${(Math.random() - 0.5) * 50}px`);
    el.style.color = color !== undefined ? '#' + color.toString(16).padStart(6, '0') : '';
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    const e2 = el;
    setTimeout(() => { e2.className = ''; e2.textContent = ''; this.dmgPool.push(e2); }, 820);
  }

  private set(key: string, v: string | number, fn: () => void) {
    if (this.last[key] === v) return;
    this.last[key] = v;
    fn();
  }

  update(dt: number) {
    const g = this.game, pl = g.player, rpg = g.rpg, st = rpg.state;
    this.applyLayout();
    const stats = rpg.stats();
    const hp = Math.max(0, st.hp) / stats.maxHp;
    this.set('hp', Math.round(hp * 500), () => { this.hpFill.style.transform = `scaleX(${hp})`; this.hpLag.style.transform = `scaleX(${hp})`; });
    this.set('hpn', `${Math.ceil(st.hp)}/${stats.maxHp}`, () => (this.hpNum.textContent = `${Math.max(0, Math.ceil(st.hp))} / ${stats.maxHp}`));
    const sm = pl.stamina / stats.maxStamina;
    this.set('st', Math.round(sm * 200), () => (this.stFill.style.transform = `scaleX(${sm})`));
    const toNext = rpg.xpToNext();
    const xp = toNext > 0 ? st.xp / toNext : 1;
    this.set('xp', Math.round(xp * 300), () => (this.xpFill.style.transform = `scaleX(${Math.min(1, xp)})`));
    this.set('lv', st.level, () => (this.lvEl.textContent = String(st.level)));
    this.set('low', hp < 0.3 ? 1 : 0, () => this.pframe.classList.toggle('low', hp < 0.3));
    this.vigV = Math.max(hp < 0.3 && !pl.dead ? 0.25 + 0.1 * Math.sin(g.time * 5) : 0, this.vigV - dt * 1.6);
    this.set('vig', Math.round(this.vigV * 40), () => (this.vig.style.opacity = String(this.vigV)));

    // ranged / melee button sets
    const ranged = pl.drawn === 'ranged';
    this.set('ranged', ranged ? 1 : 0, () => {
      this.root.classList.toggle('ranged', ranged);
      const b = (id: string) => this.btns.get(id)!.el;
      b('attack').classList.toggle('fire', ranged);
      b('attack').innerHTML = `${svg(ranged ? 'fire' : 'attack')}<span class="k">${ranged ? '射' : '攻'}</span><span class="cd"></span>`;
      b('skill').classList.toggle('hide', ranged);
      b('aim').classList.toggle('hide', !ranged); b('reload').classList.toggle('hide', !ranged); b('fire2').classList.toggle('hide', !ranged);
    });
    this.set('hasR', st.ranged ? 1 : 0, () => { this.btns.get('swap')!.el.classList.toggle('hide', !st.ranged); this.slots.get('swap')!.classList.toggle('off', !st.ranged); });
    this.set('hasG', st.abilities.grapple ? 1 : 0, () => { this.btns.get('grapple')!.el.classList.toggle('hide', !st.abilities.grapple); this.slots.get('grapple')!.classList.toggle('off', !st.abilities.grapple); });
    const pots = st.inventory['tonic'] ?? st.inventory['item_tonic'] ?? g.potionCount();
    this.set('pots', pots, () => { this.btns.get('heal')!.el.classList.toggle('off', pots <= 0); this.slots.get('heal')!.classList.toggle('off', pots <= 0); });
    // cooldown sweeps
    const cd = pl.skillCd / pl.skillMax;
    this.set('cd', Math.round(cd * 60), () => { const v = `${cd * 360}deg`; (this.btns.get('skill')!.el.querySelector('.cd') as HTMLElement).style.setProperty('--cd', v); (this.slots.get('skill')!.querySelector('.cd') as HTMLElement).style.setProperty('--cd', v); });
    // grapple reticle
    const gt = pl.grappleTarget;
    const s = { x: 0, y: 0 };
    if (gt && this.project(gt, s)) {
      this.reticle.style.display = 'block';
      this.reticle.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${45 + g.time * 90}deg) scale(${pl.grappleCd > 0 ? 0.7 : 1})`;
    } else this.reticle.style.display = 'none';
    this.set('gt', gt ? 1 : 0, () => { this.btns.get('grapple')!.el.classList.toggle('glow', !!gt); this.slots.get('grapple')!.classList.toggle('on', !!gt); });
    // crosshair in first person
    this.set('cross', g.cam.fp > 0.6 ? 1 : 0, () => (this.cross.style.opacity = g.cam.fp > 0.6 ? '1' : '0'));
    if (g.cam.fp > 0.6) this.set('gap', Math.round(g.spread * 100), () => this.cross.style.setProperty('--gap', `${5 + g.spread * 260}px`));
    this.set('ammo', g.ammoText, () => (this.ammoEl.innerHTML = g.ammoText));
    // interact prompt
    this.set('prompt', this.prompt, () => {
      this.promptEl.classList.toggle('on', !!this.prompt && !this.layout.startsWith('touch'));
      (this.promptEl.lastChild as HTMLElement).textContent = this.prompt;
      const ib = this.btns.get('interact')!.el;
      ib.classList.toggle('hide', !this.prompt);
      let n = ib.querySelector('.n') as HTMLElement | null;
      if (!n) { n = document.createElement('span'); n.className = 'n'; ib.appendChild(n); }
      n.textContent = this.prompt;
    });

    // enemy bars: the nearest few that are in the fight
    let n = 0;
    const list = g.enemies.near;
    for (let i = 0; i < list.length && n < this.ebars.length; i++) {
      const e = list[i];
      if (!e.alive || e.spec.boss) continue;
      const recent = g.time - e.lastHit < 4;
      if (!recent && !e.aggro) continue;
      if (!this.project({ x: e.pos.x, y: e.pos.y + e.height + 0.35, z: e.pos.z }, s)) continue;
      const d = e.pos.distanceTo(pl.pos);
      if (d > 32) continue;
      const b = this.ebars[n++];
      const sc = Math.max(0.6, Math.min(1.15, 9 / d));
      b.el.style.display = 'block';
      b.el.style.transform = `translate(${s.x}px, ${s.y}px) scale(${sc})`;
      b.fill.style.transform = `scaleX(${Math.max(0, e.hp / e.spec.maxHp)})`;
      const key = e.spec.name + e.spec.level + (e.spec.elite ? 'e' : '') + (e.spec.rare ? 'r' : '') + (recent || e.spec.elite ? 1 : 0);
      if (b.key !== key) {
        b.key = key;
        b.el.className = 'ebar' + (e.spec.elite ? ' elite' : '') + (e.spec.rare ? ' rare' : '');
        b.label.innerHTML = recent || e.spec.elite || e.spec.rare ? `<em>${e.spec.level}</em>${e.spec.name}` : '';
      }
    }
    for (; n < this.ebars.length; n++) if (this.ebars[n].el.style.display !== 'none') this.ebars[n].el.style.display = 'none';
  }
}
