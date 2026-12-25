// The prompt on the screen: what is written on the key or the button, and what it does here. On glass the disc itself is
// lit too. hints.ts says when; the words come from the control sheet, so another key of his own is the one that stands here.
import type { Keys } from '../core/keys';
import { discOf, press, type Device, type WayId } from '../core/sheet';
import { deed, icon } from '../ui/icons';
import type { ThumbAction } from '../ui/thumbs';
import type { Hint } from './hints';
import './hint.css';

export class HintBox {
  readonly el = document.createElement('div');
  private was = '';
  constructor() { this.el.className = 'hint-box'; this.el.setAttribute('role', 'status'); this.el.hidden = true; document.body.append(this.el); }
  /** once a frame. Gives the discs to light, if he plays on glass */
  draw(h: Pick<Hint, 'id' | 'say'> & { /** none: it is no button, only a word of advice */ way?: Hint['way']; /** a second thing he can do instead */ or?: { way: WayId; say: string } } | null, on: Device, keys: Keys): ThumbAction[] {
    const both = h ? [{ way: h.way, say: h.say }, ...h.or ? [h.or] : []] : [], to = both.map(({ way }) => way ? press(way, on, keys) : null), is = h ? [h.id, ...both.map(({ say }, i) => [say, to[i]?.hold, ...to[i]?.caps ?? []].join('|'))].join('|') : '';
    if (is !== this.was) {
      this.was = is; this.el.hidden = !h; this.el.classList.toggle('advice', !!h && !h.way);
      if (h) this.el.replaceChildren(...both.flatMap(({ way, say }, i) => this.words(way, say, to[i] ?? null, on, h.id === 'hangs')));
    }
    return on === 'touch' ? both.flatMap(({ way }) => (way && discOf(way)) || []) : [];
  }
  /** `signs`: on glass the buttons' own signs stand there, not their names */
  private words(way: WayId | undefined, say: string, p: ReturnType<typeof press> | null, on: Device, signs: boolean): (Node | string)[] {
    // (on glass the menu's button has no word on it, only its three bars)
    const sign = on !== 'touch' ? null : way === 'menu' ? icon('menu') : (signs || /* ("Jump", "Jump twice, then forward": the word stood there twice) */ say.startsWith(`${p?.caps[0]} `)) && (way === 'jump' || way === 'dodge') ? deed(way) : null;
    const caps = (p?.caps ?? []).map((c) => { const k = document.createElement('kbd'); if (sign) { k.className = 'sign'; k.innerHTML = sign; k.setAttribute('aria-label', c); } else k.textContent = c; return k; });
    // ("Hold the lamp" says it itself; and on glass the button's own word may be all there is to say)
    return [...(p?.hold && !/^hold /i.test(say) ? ['Hold'] : []), ...caps, ...(p?.caps.length === 1 && p.caps[0] === say ? [] : [Object.assign(document.createElement('span'), { textContent: say })])];
  }
}
