// The climbing page's own signs: health, breath, the last moment's two buttons, the black of a death, and what just
// happened. Plain on purpose; the game's own signs are another row's.
import type { Input } from '../core/input';
import { pressable } from '../ui/prompt';
import type { Climber, MoveEvent } from './climber';

const el = (cls: string, parent: HTMLElement): HTMLElement => { const e = document.createElement('div'); e.className = cls; parent.append(e); return e; };

export class Hud {
  readonly root = document.createElement('div');
  private readonly hp: HTMLElement; private readonly was: HTMLElement; private readonly breath: HTMLElement; private readonly bar: HTMLElement;
  private readonly moment: HTMLElement; private readonly hook: HTMLElement; private readonly umbrella: HTMLElement;
  private readonly black: HTMLElement; private readonly says: HTMLElement; private readonly height: HTMLElement; private readonly rim: HTMLElement;
  private sayT = 0;

  constructor() {
    this.root.id = 'hud'; document.body.append(this.root);
    this.rim = el('rim', this.root);
    const bars = el('bars', this.root), hp = el('hp', bars); this.was = el('was', hp); this.hp = el('is', hp);
    this.bar = el('breath', bars); this.breath = el('is', this.bar);
    this.height = el('height', this.root);
    this.moment = el('moment', this.root); this.hook = el('press', this.moment); this.umbrella = el('press', this.moment);
    this.says = el('says', this.root);
    this.black = el('black', this.root);
  }
  /** on glass the last moment's two are the buttons themselves */
  hears(input: Input): void { pressable(this.hook, input).on('grapple'); pressable(this.umbrella, input).on('jump'); }
  /** what happened, in a few words */
  say(text: string, secs = 1.6): void { this.says.textContent = text; this.sayT = secs; }
  tell(e: MoveEvent): void {
    if (e.type === 'land' && e.hurt > 0) this.say(`Fell ${e.drop.toFixed(0)} m. Hurt`);
    else if (e.type === 'die') this.say(e.drop ? `Fell ${e.drop.toFixed(0)} m` : '', 2.4);
    else if (e.type === 'slip') this.say('Out of breath');
  }
  /** `names`: what to press for the hook and the umbrella on what he plays with; null: a finger, on them */
  update(dt: number, h: Climber, black: number, names: { hook: string; jump: string } | null): void {
    const hp = h.vital.hp / h.vital.max;
    this.hp.style.width = `${hp * 100}%`; this.was.style.width = `${hp * 100}%`; this.hp.classList.toggle('low', hp < 0.3);
    this.breath.style.width = `${h.stamina}%`; this.bar.classList.toggle('full', h.stamina > 99.5); this.breath.classList.toggle('low', h.stamina < 25);
    this.height.textContent = `${Math.max(0, h.pos.y).toFixed(0)} m`;
    const l = h.last; this.moment.classList.toggle('on', !!l);
    if (l) {
      this.hook.style.display = h.hook ? '' : 'none'; this.umbrella.style.display = h.umbrella ? '' : 'none';
      for (const [e, key, says] of [[this.hook, names?.hook, 'Hook'], [this.umbrella, names?.jump, 'Umbrella']] as const) { const html = `${key ? `<kbd>${key}</kbd>` : ''}${says}`; if (e.innerHTML !== html) e.innerHTML = html; }
    }
    this.rim.style.opacity = l ? '1' : '0';
    this.black.style.opacity = String(black); this.black.style.display = black > 0 ? '' : 'none';
    this.sayT -= dt; this.says.style.opacity = String(Math.max(0, Math.min(1, this.sayT * 3)));
  }
}
