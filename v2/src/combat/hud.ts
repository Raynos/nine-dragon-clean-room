// The arena's own plain readout, in DOM: health, breath, bolts, what is coming and from where, and what each
// blow was worth. A stand-in for the game's HUD: it shows which facts a fight needs on the screen.
import * as THREE from 'three/webgpu';
import type { SpringCamera } from '../actors/camera';
import { M } from '../metrics';
import type { Tell } from './events';
import type { Fight } from './fight';
import type { FightView } from './view';

const CSS = `
#arena { position: fixed; inset: 0; pointer-events: none; font: 600 14px/1.2 system-ui, sans-serif; color: #f4efe4; text-shadow: 0 1px 2px #000a; overflow: hidden; }
/* the facts are at the top: the foot of a phone is for thumbs */
#arena .bars { position: absolute; left: calc(var(--safe-left) + 14px); top: calc(var(--safe-top) + 10px); width: min(190px, 100vw - 200px); } #arena .wave { min-height: 34px; }
#arena .bar { height: 10px; background: #0b0d10b8; margin-top: 6px; } #arena .bar i { display: block; height: 100%; background: #d8452e; } #arena .bar.st { height: 5px; } #arena .bar.st i { background: #d9b45a; }
#arena .arm { margin-top: 8px; font-size: 17px; }
#arena .arm span { font-size: 12px; font-weight: 500; opacity: .75; } #arena .arm small { display: block; font-size: 13px; opacity: .8; }
#arena .say { position: absolute; left: 0; right: 0; top: calc(var(--safe-top) + 150px); width: fit-content; max-width: 90%; margin: 0 auto; padding: 4px 10px; background: #0b0d10b8; text-align: center; font-size: 17px; }
#arena .cross { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px; border: 2px solid #f4efe4cc; border-radius: 50%; box-sizing: border-box; }
#arena .cross i { position: absolute; left: 50%; top: 50%; width: 4px; height: 4px; margin: -2px; background: #f4efe4; border-radius: 50%; }
#arena .num { position: absolute; left: 0; top: 0; font-size: 18px; white-space: nowrap; } #arena .num.crit { font-size: 25px; color: #ffd27a; } #arena .num.weak { font-size: 14px; color: #b9c0c8; }
#arena .num.answer { font-size: clamp(16px, 2.4vw, 21px); font-weight: 800; line-height: 1.3; color: #fff1cd; padding: 3px 15px 4px; background: linear-gradient(90deg,transparent,#13221fc9 13% 87%,transparent); text-shadow: 0 1px 2px #061414, 0 0 5px #061414; }
#arena .num.perfect { color: #bbffef; }
#arena .edge { position: absolute; left: 0; top: 0; width: 0; height: 0; border: 13px solid transparent; border-bottom: 24px solid #ff5a1f; border-top: 0; margin: -12px -13px; }
#arena .hurt { position: absolute; inset: 0; box-shadow: inset 0 0 110px 20px #c8281a; opacity: 0; }
#arena .down { position: absolute; left: 8%; right: 8%; top: 30%; text-align: center; font-size: 26px; }
#arena.bare .bars { display: none; }
@media (orientation: landscape) { #arena .say { top: calc(var(--safe-top) + 12px); max-width: min(34%, max(150px, 100% - 2 * var(--safe-left) - 606px)); } #arena .wave { min-height: 0; } #arena .bars { width: 250px; } }`;

export class ArenaHud {
  private root = document.createElement('div');
  private hp: HTMLElement; private st: HTMLElement; private arm: HTMLElement; private say: HTMLElement; private cross: HTMLElement; private red: HTMLElement; private down: HTMLElement;
  private wave: HTMLElement;
  /** what this fight is, and the big word in the middle */
  title = '';
  word = '';
  private nums: { el: HTMLElement; at: THREE.Vector3; t: number; foe?: Tell['foe'] }[] = [];
  private edges: HTMLElement[] = [];
  /** this one's blow is written elsewhere (the game's own target frame) */
  written: (f: Tell['foe']) => boolean = () => false;
  private sayT = 0;
  private hurtT = 0;
  private v = new THREE.Vector3();

