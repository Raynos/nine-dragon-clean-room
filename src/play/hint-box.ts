// The prompt on the screen: what is written on the key or the button, and what it does here. On glass the disc itself is
// lit too. hints.ts says when; the words come from the control sheet, so another key of his own is the one that stands here.
import type { Keys } from '../core/keys';
import { discOf, press, type Device } from '../core/sheet';
import { icon } from '../ui/icons';
import type { ThumbAction } from '../ui/thumbs';
import type { Hint } from './hints';
import './hint.css';

export class HintBox {
  readonly el = document.createElement('div');
  private was = '';
  constructor() { this.el.className = 'hint-box'; this.el.setAttribute('role', 'status'); this.el.hidden = true; document.body.append(this.el); }
  /** once a frame. Gives the disc to light, if he plays on glass */
  draw(h: Pick<Hint, 'id' | 'say'> & { /** none: it is no button, only a word of advice */ way?: Hint['way'] } | null, on: Device, keys: Keys): ThumbAction | null {
    const p = h?.way ? press(h.way, on, keys) : null, is = h ? [h.id, h.say, p?.hold, ...p?.caps ?? []].join('|') : '';
    if (is !== this.was) {
      this.was = is; this.el.hidden = !h; this.el.classList.toggle('advice', !!h && !h.way);
      // ("Hold the lamp" says it itself)
      if (h) this.el.replaceChildren(...(p?.hold && !/^hold /i.test(h.say) ? ['Hold'] : []), ...(p?.caps ?? []).map((c) => { const k = document.createElement('kbd'); /* (on glass the menu's button has no word on it, only its three bars) */ if (h.way === 'menu' && on === 'touch') { k.className = 'sign'; k.innerHTML = icon('menu'); k.setAttribute('aria-label', c); } else k.textContent = c; return k; }), /* (on glass the button's own word may be all there is to say) */ ...(p?.caps.length === 1 && p.caps[0] === h.say ? [] : [Object.assign(document.createElement('span'), { textContent: h.say })]));
    }
    return h?.way && on === 'touch' ? discOf(h.way) : null;
  }
}