  /** `bare`: only the fight's own signs, with the game's HUD for the rest */
  constructor(private fight: Fight, private camera: THREE.PerspectiveCamera, bare = false, private view?: Pick<FightView, 'healthMarker'>) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    this.root.id = 'arena';
    this.root.classList.toggle('bare', bare);
    this.root.innerHTML = '<div class="hurt"></div><div class="bars"><div class="wave"></div><div class="bar"><i></i></div><div class="bar st"><i></i></div><div class="arm"></div></div><div class="say"></div><div class="cross"><i></i></div><div class="down"></div>';
    document.body.append(this.root);
    const $ = (s: string) => this.root.querySelector<HTMLElement>(s)!;
    this.hp = $('.bar i'); this.st = $('.bar.st i'); this.arm = $('.arm'); this.say = $('.say'); this.cross = $('.cross'); this.red = $('.hurt'); this.down = $('.down'); this.wave = $('.wave');
    const word = (text: string, secs = 1.4) => { this.say.textContent = text; this.sayT = secs; };
    fight.on((e) => {
      if (e.type === 'tell' && !this.written(e.tell.foe)) word(`${e.tell.foe.name}: ${e.tell.attack.name}`, 1.2);
      if (e.type === 'evade' && e.slip) word('Slipped');
      if (e.type === 'parry') this.number(e.precise ? 'Perfect parry' : 'Parried', e.at, e.precise ? 'answer perfect' : 'answer', e.near ? e.tell.foe : undefined);
      // (the body and its bar say so; the word only until it is known)
      if (e.type === 'broken' && this.told < 3) { this.told++; this.number('Broken', e.foe.chest, 'answer', e.foe); this.quiet = e.foe; this.quietTo = fight.time + 0.3; }
      if (e.type === 'line_cut') word('Your line is cut');
      if (e.type === 'called') word('A friend comes');
      if (e.type === 'rise') word(`${e.foe.name} gets up`);
      if (e.type === 'hurt') this.hurtT = 0.4;
      if (e.type === 'hit' && !(e.hit.blocked && e.hit.foe.broken) && !(this.quiet === e.hit.foe && fight.time < this.quietTo)) this.number(e.hit.blocked && e.hit.amount === 0 ? 'ducked' : e.hit.blocked ? `${e.hit.amount} blocked` : `${e.hit.amount}`, e.hit.at, e.hit.crit || e.hit.behind || e.hit.weapon === 'drop' ? 'crit' : e.hit.blocked ? 'weak' : '');
      if (e.type === 'slipped') this.number('slipped', e.foe.chest, 'weak');
    });
  }
  private told = 0;
  /** whose numbers wait for the word over them */
  private quiet: unknown = null;
  private quietTo = 0;
  /** what is written for the weapon in hand: only when it changes */
  private armed = '';
  private number(text: string, at: THREE.Vector3Like, kind: string, foe?: Tell['foe']): void {
    const el = document.createElement('div');
    el.className = `num ${kind}`;
    el.textContent = text;
    this.root.append(el);
    const spread = kind.startsWith('answer') ? 0 : (Math.random() - .5) * .5;
    this.nums.push({ el, foe, at: new THREE.Vector3(at.x + spread, at.y + .5, at.z), t: 0 });
  }
  /** where a point is on the screen, and whether it is on it */
  private screen(p: THREE.Vector3Like): { x: number; y: number; on: boolean } {
    const v = this.v.copy(p).project(this.camera), back = v.z > 1;
    return { x: ((back ? -v.x : v.x) + 1) / 2 * innerWidth, y: (1 - (back ? -v.y : v.y)) / 2 * innerHeight, on: !back && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.96 };
  }

  draw(dt: number, cam: SpringCamera, combatCamera = true): void {
    const { fighter: f, hero } = this.fight;
    this.hp.style.width = `${(100 * f.hp) / f.maxHp}%`;
    this.st.style.width = `${(100 * hero.stamina) / M.staminaMax}%`;
    const w = f.weapon;
    const arm = `${w.name} <span lang="zh-Hant">${w.zh}</span><small>${w.kind === 'ranged' ? (f.reloading > 0 ? 'reloading' : `${f.ammo} / ${w.mag}${f.charge > 0 ? `, charge ${Math.round(f.charge * 100)}%` : ''}`) : f.edge > 0 ? 'sharpened' : ''}${this.fight.markedBy ? ' marked: your next line is cut' : ''}</small>`;
    if (arm !== this.armed) this.arm.innerHTML = this.armed = arm;
    this.cross.style.display = combatCamera && f.fp > 0.6 ? '' : 'none';
    this.cross.style.borderColor = f.aimFoe ? '#ff5a1f' : '#f4efe4cc';
    this.cross.style.transform = `scale(${f.charge >= 1 ? 0.6 : 1 - 0.3 * f.charge})`;
    this.sayT -= dt; this.hurtT -= dt;
    this.say.style.opacity = this.sayT > 0 ? '1' : '0';
    this.red.style.opacity = `${Math.max(0, this.hurtT / 0.4) * 0.7}`;
    if (this.down.textContent !== this.word) this.down.textContent = this.word;
    if (this.wave.textContent !== this.title) this.wave.textContent = this.title;

    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      n.t += dt; n.at.y += dt * 1.1;
      if (n.t > 0.8) { n.el.remove(); this.nums.splice(i, 1); continue; }
      const s = this.screen(n.at);
      if (n.el.classList.contains('answer') && s.on) {
        // Tuck the word above the projected bar, even when the camera tilts
        // down. Keep a ranged deflection at the Courier, beside the bolt.
        const point = n.foe && this.view?.healthMarker(n.foe);
        const bar = point && this.screen(point);
        const edge = Math.min(innerWidth * .5, 98);
        s.x = Math.max(edge, Math.min(innerWidth - edge, s.x));
        if (bar?.on && Math.abs(bar.x - s.x) < edge + 42 && bar.y < s.y + 36) {
          s.y = Math.min(s.y, bar.y - 28 - n.t * 24);
        }
        s.y = Math.max(26, Math.min(innerHeight - 26, s.y));
      }
      n.el.style.opacity = s.on ? `${Math.min(1, (0.8 - n.t) * 4)}` : '0';
      n.el.style.transform = `translate(${s.x.toFixed(0)}px, ${s.y.toFixed(0)}px) translate(-50%, -50%)`;
    }
    // whoever aims at you from off the screen is an arrow on its edge
    const out: Tell[] = this.fight.foes.flatMap((x) => (x.act && !x.sparring && !x.act.tell.struck ? [x.act.tell] : [])).filter((t) => !this.screen(t.foe.chest).on);
    out.forEach((t, i) => {
      const el = (this.edges[i] ??= this.root.appendChild(Object.assign(document.createElement('div'), { className: 'edge' })));
      const p = t.foe.pos, dx = p.x - hero.pos.x, dz = p.z - hero.pos.z, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
      const a = Math.atan2(c * dx - s * dz, -s * dx - c * dz); // round from straight ahead, to the right
      const x = innerWidth / 2 + Math.sin(a) * innerWidth * 0.42, y = innerHeight * 0.44 - Math.cos(a) * innerHeight * 0.26; // (over the thumbs)
      el.style.display = '';
      el.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) rotate(${a.toFixed(2)}rad)`;
    });
    for (let i = out.length; i < this.edges.length; i++) this.edges[i].style.display = 'none';
  }
}
